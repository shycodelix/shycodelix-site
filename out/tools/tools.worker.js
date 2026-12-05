/**
 * TOOLS/ — the compute worker.
 *
 * One worker for every tool, so a window that closes takes its work with it. The
 * WebAssembly module is imported here rather than on the page: instantiation is
 * the expensive part, and this thread has nothing else to do. When the module is
 * not in the build — a fresh clone before the WASM workflow has run — the same
 * operations come from `engines.js` and the reply says which engine answered.
 *
 * Nothing here touches the network beyond the `.wasm` beside the module, and
 * nothing reaches a server.
 */
import { OPS, isOp, resultTransfers } from "./protocol.js";
import { pipelineProgress, rowsFromText, runLocal } from "./engines.js";

let wasm = null;

async function load() {
  try {
    const module = await import("../wasm/shy_wasm_tools.js");
    if (typeof module.default === "function") await module.default();
    if (typeof module.abi_version === "function" && module.abi_version() !== 1) return null;
    return module;
  } catch {
    return null;
  }
}

// The page is told as soon as the answer is known, so the badge in the tool
// window is right before the first file is dropped rather than after it.
const ready = load().then((module) => {
  wasm = module;
  self.postMessage({ type: "ready", engine: module ? "wasm" : "worker" });
  return module;
});

function call(module, op, payload) {
  switch (op) {
    case "image.pipeline":
      return {
        rgba: new Uint8ClampedArray(
          module.pipeline(
            new Uint8Array(payload.rgba.buffer, payload.rgba.byteOffset, payload.rgba.byteLength),
            payload.width | 0,
            payload.height | 0,
            payload.block | 0,
            payload.blind | 0,
            payload.dither | 0
          )
        ),
      };
    case "image.trim":
      return {
        box: Array.from(
          module.trim_box(
            new Uint8Array(payload.rgba.buffer, payload.rgba.byteOffset, payload.rgba.byteLength),
            payload.width | 0,
            payload.height | 0
          )
        ),
      };
    case "image.palette": {
      const flat = module.palette(
        new Uint8Array(payload.rgba.buffer, payload.rgba.byteOffset, payload.rgba.byteLength),
        payload.max | 0
      );
      const colors = [];
      for (let i = 0; i + 3 < flat.length; i += 4) {
        colors.push({ r: flat[i], g: flat[i + 1], b: flat[i + 2], count: flat[i + 3] });
      }
      return { colors };
    }
    case "text.diff":
      return { rows: rowsFromText(module.diff_lines(payload.before ?? "", payload.after ?? "")) };
    case "audio.peaks": {
      const out = module.peaks(payload.samples, payload.buckets | 0);
      return { peaks: out, peak: out[out.length - 1] };
    }
    case "audio.wav":
      return {
        wav: module.trim_wav(
          payload.samples,
          payload.rate | 0,
          Number(payload.start) || 0,
          Number(payload.end) || 0,
          Number(payload.fadeIn) || 0,
          Number(payload.fadeOut) || 0
        ),
      };
    case "audio.vtt":
      return { text: module.srt_to_vtt(payload.text ?? "") };
    case "pdf.pages": {
      const pages = module.pdf_pages(new Uint8Array(payload.bytes.buffer, payload.bytes.byteOffset, payload.bytes.byteLength));
      return { pages, valid: module.pdf_looks_valid(new Uint8Array(payload.bytes.buffer, payload.bytes.byteOffset, payload.bytes.byteLength)) };
    }
    case "pdf.images": {
      const pdf = module.images_to_pdf(
        new Uint8Array(payload.data.buffer, payload.data.byteOffset, payload.data.byteLength),
        new Uint32Array(payload.offsets),
        new Uint32Array(payload.lengths),
        new Uint32Array(payload.widths),
        new Uint32Array(payload.heights),
        payload.size | 0,
        Number(payload.margin) || 0
      );
      if (!pdf.length) throw new Error("The Rust PDF writer rejected the image data.");
      return { pdf };
    }
    default:
      throw new Error(`Unknown tool operation: ${op}`);
  }
}

self.onmessage = async (event) => {
  const message = event.data;
  if (!message || message.type !== "run") return;
  const { id, op, payload = {} } = message;
  if (!isOp(op) || !OPS[op]) {
    self.postMessage({ type: "error", id, message: `Unknown tool operation: ${op}` });
    return;
  }
  const module = await ready;
  const started = performance.now();
  try {
    const result = module
      ? call(module, op, payload)
      : op === "image.pipeline"
        ? { rgba: pipelineProgress(payload.rgba, payload.width, payload.height, payload, (value) => self.postMessage({ type: "progress", id, value })) }
        : runLocal(op, payload);
    self.postMessage(
      {
        type: "done",
        id,
        result,
        engine: module ? "wasm" : "worker",
        ms: Math.round(performance.now() - started),
      },
      resultTransfers(result)
    );
  } catch (error) {
    self.postMessage({ type: "error", id, message: String(error?.message || error || "The worker failed.") });
  }
};
