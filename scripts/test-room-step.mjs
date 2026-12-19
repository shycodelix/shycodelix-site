import test from "node:test";
import assert from "node:assert/strict";
import { createRoom, stepRoom } from "../packages/avante-engine/src/room.js";

const body = (id, x, extra = {}) => ({
  id, shape: "sphere", size: [0.4, 0.4, 0.4], radius: 0.2,
  position: [x, 0.2, 0], mass: 1, restitution: 0.5, ...extra,
});

function momentum(room) {
  return room.bodies.reduce((sum, b) => sum + b.mass * b.velocity[0], 0);
}

test("two loose props collide, transfer momentum and no longer overlap", () => {
  const room = createRoom({ bodies: [body("a", 0), body("b", 0.32)] });
  room.player.x = 30;
  room.bodies[0].velocity = [1.2, 0, 0];
  const before = momentum(room);
  stepRoom(room, {}, 1 / 60);
  const [a, b] = room.bodies;
  const gap = Math.hypot(b.position[0] - a.position[0], b.position[2] - a.position[2]);
  assert.ok(gap >= 0.4 - 1e-4, `bodies overlap after contact: gap ${gap}`);
  assert.ok(b.velocity[0] > 0.25, `momentum did not reach the resting prop: ${b.velocity[0]}`);
  assert.ok(a.velocity[0] < 1, `moving prop did not slow: ${a.velocity[0]}`);
  assert.ok(Math.abs(momentum(room) - before) < 0.25, "pair momentum drifts too far");
});

test("a heavier prop moves less than the lighter prop it hits", () => {
  const room = createRoom({ bodies: [body("light", 0, { mass: 1 }), body("heavy", 0.32, { mass: 4 })] });
  room.bodies[0].velocity = [1.5, 0, 0];
  stepRoom(room, {}, 1 / 60);
  const [light, heavy] = room.bodies;
  assert.ok(heavy.velocity[0] > 0.1);
  assert.ok(Math.abs(heavy.velocity[0]) < 1.5, "heavy body should gain less speed than the incoming light body");
  const gap = Math.hypot(heavy.position[0] - light.position[0], heavy.position[2] - light.position[2]);
  assert.ok(gap >= 0.4 - 1e-4, "mass-weighted push must still separate bodies");
});

test("an impact wakes a sleeping prop", () => {
  const room = createRoom({ bodies: [body("a", 0), body("b", 0.32)] });
  const [a, b] = room.bodies;
  a.velocity = [1.4, 0, 0];
  a.position[0] = -0.02;
  b.sleeping = true;
  b.sleepFor = 1;
  stepRoom(room, {}, 1 / 60);
  assert.equal(b.sleeping, false, "sleeping prop stays asleep after being hit");
  assert.ok(b.velocity[0] > 0, "sleeping prop did not receive impact");
});

test("property: random approaching pairs separate and stay finite through resolution", () => {
  let seed = 87;
  const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 120; i += 1) {
    const r = 0.12 + rng() * 0.18;
    const massA = 0.3 + rng() * 4;
    const massB = 0.3 + rng() * 4;
    const angle = rng() * Math.PI * 2;
    const d = r * 1.2;
    const room = createRoom({
      bodies: [
        body("a", 0, { radius: r, mass: massA, position: [0, r, 0] }),
        body("b", 0, { radius: r, mass: massB, position: [Math.cos(angle) * d, r, Math.sin(angle) * d] }),
      ],
    });
    room.bodies[0].velocity = [Math.cos(angle) * 2, 0, Math.sin(angle) * 2];
    stepRoom(room, {}, 1 / 60);
    const [a, b] = room.bodies;
    const gap = Math.hypot(b.position[0] - a.position[0], b.position[2] - a.position[2]);
    assert.ok(gap >= 2 * r - 1e-4, `case ${i}: gap ${gap} below ${2 * r}`);
    for (const v of [...a.velocity, ...b.velocity]) assert.ok(Number.isFinite(v));
  }
});
