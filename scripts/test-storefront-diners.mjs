#!/usr/bin/env node
/* Track A / R-194: warm occupied storefront vignette, seeded street dressing,
   absorbed CC0 street props and the unchanged lane collision/path guards. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { DINERS, DINER_MATERIALS, COUNTER_FOOTPRINT } from "../lib/penthouse/storefront-diners.js";
import { streetBollards, streetDressing, streetPlanters, BOLLARD_SLOTS, BOLLARD_CLEAR_X, PLANTER_SLOTS, PLANTER_LEAVES, PLANTER_CLEAR_X, MENU_BOARD_SLOTS, streetMenuBoards } from "../packages/avante-engine/src/street-dressing.js";
import { street } from "../packages/avante-engine/src/rain-block.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const scene = read("lib/penthouse/rain-scene.js");

test("R-194: two readable diners sit inside the solid Night Owl counter footprint", () => {
  assert.equal(DINERS.length, 2);
  assert.equal(new Set(DINERS.map((diner) => diner.id)).size, 2);
  for (const diner of DINERS) {
    assert.ok(diner.parts.length >= 10, `${diner.id} has a full torso, head, two arms and a cup`);
    const materials = new Set(diner.parts.map((part) => part.material));
    assert.ok(materials.size >= 3, `${diner.id} varies its materials`);
    for (const material of materials) assert.ok(DINER_MATERIALS.includes(material), `${diner.id} reuses lane materials only`);
    assert.ok(diner.parts.some((part) => part.material === "paper"), "a warm cup/scarf reads on the counter");
    for (const part of diner.parts) {
      assert.ok(part.x - part.w / 2 >= COUNTER_FOOTPRINT.minX - 0.01 && part.x + part.w / 2 <= COUNTER_FOOTPRINT.maxX + 0.01, `${diner.id} part x inside counter`);
      assert.ok(part.z - part.d / 2 >= COUNTER_FOOTPRINT.minZ - 0.01 && part.z + part.d / 2 <= COUNTER_FOOTPRINT.maxZ + 0.01, `${diner.id} part z inside counter`);
      assert.ok(part.y - part.h / 2 >= COUNTER_FOOTPRINT.top - 0.01, `${diner.id} part y above the counter top`);
      assert.ok(DINER_MATERIALS.includes(part.material));
    }
    assert.ok(diner.parts.some((part) => part.w <= 0.22 && part.h <= 0.22), "head scale reads as a person");
  }
});

test("R-194: vignette adds no draw batch, no asset request, no light and keeps the path clear", () => {
  // Every material the diners use is already one of the lane's batched materials.
  for (const name of ["rail", "walnut", "stone", "shutter", "paper"]) {
    assert.match(scene, new RegExp(`\\b${name}\\b`), `${name} is an existing lane material`);
  }
  const dinerBlock = scene.slice(scene.indexOf("for(const diner of DINERS)"), scene.indexOf("// Seeded curb dressing"));
  assert.doesNotMatch(dinerBlock, /fetch|new T\.(PointLight|DirectionalLight|Material)|\.glb|url:/, "no asset request, new material or light in the diner block");
  assert.equal((scene.match(/\blight\((?:0x|\.\.\.)/g) || []).length, 5, "the lane light count is unchanged");
  const counter = street.find((row) => row[0] === "counter");
  assert.deepEqual(counter, ["counter", 2.94, -0.8, 1.12, 3.4], "counter collision box unchanged");
  const vending = street.find((row) => row[0] === "vending");
  assert.equal(vending[3], 1.54, "vending machine box unchanged");
  assert.doesNotMatch(scene, /diners?\s*:\s*\{[^}]*solid/, "diners add no collision blocker");
});

test("R-194: street dressing is seeded byte-identical and a different seed differs", () => {
  assert.equal(JSON.stringify(streetDressing(24301)), JSON.stringify(streetDressing(24301)));
  assert.notEqual(JSON.stringify(streetDressing(24301)), JSON.stringify(streetDressing(24302)));
  assert.match(scene, /streetDressing\(0x4b414e44\)/);
  const a = streetDressing(0x4b414e44);
  for (const prop of a.props) assert.ok(Math.abs(prop.x) >= 2.72, "dressing stays off the walk line");
});

test("R-198: seeded planters are deterministic, off the walk line and batch into existing materials", () => {
  const a = streetPlanters(0x4b414e44);
  assert.equal(a.planters.length, PLANTER_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(streetPlanters(0x4b414e44)));
  assert.notEqual(JSON.stringify(a), JSON.stringify(streetPlanters(0x4b414e45)));
  for (const planter of a.planters) {
    assert.equal(planter.kind, "planter");
    assert.equal(planter.material, "stone");
    assert.equal(planter.leafMaterial, "shutter");
    assert.equal(planter.leaves.length, PLANTER_LEAVES);
    assert.ok(Math.abs(planter.x) >= PLANTER_CLEAR_X, "planter stays off the walk line");
    assert.ok(planter.z >= -7.4 && planter.z <= 7.4, "planter stays inside the lane");
    for (const leaf of planter.leaves) assert.ok(Math.abs(leaf.x) >= PLANTER_CLEAR_X - 0.1);
  }
  assert.match(scene, /streetPlanters\(0x4b414e44\)/);
  assert.match(scene, /R-198: seeded planters/);
  assert.doesNotMatch(scene.slice(scene.indexOf("R-198: seeded planters"), scene.indexOf("block(walnut,2.94")), /fetch|\.glb|url:|new T\.|light\(/, "no asset, material or light in the planter block");
});

test("R-200: seeded bollards are deterministic, off the walk line and batched into existing materials", () => {
  const a = streetBollards(0x4b414e44);
  assert.equal(a.bollards.length, BOLLARD_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(streetBollards(0x4b414e44)));
  assert.notEqual(JSON.stringify(a), JSON.stringify(streetBollards(0x4b414e45)));
  for (const bollard of a.bollards) {
    assert.equal(bollard.kind, "bollard");
    assert.equal(bollard.material, "rail");
    assert.equal(bollard.baseMaterial, "stone");
    assert.ok(Math.abs(bollard.x) >= BOLLARD_CLEAR_X, "bollard stays off the walk line");
    assert.ok(bollard.z >= -7.2 && bollard.z <= 7.2, "bollard stays inside the lane");
  }
  assert.match(scene, /streetBollards\(0x4b414e44\)/);
  assert.match(scene, /R-200: seeded curb bollards/);
  assert.doesNotMatch(scene.slice(scene.indexOf("R-200: seeded curb bollards"), scene.indexOf("block(walnut,2.94")), /fetch|\.glb|url:|new T\.|light\(/, "no asset, material or light in the bollard block");
});

test("absent counter greeting/vending dialogue lines are wired without brands", () => {
  const rain = read("packages/avante-engine/src/rain-block.js");
  assert.match(rain, /export const counterLines/);
  assert.match(rain, /export const vendingLines/);
  assert.match(rain, /s\.line = counterLines/);
  assert.match(read("components/penthouse/RainWalk.js"), /s\.line/);
  assert.doesNotMatch(rain, /coca|pepsi|starbucks|nike|samsung|sony/i);
});

test("R-194/R-212/R-213/R-217/R-218: lane keeps only bench plus four batched props and drops to 48 calls", () => {
  assert.doesNotMatch(scene, /STREET_PROPS|hydrant|mailbox|propTickets/, "no extra hydrant/mailbox prop asset in the lane");
  const fetches = scene.match(/fetch\(/g) || [];
  assert.equal(fetches.length, 2, "bench loader fetch plus the R-212 kit prop loader fetch site (3 URLs: bench and two kit props)");
  const run = spawnSync(process.execPath, ["scripts/measure-rain-lane.mjs"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const { results } = JSON.parse(run.stdout);
  for (const row of results) {
    // R-477: one shared shop sign sheet, one lantern a bar and bare bulbs: 49 calls and 49,890 triangles before.
    assert.equal(row.calls, 48, `${row.width}: R-213 merge cuts 107 calls to 48 (kit props add 0 calls)`);
    assert.ok(row.triangles <= (row.width === 390 ? 43674 : 44094), `${row.width}: baseline plus 420 kit + 276 street-life + 108 night-street + 96 road-stud + 96 Afterlight glint + 72 awning bead + 48 awning clip + 48 Afterlight curb drain + 48 Afterlight curb box + 48 Afterlight curb reflector + 48 Afterlight curb bolt + 48 Afterlight curb paver + 48 Afterlight curb edge cap + 48 Afterlight curb utility lid + 24 Afterlight curb gauge plate + 24 Afterlight curb drain clip + 24 Afterlight curb valve cap + 24 Afterlight curb lock lug + 24 Afterlight curb collar cap + 24 Afterlight curb anchor shim triangles stays within the R-212+R-217+R-218+R-238+R-244+R-248+R-253+R-259+R-265+R-274+R-282+R-290+R-300+R-309+R-317+R-325+R-343+R-352+R-360+R-368 budget`);
    assert.ok(row.triangles >= 43674, `${row.width}: R-212 kit, R-217 street-life, R-218 night-street, R-238 road-stud, R-244 Afterlight glint, R-248 Afterlight awning bead and R-253 Afterlight awning clip and R-259 Afterlight curb drain and R-265 Afterlight curb box and R-274 Afterlight curb reflector and R-282 Afterlight curb bolt and R-290 Afterlight curb paver and R-300 Afterlight curb seam and R-309 Afterlight curb edge cap + R-317 Afterlight curb utility lid + R-325 Afterlight curb gauge plate + R-334 Afterlight curb drain clip and R-343 Afterlight curb valve cap and R-352 Afterlight curb lock lug and R-360 Afterlight curb collar cap and R-368 Afterlight curb tie plate and R-376 Afterlight curb anchor shim geometry are counted in the lane triangles`);
  }
});

test("R-204: seeded menu boards are deterministic, off the walk line and batched into existing materials", () => {
  const a = streetMenuBoards(0x4b414e44);
  assert.equal(a.boards.length, MENU_BOARD_SLOTS);
  assert.equal(JSON.stringify(a), JSON.stringify(streetMenuBoards(0x4b414e44)));
  assert.notEqual(JSON.stringify(a), JSON.stringify(streetMenuBoards(0x4b414e45)));
  for (const board of a.boards) {
    assert.equal(board.kind, "menu-board");
    assert.equal(board.material, "walnut");
    assert.equal(board.frameMaterial, "rail");
    assert.ok(Math.abs(board.x) >= 2.76, "menu board stays off the walk line");
    assert.ok(board.z >= -7.2 && board.z <= 7.2, "menu board stays inside the lane");
    assert.ok(board.boardHeight > 0 && board.baseHeight > 0);
  }
  assert.match(scene, /streetMenuBoards\(0x4b414e44\)/);
  assert.match(scene, /R-204: seeded curb menu boards/);
  assert.doesNotMatch(scene.slice(scene.indexOf("R-204: seeded curb menu boards"), scene.indexOf("block(walnut,2.94")), /fetch|\.glb|url:|new T\.|light\(/, "no asset, material or light in the menu-board block");
});
