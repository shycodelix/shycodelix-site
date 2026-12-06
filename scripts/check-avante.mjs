#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:avante — the WASM module is a checked-in artifact, so it can drift from
   its Rust source without anything failing. This reads the committed bytes and
   the stamp beside them and refuses three things: a module that is not a module,
   an export list that no longer matches the ABI the SDK calls, and a build that
   has outgrown its budget.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";

const WASM = "public/avante/avante_engine.wasm";
const STAMP = "public/avante/build.json";
const SDK = "packages/avante-engine-sdk/src/engine.js";
const FACADE = "packages/avante-engine-sdk/src/facade.js";
const SHIM = "lib/avante/engine.js";

const ABI = [
  "av_init",
  "av_state",
  "av_state_len",
  "av_spawn_target",
  "av_spawn_box",
  "av_respawn_target",
  "av_ray",
  "av_query",
  "av_last_hit",
  "av_last_hit_target",
  "av_advance",
  "av_set_driving",
  "av_shift",
  "av_move_target",
  "av_json",
  "av_json_len",
];

const problems = [];
const note = (message) => problems.push(message);

let wasm;
try {
  wasm = readFileSync(WASM);
} catch {
  console.error(`check:avante — ${WASM} is missing. Run: cargo build --release --target wasm32-unknown-unknown`);
  process.exit(1);
}

if (wasm.length < 8 || wasm.readUInt32LE(0) !== 0x6d736100) note(`${WASM} does not start with the wasm magic number`);
else {
  const version = wasm.readUInt32LE(4);
  if (version !== 1) note(`${WASM} is module version ${version}, expected 1`);
}

let exports = [];
try {
  exports = WebAssembly.Module.exports(new WebAssembly.Module(wasm)).map((entry) => entry.name);
} catch (error) {
  note(`${WASM} does not compile: ${error.message}`);
}

for (const name of ABI) {
  if (!exports.includes(name)) note(`ABI export missing: ${name}`);
}
if (!exports.includes("memory")) note("ABI export missing: memory");

let stamp = null;
try {
  stamp = JSON.parse(readFileSync(STAMP, "utf8"));
} catch {
  note(`${STAMP} is missing or not JSON`);
}

if (stamp) {
  const bytes = statSync(WASM).size;
  if (stamp.bytes !== bytes) note(`${STAMP} says ${stamp.bytes} bytes, the module is ${bytes}`);
  const digest = createHash("sha256").update(wasm).digest("hex");
  if (stamp.sha256 && stamp.sha256 !== digest) note(`${STAMP} sha256 does not match the module`);
  if (!Number.isFinite(stamp.budgetKb) || stamp.budgetKb <= 0) note(`${STAMP} has no usable budgetKb`);
  else if (bytes / 1024 > stamp.budgetKb) note(`module is ${Math.round(bytes / 1024)} kB, over its ${stamp.budgetKb} kB budget`);
  if (Array.isArray(stamp.exports) && stamp.exports.length && stamp.exports.length !== exports.length) {
    note(`${STAMP} lists ${stamp.exports.length} exports, the module has ${exports.length}`);
  }
}

// The SDK must be able to fall back, and the fallback must be a real engine.
try {
  const sdk = readFileSync(SDK, "utf8");
  for (const token of ["createEngine", "tierOptions", "Mirror", "avante_engine.wasm"]) {
    if (!sdk.includes(token)) note(`${SDK} no longer mentions ${token}`);
  }
  for (const tier of ["ultra", "high", "performance", "potato"]) {
    // Tiers are object keys, so they are unquoted in the source.
    if (!new RegExp(`\\b${tier}\\b`).test(sdk)) note(`${SDK} is missing the ${tier} quality tier`);
  }
} catch {
  note(`${SDK} is missing`);
}

// The facade is the part a surface imports; it must keep detecting devices and
// governing frames rather than being inlined back into a component.
try {
  const facade = readFileSync(FACADE, "utf8");
  for (const token of ["detectTier", "createGovernor", "createAvante", "dispose"]) {
    if (!facade.includes(token)) note(`${FACADE} no longer exports ${token}`);
  }
} catch {
  note(`${FACADE} is missing`);
}

// The site kept its old import path as a shim, so nothing had to be rewritten.
try {
  if (!readFileSync(SHIM, "utf8").includes("export *")) note(`${SHIM} is no longer a re-export shim`);
} catch {
  note(`${SHIM} is missing`);
}

if (problems.length) {
  console.error(`check:avante — ${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

console.log(
  `check:avante ok: ${exports.length} exports, ${Math.round(wasm.length / 1024)} kB of ${stamp.budgetKb} kB, ` +
    `${ABI.length} ABI calls, four quality tiers`,
);
