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

test("R-012 saved shots are full page, DPR 2, four-cornered and error-free", () => {
  const names = ["home-1440", "home-390", "os-1440", "os-390", "room-1440", "room-390", "room-phone-390"];
  const ids = ["home", "work", "about", "play"];
  for (const name of names) {
    const png = readFileSync(`qa/captures/${name}.png`);
    const j = JSON.parse(readFileSync(`qa/captures/${name}.json`, "utf8"));
    assert.equal(j.ok, true, name);
    assert.equal(j.fullPage, true, name);
    assert.equal(j.dpr, 2, name);
    assert.equal(j.stats.dpr, 2, name);
    assert.deepEqual(j.errors, [], name);
    const pngW = png.readUInt32BE(16), pngH = png.readUInt32BE(20);
    assert.equal(pngW, j.stats.viewport.width * 2, `${name} width`);
    assert.equal(pngH, j.stats.document.scrollHeight * 2, `${name} height`);
    assert.deepEqual(j.stats.corners.map((c) => c.id), ids, name);
    for (const c of j.stats.corners) assert.equal(c.visible, true, `${name} corner ${c.id}`);
    if (name.startsWith("room")) {
      assert.equal(j.stats.sandboxReady, true, name);
      assert.equal(j.stats.world.node, "kanda-street", name);
      assert.equal(j.stats.canvas2d.nonBlankRatio, 1, name);
      assert.ok(j.stats.canvas2d.colours >= 4, name);
    }
    if (name.includes("phone")) assert.equal(j.stats.phone.open, true, name);
  }
  const readme = readFileSync("qa/r012/README.md", "utf8");
  assert.match(readme, /\/pro/);
  assert.match(readme, /not a performance read/);
});
