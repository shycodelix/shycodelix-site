/**
 * The committed engine, checked without cargo.
 *
 * The module is built on a runner (`.github/workflows/wasm.yml`) because this
 * repository is written on a phone with no Rust, and the artifact it produces is
 * committed so every host serves the same one. Two things can then go wrong,
 * and neither shows up in a build: the glue and the `.wasm` stop being a pair,
 * or the pair stops matching the crate it was built from.
 *
 * `--stamp` is what the workflow runs after a build: it records a hash of the
 * crate's sources beside the artifact. A plain run recomputes that hash, so a
 * crate change that was never rebuilt fails here rather than shipping the old
 * engine silently. Sizes are measured against a budget for the same reason the
 * route budgets exist: growth should be a decision.
 *
 * Usage:  node scripts/check-wasm.mjs            (validate)
 *         node scripts/check-wasm.mjs --stamp    (record what was built)
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CRATE = "crates/shy-wasm-tools";
const DIR = "public/wasm";
const GLUE = `${DIR}/shy_wasm_tools.js`;
const MODULE = `${DIR}/shy_wasm_tools_bg.wasm`;
const STAMP = `${DIR}/build.json`;
// 340 kB measured after `images_to_pdf`, plus 10% headroom: growth should be a
// decision, and a limit pulled out of the air is a limit nobody chose.
const BUDGET_KB = 375;

// The JS surface the worker calls. A glue file that lost one of these is a tool
// that silently falls back, which is exactly the kind of failure that looks
// like nothing.
const EXPORTS = [
  "abi_version", "diff_lines", "images_to_pdf", "palette", "pdf_looks_valid",
  "pdf_pages", "peaks", "pipeline", "srt_to_vtt", "trim_box", "trim_wav",
];

const WAsm_MAGIC = Buffer.from([0x00, 0x61, 0x73, 0x6d]);

function sourceHash() {
  const files = ["Cargo.toml"];
  for (const entry of readdirSync(join(CRATE, "src"))) {
    if (entry.endsWith(".rs")) files.push(`src/${entry}`);
  }
  files.sort();
  const hash = createHash("sha256");
  for (const file of files) {
    hash.update(file);
    hash.update("\0");
    hash.update(readFileSync(join(CRATE, file)));
  }
  return { hash: hash.digest("hex").slice(0, 16), files: files.length };
}

const { hash, files } = sourceHash();
const glue = existsSync(GLUE) ? readFileSync(GLUE, "utf8") : "";
const module = existsSync(MODULE) ? readFileSync(MODULE) : null;
let stamp = null;
try {
  stamp = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, "utf8")) : null;
} catch {
  // A stamp that cannot be read is reported below, not thrown past the summary.
  stamp = { invalid: true };
}

// `--fresh` is the WASM workflow's early exit: "does the stamp already match
// this crate", as an exit code, so a run can skip a rebuild of a module that
// already matches. Nothing else reads it this way.
if (process.argv.includes("--fresh")) {
  const fresh = Boolean(stamp && !stamp.invalid && stamp.sources === hash);
  console.log(
    fresh
      ? `wasm engine: the stamp already matches ${hash}`
      : `wasm engine: stale — the stamp is ${stamp?.sources || "missing"}, the crate is ${hash}`,
  );
  process.exit(fresh ? 0 : 1);
}
// The budget is measured, not decreed: the workflow stamps the size it built
// plus 10% headroom, and every later run holds the artifact to that number.
const budgetKb = stamp?.budgetKb || BUDGET_KB;

if (process.argv.includes("--stamp")) {
  if (!module || !glue) {
    console.error("No artifact to stamp: build the crate first.");
    process.exit(1);
  }
  const budget = Math.ceil((module.length * 1.1) / 1024);
  writeFileSync(
    STAMP,
    `${JSON.stringify({ sources: hash, files, bytes: module.length, budgetKb: budget, built: new Date().toISOString() }, null, 2)}\n`
  );
  console.log(`wasm engine: stamped ${hash} (${files} files, ${Math.round(module.length / 1024)} kB, budget ${budget} kB)`);
  process.exit(0);
}

const problems = [];

if (!glue && !module) {
  console.log("wasm engine: not built — the worker answers from public/tools/engines.js");
  process.exit(0);
}
if (!glue || !module) {
  problems.push("the glue and the .wasm must ship together, or neither");
}
if (module) {
  if (module.length < 8 || !module.subarray(0, 4).equals(WAsm_MAGIC)) {
    problems.push(`${MODULE} is not a WebAssembly binary`);
  }
  const kb = Math.round(module.length / 1024);
  if (kb > budgetKb) problems.push(`${MODULE} is ${kb} kB, over the ${budgetKb} kB budget`);
}
if (glue) {
  for (const name of EXPORTS) {
    if (!glue.includes(`export function ${name}`)) problems.push(`the glue does not export ${name}`);
  }
  // wasm-bindgen writes `export { initSync, __wbg_init as default }`, so the
  // initialiser is a default binding, not a default function declaration.
  if (!/__wbg_init as default/.test(glue)) problems.push("the glue has no default initialiser");
}

if (stamp?.invalid) {
  problems.push("public/wasm/build.json is not valid JSON");
} else if (stamp) {
  if (stamp.sources !== hash) {
    problems.push(
      `public/wasm was built from ${stamp.sources} and the crate is now ${hash} — run the WASM engine workflow`
    );
  }
  // The budget is derived, so it is checked: a hand-edited build.json that
  // disagrees with its own bytes is a limit nobody chose.
  if (stamp.budgetKb && stamp.bytes) {
    const computed = Math.ceil((stamp.bytes * 1.1) / 1024);
    if (stamp.budgetKb !== computed) {
      problems.push(`build.json's budgetKb (${stamp.budgetKb}) is not its bytes plus 10% (${computed})`);
    }
  }
} else {
  problems.push("public/wasm/build.json is missing — the workflow writes it beside the artifact");
}

if (problems.length) {
  console.error("The workbench's wasm engine is not shippable:");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log(
  `wasm engine ok: ${Math.round(module.length / 1024)} kB of ${budgetKb} kB, ` +
  `${EXPORTS.length} exports, built from ${hash}`
);
