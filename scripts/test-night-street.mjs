/* ---------------------------------------------------------------------------
   test-night-street — R-218 site wiring for the MIT night-street extraction.

   Invariants:
   1. The adapted module is pinned to the MIT source commit and licence sha.
   2. The Kanda lane keeps 49 draw calls at 390 and 1440; only triangles rise.
   3. The existing rain, drink and draw motion code stays intact and the new
      signage data carries no animation fields.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { NIGHT_STREET, nightStreetHaze, nightStreetSignage, nightStreetWet } from "../packages/avante-engine/src/night-street.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const scene = readFileSync(join(ROOT, "lib/penthouse/rain-scene.js"), "utf8");
const licences = JSON.parse(readFileSync(join(ROOT, "licenses.json"), "utf8"));

test("the adapted night-street module is pinned to the MIT commit and recorded in site licences", () => {
  assert.equal(NIGHT_STREET.licence, "MIT");
  assert.equal(NIGHT_STREET.commit, "15685fe5011d4645e27b68e68547912ae7f0f327");
  assert.equal(NIGHT_STREET.licenseSha256, "fe0317b05d6938c3804ab94a6e0145e28aae9ab92738cd5e883640c61840f42f");
  const entry = licences.entries.find((item) => item.id === "night-street");
  assert.ok(entry, "site licences carry the night-street entry");
  assert.equal(entry.licence, "MIT");
  assert.ok(entry.licenceUrl.includes(NIGHT_STREET.commit));
  assert.match(scene, /from "\.\.\/\.\.\/packages\/avante-engine\/src\/night-street\.js"/);
  assert.match(scene, /nightStreetSignage\(\)/);
  assert.match(scene, /nightStreetHaze\(\)/);
  assert.match(scene, /nightStreetWet\(\)/);
  assert.match(scene, /roadCatEyes\(0x4b414e44\)\.studs/);
  assert.match(scene, /afterlightCurbBoxes\(0x4b414e44\)\.boxes/);
  assert.match(scene, /afterlightCurbReflectors\(0x4b414e44\)\.reflectors/);
  assert.match(scene, /afterlightCurbBolts\(0x4b414e44\)\.bolts/);
  assert.match(scene, /afterlightCurbPavers\(0x4b414e44\)\.pavers/);
  assert.match(scene, /afterlightCurbSeams\(0x4b414e44\)\.seams/);
  assert.match(scene, /afterlightCurbEdgeCaps\(0x4b414e44\)\.caps/);
  assert.match(scene, /afterlightCurbUtilityLids\(0x4b414e45\)\.lids/);
  assert.match(scene, /afterlightCurbGaugePlates\(0x4b414e46\)\.plates/);
  assert.match(scene, /afterlightCurbValveCaps\(0x4b414e48\)\.caps/);
  assert.match(scene, /afterlightCurbLockLugs\(0x4b414e49\)\.lugs/);
  assert.match(scene, /afterlightCurbCollarCaps\(0x4b414e4a\)\.caps/);
  assert.match(scene, /afterlightCurbTiePlates\(0x4b414e4b\)\.plates/);
  assert.match(scene, /afterlightCurbAnchorShims\(0x4b414e4c\)\.shims/);
});

test("the Kanda lane keeps 49 draw calls at 390 and 1440 and adds only signage, road-stud and Afterlight triangles", () => {
  const run = spawnSync(process.execPath, ["scripts/measure-rain-lane.mjs"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const result = JSON.parse(run.stdout.trim().split("\n").at(-1));
  const at = (width) => result.results.find((row) => row.width === width);
  assert.equal(at(390).calls, 49);
  assert.equal(at(1440).calls, 49);
  assert.equal(at(390).sceneCalls, 48);
  assert.equal(at(1440).sceneCalls, 48);
  assert.equal(at(390).triangles, 49890);
  assert.equal(at(1440).triangles, 50310);
  assert.equal(at(390).triangles - 49026, 864);
  assert.equal(at(1440).triangles - 49446, 864);
});

test("motion stays as it was and the new signage has no animation fields", () => {
  assert.match(scene, /rain\[i\]=\(rain\[i\]\+6-delta\*5\.4\)%6;/);
  assert.match(scene, /const delta=room\.elapsed-last;last=room\.elapsed;/);
  assert.match(scene, /Math\.sin\(room\.elapsed\*1\.45\)/);
  for (const sign of nightStreetSignage()) {
    for (const key of ["speed", "duration", "phase", "animate", "frame"]) assert.equal(sign[key], undefined);
  }
  assert.ok(nightStreetWet().roughness < 0.65);
  assert.ok(Number.isInteger(nightStreetHaze().color));
});
