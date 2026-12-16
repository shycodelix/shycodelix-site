/**
 * The anti-slop gate.
 *
 * Runs the engine's craft rules over the site's own source. A floor finding
 * fails the build (placeholder copy, gradient headlines, the default violet
 * accent); reflex and finish findings are printed with a count, because a rule
 * that blocks on taste is a rule people switch off.
 *
 * The old open world that owned the instancing check is gone; its budgets are
 * still checked here, because a population that grows outward is still wrong
 * even when the street it drew is not on the site anymore.
 *
 * Usage:  node scripts/check-craft.mjs   (or `npm run check:craft`)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { craftReport } from "../packages/avante-engine/src/craft.js";
import { LOD_BUDGET } from "../packages/avante-engine/src/population.js";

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

const problems = [];
const budgets = LOD_BUDGET || {};
for (const part of ["npcs", "vehicles", "props"]) {
  const counts = ["hero", "near", "far"].map((ring) => budgets[ring]?.[part]);
  if (counts.some((count) => !Number.isFinite(count))) {
    problems.push(`LOD_BUDGET.${part}: a ring has no count`);
    continue;
  }
  for (let index = 1; index < counts.length; index += 1) {
    if (counts[index] > counts[index - 1]) {
      problems.push(`LOD_BUDGET.${part}: ${["hero", "near", "far"][index]} draws more than ${["hero", "near", "far"][index - 1]}`);
    }
  }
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
if (problems.length) {
  for (const problem of problems) console.error(`  ${problem}`);
  console.error("check-craft: the population budget grows outward; see above.");
  process.exit(1);
}
console.log(`check-craft: ${summary}; no floor violations; the population budget still tapers outward.`);
