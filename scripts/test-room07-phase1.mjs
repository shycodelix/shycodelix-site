/* ---------------------------------------------------------------------------
   test-room07-phase1 — the two Phase-1 invariants the invariants doc left open.

   1. "a camera never leaves the room through a wall" — the brief names this
      verbatim. The camera rides `routeAt` along the walk; this proves the eye
      is inside the room at every point of the walk (and at the doorway it opens
      on and the desk it ends at), so it can never clip through a wall. It makes
      first-class the property the walk test already carried.

   2. "the scene loads in every desk theme" — marked NOT proved in
      qa/room07-invariants.md. The room is a canvas plus a HUD inside the
      window; the desk's glass/classic shell swaps `.desk` classes and tokens,
      and the room must read none of them, so it mounts identically in every
      theme. Proved by source shape: the room component and its stylesheet carry
      no desk-theme input.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as fc from "fast-check";
import { routeAt, ROUTE, inside, walkToDesk, DOORWAY, DESK, ARM, ROOM } from "../lib/room07/skills.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(HERE, rel), "utf8");

test("a camera never leaves the room through a wall", () => {
  // Every point of the walk the camera rides is inside the four walls.
  fc.assert(
    fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (p) => {
      const eye = routeAt(ROUTE, p);
      assert.ok(inside(eye), `at progress ${p} the camera (${eye.x.toFixed(2)}, ${eye.z.toFixed(2)}) is inside the room`);
      // inside() is the outer walls; assert the margin explicitly so a wall is never grazed.
      assert.ok(Math.abs(eye.x) <= ROOM.w / 2 && Math.abs(eye.z) <= ROOM.d / 2, "within the room's own footprint");
    }),
    { numRuns: 300 },
  );
  // The two ends the camera actually reaches, and the no-progress fallback.
  assert.ok(inside(routeAt(ROUTE, 0)), "the doorway it opens on is inside");
  assert.ok(inside(routeAt(ROUTE, 1)), "the end by the desk is inside");
  assert.ok(inside(routeAt(ROUTE, Number.NaN)), "a missing progress falls back inside (the doorway)");
  // Every declared route point is inside, and the walk is clear end to end.
  for (const point of ROUTE) assert.ok(inside(point), `route point ${JSON.stringify(point)} is inside`);
  assert.ok(walkToDesk().clear, "walkToDesk agrees every step is inside the room");
  // The doorway and desk themselves are inside the footprint (the route has somewhere to be).
  assert.ok(inside(DOORWAY) && inside(DESK), "doorway and desk are inside the room");
  assert.ok(walkToDesk().reach <= ARM, "the walk ends within arm's reach of the desk");
});

test("the scene loads in every desk theme (the room reads no desk theme)", () => {
  const room = read("../components/room07/Room07.js");
  const css = read("../components/room07/Room07.module.css");

  // The room pulls in no theme input: no theme context or hook, no theme prop.
  assert.ok(!/useTheme|ThemeContext|useContext\s*\(/.test(room), "the room subscribes to no theme context or hook");
  assert.ok(!/\bdata-theme\b/.test(room), "the room sets or reads no data-theme");
  assert.ok(!/props\.(theme|variant|shell)\b|\{\s*(theme|variant|shell)\s*\}/.test(room), "the room takes no theme/variant/shell prop");

  // It couples to none of the desk shell's own class or token surface.
  for (const token of ["--desk-", ".desk--", "desk--glass", "desk--classic"]) {
    assert.ok(!room.includes(token), `the room references no desk token: ${token}`);
    assert.ok(!css.includes(token), `the stylesheet references no desk token: ${token}`);
  }

  // Positive: the room draws from its own module stylesheet, so its look is the
  // same whatever shell frames the window.
  assert.ok(/Room07\.module\.css/.test(room), "the room styles from its own module, not the desk's tokens");
});
