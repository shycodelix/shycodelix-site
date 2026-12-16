/**
 * The engine's numbers, not its claims.
 *
 * One fixture, two roads: the JavaScript path every build has
 * (`public/tools/engines.js`) and, with `--wasm`, the committed module loaded
 * into Node through its glue's `initSync`. Both medians are printed, so
 * "accelerated" is a number a change can be held to rather than a sentence.
 *
 * Usage:  node scripts/bench-wasm.mjs
 *         node scripts/bench-wasm.mjs --wasm --width=800 --height=600 --rounds=5
 */
import { performance } from "node:perf_hooks";
import { readFileSync } from "node:fs";
import { pipeline } from "../public/tools/engines.js";

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const numberArg = (name, dflt) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split("=")[1]) || dflt : dflt;
};

const width = numberArg("width", 640);
const height = numberArg("height", 480);
const rounds = Math.max(1, numberArg("rounds", 3));
// The heaviest decision a photograph actually faces: pixelate, colour-blindness
// simulation, and the dither whose error crosses rows.
const settings = { block: 3, blind: 2, dither: 2 };

const fixture = new Uint8ClampedArray(width * height * 4);
for (let i = 0; i < fixture.length; i += 4) {
  fixture[i] = (i * 3) % 256;
  fixture[i + 1] = (i * 7) % 256;
  fixture[i + 2] = (i * 11) % 256;
  fixture[i + 3] = 255;
}

const jsTimes = [];
{
  pipeline(new Uint8ClampedArray(fixture), width, height, settings); // warm-up
  for (let i = 0; i < rounds; i += 1) {
    const started = performance.now();
    pipeline(new Uint8ClampedArray(fixture), width, height, settings);
    jsTimes.push(performance.now() - started);
  }
}

let wasmTimes = null;
if (flag("wasm")) {
  const glue = await import("../public/wasm/shy_wasm_tools.js");
  glue.initSync({ module: new WebAssembly.Module(readFileSync("public/wasm/shy_wasm_tools_bg.wasm")) });
  if (typeof glue.abi_version === "function" && glue.abi_version() !== 1) {
    console.error("The committed module's ABI is not the one the worker calls.");
    process.exit(1);
  }
  const run = () => {
    const started = performance.now();
    glue.pipeline(new Uint8Array(fixture), width | 0, height | 0, 3, 2, 2);
    return performance.now() - started;
  };
  run(); // warm-up
  wasmTimes = [];
  for (let i = 0; i < rounds; i += 1) wasmTimes.push(run());
}

const median = (times) => times.slice().sort((a, b) => a - b)[Math.floor(times.length / 2)];
const js = median(jsTimes);
console.log(`pipeline ${width}×${height}, block 3, blind 2, Floyd–Steinberg — median of ${rounds}:`);
console.log(`  JavaScript (this thread): ${js.toFixed(1)}ms`);
if (wasmTimes) {
  const wa = median(wasmTimes);
  console.log(`  committed module (Rust):  ${wa.toFixed(1)}ms`);
  if (wa > 0) console.log(`  ratio: ${(js / wa).toFixed(1)}× as fast in the module`);
} else {
  console.log("  pass --wasm to also load public/wasm through initSync and compare.");
}
