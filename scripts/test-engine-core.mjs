/**
 * The engine's clock, input buffer, pool and camera rig — the four primitives a
 * game loop is made of, checked as arithmetic rather than as pixels.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createLoop } from "../packages/avante-engine/src/loop.js";
import { createInputBuffer } from "../packages/avante-engine/src/input.js";
import { createPool } from "../packages/avante-engine/src/pool.js";
import { createCameraRig, mulberry32 } from "../packages/avante-engine/src/camera.js";

test("the loop spends whole fixed steps and keeps the remainder", () => {
  const loop = createLoop({ step: 1 / 60 });
  let ran = 0;
  assert.equal(loop.advance(1 / 60, () => { ran += 1; }), 1);
  assert.equal(ran, 1);
  assert.ok(Math.abs(loop.alpha) < 1e-9);
  // Four quarter-frames are one step, not four.
  const quarter = createLoop({ step: 1 / 60 });
  let quarters = 0;
  for (let i = 0; i < 4; i += 1) quarter.advance(1 / 240, () => { quarters += 1; });
  assert.equal(quarters, 1);
  // Four exact quarters leave nothing owed (or a rounding crumb), never a debt.
  assert.ok(quarter.alpha >= 0 && quarter.alpha < 1);
  quarter.advance(1 / 120, () => { quarters += 1; });
  assert.equal(quarters, 1, "two more quarters still do not make a step");
  assert.ok(quarter.alpha > 0 && quarter.alpha < 1);
});

test("the loop clamps a long frame and drops what the ceiling refuses", () => {
  const loop = createLoop({ step: 1 / 60, maxFrame: 0.25, maxSteps: 8 });
  let ran = 0;
  const steps = loop.advance(10, () => { ran += 1; });
  assert.equal(steps, 8);
  assert.equal(ran, 8);
  assert.ok(loop.dropped > 0);
  // Nothing is owed after the drop, so the next frame starts clean.
  assert.ok(loop.alpha < 1);
  assert.ok(Math.abs(loop.time - 8 / 60) < 1e-9);
});

test("a jump pressed just before landing still jumps", () => {
  const input = createInputBuffer({ bufferTime: 0.12, coyoteTime: 0.1 });
  input.press("jump");
  input.tick(0.06);
  input.setGrounded(true);
  assert.equal(input.jump(), true);
  assert.equal(input.jump(), false, "one press is one jump");
});

test("a jump pressed just after leaving the ground jumps (coyote time)", () => {
  const input = createInputBuffer({ bufferTime: 0.12, coyoteTime: 0.1 });
  input.setGrounded(true);
  input.setGrounded(false);
  input.press("jump");
  input.tick(0.05);
  assert.equal(input.jump(), true);
});

test("the coyote window closes and refuses the jump", () => {
  const input = createInputBuffer({ bufferTime: 0.2, coyoteTime: 0.1 });
  input.setGrounded(true);
  input.setGrounded(false);
  input.tick(0.2);
  input.press("jump");
  assert.equal(input.canJump(), false);
  assert.equal(input.jump(), false);
});

test("an axis has a deadzone and cannot exceed one", () => {
  const input = createInputBuffer({ deadzone: 0.2 });
  assert.equal(input.axis("left", "right"), 0);
  input.press("left", -0.1);
  assert.equal(input.axis("left", "right"), 0, "inside the deadzone");
  input.press("left", -1);
  assert.equal(input.axis("left", "right"), -1);
  input.press("right", 1);
  assert.equal(input.axis("left", "right"), 0);
});

test("a pool hands out every slot once and refuses the next", () => {
  const pool = createPool(3, () => ({ alive: false }));
  const a = pool.acquire();
  const b = pool.acquire();
  const c = pool.acquire();
  assert.ok(a && b && c);
  assert.equal(pool.acquire(), null);
  assert.equal(pool.activeCount, 3);
  assert.equal(pool.highWater, 3);
  assert.equal(pool.release(b), true);
  assert.equal(pool.release(b), false, "released twice is not released at all");
  assert.equal(pool.activeCount, 2);
  const d = pool.acquire();
  assert.equal(d, b, "a released slot is the slot the next acquire gets");
  let seen = 0;
  pool.forEach(() => { seen += 1; });
  assert.equal(seen, 3);
  pool.clear();
  assert.equal(pool.activeCount, 0);
});

test("trauma decays, shakes, and is deterministic from its seed", () => {
  const one = createCameraRig({ seed: 7, decay: 2, maxOffset: 10 });
  const two = createCameraRig({ seed: 7, decay: 2, maxOffset: 10 });
  assert.deepEqual(one.offset, { x: 0, y: 0, roll: 0 });
  one.shake(0.8);
  two.shake(0.8);
  one.step(1 / 60);
  two.step(1 / 60);
  assert.deepEqual(one.offset, two.offset);
  assert.notEqual(one.offset.x, 0);
  const before = one.trauma;
  one.step(0.1);
  assert.ok(one.trauma < before, "trauma decays with time");
  one.step(5);
  assert.equal(one.trauma, 0);
  assert.deepEqual(one.offset, { x: 0, y: 0, roll: 0 });
});

test("the seeded generator is stable, and different seeds differ", () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const first = [a(), a(), a()];
  assert.deepEqual(first, [b(), b(), b()]);
  const c = mulberry32(43);
  assert.notDeepEqual(first, [c(), c(), c()]);
});
