/**
 * The workbench's engine, held to its contract without a browser.
 *
 * Three things can be wrong with a worker-based tool and none of them shows up
 * in a build: the protocol drifts from the worker, the fallback stops matching
 * the Rust module, or the worker grows an import the export has not got. The
 * first two are checked by running the fallback here; the third by reading the
 * worker as text, because nothing else in CI loads it.
 *
 * The Rust module itself is compiled on a runner (`.github/workflows/wasm.yml`)
 * and `check-export` checks the committed artifact's magic bytes; the parity of
 * *results* is this file's job, against the same numbers `lib/color.js` uses.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OPS, VERSION, isOp, request, resultTransfers, transfersOf } from "../public/tools/protocol.js";
import {
  diffRows,
  palette,
  peaks,
  pipeline,
  rowsFromText,
  runLocal,
  srtToVtt,
  trimBox,
  trimWav,
} from "../public/tools/engines.js";

const image = (width, height, paint) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = paint(x, y);
      const at = (y * width + x) * 4;
      data[at] = r;
      data[at + 1] = g;
      data[at + 2] = b;
      data[at + 3] = a;
    }
  }
  return data;
};

test("the protocol refuses an operation it does not implement", () => {
  assert.throws(() => request(1, "image.magic", {}), /Unknown tool operation/);
  assert.equal(isOp("image.pipeline"), true);
  assert.equal(isOp("image.magic"), false);
  assert.ok(OPS["audio.wav"].transfer.includes("samples"));
});

test("a request carries its id, op and version", () => {
  const message = request(7, "text.diff", { before: "a", after: "b" });
  assert.deepEqual(message, { type: "run", id: 7, op: "text.diff", payload: { before: "a", after: "b" }, version: VERSION });
});

test("only the declared buffers are transferred", () => {
  const rgba = new Uint8ClampedArray(8);
  assert.deepEqual(transfersOf("image.pipeline", { rgba, width: 2 }), [rgba.buffer]);
  assert.deepEqual(transfersOf("text.diff", { before: "a", after: "b" }), []);
  assert.deepEqual(transfersOf("audio.wav", {}), []);
});

test("result transfers are found however deep the buffers are", () => {
  const rgba = new Uint8Array(4);
  const found = resultTransfers({ rgba, rows: [{ kind: "same", text: "a" }], box: [] });
  assert.deepEqual(found, [rgba.buffer]);
});

test("with every stage off, the pipeline is the picture it was given", () => {
  const source = image(2, 2, (x, y) => [x * 60, y * 60, 120, 255]);
  const out = pipeline(source, 2, 2, { block: 1, blind: 0, dither: 0 });
  assert.deepEqual([...out], [...source]);
});

test("pixelation averages a block, it does not sample a corner", () => {
  // Four 2×2 blocks, four values: each block keeps its own average, and a block
  // whose pixels disagree is the average rather than whichever came first.
  const source = image(4, 4, (x, y) => {
    const value = y < 2 ? (x < 2 ? 0 : 200) : (x < 2 ? 100 : 60);
    return [value, value, value, 255];
  });
  const out = pipeline(source, 4, 4, { block: 2 });
  const expected = [[0, 0, 200, 200], [0, 0, 200, 200], [100, 100, 60, 60], [100, 100, 60, 60]];
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      const at = (y * 4 + x) * 4;
      assert.equal(out[at], expected[y][x], `pixel ${x},${y} was not its block's average`);
    }
  }
  const mixed = image(2, 2, (x) => {
    const value = x === 0 ? 0 : 200;
    return [value, value, value, 255];
  });
  const averaged = pipeline(mixed, 2, 2, { block: 2 });
  assert.equal(averaged[0], 100, "a block of 0 and 200 should average to 100");
});

test("ordered dithering leaves only black and white", () => {
  const source = image(4, 4, (x, y) => [x * 40, y * 40, 128, 255]);
  const out = pipeline(source, 4, 4, { dither: 1 });
  for (let i = 0; i < out.length; i += 4) {
    for (let c = 0; c < 3; c += 1) {
      assert.ok(out[i + c] === 0 || out[i + c] === 255, `channel ${c} of pixel ${i / 4} is ${out[i + c]}`);
    }
  }
});

test("Floyd–Steinberg keeps a gradient's average roughly", () => {
  const source = image(8, 8, (x) => [x * 32, x * 32, x * 32, 255]);
  const out = pipeline(source, 8, 8, { dither: 2 });
  let before = 0;
  let after = 0;
  for (let i = 0; i < source.length; i += 4) {
    before += source[i];
    after += out[i];
  }
  assert.ok(Math.abs(before - after) / before < 0.25, "the dither moved the average too far");
});

test("achromatopsia leaves one luminance in three channels", () => {
  const source = image(1, 1, () => [200, 100, 50, 255]);
  const out = pipeline(source, 1, 1, { blind: 4 });
  assert.equal(out[0], out[1]);
  assert.equal(out[1], out[2]);
  assert.equal(out[0], Math.round(0.2126 * 200 + 0.7152 * 100 + 0.0722 * 50));
});

test("the trim box is the tightest box with a visible pixel in it", () => {
  const source = image(4, 4, (x, y) => (x === 2 && y === 1 ? [255, 0, 0, 255] : [0, 0, 0, 0]));
  assert.deepEqual(trimBox(source, 4, 4), [2, 1, 1, 1]);
  const empty = image(3, 3, () => [0, 0, 0, 0]);
  assert.deepEqual(trimBox(empty, 3, 3), []);
});

test("a palette is ordered by how much of the picture it is, and skips clear pixels", () => {
  // One white pixel, two black ones, one clear: the clear one must not appear,
  // and the black bucket is the one with two votes.
  const source = image(4, 1, (x) => (x === 0 ? [255, 255, 255, 255] : x === 3 ? [0, 0, 0, 0] : [0, 0, 0, 255]));
  const colors = palette(source, 4);
  assert.equal(colors.length, 2, `expected two colours, got ${colors.length}`);
  const black = colors.find((color) => color.r === 0 && color.g === 0 && color.b === 0);
  const white = colors.find((color) => color.r === 224 && color.g === 224 && color.b === 224);
  assert.ok(black, "the black bucket is missing");
  assert.ok(white, "the white bucket is missing");
  assert.equal(black.count, 2, `the black bucket counted ${black.count}`);
  assert.equal(white.count, 1, `the white bucket counted ${white.count}`);
  assert.equal(colors.reduce((sum, color) => sum + color.count, 0), 3, "a transparent pixel was counted");
  assert.ok(colors[0].count >= colors[1].count, "the list is not ordered by count");
});

test("a diff reports a changed line as one removal and one addition", () => {
  const rows = diffRows("one\ntwo\nthree", "one\nTWO\nthree");
  assert.deepEqual(rows.map((row) => row.kind), ["same", "del", "add", "same"]);
  assert.deepEqual(rows.filter((row) => row.kind !== "same").map((row) => row.text), ["two", "TWO"]);
});

test("a huge diff falls back to the shared edges rather than a table", () => {
  const before = Array.from({ length: 3000 }, (_, i) => `line ${i}`).join("\n");
  const after = before.replace("line 1500", "line 1500, edited");
  const rows = diffRows(before, after);
  assert.equal(rows.length >= 3000, true);
  assert.equal(rows.filter((row) => row.kind === "add").length, 1);
  assert.equal(rows.filter((row) => row.kind === "del").length, 1);
});

test("the worker's row format reads back as rows", () => {
  assert.deepEqual(rowsFromText(" same\n-gone\n+added\n"), [
    { kind: "same", text: "same" },
    { kind: "del", text: "gone" },
    { kind: "add", text: "added" },
  ]);
  assert.deepEqual(rowsFromText(""), []);
});

test("peaks are one a bucket, with the overall peak last", () => {
  const samples = Float32Array.from([0.5, -1, 0.25, 0]);
  const out = peaks(samples, 2);
  assert.equal(out.length, 3);
  assert.equal(out[0], 1);
  assert.equal(out[1], 0.25);
  assert.equal(out[2], 1);
  assert.equal([...peaks(new Float32Array(0), 2)].every((value) => value === 0), true);
});

test("a trimmed wav is a wav a player will open", () => {
  const samples = new Float32Array(100);
  const wav = trimWav(samples, 10, { start: 1, end: 2, fadeIn: 0.1, fadeOut: 0.1 });
  assert.equal(wav.length, 44 + 20);
  assert.equal(String.fromCharCode(...wav.subarray(0, 4)), "RIFF");
  assert.equal(String.fromCharCode(...wav.subarray(8, 12)), "WAVE");
  assert.equal(String.fromCharCode(...wav.subarray(36, 40)), "data");
  const view = new DataView(wav.buffer);
  assert.equal(view.getUint32(40, true), 20);
  assert.equal(view.getUint32(24, true), 10);
});

test("a start past the end is a header and no samples, not an error", () => {
  const wav = trimWav(new Float32Array(10), 10, { start: 5 });
  assert.equal(wav.length, 44);
});

test("SRT becomes WebVTT with dots and no cue numbers", () => {
  const vtt = srtToVtt("1\n00:00:01,000 --> 00:00:02,500\nHello\n");
  assert.ok(vtt.startsWith("WEBVTT"));
  assert.ok(vtt.includes("00:00:01.000 --> 00:00:02.500"));
  assert.ok(vtt.includes("Hello"));
  assert.ok(!/\n1\n/.test(vtt), "the cue number survived");
});

test("runLocal is the same dispatch the worker uses, including its refusal", () => {
  const source = image(1, 1, () => [12, 34, 56, 255]);
  const out = runLocal("image.pipeline", { rgba: source, width: 1, height: 1, block: 1, blind: 0, dither: 0 });
  assert.deepEqual([...out.rgba], [...source]);
  assert.throws(() => runLocal("image.magic", {}), /Unknown tool operation/);
});

test("the client runs a request on this thread when there is no worker", async () => {
  // `lib/wasm/client.js` touches no browser at import: Worker is only reached
  // for inside `ensure()`, so Node can hold the page's side to its contract.
  const client = await import("../lib/wasm/client.js");
  assert.equal(client.poolSize(), 2, "the client keeps two worker slots");
  const idle = client.engineState();
  assert.equal(idle.busy, false, "nothing is in flight before the first run");
  assert.equal(idle.last, null, "no task has run");
  const source = image(2, 1, (x) => [x * 40, 0, 0, 255]);
  const out = await client.imagePipeline({ rgba: source, width: 2, height: 1, block: 1, blind: 0, dither: 0 });
  assert.deepEqual([...out.rgba], [...source]);
  assert.equal(out.engine, "main", "with no worker the page's own thread answers");
  assert.equal(typeof out.ms, "number");
  assert.equal(client.engineState().last?.op, "image.pipeline");
  await assert.rejects(() => client.run("image.magic", {}), /Unknown tool operation/);
});

test("the JavaScript path declines to write a PDF rather than guess one", () => {
  // A PDF is an object tree and an xref table; the fallback does not write one,
  // and PAGES.PDF reads an empty buffer as "use lib/pdf.js" rather than as a
  // file to offer somebody.
  const out = runLocal("pdf.images", {
    data: new Uint8Array(0),
    offsets: new Uint32Array(0),
    lengths: new Uint32Array(0),
    widths: new Uint32Array(0),
    heights: new Uint32Array(0),
    size: 0,
    margin: 24,
  });
  assert.equal(out.pdf.length, 0, "an empty buffer is how this path declines");
  assert.ok(OPS["pdf.images"].transfer.includes("data"), "the JPEG pages are transferred, not copied");
});

test("the worker imports only files the export ships", () => {
  const source = readFileSync("public/tools/tools.worker.js", "utf8");
  assert.ok(/self\.onmessage/.test(source), "the worker has no message handler");
  assert.ok(source.includes('from "./protocol.js"'), "the worker must share the protocol");
  assert.ok(source.includes('from "./engines.js"'), "the worker needs its fallback");
  assert.ok(source.includes('import("../wasm/shy_wasm_tools.js")'), "the wasm module is loaded by relative path");
  assert.ok(!/from "https?:/.test(source), "a worker cannot wait on a network for its own imports");
});

test("the protocol and the crate agree on an ABI version", () => {
  // A module whose argument list moved must never be called: the worker asks for
  // the version before it calls anything, and this test is what keeps the two
  // numbers from drifting apart in a diff nobody reads.
  assert.equal(VERSION, 1);
  const worker = readFileSync("public/tools/tools.worker.js", "utf8");
  assert.ok(worker.includes("abi_version"), "the worker must check the module's ABI");
  const rust = readFileSync("crates/shy-wasm-tools/src/lib.rs", "utf8");
  assert.ok(/pub fn abi_version\(\) -> u32 \{\s*1\s*\}/.test(rust), "the crate's ABI version moved without the protocol");
});


test("the JS path declines to write a PDF", () => {
  const out = runLocal("pdf.images", {
    data: new Uint8Array(16),
    offsets: new Uint32Array([0]),
    lengths: new Uint32Array([16]),
    widths: new Uint32Array([8]),
    heights: new Uint32Array([8]),
    size: 8,
    margin: 0,
  });
  // The empty buffer is the contract `PAGES.PDF` reads: it means "use
  // lib/pdf.js", so the fallback must answer exactly that shape.
  assert.ok(out.pdf instanceof Uint8Array, "the JS path answers a buffer");
  assert.equal(out.pdf.length, 0, "the JS path does not guess at a PDF");
});
