/**
 * The workbench's engine, from the page's side.
 *
 * Two lazy worker slots keep unrelated files from sharing one long queue. A
 * slot handles one request at a time; queued requests retain their buffers until
 * they are posted, so cancellation only ends the worker doing that request.
 */
import { OPS, isOp, request, transfersOf } from "../../public/tools/protocol.js";
import { runLocal } from "../../public/tools/engines.js";
// The extension is load-bearing: `node --test` resolves this file as ESM, where
// an extensionless specifier is a module-not-found rather than a bundler hint.
import { clearReceipt, readReceipt, storeOrNull, stopDetail, writeReceipt } from "../engine-log.js";

export { runLocal };

const WORKER_URL = "/tools/tools.worker.js";
const READY_TIMEOUT = 8000;
const RUN_TIMEOUT = 25000;
const POOL_SIZE = 2;
const STOPPED_MESSAGE = "The workbench stopped this run.";

const slots = Array.from({ length: POOL_SIZE }, () => ({
  worker: null,
  ready: null,
  readyTimer: null,
  settleReady: null,
  busy: null,
}));
const pending = new Map();
const queue = [];

let engine = "unknown";
let sequence = 0;
let inFlight = 0;
let lastRun = null;
let hydrated = false;
let nextSlot = 0;

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/**
 * The last run, restored once from the tab's own store. A reload is the moment
 * a visitor wants the receipt most — "what did the engine just do?" — and the
 * in-memory copy is the one thing a reload takes away. Read lazily because this
 * module is also evaluated on the server, where there is no session store.
 */
function currentLast() {
  if (lastRun) return lastRun;
  if (hydrated) return null;
  hydrated = true;
  lastRun = readReceipt(storeOrNull());
  return lastRun;
}

/** Keep the receipt in memory and in the tab, so both agree after a reload. */
function remember(op, ms, name) {
  lastRun = writeReceipt(storeOrNull(), { op, ms, engine: name });
  return lastRun;
}

/** What a badge, a tool or a status row needs: which engine, is it busy, last run. */
export function engineState() {
  return { engine, busy: inFlight > 0, last: currentLast() };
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

function finish(entry, error, result) {
  if (!pending.has(entry.id)) return;
  pending.delete(entry.id);
  clearTimeout(entry.timer);
  entry.signal?.removeEventListener("abort", entry.abort);
  if (error) entry.reject(error);
  else entry.resolve(result);
}

function terminate(slot) {
  const thread = slot.worker;
  slot.worker = null;
  slot.ready = null;
  clearTimeout(slot.readyTimer);
  slot.readyTimer = null;
  slot.settleReady?.(null);
  slot.settleReady = null;
  try { thread?.terminate(); } catch {}
}

function spawn(slot) {
  if (typeof Worker === "undefined") return null;
  let thread;
  try {
    thread = new Worker(WORKER_URL, { type: "module" });
  } catch {
    return null;
  }
  slot.worker = thread;
  thread.onmessage = (event) => {
    if (slot.worker !== thread) return;
    const message = event.data;
    if (!message) return;
    if (message.type === "ready") {
      announce(message.engine === "wasm" ? "wasm" : "worker");
      slot.settleReady?.(thread);
      return;
    }
    const entry = slot.busy;
    if (!entry || entry.id !== message.id || !pending.has(entry.id)) return;
    if (message.type === "progress") {
      entry.onProgress?.(message.value);
      return;
    }
    slot.busy = null;
    if (message.type === "error") {
      finish(entry, new Error(message.message || "The worker failed."));
    } else {
      announce(message.engine === "wasm" ? "wasm" : "worker");
      const result = { ...message.result, engine: message.engine, ms: message.ms ?? Math.round(now() - entry.started) };
      // `finish(entry, null, result)` is the only path that writes the receipt:
      // a run that was stopped has an undo in the bin, and its number lives
      // there, not on the line that claims a task finished.
      remember(entry.op, result.ms, message.engine);
      finish(entry, null, result);
    }
    pump();
  };
  thread.onerror = () => {
    const entry = slot.busy;
    slot.busy = null;
    terminate(slot);
    if (entry) finish(entry, new Error("The compute worker stopped. The workbench will use the JavaScript path."));
    announce("main");
    pump();
  };
  return thread;
}

function ensure(slot) {
  if (slot.ready) return slot.ready;
  const thread = spawn(slot);
  if (!thread) return Promise.resolve(null);
  slot.ready = new Promise((resolve) => {
    let done = false;
    const finishReady = (readyThread) => {
      if (done) return;
      done = true;
      clearTimeout(slot.readyTimer);
      slot.readyTimer = null;
      slot.settleReady = null;
      resolve(readyThread);
    };
    slot.settleReady = finishReady;
    slot.readyTimer = setTimeout(() => {
      if (slot.worker !== thread) return;
      try { thread.terminate(); } catch {}
      slot.worker = null;
      slot.ready = null;
      slot.settleReady?.(null);
      announce("main");
    }, READY_TIMEOUT);
  });
  return slot.ready;
}

function pump() {
  for (let offset = 0; offset < POOL_SIZE; offset += 1) {
    const index = (nextSlot + offset) % POOL_SIZE;
    const slot = slots[index];
    if (slot.busy) continue;
    let entry;
    while (queue.length && !entry) {
      const next = queue.shift();
      if (pending.has(next.id)) entry = next;
    }
    if (!entry) break;
    nextSlot = (index + 1) % POOL_SIZE;
    slot.busy = entry;
    entry.slot = slot;
    void execute(slot, entry);
  }
}

async function execute(slot, entry) {
  try {
    const thread = await ensure(slot);
    if (!pending.has(entry.id)) return;
    if (entry.signal?.aborted) {
      slot.busy = null;
      finish(entry, new Error(STOPPED_MESSAGE));
      pump();
      return;
    }
    if (!thread) {
      announce("main");
      const result = { ...runLocal(entry.op, entry.payload), engine: "main", ms: Math.round(now() - entry.started) };
      remember(entry.op, result.ms, "main");
      slot.busy = null;
      finish(entry, null, result);
      pump();
      return;
    }
    entry.timer = setTimeout(() => {
      if (!pending.has(entry.id)) return;
      slot.busy = null;
      terminate(slot);
      const reached = stopDetail(entry.op, entry.started, now());
      finish(entry, new Error(STOPPED_MESSAGE));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("shy:task-timeout", { detail: reached }));
      }
      announce("unknown");
      pump();
    }, entry.timeout || RUN_TIMEOUT);
    thread.postMessage(request(entry.id, entry.op, entry.payload), transfersOf(entry.op, entry.payload));
  } catch (error) {
    if (slot.busy === entry) slot.busy = null;
    finish(entry, error instanceof Error ? error : new Error(String(error)));
    pump();
  }
}

function cancel(entry) {
  if (!pending.has(entry.id)) return;
  const stopped = pending.get(entry.id);
  // Read before the worker is ended: how far the run got is the receipt a
  // visitor asking "what did I just stop?" wants, and the elapsed clock is the
  // only place it exists.
  const reached = stopDetail(stopped.op, stopped.started, now());
  if (entry.slot?.busy === entry) {
    entry.slot.busy = null;
    terminate(entry.slot);
    announce("unknown");
  }
  finish(entry, new Error(STOPPED_MESSAGE));
  // Stop is a visitor's decision, and the desktop is the one place that keeps
  // an undo for it: say which operation was stopped, and for how long.
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("shy:task-stopped", { detail: reached }));
  }
  pump();
}

/** Start the workers without doing any work, so TOOLS/ opens on a warm engine. */
export function preload() {
  void ensure(slots[0]);
}

/** Stop every active or queued run and let the next one start cleanly. */
export function reset() {
  for (const entry of pending.values()) finish(entry, new Error(STOPPED_MESSAGE));
  queue.length = 0;
  for (const slot of slots) {
    slot.busy = null;
    terminate(slot);
  }
  // The reset is a tool's own "forget that run", and the panel's line follows
  // it. A receipt left in the tab would be a claim the page no longer makes.
  lastRun = null;
  hydrated = true;
  clearReceipt(storeOrNull());
  announce("unknown");
  return engineState();
}

/** The fixed number of independent compute workers in this client. */
export function poolSize() {
  return POOL_SIZE;
}

/**
 * Run one operation. `signal` cancels by ending the assigned worker; payload
 * buffers are transferred only when the request reaches an idle slot.
 */
export async function run(op, payload = {}, options = {}) {
  if (!isOp(op) || !OPS[op]) throw new Error(`Unknown tool operation: ${op}`);
  const started = now();
  if (options.signal?.aborted) throw new Error(STOPPED_MESSAGE);
  inFlight += 1;
  announce();
  try {
    if (typeof Worker === "undefined") {
      announce("main");
      const result = { ...runLocal(op, payload), engine: "main", ms: Math.round(now() - started) };
      remember(op, result.ms, "main");
      return result;
    }
    return await new Promise((resolve, reject) => {
      const entry = {
        id: ++sequence,
        op,
        payload,
        options,
        signal: options.signal,
        onProgress: options.onProgress,
        timeout: options.timeout,
        started,
        resolve,
        reject,
        abort: null,
        timer: null,
        slot: null,
      };
      entry.abort = () => cancel(entry);
      pending.set(entry.id, entry);
      entry.signal?.addEventListener("abort", entry.abort, { once: true });
      queue.push(entry);
      pump();
    });
  } finally {
    inFlight -= 1;
    announce();
  }
}

/* Convenience functions: the tools want one call, not the protocol. */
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

export function pdfImages(payload, options) {
  return run("pdf.images", payload, options);
}

export function imageTrim(payload, options) {
  return run("image.trim", payload, options);
}

export function audioWav(samples, rate, start = 0, end = 0, fadeIn = 0, fadeOut = 0, options) {
  return run("audio.wav", { samples, rate, start, end, fadeIn, fadeOut }, options);
}
