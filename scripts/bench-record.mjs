/**
 * The bench's numbers, put where a reader looks.
 *
 * `scripts/bench-wasm.mjs` prints one fixture's medians and a ratio; this reads
 * that output and keeps the latest measurement in `docs/engine.md` between two
 * markers, so a week's run replaces the last one instead of appending forever.
 * It fails when the output does not hold the four numbers or the markers are
 * gone: a record that silently writes nothing is the same as no record.
 *
 * Usage:  node scripts/bench-record.mjs bench.txt
 *   (GITHUB_SHA, when set, is named as the commit the numbers were taken on.)
 */
import { readFileSync, writeFileSync } from "node:fs";

const START = "<!-- bench:start -->";
const END = "<!-- bench:end -->";
const DOC = "docs/engine.md";

const file = process.argv[2];
if (!file) {
  console.error("usage: node scripts/bench-record.mjs <bench output file>");
  process.exit(1);
}

const text = readFileSync(file, "utf8");
const fixture = /pipeline (\d+)×(\d+), block (\d+), blind (\d+)/.exec(text);
const js = /JavaScript \(this thread\): ([\d.]+)ms/.exec(text);
const rust = /committed module \(Rust\):\s+([\d.]+)ms/.exec(text);
const ratio = /ratio: ([\d.]+)× as fast in the module/.exec(text);
if (!fixture || !js || !rust || !ratio) {
  console.error("The bench output did not hold the four numbers the record keeps.");
  process.exit(1);
}

const doc = readFileSync(DOC, "utf8");
const at = doc.indexOf(START);
const to = doc.indexOf(END);
if (at === -1 || to === -1 || to < at) {
  console.error(`${DOC} is missing the ${START} … ${END} markers.`);
  process.exit(1);
}

const record = [
  START,
  `Recorded ${new Date().toISOString().slice(0, 10)} by the \`Engine benchmark\` job`,
  `on commit \`${process.env.GITHUB_SHA || "the working tree"}\`:`,
  "",
  "| Fixture | JavaScript | Module (Rust) | Ratio |",
  "| --- | --- | --- | --- |",
  `| ${fixture[1]}×${fixture[2]}, block ${fixture[3]}, blind ${fixture[4]}, dither 2 | ${js[1]}ms | ${rust[1]}ms | ${ratio[1]}× |`,
  "",
  "Median of the job's rounds, on the runner the job chose — so the ratio is",
  "what the same machine thought of both roads, not two machines compared.",
  "",
].join("\n");

writeFileSync(DOC, doc.slice(0, at) + record + doc.slice(to));
console.log(`${DOC} now records the bench.`);
