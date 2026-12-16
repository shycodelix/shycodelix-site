/* ---------------------------------------------------------------------------
   test-world-controller — Phase 2 subsystem 5: the character controller.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { rect, penetrates } from "../lib/world/physics.js";
import {
  createController,
  controllerStep,
  speedFor,
  WALK,
  RUN,
  CROUCH_SPEED,
  GROUND_Y,
  FOV_BASE,
  FOV_MAX,
  BODY_R,
  CAM_R,
} from "../lib/world/controller.js";

const BOUND = rect(-3, 3, -3, 3);
const BIG = rect(-20, 20, -20, 20); // room to move/ease without the bound clamping
const WALL = rect(-0.8, 0.8, 1.2, 1.6);
const SOLIDS = [WALL];
const dt = 1 / 60;

const dir = () => fc.double({ min: -1, max: 1, noNaN: true });

test("INV1 — the body never ends inside a solid or past the bound", () => {
  fc.assert(
    fc.property(fc.array(fc.record({ x: dir(), z: dir(), run: fc.boolean() }), { minLength: 1, maxLength: 120 }), (inputs) => {
      let s = createController({ x: 0, z: 0 });
      for (const i of inputs) {
        s = controllerStep(s, { move: { x: i.x, z: i.z }, run: i.run }, dt, { solids: SOLIDS, bound: BOUND });
        for (const solid of SOLIDS) assert.ok(!penetrates(s.pos.x, s.pos.z, BODY_R, solid), "body not in a solid");
        assert.ok(s.pos.x >= BOUND.minX + BODY_R - 1e-6 && s.pos.x <= BOUND.maxX - BODY_R + 1e-6, "x in bound");
        assert.ok(s.pos.z >= BOUND.minZ + BODY_R - 1e-6 && s.pos.z <= BOUND.maxZ - BODY_R + 1e-6, "z in bound");
      }
    }),
    { numRuns: 120 },
  );
});

test("INV2 — stance speeds order crouch < walk < run", () => {
  assert.ok(speedFor({ crouch: true }) < speedFor({}), "crouch slower than walk");
  assert.ok(speedFor({}) < speedFor({ run: true }), "walk slower than run");
  assert.equal(speedFor({ crouch: true, run: true }), CROUCH_SPEED, "crouch overrides run");
  // walking one second covers about WALK metres on open floor
  let s = createController({ x: 0, z: 0 });
  for (let t = 0; t < 1; t += dt) s = controllerStep(s, { move: { x: 1, z: 0 } }, dt, { bound: BIG });
  assert.ok(Math.abs(s.pos.x - WALK) < 0.2, `walked ~${WALK} m, got ${s.pos.x.toFixed(2)}`);
});

test("INV3 — a jump leaves the ground only when grounded, and lands back on the floor", () => {
  let s = createController({ x: 0, z: 0 });
  assert.ok(s.grounded);
  s = controllerStep(s, { jump: true }, dt, { bound: BOUND });
  assert.ok(!s.grounded && s.vy > 0, "a grounded jump takes off");
  const airborne = s;
  // a second jump while airborne does nothing to vy beyond gravity
  const mid = controllerStep(airborne, { jump: true }, dt, { bound: BOUND });
  assert.ok(mid.vy < airborne.vy, "no double jump — only gravity acts");
  // run the arc out; it must land, never fall through the floor
  let minY = Infinity;
  for (let t = 0; t < 3; t += dt) {
    s = controllerStep(s, {}, dt, { bound: BOUND });
    minY = Math.min(minY, s.pos.y);
    assert.ok(s.pos.y >= GROUND_Y - 1e-9, "never below the floor");
  }
  assert.ok(s.grounded && Math.abs(s.pos.y - GROUND_Y) < 1e-9, "it landed");
});

test("INV4 — the camera has weight: eases toward target, never overshoots, converges", () => {
  // big open floor, no walls: the honest resolve is the identity, so we see pure easing.
  let s = createController({ x: 0, z: 0 });
  const before = { ...s.cam };
  s = controllerStep(s, { move: { x: 1, z: 0 }, run: true }, dt, { bound: BIG });
  const target = s._camTarget;
  // the camera moved toward the target but not all the way (weight)
  const movedFrac = (s.cam.x - before.x) / (target.x - before.x || 1);
  assert.ok(movedFrac > 0 && movedFrac < 1, `camera eased a fraction (${movedFrac.toFixed(3)}), no snap`);
  // let the body stand still; the camera converges onto its target
  for (let t = 0; t < 2; t += dt) s = controllerStep(s, {}, dt, { bound: BIG });
  assert.ok(Math.hypot(s.cam.x - s._camTarget.x, s.cam.z - s._camTarget.z) < 1e-2, "camera converged when still");
});

test("INV5 — FOV pushes with speed and eases back, always in range", () => {
  let s = createController({ x: 0, z: 0 });
  let maxFov = s.cam.fov;
  for (let t = 0; t < 1.5; t += dt) {
    s = controllerStep(s, { move: { x: 1, z: 0 }, run: true }, dt, { bound: BIG });
    maxFov = Math.max(maxFov, s.cam.fov);
    assert.ok(s.cam.fov <= FOV_MAX + 1e-9, "never past the max");
    assert.ok(s.cam.fov >= FOV_BASE - 1e-9, "never below the base");
  }
  assert.ok(maxFov > FOV_BASE + 3, `FOV pushed up while running (peak ${maxFov.toFixed(1)})`);
  for (let t = 0; t < 3; t += dt) s = controllerStep(s, {}, dt, { bound: BIG });
  assert.ok(Math.abs(s.cam.fov - FOV_BASE) < 0.5, `FOV eased back to base at rest (${s.cam.fov.toFixed(1)})`);
});

test("INV6 — the camera is honest too: never inside a solid or past the bound", () => {
  fc.assert(
    fc.property(fc.array(fc.record({ x: dir(), z: dir() }), { minLength: 1, maxLength: 120 }), (inputs) => {
      // start near the wall so the trailing camera is tempted to clip it
      let s = createController({ x: 0, z: 2.4 });
      for (const i of inputs) {
        s = controllerStep(s, { move: { x: i.x, z: i.z }, run: true }, dt, { solids: SOLIDS, bound: BOUND });
        for (const solid of SOLIDS) assert.ok(!penetrates(s.cam.x, s.cam.z, CAM_R, solid), "camera not in a wall");
        assert.ok(s.cam.x >= BOUND.minX + CAM_R - 1e-6 && s.cam.x <= BOUND.maxX - CAM_R + 1e-6, "camera x in bound");
        assert.ok(s.cam.z >= BOUND.minZ + CAM_R - 1e-6 && s.cam.z <= BOUND.maxZ - CAM_R + 1e-6, "camera z in bound");
      }
    }),
    { numRuns: 120 },
  );
});

test("INV7 — a step is deterministic", () => {
  const base = createController({ x: 0.2, z: -0.3 });
  const input = { move: { x: 0.7, z: 0.3 }, run: true };
  const a = controllerStep(base, input, dt, { solids: SOLIDS, bound: BOUND });
  const b = controllerStep(base, input, dt, { solids: SOLIDS, bound: BOUND });
  assert.deepEqual(a, b);
});
