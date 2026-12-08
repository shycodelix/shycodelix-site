/**
 * The anti-slop gate.
 *
 * Runs the engine's craft rules over the site's own source. A floor finding
 * fails the build (placeholder copy, gradient headlines, the default violet
 * accent); reflex and finish findings are printed with a count, because a rule
 * that blocks on taste is a rule people switch off.
 *
 * Usage:  node scripts/check-craft.mjs   (or `npm run check:craft`)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { craftReport } from "../packages/avante-engine/src/craft.js";

const ROOTS = ["app", "components", "lib", "packages/avante-engine/src"];
// Generated stylesheets are token output, not authored copy.
const SKIP = new Set([
  "app/rune-tokens.css",
  "app/ui-motion.css",
  // The rule list necessarily contains the strings it looks for.
  "packages/avante-engine/src/craft.js",
]);

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (/\.(js|mjs|css)$/.test(path) && !SKIP.has(path)) yield path;
  }
}

const sources = [];
for (const root of ROOTS) {
  let files;
  try {
    files = [...walk(root)];
  } catch {
    continue;
  }
  for (const path of files) sources.push({ path, source: readFileSync(path, "utf8") });
}

const report = craftReport(sources);
for (const finding of report.findings) {
  const line = `${finding.path}:${finding.line}  ${finding.rule}  ${finding.evidence}`;
  if (finding.tier === "floor") console.error(`  ${line}`);
}
const summary = `${sources.length} files · floor ${report.floor} · reflex ${report.reflex} · finish ${report.finish}`;

if (!report.pass) {
  console.error(`check-craft: ${summary} — a floor rule is violated; see above.`);
  process.exit(1);
}
console.log(`check-craft: ${summary}; no floor violations.`);
