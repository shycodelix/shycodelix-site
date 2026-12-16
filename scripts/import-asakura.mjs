#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   import-asakura — recompile a folder of car specification sheets into the
   engine's roster.

   Usage:
     node scripts/import-asakura.mjs <folder> [--out data/asakura6.json]

   The folder is expected to hold `*_Specification.lua` sheets (an extracted
   arcade dump keeps them under `data/car/specification`). Only the numeric and
   naming fields are read; models, textures, audio and code are never touched,
   copied or written. The output is derived numbers — this engine's own handling
   curves seeded by the sheets — so the repository carries data, not assets.

   Exits 1 when the folder holds no sheets, because a silent empty import is
   how a roster goes missing.
   --------------------------------------------------------------------------- */

import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { rosterFromSpecifications, rosterSummary } from "../packages/avante-engine/src/asakura.js";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string", default: "data/asakura6.json" } },
});

const root = positionals[0];
if (!root) {
  console.error("usage: node scripts/import-asakura.mjs <spec-folder> [--out data/asakura6.json]");
  process.exit(2);
}

/** Every `*_Specification.lua` under a folder, sorted so the import is stable. */
async function findSheets(dir, found = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await findSheets(full, found);
    else if (/_Specification\.lua$/i.test(entry.name)) found.push(full);
  }
  return found;
}

const files = await findSheets(path.resolve(root));
if (!files.length) {
  console.error(`no *_Specification.lua under ${root}`);
  process.exit(1);
}

const sheets = [];
for (const file of files) {
  sheets.push({ file: path.basename(file), text: await readFile(file, "utf8") });
}

const { roster, errors } = rosterFromSpecifications(sheets);
const summary = rosterSummary(roster);

const outPath = path.resolve(values.out);
await mkdir(path.dirname(outPath), { recursive: true });
await writeFile(
  outPath,
  `${JSON.stringify({
    source: "specification-sheets",
    note: "Derived handling numbers only. No models, textures, audio or code from the source are stored or redistributed.",
    reference: "280 hp RWD turbo is the anchor: top 83, accel 9.4 (see packages/avante-engine/src/asakura.js).",
    summary,
    cars: roster,
  }, null, 2)}\n`,
);

console.log(`import: ${roster.length} cars from ${files.length} sheets -> ${path.relative(process.cwd(), outPath)}`);
console.log(`import: drivetrains ${JSON.stringify(summary.byDrive)}, ${summary.turbo} turbo / ${summary.na} NA`);
if (errors.length) {
  console.warn(`import: ${errors.length} sheet(s) skipped`);
  for (const error of errors.slice(0, 10)) console.warn(`  ${error.file || "(unknown)"}: ${error.error}`);
}
