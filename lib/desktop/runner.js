/* ---------------------------------------------------------------------------
   lib/desktop/runner.js — run someone else's JavaScript and survive it.

   The code runs in a Worker, never on the desk's own thread. The supervisor
   starts it, collects `console` output, and **terminates** the Worker when the
   timeout passes: an infinite loop costs one Worker, not the page. The worker
   source is a string here so the gate can read it and so nothing about the
   sandbox hides in a bundler transform.

   What is real: a separate thread, a hard timeout, real console output, real
   errors, and a file saved to the desk's own filesystem.
   What is not: no Node, no modules, no network calls from the runner, and no
   memory cap — a Worker can still allocate until the browser stops it.
   --------------------------------------------------------------------------- */

export const RUN_TIMEOUT = 3000;
export const RUN_LIMIT_BYTES = 64 * 1024;

export const WORKER_SOURCE = `
const format = (value) => {
  if (typeof value === "string") return value;
  if (typeof value === "function") return "[function " + (value.name || "anonymous") + "]";
  if (value instanceof Error) return value.name + ": " + value.message;
  try {
    const seen = new WeakSet();
    return JSON.stringify(value, (key, item) => {
      if (typeof item === "object" && item !== null) {
        if (seen.has(item)) return "[circular]";
        seen.add(item);
      }
      return item;
    });
  } catch {
    return String(value);
  }
};
const send = (type, value) => self.postMessage({ type, value });
const console = {
  log: (...args) => send("log", args.map(format).join(" ")),
  info: (...args) => send("log", args.map(format).join(" ")),
  warn: (...args) => send("warn", args.map(format).join(" ")),
  error: (...args) => send("error", args.map(format).join(" ")),
};
self.onmessage = (event) => {
  const code = String(event.data || "");
  try {
    const value = new Function("console", '"use strict";' + code)(console);
    if (value !== undefined) send("log", "=> " + format(value));
    send("status", "ok");
  } catch (error) {
    send("error", (error && error.name ? error.name + ": " : "") + (error && error.message ? error.message : String(error)));
    send("status", "error");
  }
};
`;

/* The supervisor. `createWorker` is injected so the gate can pass a fake one. */
export function runInWorker(code, { timeout = RUN_TIMEOUT, createWorker } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let worker;
    try {
      worker = createWorker();
    } catch (error) {
      resolve({ status: "error", output: [`Could not start a Worker: ${error.message}`], ms: 0, timeout });
      return;
    }
    const output = [];
    let done = false;
    const finish = (status) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        worker.terminate();
      } catch {
        /* already gone */
      }
      resolve({ status, output, ms: Date.now() - started, timeout });
    };
    const timer = setTimeout(() => {
      output.push(`Stopped after ${timeout} ms. The Worker was terminated — a long loop here cannot freeze the desk.`);
      finish("timeout");
    }, timeout);

    worker.onmessage = (event) => {
      const { type, value } = event.data || {};
      if (type === "status") finish(value === "error" ? "error" : "ok");
      else if (value !== undefined && output.length < 400) {
        output.push(`${type === "error" ? "! " : type === "warn" ? "~ " : ""}${value}`);
      }
    };
    worker.onerror = (event) => {
      output.push(`! ${event.message || "Worker error"}`);
      finish("error");
    };
    worker.postMessage(code);
  });
}

/* The browser side: a Blob worker, made fresh for every run. */
export function browserRunner() {
  return () =>
    new Worker(URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" })), { name: "desk-sandbox" });
}
