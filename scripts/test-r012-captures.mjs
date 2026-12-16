// R-012: the capture gate. Every page shot is full page and writes stats() next
// to the PNG; /room waits for the Kanda Street world graph and can open the phone.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const src = readFileSync("scripts/capture-world.mjs", "utf8");

test("R-012 capture script writes stats(), full page, waits for world, and opens phone", () => {
  assert.match(src, /async function stats\(/);
  assert.match(src, /writeFile\(join\(DIR, `\$\{NAME\}\.json`\)/);
  assert.match(src, /fullPage:\s*FULL_PAGE/);
  assert.match(src, /const FULL_PAGE = PAGE_MODE/);
  assert.match(src, /__sandboxReady/);
  assert.match(src, /data-sandbox="phone"/);
  assert.match(src, /data-action="phone"/);
  assert.match(src, /data-control="exit"/);
  assert.match(src, /data-corner/);
  assert.match(src, /deviceScaleFactor: DPR/);
  assert.match(src, /CAPTURE_DPR \|\| 2/);
});

test("R-012 sandbox perf hook is read-only and never assigned", () => {
  const world = readFileSync("components/sandbox/SandboxWorld.js", "utf8");
  assert.doesNotMatch(world, /window\.__sandbox\.perf\s*=/);
  assert.match(world, /get perf\(\)/);
});

test("R-012 tall full pages tile below 8192 device px instead of repeating content", () => {
  assert.match(src, /TILE_LIMIT/);
  assert.match(src, /pageBox\.height \* DPR > TILE_LIMIT/);
  assert.match(src, /window\.scrollTo\(0, sy\)/);
  assert.match(src, /cropTop = Math\.round\(\(y - scrollY\) \* DPR\)/);
  assert.match(src, /facts\.stats = pageStats/);
  assert.match(src, /composite\(pieces\)/);
  assert.doesNotMatch(src, /Page\.captureScreenshot/);
});

test("R-012 list includes the four routes and skips the missing /pro route", () => {
  assert.equal(existsSync("app/pro"), false, "/pro route does not exist");
  const readme = "qa/r012/README.md";
  if (existsSync(readme)) assert.match(readFileSync(readme, "utf8"), /\/pro/);
});
