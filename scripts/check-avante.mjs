#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:avante — the WASM module is a checked-in artifact, so it can drift from
   its Rust source without anything failing. This reads the committed bytes and
   the stamp beside them and refuses three things: a module that is not a module,
   an export list that no longer matches the ABI the SDK calls, and a build that
   has outgrown its budget.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { engineCheckout, engineManifest, engineSourceDigest } from "./engine-cache.mjs";

const WASM = "public/avante/avante_engine.wasm";
const STAMP = "public/avante/build.json";
const LOCK = "engine.lock.json";
const BIND_WASM = "public/avante/pkg/avante_engine_bg.wasm";
const BIND_GLUE = "public/avante/pkg/avante_engine.js";
const SDK = "packages/avante-engine/src/engine.js";
const FACADE = "packages/avante-engine/src/facade.js";
const SHIM = "lib/avante/engine.js";

const ABI_SOURCES = [SDK, FACADE, SHIM];

const problems = [];
const note = (message) => problems.push(message);

/* The ABI is the list the SDK calls, read out of the SDK rather than kept by
   hand beside it: a hand-written list only ever drifts from the code that uses
   it, and a name the SDK no longer mentions stops being a requirement nobody
   can point at. */
const ABI = [...new Set(ABI_SOURCES.flatMap((file) => {
  try {
    return readFileSync(file, "utf8").match(/\bav_[a-z_]+\b/g) || [];
  } catch {
    note(`${file} is missing, so the ABI it calls cannot be read`);
    return [];
  }
}))].sort();
if (ABI.length < 8) note(`the SDK names only ${ABI.length} engine exports; the ABI was not read`);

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

// The float block is a contract between two languages and both sides live in
// this repository: the module says how long it is, and the SDK's `STATE` says
// what each index means. A Rust build that added a float without the SDK, or
// an SDK that read past the end of the block, is a wrong eye height in a
// browser and a blank canvas nowhere near the line that caused it.
try {
  const instance = new WebAssembly.Instance(new WebAssembly.Module(wasm), {});
  const length = instance.exports.av_state_len();
  const block = readFileSync(SDK, "utf8").match(/export const STATE = \{([\s\S]*?)\};/);
  if (!block) {
    note(`${SDK} has no STATE table`);
  } else {
    const indices = [...block[1].matchAll(/[A-Za-z]+:\s*(\d+)/g)].map((match) => Number(match[1]));
    if (indices.length !== length) {
      note(`${SDK} STATE lists ${indices.length} floats, the module returns ${length}`);
    }
    const sorted = [...indices].sort((a, b) => a - b);
    for (let index = 0; index < sorted.length; index += 1) {
      if (sorted[index] !== index) {
        note(`${SDK} STATE is not a layout: ${sorted.join(", ")}`);
        break;
      }
    }
  }
} catch (error) {
  note(`the raw module could not be instantiated: ${error.message}`);
}

let lock = null;
let sourcesChecked = false;
try {
  lock = JSON.parse(readFileSync(LOCK, "utf8"));
  if (lock.repository !== "shycodelix/avante" || !/^[a-f0-9]{40}$/.test(lock.revision)) {
    note(`${LOCK} must name shycodelix/avante and pin a full commit SHA`);
  }
  // A revision alone says where the sources came from; it does not say which
  // bytes are being served. Recording the digest here is what makes a cosmetic
  // re-pin (revision moved, artifact not rebuilt) impossible to miss locally.
  if (lock.artifact && typeof lock.artifact === "object") {
    const moduleDigest = createHash("sha256").update(wasm).digest("hex");
    if (typeof lock.artifact.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(lock.artifact.sha256)) {
      note(`${LOCK} artifact.sha256 is missing or malformed`);
    } else if (lock.artifact.sha256 !== moduleDigest) {
      note(`${LOCK} artifact.sha256 does not match ${WASM}`);
    }
    if (Number.isFinite(lock.artifact.bytes) && lock.artifact.bytes !== statSync(WASM).size) {
      note(`${LOCK} artifact.bytes says ${lock.artifact.bytes}, the module is ${statSync(WASM).size}`);
    }
  }
} catch {
  note(`${LOCK} is missing or not JSON`);
}

let stamp = null;
try {
  stamp = JSON.parse(readFileSync(STAMP, "utf8"));
} catch {
  note(`${STAMP} is missing or not JSON`);
}

if (stamp) {
  if (lock && (stamp.upstream?.repository !== lock.repository || stamp.upstream?.revision !== lock.revision)) {
    note(`${STAMP} upstream pin does not match ${LOCK} — run scripts/build-avante.sh`);
  }
  // Digest and bytes tie the lock to the module; the source hash ties it to the
  // Rust that produced it, so a lock cannot be hand-edited into claiming a build
  // that never happened.
  if (lock?.artifact && typeof lock.artifact === "object") {
    if (!lock.artifact.sources) note(`${LOCK} artifact.sources is missing — the artifact cannot be rebuilt from the pin`);
    else if (lock.artifact.sources !== stamp.sources) {
      note(`${LOCK} artifact.sources (${lock.artifact.sources}) is not the build in ${STAMP} (${stamp.sources})`);
    }
    if (lock.artifact.origin && stamp.origin && lock.artifact.origin !== stamp.origin) {
      note(`${LOCK} artifact.origin says ${lock.artifact.origin}, ${STAMP} says ${stamp.origin}`);
    }
  }
  const bytes = statSync(WASM).size;
  if (stamp.bytes !== bytes) note(`${STAMP} says ${stamp.bytes} bytes, the module is ${bytes}`);
  const digest = createHash("sha256").update(wasm).digest("hex");
  if (typeof stamp.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(stamp.sha256)) note(`${STAMP} has no usable sha256`);
  else if (stamp.sha256 !== digest) note(`${STAMP} sha256 does not match the module`);
  if (!stamp.toolchain || typeof stamp.toolchain.rustc !== "string" || !stamp.toolchain.rustc.trim() ||
      typeof stamp.toolchain.wasmBindgen !== "string" || !stamp.toolchain.wasmBindgen.trim()) {
    note(`${STAMP} toolchain is missing a rustc or wasmBindgen version`);
  }
  if (!Number.isFinite(stamp.budgetKb) || stamp.budgetKb <= 0) note(`${STAMP} has no usable budgetKb`);
  else if (bytes / 1024 > stamp.budgetKb) note(`module is ${Math.round(bytes / 1024)} kB, over its ${stamp.budgetKb} kB budget`);
  // The stamp's export list is the contract a consumer reads, so it has to be
  // the module's list — names included, not just their number.
  if (Array.isArray(stamp.exports) && stamp.exports.length) {
    const recorded = [...stamp.exports].sort().join(" ");
    const actual = [...exports].sort().join(" ");
    if (recorded !== actual) note(`${STAMP}'s export list is not the module's — rerun scripts/build-avante.sh`);
  } else note(`${STAMP} records no export list`);
  // The sources are the engine's, at the pin, not this repository's. When the
  // checkout is on disk the digest is recomputed, and the module is held against
  // the one the engine publishes for that commit — the check that a pin bump
  // cannot pass without a rebuild. Without the checkout there is nothing local
  // to hash, and the summary says so instead of implying it was verified.
  const engine = lock ? engineCheckout(lock.revision) : { dir: null, present: false };
  if (engine.present) {
    const current = engineSourceDigest(engine.dir);
    if (stamp.sources && stamp.sources !== current) {
      note(`${STAMP} was built from other sources (${stamp.sources} ≠ ${current}) — run scripts/build-avante.sh`);
    }
    const published = engineManifest(engine.dir)?.artifacts?.raw?.sha256 ?? null;
    if (published && stamp.sha256 !== published) {
      note(
        `${WASM} is not the module shycodelix/avante@${String(lock.revision).slice(0, 12)} publishes ` +
          `(${stamp.sha256.slice(0, 12)} ≠ ${published.slice(0, 12)}) — run scripts/build-avante.sh`,
      );
    }
    sourcesChecked = true;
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

// R-123: no browser flow requested /avante/pkg/, so the typed pair is no longer
// deployed. If a fork deploys it again, the same checks still apply; absent is
// the expected state and must not be an error.
if (existsSync(BIND_WASM) || existsSync(BIND_GLUE)) {
  try {
    const bytes = readFileSync(BIND_WASM);
    const module = new WebAssembly.Module(bytes);
    const imported = WebAssembly.Module.imports(module).length;
    const exported = WebAssembly.Module.exports(module).map((entry) => entry.name);
    if (!imported) note(`${BIND_WASM} has no imports; that is the raw module, not the bindings one`);
    for (const name of ["__wbg_avante_free"]) {
      if (!exported.includes(name)) note(`${BIND_WASM} is missing the generated ${name}`);
    }
    if (!exported.includes("av_state")) note(`${BIND_WASM} lost the raw ABI exports`);
    const glue = readFileSync(BIND_GLUE, "utf8");
    for (const token of ["export class Avante", "avante_engine_bg.wasm", "function __wbg_init"]) {
      if (!glue.includes(token)) note(`${BIND_GLUE} no longer contains ${token}`);
    }
    if (stamp && (!stamp.bindings || stamp.bindings.sha256 !== createHash("sha256").update(bytes).digest("hex"))) {
      note(`${STAMP} does not describe the current bindings module — rerun scripts/build-avante.sh`);
    }
  } catch (error) {
    note(`bindings artifact unreadable: ${error.message}`);
  }
} else {
  console.log(`check:avante: bindings pair not deployed (R-123), raw module is the shipped artifact`);
}

if (problems.length) {
  console.error(`check:avante — ${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

console.log(
  `check:avante ok: ${exports.length} exports, ${Math.round(wasm.length / 1024)} kB of ${stamp.budgetKb} kB, ` +
    `${ABI.length} ABI calls, four quality tiers, ${stamp.files} engine sources ` +
    `${sourcesChecked ? "verified" : "not cached (run scripts/build-avante.sh to verify them)"}`,
);
