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

/* The district's draw cost is a craft property, not an optimisation note: a
   crowd that quietly falls back to one mesh per person is the difference
   between a street and a slideshow. This gate reads the two files that own the
   living layer and refuses a regression to per-entity meshes. */
const LIVING = [
  { path: "components/openworld/district3d.js", need: ["function crowd(", "function trafficField(", "function streetProps(", "InstancedMesh"] },
  { path: "components/openworld/render3d.js", need: ["rebuildLife", "kit.crowd(", "kit.trafficField(", "kit.streetProps("] },
];
const instancingProblems = [];
for (const entry of LIVING) {
  let source = "";
  try {
    source = readFileSync(entry.path, "utf8");
  } catch {
    instancingProblems.push(`${entry.path}: missing`);
    continue;
  }
  for (const needle of entry.need) {
    if (!source.includes(needle)) instancingProblems.push(`${entry.path}: missing ${needle}`);
  }
}
// The crowd and traffic builders must not construct one mesh per entity.
const districtSource = (() => {
  try {
    return readFileSync("components/openworld/district3d.js", "utf8");
  } catch {
    return "";
  }
})();
let crowdWriteMode = "unknown";
// The crowd clones a rig per walker now, so the builder that has to stay
// instanced is `crowdFallback` — the silhouette drawn only when no character
// loaded. The budget rule follows the code that actually draws instances.
for (const builder of ["function crowdFallback(", "function trafficField("]) {
  const start = districtSource.indexOf(builder);
  const end = districtSource.indexOf("\n  }", start);
  const body = start >= 0 && end > start ? districtSource.slice(start, end) : "";
  if (body && !body.includes("InstancedMesh")) instancingProblems.push(`${builder} is not instanced`);
  // The per-frame draw composes straight into the instance matrix arrays: a
  // walker or a car that goes back through a Matrix4 per part is the slow path
  // this gate exists to refuse.
  if (body && !body.includes("instanceMatrix.array")) instancingProblems.push(`${builder} does not write its instance buffers directly`);
  if (body && body.includes("setMatrixAt(")) instancingProblems.push(`${builder} still copies through setMatrixAt per part`);
  if (builder === "function crowdFallback(") crowdWriteMode = body.includes("instanceMatrix.array") ? "instance buffers" : "setMatrixAt";
  // And the rigged crowd must actually be rigged: a clone per walker, driven by a
// mixer. "Neither instanced nor rigged" is one person per mesh per frame.
const crowdStart = districtSource.indexOf("function crowd(");
const crowdBody = crowdStart >= 0
  ? districtSource.slice(crowdStart, districtSource.indexOf("function crowdFallback(", crowdStart))
  : "";
if (crowdBody && !crowdBody.includes("AnimationMixer")) {
  instancingProblems.push("crowd() is neither instanced nor rigged — every walker would be its own mesh with no mixer");
}

// A builder that draws an instance must have a cap, or a district can grow
  // itself into the frame budget one plausible-looking function at a time.
  if (body && !/\{\s*cap\s*=/.test(body.slice(0, body.indexOf(")")))) {
    instancingProblems.push(`${builder} has no cap in its signature`);
  }
}
// Every instanced construction in the district has to belong to a builder this
// gate knows about. A new one is a budget decision, not an implementation detail.
// `crowdFallback` is the old instanced silhouette, kept only for the case where
// no rigged character loaded. It draws what `crowd` used to draw, under the same
// cap, so it inherits that builder's budget rather than asking for a new one.
const DECLARED_INSTANCED = new Set(["skyline", "crowd", "crowdFallback", "trafficField", "instanceTown", "instance"]);
const instancedBuilders = new Set();
for (const match of districtSource.matchAll(/new THREE\.InstancedMesh/g)) {
  const head = districtSource.slice(0, match.index);
  const functions = [...head.matchAll(/function\s+(\w+)\s*\(/g)];
  instancedBuilders.add(functions.length ? functions[functions.length - 1][1] : "(module)");
}
for (const name of instancedBuilders) {
  if (!DECLARED_INSTANCED.has(name)) instancingProblems.push(`a new instanced builder (${name}) has no declared budget or craft check`);
}
// The detail bands have to come from the engine's budgets, not from numbers
// tuned in the view: a renderer that hides its own limbs at its own distance is
// a renderer that disagrees with the population that spawned them.
if (districtSource && !districtSource.includes("LOD_DETAIL")) {
  instancingProblems.push("components/openworld/district3d.js: crowd detail bands are not driven by LOD_DETAIL");
}

// Every ring must be at most as expensive as the one inside it. A budget that
// grows outward is a budget that draws the far ring harder than the hero ring.
const budgets = LOD_BUDGET;
for (const part of ["npcs", "vehicles", "props"]) {
  const counts = ["hero", "near", "far"].map((ring) => budgets[ring]?.[part]);
  if (counts.some((count) => !Number.isFinite(count))) {
    instancingProblems.push(`LOD_BUDGET.${part}: a ring has no count`);
    continue;
  }
  for (let index = 1; index < counts.length; index += 1) {
    if (counts[index] > counts[index - 1]) {
      instancingProblems.push(`LOD_BUDGET.${part}: ${["hero", "near", "far"][index]} draws more than ${["hero", "near", "far"][index - 1]}`);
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
if (instancingProblems.length) {
  for (const problem of instancingProblems) console.error(`  ${problem}`);
  console.error("check-craft: the living district lost its instancing; see above.");
  process.exit(1);
}
console.log(
  `check-craft: ${summary}; no floor violations; the living district is instanced (crowd writes ${crowdWriteMode}) `
  + `and its budgets taper outward.`,
);
