/* ---------------------------------------------------------------------------
   test-world-physics — Phase 2 subsystem 3: collision honesty.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { rect, penetrates, clampToBound, resolve, step, EPS } from "../lib/world/physics.js";

// A room 4 wide, 4 deep, with one solid desk block near the far wall.
const BOUND = rect(-2, 2, -2, 2);
const DESK = rect(-0.6, 0.6, -1.8, -1.2);
const SHELF = rect(1.2, 1.9, -0.5, 0.5);
const SOLIDS = [DESK, SHELF];
const R = 0.25;

const coord = () => fc.double({ min: -4, max: 4, noNaN: true });

test("INV1 — after a step the mover overlaps no solid", () => {
  fc.assert(
    fc.property(coord(), coord(), coord(), coord(), (fx, fz, tx, tz) => {
      const out = step({ x: fx, z: fz }, { x: tx, z: tz }, R, SOLIDS, BOUND);
      for (const s of SOLIDS) assert.ok(!penetrates(out.x, out.z, R, s), `not inside a solid at (${out.x},${out.z})`);
    }),
    { numRuns: 400 },
  );
});

test("INV2 — after a step the mover stays inside the bound (never through a wall)", () => {
  fc.assert(
    fc.property(coord(), coord(), (tx, tz) => {
      const out = step({ x: 0, z: 0 }, { x: tx, z: tz }, R, SOLIDS, BOUND);
      assert.ok(out.x >= BOUND.minX + R - EPS && out.x <= BOUND.maxX - R + EPS, `x ${out.x} inside`);
      assert.ok(out.z >= BOUND.minZ + R - EPS && out.z <= BOUND.maxZ - R + EPS, `z ${out.z} inside`);
    }),
    { numRuns: 400 },
  );
});

test("INV3 — a clear move is unchanged (no false stop)", () => {
  // the centre of the room, away from desk and shelf, is open
  const out = step({ x: 0, z: 1.5 }, { x: 0.2, z: 1.2 }, R, SOLIDS, BOUND);
  assert.ok(!out.hit, "a move through open floor is not flagged a hit");
  assert.ok(Math.abs(out.x - 0.2) < EPS && Math.abs(out.z - 1.2) < EPS, "it lands exactly where asked");
});

test("INV4 — a blocked axis still slides on the other", () => {
  // A low wall across the middle of the room, well clear of the bound edges.
  const WALL = rect(-1.0, 1.0, 0.5, 0.8);
  // Walk from in front of it toward +z (into its face) while also moving +x along it.
  const from = { x: 0, z: 0 };
  const to = { x: 0.7, z: 0.6 };
  const out = step(from, to, R, [WALL], BOUND);
  assert.ok(out.hit, "the wall is hit");
  assert.ok(out.z <= WALL.minZ - R + 1e-3, `z is stopped at the wall face (${out.z})`);
  assert.ok(Math.abs(out.x - 0.7) < 1e-3, `x kept sliding along the wall (${out.x})`);
});

test("INV5 — resolve is deterministic and idempotent", () => {
  fc.assert(
    fc.property(coord(), coord(), (x, z) => {
      const once = resolve(x, z, R, SOLIDS, BOUND);
      const twice = resolve(once.x, once.z, R, SOLIDS, BOUND);
      assert.ok(Math.abs(once.x - twice.x) < 1e-4 && Math.abs(once.z - twice.z) < 1e-4, "resolving twice is a no-op");
      const again = resolve(x, z, R, SOLIDS, BOUND);
      assert.deepEqual(once, again, "same input, same output");
    }),
    { numRuns: 300 },
  );
});

test("a point placed deep inside a solid is pushed to its face, outside", () => {
  const out = resolve(0, -1.5, R, [DESK], null); // smack in the desk
  assert.ok(!penetrates(out.x, out.z, R, DESK), "no longer inside the desk");
  assert.ok(clampToBound(out.x, out.z, R, BOUND), "still a finite point");
});
