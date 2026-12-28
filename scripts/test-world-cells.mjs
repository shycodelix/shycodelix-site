/* ---------------------------------------------------------------------------
   test-world-cells — Phase 2 subsystem 1: the cell graph + streaming loader.

   The five invariants, each proved (properties where the input is a range).
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import {
  CELLS,
  assertWorld,
  cellById,
  spawnCell,
  exitsOf,
  neighbours,
  streamAround,
  initWorld,
  enter,
  serialize,
  deserialize,
} from "../lib/world/cells.js";

const ID = () => fc.constantFrom(...CELLS.map((c) => c.id));

test("the world table is valid and the room is the spawn (cell 0)", () => {
  assert.doesNotThrow(() => assertWorld(CELLS));
  assert.equal(spawnCell(CELLS).id, "room07");
});

test("INV1 — exactly one spawn is required", () => {
  assert.throws(() => assertWorld([{ id: "a", exits: [] }]), /exactly one spawn/);
  assert.throws(() => assertWorld([{ id: "a", spawn: true, exits: [] }, { id: "b", spawn: true, exits: [] }]), /exactly one spawn/);
  assert.throws(() => assertWorld([{ id: "a", spawn: true, exits: [] }, { id: "a", exits: [] }]), /share the id/);
});

test("INV2 — every exit points to a real cell (no dangling door)", () => {
  // The shipped world holds.
  for (const cell of CELLS) for (const exit of cell.exits) assert.ok(cellById(exit.to, CELLS), `${cell.id}→${exit.to} exists`);
  // A dangling door is refused.
  assert.throws(() => assertWorld([{ id: "a", spawn: true, exits: [{ to: "nowhere" }] }]), /unknown cell nowhere/);
});

test("INV3 — the loader keeps active + neighbours live and frees the rest; active always live", () => {
  fc.assert(
    fc.property(ID(), fc.integer({ min: 0, max: 3 }), (active, radius) => {
      const { live, freed } = streamAround(active, CELLS, { radius });
      assert.ok(live.includes(active), "the active cell is live");
      const want = neighbours(active, CELLS, radius);
      assert.deepEqual(live, want, "live is exactly the neighbourhood");
      // live and freed partition the world, no overlap, no gap.
      assert.deepEqual([...live, ...freed].sort(), CELLS.map((c) => c.id).sort());
      for (const id of freed) assert.ok(!live.includes(id), "a freed cell is not also live");
    }),
    { numRuns: 100 },
  );
  // radius 1 from the room: the room and the corridor, not the street.
  assert.deepEqual(streamAround("room07", CELLS, { radius: 1 }).live, ["corridor", "room07"]);
  assert.ok(streamAround("room07", CELLS, { radius: 1 }).freed.includes("street"));
});

test("INV4 — a move is honest: only along an exit, never a teleport", () => {
  const start = initWorld(CELLS);
  assert.equal(start.active, "room07");
  // room → corridor is a door; room → street is not.
  assert.equal(enter(start, "corridor", CELLS).ok, true);
  const jump = enter(start, "street", CELLS);
  assert.equal(jump.ok, false);
  assert.match(jump.line, /No door from room07 to street/);
  assert.equal(enter(start, "atlantis", CELLS).ok, false);
  // property: from any cell, enter(to) succeeds iff `to` is an exit (or the same cell)
  fc.assert(
    fc.property(ID(), ID(), (from, to) => {
      const state = { active: from, live: streamAround(from, CELLS).live, visited: [from], radius: 1 };
      const out = enter(state, to, CELLS);
      const legal = to === from || exitsOf(from, CELLS).includes(to);
      assert.equal(out.ok, legal, `${from}→${to} legal=${legal}`);
      if (out.ok && out.moved) {
        assert.equal(out.state.active, to);
        assert.ok(out.state.visited.includes(to));
        // the input state was not mutated
        assert.equal(state.active, from);
      }
    }),
    { numRuns: 200 },
  );
});

test("a reachable path room → corridor → lift-lobby → street works step by step", () => {
  let s = initWorld(CELLS);
  for (const step of ["corridor", "lift-lobby", "street"]) {
    const out = enter(s, step, CELLS);
    assert.ok(out.ok, `step to ${step}`);
    s = out.state;
    assert.ok(s.live.includes(step), "the new cell is live");
  }
  assert.deepEqual(s.visited, ["room07", "corridor", "lift-lobby", "street"]);
});

test("INV5 — the save round-trips, recomputing the live set", () => {
  fc.assert(
    fc.property(fc.array(ID(), { minLength: 1, maxLength: 6 }), fc.integer({ min: 0, max: 3 }), (visited, radius) => {
      const active = visited[visited.length - 1];
      const state = { active, live: streamAround(active, CELLS, { radius }).live, visited: [...new Set(visited)], radius };
      const back = deserialize(serialize(state), CELLS);
      assert.equal(back.active, state.active);
      assert.deepEqual(back.visited, state.visited);
      assert.equal(back.radius, state.radius);
      // the live set is derived from the graph, identical to a fresh compute
      assert.deepEqual(back.live, streamAround(active, CELLS, { radius }).live);
    }),
    { numRuns: 100 },
  );
  assert.throws(() => deserialize(JSON.stringify({ v: 2, active: "room07" }), CELLS), /not a v1 save/);
  assert.throws(() => deserialize(JSON.stringify({ v: 1, active: "nowhere" }), CELLS), /not a v1 save/);
});
