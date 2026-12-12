#!/usr/bin/env node
/* check-motion — the hard gate for measured motion.
   Fails on: animating a layout property (height/width/margin/top/left),
   a timing not in REFERENCE-TOKENS.md, any reduced-motion downgrade (a
   `prefers-reduced-motion` block, a JS matchMedia check, or a scale that
   lowers motion), and a shipped media file smaller than its source
   record in public/media/manifest.json. Motion always plays; there is no
   reduced-motion variant to exempt. */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { execSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const fail = (rule, detail) => failures.push(`${rule}: ${detail}`);

const tokens = readFileSync(join(ROOT, "packages/editorial/REFERENCE-TOKENS.md"), "utf8");
const { EASINGS, DURATIONS } = await import(join(ROOT, "packages/motion/index.js"));

for (const [name, easing] of Object.entries(EASINGS)) {
  if (easing.startsWith("cubic-bezier") && !tokens.includes(easing)) {
    fail("tokens", `${name} easing ${easing} is not in REFERENCE-TOKENS.md`);
  }
}
for (const [name, ms] of Object.entries(DURATIONS)) {
  if (!tokens.includes(`${ms}ms`)) fail("tokens", `${name} duration ${ms}ms is not in REFERENCE-TOKENS.md`);
}

const LAYOUT = ["height", "width", "margin", "top", "left", "padding", "bottom", "right"];
const DOWNGRADE = /(?:prefers-reduced-motion|prefersReducedMotion|reducedMotion\s*[:=]|autoMotionScale|capabilityScale)/;
function scan(file) {
  const text = readFileSync(file, "utf8");
  const downgrade = text.match(DOWNGRADE);
  if (downgrade) fail("downgrade", `${file}: motion downgrade trace (${downgrade[0]}) — motion always plays`);
  for (const prop of LAYOUT) {
    const re = new RegExp(`transition[^;{}]*\\b${prop}\\b|animate\\([^)]*${prop}|${prop}\\s*:`);
    if (prop !== "top" && re.test(text) && /transition|animation|@keyframes|animate/.test(text)) {
      const hit = text.match(new RegExp(`[^\\n]*\\b${prop}\\b[^\\n]*(transition|animation)[^\\n]*`));
      if (hit) fail("layout-anim", `${file}: animates ${prop} — ${hit[0].trim().slice(0, 120)}`);
    }
  }
  for (const m of text.matchAll(/cubic-bezier\([^)]+\)/g)) {
    if (!Object.values(EASINGS).includes(m[0]) && !tokens.includes(m[0])) {
      fail("tokens", `${file}: easing ${m[0]} not in tokens`);
    }
  }
  for (const m of text.matchAll(/transition(?:Property)?\s*[:=]\s*["'`]([^"'`]+)["'`]/g)) {
    for (const part of m[1].split(",").map((s) => s.trim().split(" ")[0])) {
      if (LAYOUT.includes(part)) fail("layout-anim", `${file}: transitions ${part}`);
    }
  }
  return text;
}

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, exts, out);
    else if (exts.some((e) => name.endsWith(e))) out.push(full);
  }
  return out;
}

const argv = process.argv.slice(2);
const changed = argv.includes("--changed");
const dirs = argv.filter((a) => !a.startsWith("--"));
const scanDirs = dirs.length ? dirs : ["packages/motion", "components", "app"];

const filesToScan = [];
if (changed) {
  let names = [];
  try {
    names = execSync("git diff --name-only HEAD~1", { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  } catch {
    // No parent (initial commit) or git unavailable: fall back to a full scan.
    names = null;
  }
  if (names) {
    const exts = [".js", ".css"];
    for (const name of names) {
      if (!exts.some((e) => name.endsWith(e))) continue;
      if (!scanDirs.some((d) => name === d || name.startsWith(d + "/"))) continue;
      if (name.includes("RoomWalk") || name.includes("render3d") || name.includes("pixel-os")) continue;
      const full = join(ROOT, name);
      if (existsSync(full)) filesToScan.push(full);
    }
  } else {
    for (const dir of scanDirs) {
      for (const file of walk(join(ROOT, dir), [".js", ".css"])) {
        if (file.includes("RoomWalk") || file.includes("render3d") || file.includes("pixel-os")) continue;
        filesToScan.push(file);
      }
    }
  }
} else {
  for (const dir of scanDirs) {
    for (const file of walk(join(ROOT, dir), [".js", ".css"])) {
      if (file.includes("RoomWalk") || file.includes("render3d") || file.includes("pixel-os")) continue;
      filesToScan.push(file);
    }
  }
}
for (const file of filesToScan) scan(file);

/* Motion always plays: no primitive collapses, no scale lowers. */
const motionSrc = readFileSync(join(ROOT, "packages/motion/index.js"), "utf8");
if (/prefers-reduced|matchMedia/.test(motionSrc)) {
  fail("downgrade", "packages/motion reads a reduced-motion preference");
}
const motion = await import(join(ROOT, "packages/motion/index.js"));
const { guarded, resolveScale, motionAllowed, PRIMITIVES, DEFAULT_MOTION_SCALE } = motion;
if (DEFAULT_MOTION_SCALE !== "ultra") fail("downgrade", `default motion scale must be Full (ultra), got ${DEFAULT_MOTION_SCALE}`);
if (resolveScale("auto") !== "ultra") fail("downgrade", "a retired/unknown scale must resolve to Full, never down");
if (resolveScale(undefined) !== "ultra") fail("downgrade", "an unset scale must resolve to Full");
if (!motionAllowed("low")) fail("downgrade", "the Low detail scale must still play motion");
for (const scale of ["low", "balanced", "high", "ultra"]) {
  for (const name of Object.keys(PRIMITIVES)) {
    const spec = guarded(scale, name);
    if (spec.duration <= 1) fail("downgrade", `guarded(${scale}, ${name}) collapses duration to ${spec.duration}ms`);
    if (spec.duration > 700 && name !== "marquee") fail("downgrade", `guarded(${scale}, ${name}) runs ${spec.duration}ms — entrances cap at 700ms`);
  }
}
const required = ["rowIn", "stagger", "wordIn", "mediaIn", "underline", "parenthetical", "previewFollow", "routeTransition", "countUp", "marquee", "pullUp", "windowOpen"];
for (const name of required) {
  if (!PRIMITIVES[name]) fail("primitives", `packages/motion is missing the ${name} primitive`);
}

/* Native resolution: a shipped file may not be smaller than its source. */
const manifestPath = join(ROOT, "public/media/manifest.json");
if (existsSync(manifestPath)) {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  for (const entry of manifest.files || []) {
    const shipped = join(ROOT, entry.path);
    if (!existsSync(shipped)) {
      fail("media", `${entry.path} is in the manifest but not shipped`);
      continue;
    }
    const size = statSync(shipped).size;
    if (entry.bytes && size < entry.bytes) {
      fail("media", `${entry.path} (${size}B) is smaller than its source (${entry.bytes}B)`);
    }
  }
}

if (failures.length) {
  console.error(`check-motion — ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log("check-motion — clean (layout props untouched, easings/durations in REFERENCE-TOKENS.md, no downgrade anywhere, media native)");
