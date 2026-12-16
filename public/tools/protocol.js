/**
 * The wire between TOOLS/ and its compute worker.
 *
 * One module, three audiences: the page (which sends), the worker (which
 * answers) and the test suite (which checks the shape without a browser). It
 * lives in `public/` because a worker is loaded by URL rather than bundled, and
 * a second copy of the op table would be a second thing to keep in step.
 *
 * A request is `{ type: "run", id, op, payload, version }`. The reply is
 * `{ type: "done", id, result, engine, ms }` or `{ type: "error", id, message }`,
 * plus `{ type: "ready", engine }` once when the worker has decided whether the
 * WebAssembly module is there. Buffers in the payload are transferred, not
 * copied, so a caller must not reuse them after `run()`.
 */

export const VERSION = 1;

// The ops the worker answers, and which payload keys are byte buffers worth
// transferring. Everything else crosses as a small structured clone.
export const OPS = {
  "image.pipeline": { transfer: ["rgba"] },
  "image.trim": { transfer: ["rgba"] },
  "image.palette": { transfer: ["rgba"] },
  "text.diff": { transfer: [] },
  "audio.peaks": { transfer: ["samples"] },
  "audio.wav": { transfer: ["samples"] },
  "audio.vtt": { transfer: [] },
  "pdf.pages": { transfer: ["bytes"] },
  "pdf.images": { transfer: ["data"] },
};

export function isOp(op) {
  return Object.prototype.hasOwnProperty.call(OPS, op);
}

export function request(id, op, payload) {
  if (!isOp(op)) throw new Error(`Unknown tool operation: ${op}`);
  return { type: "run", id, op, payload, version: VERSION };
}

/** The ArrayBuffers to move rather than copy. Anything absent is left alone. */
export function transfersOf(op, payload) {
  const out = [];
  for (const key of OPS[op]?.transfer || []) {
    const value = payload?.[key];
    if (!value) continue;
    if (ArrayBuffer.isView(value)) out.push(value.buffer);
    else if (value instanceof ArrayBuffer) out.push(value);
  }
  return out;
}

/** Every buffer a result carries, so the worker can send them back the same way. */
export function resultTransfers(value, out = []) {
  if (!value) return out;
  if (ArrayBuffer.isView(value)) out.push(value.buffer);
  else if (value instanceof ArrayBuffer) out.push(value);
  else if (Array.isArray(value)) value.forEach((entry) => resultTransfers(entry, out));
  else if (typeof value === "object") Object.values(value).forEach((entry) => resultTransfers(entry, out));
  return out;
}
