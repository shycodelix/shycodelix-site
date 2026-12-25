/* R-483: the fixed walk stick is analog, single-owner and cannot outlive its finger. */
import test from "node:test";
import assert from "node:assert/strict";
import { createAnalogStick, stickVector, STICK } from "../lib/penthouse/analog-stick.js";
import { createInputOwnership } from "../lib/penthouse/input-ownership.js";
import { createPenthouse, movePenthouse } from "../lib/penthouse/runtime.js";

const box = { left: 20, top: 40, width: 100, height: 100 }; // centre 70,90; travel 32
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test("cardinals and diagonals reach length 1 and never exceed it", () => {
  for (let step = 0; step < 64; step++) {
    const a = step / 64 * Math.PI * 2;
    for (const length of [32, 33, 500]) {
      const v = stickVector(Math.cos(a) * length, Math.sin(a) * length, 32);
      near(Math.hypot(v.right, v.forward), 1); near(Math.hypot(v.x, v.y), 32);
      near(v.right, Math.cos(a)); near(v.forward, -Math.sin(a));
    }
  }
});

test("the dead zone is exactly still, then force rises continuously", () => {
  for (const pull of [0, .05, STICK.dead]) {
    const v = stickVector(0, -32 * pull, 32);
    assert.ok(v.forward === 0 && v.right === 0);
  }
  let last = 0;
  for (let pull = STICK.dead + .01; pull <= 1; pull += .01) {
    const { forward } = stickVector(0, -32 * pull, 32);
    assert.ok(forward > last && forward - last < .02); last = forward;
  }
  for (const bad of [NaN, Infinity]) assert.equal(stickVector(bad, 0, 32).right, 0);
  assert.equal(stickVector(5, 5, 0).right, 0);
});

test("a second finger cannot take, move or release the stick", () => {
  const stick = createAnalogStick();
  assert.equal(stick.grab(1, 70, 58, box), true); near(stick.forward, 1);
  assert.equal(stick.grab(2, 102, 90, box), false);
  assert.equal(stick.move(2, 102, 90), false);
  assert.equal(stick.release(2), false);
  near(stick.forward, 1); assert.equal(stick.owner, 1);
  stick.move(1, 400, 90); near(stick.right, 1);
  assert.equal(stick.release(1), true);
  assert.ok(stick.right === 0 && stick.forward === 0 && stick.owner === null);
});

test("clearing held input drops the stick; the old finger stays dead until it lands again", () => {
  const stick = createAnalogStick(), seen = [];
  stick.watch((v, active) => seen.push([v.y, active]));
  const held = createInputOwnership(() => stick.clear());
  stick.grab(0, 70, 58, box); held.press("keyboard:KeyW", "up");
  held.release("keyboard:KeyW"); near(stick.forward, 1);
  held.clear();
  assert.equal(stick.forward, 0);
  assert.equal(stick.move(0, 70, 58), false); assert.equal(stick.forward, 0);
  assert.deepEqual(seen.at(-1), [0, false]);
  assert.equal(stick.grab(0, 70, 58, box), true);
});

test("the unchanged room solver walks slower on a half push and no faster on key + stick", () => {
  const walk = (forward) => {
    const world = createPenthouse("entry"), z = world.room.player.z;
    for (let i = 0; i < 45; i++) movePenthouse(world, { forward });
    return z - world.room.player.z;
  };
  const full = walk(1), half = walk(.5);
  assert.ok(half > 0); near(half / full, .5, .02);
  near(walk(2), full);
});
