/* ---------------------------------------------------------------------------
   test-world-ecs — Phase 2 subsystem 2: the entity–component store.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { createWorld, spawn, alive, despawn, set, get, has, remove, count, each, query } from "../lib/world/ecs.js";

test("INV1 — ids are unique and monotonic; despawn frees the entity", () => {
  const w = createWorld();
  const ids = Array.from({ length: 50 }, () => spawn(w));
  assert.equal(new Set(ids).size, 50, "every id is unique");
  for (let i = 1; i < ids.length; i += 1) assert.ok(ids[i] > ids[i - 1], "ids only go up");
  assert.ok(alive(w, ids[0]));
  despawn(w, ids[0]);
  assert.ok(!alive(w, ids[0]), "despawn frees it");
  assert.ok(spawn(w) > ids[49], "a new id is never a reused one");
});

test("INV2 — set/get/has/remove round-trip; a miss is undefined, never a throw", () => {
  const w = createWorld();
  const e = spawn(w);
  assert.equal(get(w, e, "pos"), undefined, "unset reads undefined");
  assert.equal(has(w, e, "pos"), false);
  set(w, e, "pos", { x: 1, y: 2 });
  assert.deepEqual(get(w, e, "pos"), { x: 1, y: 2 });
  assert.equal(has(w, e, "pos"), true);
  remove(w, e, "pos");
  assert.equal(has(w, e, "pos"), false);
  assert.equal(get(w, e, "pos"), undefined);
  // reads on a dead / never-born entity do not throw
  assert.equal(get(w, 9999, "pos"), undefined);
  assert.equal(has(w, 9999, "nope"), false);
  // set on a dead id is a no-op
  despawn(w, e);
  set(w, e, "pos", { x: 9 });
  assert.equal(has(w, e, "pos"), false, "no component attaches to a dead entity");
});

test("INV3 — query/each return exactly the entities with ALL named components", () => {
  fc.assert(
    fc.property(
      fc.array(fc.record({ p: fc.boolean(), v: fc.boolean() }), { minLength: 0, maxLength: 40 }),
      (rows) => {
        const w = createWorld();
        const want = [];
        for (const row of rows) {
          const e = spawn(w);
          if (row.p) set(w, e, "pos", { e });
          if (row.v) set(w, e, "vel", { e });
          if (row.p && row.v) want.push(e);
        }
        assert.deepEqual(query(w, "pos", "vel"), want, "intersection is exact and sorted");
        // each() agrees with query()
        const viaEach = [];
        each(w, ["pos", "vel"], (id) => viaEach.push(id));
        assert.deepEqual(viaEach, want);
        return true;
      },
    ),
    { numRuns: 150 },
  );
  // an absent component means an empty result, not a throw
  const w = createWorld();
  assert.deepEqual(query(w, "ghost"), []);
});

test("INV4 — despawn leaves no component data behind", () => {
  const w = createWorld();
  const a = spawn(w);
  const b = spawn(w);
  set(w, a, "pos", 1); set(w, a, "vel", 1); set(w, a, "tag", 1);
  set(w, b, "pos", 2);
  assert.equal(count(w, "pos"), 2);
  despawn(w, a);
  assert.equal(count(w, "pos"), 1, "a's pos row is gone");
  assert.equal(count(w, "vel"), 0, "and its vel row");
  assert.equal(count(w, "tag"), 0, "and its tag row");
  assert.deepEqual(query(w, "pos"), [b], "only b is left");
});

test("INV5 — iteration is deterministic (ascending id, stable across calls)", () => {
  const w = createWorld();
  // spawn/attach in a jumbled order; iteration must still be ascending by id.
  const ids = [];
  for (let i = 0; i < 20; i += 1) ids.push(spawn(w));
  for (const id of [...ids].reverse()) set(w, id, "pos", id);
  const first = query(w, "pos");
  const second = query(w, "pos");
  assert.deepEqual(first, [...ids], "ascending id order regardless of insert order");
  assert.deepEqual(first, second, "the same query twice gives the same order");
});
