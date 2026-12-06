#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Copy Avante Engine into a directory shaped like its own repository.

   This is deliberately a copy and not a move: the site keeps running from
   `packages/avante-engine` while the standalone repo is assembled beside it.
   `--check` is the safe form (CI, or a visitor who wants to see the list), and
   `--force` is required to write into a directory that already has files in it,
   because "extract" should never mean "overwrite someone's checkout".

   Usage:
     node packages/avante-engine/scripts/export.mjs --check
     node packages/avante-engine/scripts/export.mjs --out ../avante-engine
   --------------------------------------------------------------------------- */

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..", "..", "..");
const argv = process.argv.slice(2);
const check = argv.includes("--check");
const force = argv.includes("--force");
const at = argv.indexOf("--out");
const out = resolve(root, at >= 0 ? argv[at + 1] || "" : "engine-export");

/** Source path in this repo → path in the extracted repo. */
const LAYOUT = [
  ["packages/avante-engine/src", "sdk/src"],
  ["packages/avante-engine/package.json", "sdk/package.json"],
  ["packages/avante-engine/README.md", "sdk/README.md"],
  ["packages/avante-engine/EXTRACTION.md", "EXTRACTION.md"],
  ["crates/avante-engine", "crate"],
  ["public/avante/avante_engine.wasm", "artifacts/avante_engine.wasm"],
  ["public/avante/pkg", "artifacts/pkg"],
  ["scripts/build-avante.sh", "scripts/build-avante.sh"],
  ["scripts/stamp-avante.mjs", "scripts/stamp-avante.mjs"],
  ["scripts/check-avante.mjs", "scripts/check-avante.mjs"],
  ["scripts/smoke-avante.mjs", "scripts/smoke-avante.mjs"],
];

const missing = LAYOUT.filter(([from]) => !existsSync(join(root, from)));
if (missing.length) {
  console.error("export-engine: missing source paths:");
  for (const [from] of missing) console.error(`  ${from}`);
  process.exit(1);
}

const target = out === root ? null : out;
if (!target) {
  console.error("export-engine: refusing to extract the engine into the repository it already lives in.");
  process.exit(1);
}

const busy = existsSync(target) && readdirSync(target).length > 0;
if (busy && !force && !check) {
  console.error(`export-engine: ${relative(process.cwd(), target)} is not empty — pass --force to write into it.`);
  process.exit(1);
}

console.log(`${check ? "would copy" : "copying"} Avante Engine → ${relative(process.cwd(), target) || "."}`);
for (const [from, to] of LAYOUT) {
  console.log(`  ${from}  →  ${to}`);
  if (check) continue;
  const destination = join(target, to);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(join(root, from), destination, { recursive: true });
}

if (!check) {
  writeFileSync(join(target, "README.md"), `# Avante Engine\n\nExtracted from shycodelix-site.\n\n- \`sdk/\` — the JavaScript runtime and facade (\`@shy/avante-engine\`).\n- \`crate/\` — the Rust core, built to WebAssembly (raw ABI + optional wasm-bindgen).\n- \`artifacts/\` — the committed \`.wasm\` builds and the wasm-bindgen glue.\n- \`scripts/\` — build, stamp, guard and smoke-test.\n\nRead \`EXTRACTION.md\` for the boundary, then \`cargo test\` in \`crate/\` and\n\`node scripts/smoke-avante.mjs\` from this root.\n`);
  writeFileSync(join(target, ".gitignore"), "target/\nnode_modules/\n");
  console.log("wrote README.md and .gitignore");
}

console.log(check ? "check only — nothing written" : "done");
