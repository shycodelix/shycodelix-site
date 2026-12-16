/**
 * The zero-downscale gate.
 *
 * The site's promise is that a graphical asset is never rendered below the
 * display it is on: no capped backing stores, no thumbnails pretending to be
 * artwork. Most of that is a habit, and a habit needs a gate — this fails the
 * build when a canvas is sized with `Math.min(…devicePixelRatio…, N)` again.
 *
 * One surface is exempt, and it says why in the allowlist below: a device tier
 * on a decorative canvas, not a frame budget. The 3D renderer used to be the
 * other one, with a 0.5 render scale the frame governor could reach; that
 * exemption is gone. The governor sheds shadow resolution, post effects and
 * draw distance now and the picture stays at the display's resolution, so the
 * file that carried the exception no longer needs one.
 *
 * Usage:  node scripts/check-fidelity.mjs   (or `npm run check:fidelity`)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["components", "lib", "app", "packages/avante-engine/src"];

const ALLOW = new Map([
  [
    "components/ReaderField.js",
    "the reader's ambient field: its cap is a device tier (fewer streaks on a phone), and the canvas is decoration behind text.",
  ],
]);

// Any Math.min(...) that reads devicePixelRatio is a resolution cap, whatever
// the second operand is called.
const CAP = /Math\.min\([^)]*devicePixelRatio[^)]*\)/g;

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (path.endsWith(".js") || path.endsWith(".mjs")) yield path;
  }
}

const failures = [];
let scanned = 0;
for (const root of ROOTS) {
  let files;
  try {
    files = [...walk(root)];
  } catch {
    continue;
  }
  for (const file of files) {
    scanned += 1;
    const source = readFileSync(file, "utf8");
    if (!source.includes("devicePixelRatio")) continue;
    const hits = [...source.matchAll(CAP)];
    if (!hits.length) continue;
    if (ALLOW.has(file)) continue;
    for (const hit of hits) {
      const line = source.slice(0, hit.index).split("\n").length;
      failures.push(`${file}:${line}  ${hit[0]}`);
    }
  }
}

if (failures.length) {
  console.error("check-fidelity: a graphical surface is capped below the display's resolution.");
  for (const failure of failures) console.error(`  ${failure}`);
  console.error("  size the canvas at window.devicePixelRatio, or add a measured reason to ALLOW.");
  process.exit(1);
}

console.log(
  `check-fidelity: ${scanned} source files, no unexcused resolution caps` +
    (ALLOW.size ? ` (${ALLOW.size} documented exemptions)` : "")
);
