/* ---------------------------------------------------------------------------
   test-world-save — Phase 2 subsystem 6: the whole-world save.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { CELLS, initWorld, enter, streamAround } from "../lib/world/cells.js";
import { createWorld, spawn, set, query, get } from "../lib/world/ecs.js";
import { createClock, advance } from "../lib/world/clock.js";
import { createController, controllerStep } from "../lib/world/controller.js";
import { saveWorld, loadWorld, liveFor, SAVE_VERSION } from "../lib/world/save.js";

function buildWorld() {
  // walk room → corridor
  const cells = enter(initWorld(CELLS), "corridor", CELLS).state;
  // a few entities
  const ecs = createWorld();
  const a = spawn(ecs);
  const b = spawn(ecs);
  set(ecs, a, "pos", { x: 1, y: 0, z: 2 });
  set(ecs, a, "tag", "npc");
  set(ecs, b, "pos", { x: -1, y: 0, z: 0 });
  // clock advanced a bit
  const clock = advance(createClock({ start: 600, speed: 2 }), 42);
  // controller stepped once
  const controller = controllerStep(createController({ x: 0, z: 0 }), { move: { x: 1, z: 0 }, run: true }, 1 / 60, {});
  return { cells, ecs, clock, controller, elapsedDays: 3, seed: 7 };
}

test("INV1 — the whole world round-trips (live recomputed)", () => {
  const w = buildWorld();
  const back = loadWorld(saveWorld(w));
  assert.equal(back.cells.active, w.cells.active, "same cell");
  assert.deepEqual(back.cells.visited, w.cells.visited, "same trail");
  assert.deepEqual(back.cells.live, w.cells.live, "live recomputed, equal");
  assert.deepEqual(back.clock, { minutes: w.clock.minutes, speed: w.clock.speed }, "same clock");
  assert.deepEqual(back.controller, w.controller, "same character");
  assert.equal(back.elapsedDays, 3);
  assert.equal(back.seed, 7);
});

test("INV2 — the ECS store round-trips: entities, components, numeric ids", () => {
  const w = buildWorld();
  const back = loadWorld(saveWorld(w));
  // same entities carry pos
  assert.deepEqual(back.ecs.alive, w.ecs.alive, "same alive set");
  assert.deepEqual(query(back.ecs, "pos"), query(w.ecs, "pos"), "same pos holders, same order");
  const [id] = query(back.ecs, "pos");
  assert.equal(typeof id, "number", "ids come back as numbers, not JSON strings");
  assert.deepEqual(get(back.ecs, id, "pos"), get(w.ecs, id, "pos"), "component data survives");
  // whole store deep-equals (Map + Set compared structurally)
  assert.deepEqual(back.ecs, w.ecs);
});

test("INV2b — a random store round-trips", () => {
  fc.assert(
    fc.property(fc.array(fc.record({ p: fc.boolean(), v: fc.integer({ min: -9, max: 9 }) }), { minLength: 0, maxLength: 30 }), (rows) => {
      const ecs = createWorld();
      for (const row of rows) {
        const e = spawn(ecs);
        if (row.p) set(ecs, e, "pos", { v: row.v });
      }
      const base = { ...buildWorld(), ecs };
      const back = loadWorld(saveWorld(base));
      assert.deepEqual(back.ecs, ecs);
    }),
    { numRuns: 100 },
  );
});

test("INV3 — the live set is derived on load, not read from the blob", () => {
  const w = buildWorld();
  const obj = JSON.parse(saveWorld(w));
  assert.equal(obj.cells.live, undefined, "the blob stores no live set");
  const back = loadWorld(w && saveWorld(w));
  assert.deepEqual(back.cells.live, liveFor(back.cells, CELLS), "live matches a fresh compute from the graph");
  assert.deepEqual(back.cells.live, streamAround(w.cells.active, CELLS).live);
});

test("INV4 — a bad or future version is refused", () => {
  const w = buildWorld();
  const obj = JSON.parse(saveWorld(w));
  assert.equal(obj.v, SAVE_VERSION);
  assert.throws(() => loadWorld(JSON.stringify({ ...obj, v: 2 })), /not a v1 blob/);
  assert.throws(() => loadWorld(JSON.stringify({ ...obj, v: undefined })), /not a v1 blob/);
  // an unknown active cell is refused by the cell loader underneath
  assert.throws(() => loadWorld(JSON.stringify({ ...obj, cells: { ...obj.cells, active: "nowhere" } })), /not a v1 save/);
});
