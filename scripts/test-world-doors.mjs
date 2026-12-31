/* ---------------------------------------------------------------------------
   test-world-doors — Phase 2 subsystem 7: cell-transition doors.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { CELLS, initWorld, streamAround } from "../lib/world/cells.js";
import { DOORS, assertDoors, doorsIn, nearDoor, tryDoor } from "../lib/world/doors.js";

test("INV1 — every door agrees with the cell graph", () => {
  assert.doesNotThrow(() => assertDoors(DOORS, CELLS));
  // the room has exactly one way out, and it is the corridor door
  const out = doorsIn("room07");
  assert.equal(out.length, 1);
  assert.equal(out[0].to, "corridor");
  // a door the graph forbids is refused
  assert.throws(
    () => assertDoors([{ id: "bad", cell: "room07", to: "street", at: { x: 0, z: 0 }, r: 1, entry: { x: 0, z: 0 } }], CELLS),
    /no exit room07 → street/,
  );
});

test("INV2 — a door only fires when you are inside its radius", () => {
  const state = initWorld(CELLS); // in room07
  const door = doorsIn("room07")[0];
  // standing on the door → fires
  assert.ok(tryDoor(state, door.at).ok, "on the door, it opens");
  // far away → nothing
  assert.equal(tryDoor(state, { x: door.at.x + 5, z: door.at.z + 5 }).ok, false, "far away, nothing happens");
  fc.assert(
    fc.property(fc.double({ min: -4, max: 4, noNaN: true }), fc.double({ min: -4, max: 4, noNaN: true }), (x, z) => {
      const inside = Math.hypot(x - door.at.x, z - door.at.z) <= door.r;
      const near = nearDoor("room07", { x, z });
      assert.equal(!!near, inside, `(${x.toFixed(1)},${z.toFixed(1)}) inside=${inside}`);
    }),
    { numRuns: 300 },
  );
});

test("INV3 — using a door moves you to the target cell and recomputes live", () => {
  const state = initWorld(CELLS);
  const door = doorsIn("room07")[0];
  const res = tryDoor(state, door.at);
  assert.ok(res.ok);
  assert.equal(res.state.active, "corridor", "now in the corridor");
  assert.deepEqual(res.state.live, streamAround("corridor", CELLS).live, "live recomputed for the corridor");
  assert.deepEqual(res.entry, door.entry, "placed at the door's entry point");
  // the input state was not mutated
  assert.equal(state.active, "room07");
});

test("INV4 — doors are reversible: a return door sits at the entry point", () => {
  for (const door of DOORS) {
    const returns = DOORS.filter((d) => d.cell === door.to && d.to === door.cell);
    assert.equal(returns.length, 1, `${door.id} has exactly one return door`);
    const back = returns[0];
    // you arrive (entry) where the return door stands (at), so you can walk back
    assert.ok(Math.hypot(door.entry.x - back.at.x, door.entry.z - back.at.z) < 1e-9, `${door.id} entry is at its return door`);
  }
});

test("a full loop room → corridor → lift-lobby → street and back uses real doors", () => {
  let state = initWorld(CELLS);
  const path = ["corridor", "lift-lobby", "street", "lift-lobby", "corridor", "room07"];
  for (const want of path) {
    const door = doorsIn(state.active).find((d) => d.to === want);
    assert.ok(door, `a door from ${state.active} to ${want}`);
    const res = tryDoor(state, door.at);
    assert.ok(res.ok && res.state.active === want, `walked to ${want}`);
    state = res.state;
  }
  assert.equal(state.active, "room07", "back home");
});

test("INV5 — tryDoor is deterministic", () => {
  const state = initWorld(CELLS);
  const door = doorsIn("room07")[0];
  assert.deepEqual(tryDoor(state, door.at), tryDoor(state, door.at));
});
