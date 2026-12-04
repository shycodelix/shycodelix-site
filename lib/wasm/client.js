/**
 * The workbench's engine, from the page's side.
 *
 * One worker for the whole folder, started on the first request (or when TOOLS/
 * opens, so the first file does not pay for it), and torn down if a run is
 * cancelled — there is no way to interrupt a WebAssembly call from outside, so
 * the honest cancellation is to end the thread and let the next run start a new
 * one.
 *
 * Every path degrades: a build without the wasm module answers from
 * `engines.js` inside the worker; a browser without workers runs the same file
 * on the main thread and says so. Nothing here throws because an engine is
 * missing — only because the work itself failed.
 */
import { OPS, isOp, request, transfersOf } from "../../public/tools/protocol.js";
import { runLocal } from "../../public/tools/engines.js";

/** The fallback path, exported so the engine panel can time it against the worker. */
export { runLocal };

const WORKER_URL = "/tools/tools.worker.js";
const READY_TIMEOUT = 8000;
const RUN_TIMEOUT = 25000;

let worker = null;
let ready = null;
let settleReady = null;
let engine = "unknown";
let sequence = 0;
let inFlight = 0;
let lastRun = null;
const pending = new Map();

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** What a badge, a tool or a status row needs: which engine, is it busy, last run. */
export function engineState() {
  return { engine, busy: inFlight > 0, last: lastRun };
}

function announce(name = engine) {
  if (name !== engine) engine = name;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("shy:engine", { detail: engineState() }));
  }
}

export function engineName() {
  return engine;
}

export function engineLabel(name = engine) {
  if (name === "wasm") return "WASM · Rust";
  if (name === "worker") return "Worker · JS";
  if (name === "main") return "JS fallback";
  return "Starting…";
}

function failAll(message) {
  for (const [id, entry] of pending) {
    clearTimeout(entry.timer);
    entry.reject(new Error(message));
    pending.delete(id);
  }
}

function spawn() {
  if (typeof Worker === "undefined") return null;
  let thread;
  try {
    thread = new Worker(WORKER_URL, { type: "module" });
  } catch {
    return null;
  }
  thread.onmessage = (event) => {
    const message = event.data;
    if (!message) return;
    if (message.type === "ready") {
      announce(message.engine === "wasm" ? "wasm" : "worker");
      settleReady?.(thread);
      return;
    }
    const entry = pending.get(message.id);
    if (!entry) return;
    if (message.type === "progress") {
      entry.onProgress?.(message.value);
      return;
    }
    clearTimeout(entry.timer);
    pending.delete(message.id);
    if (message.type === "error") entry.reject(new Error(message.message || "The worker failed."));
    else {
      announce(message.engine === "wasm" ? "wasm" : "worker");
      const result = { ...message.result, engine: message.engine, ms: message.ms ?? Math.round(now() - entry.started) };
      lastRun = { op: entry.op, ms: result.ms, engine: result.engine };
      entry.resolve(result);
    }
  };
  thread.onerror = () => {
    announce("main");
    settleReady?.(null);
    failAll("The compute worker stopped. The workbench will use the JavaScript path.");
    worker = null;
    ready = null;
  };
  return thread;
}

function ensure() {
  if (ready) return ready;
  if (typeof Worker === "undefined") {
    announce("main");
    return Promise.resolve(null);
  }
  worker = spawn();
  if (!worker) {
    announce("main");
    return Promise.resolve(null);
  }
  ready = new Promise((resolve) => {
    let done = false;
    const finish = (thread) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(thread);
    };
    settleReady = finish;
    const timer = setTimeout(() => {
      // No ready message: the worker loaded but the module did not answer, so
      // the page keeps its own copy of the fallback rather than stalling.
      failAll("The compute worker did not start.");
      try { worker?.terminate(); } catch {}
      worker = null;
      ready = null;
      announce("main");
      finish(null);
    }, READY_TIMEOUT);
  });
  return ready;
}

/** Start the worker without doing any work, so TOOLS/ opens on a warm engine. */
export function preload() {
  ensure();
}

/** Throw the thread away and let the next run start a new one. */
export function reset() {
  stopWorker();
  lastRun = null;
  announce("unknown");
  return engineState();
}

function stopWorker() {
  failAll("Cancelled.");
  settleReady?.(null);
  try { worker?.terminate(); } catch {}
  worker = null;
  ready = null;
  settleReady = null;
}

/**
 * Run one operation. `signal` cancels by ending the worker; the payload buffers
 * are transferred, so a caller must not read them again afterwards.
 */
export async function run(op, payload = {}, options = {}) {
  if (!isOp(op) || !OPS[op]) throw new Error(`Unknown tool operation: ${op}`);
  const started = now();
  if (options.signal?.aborted) throw new Error("Cancelled.");
  inFlight += 1;
  announce();
  try {
    const thread = await ensure();
    if (!thread || options.signal?.aborted) {
      const result = { ...runLocal(op, payload), engine: "main", ms: Math.round(now() - started) };
      lastRun = { op, ms: result.ms, engine: "main" };
      return result;
    }
    return await new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(id);
        stopWorker();
        reject(new Error("That took longer than 25 seconds, so the workbench stopped it."));
      }, options.timeout || RUN_TIMEOUT);
      pending.set(id, { resolve, reject, onProgress: options.onProgress, timer, started, op });
      const abort = () => {
        pending.delete(id);
        clearTimeout(timer);
        stopWorker();
        reject(new Error("Cancelled."));
      };
      options.signal?.addEventListener("abort", abort, { once: true });
      try {
        thread.postMessage(request(id, op, payload), transfersOf(op, payload));
      } catch (error) {
        pending.delete(id);
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  } finally {
    inFlight -= 1;
    announce();
  }
}

/* Photo, diff and waveform conveniences: the tools want one call, not the
   protocol. Each returns `{ …, engine, ms }` so a window can say what answered. */

export function imagePipeline(payload, options) {
  return run("image.pipeline", payload, options);
}

export function textDiff(before, after, options) {
  return run("text.diff", { before, after }, options);
}

export function audioPeaks(samples, buckets = 256, options) {
  return run("audio.peaks", { samples, buckets }, options);
}

export function pdfPages(bytes, options) {
  return run("pdf.pages", { bytes }, options);
}

export function imageTrim(payload, options) {
  return run("image.trim", payload, options);
}

export function audioWav(samples, rate, start = 0, end = 0, fadeIn = 0, fadeOut = 0, options) {
  return run("audio.wav", { samples, rate, start, end, fadeIn, fadeOut }, options);
}
