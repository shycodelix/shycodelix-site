import test from "node:test";
import assert from "node:assert/strict";
import {
  GEAR_RATIOS,
  IDLE_RPM,
  REDLINE_RPM,
  createVehicle,
  draftStrength,
  gearForSpeed,
  gearTopSpeed,
  rpmFor,
  sanitizeSpec,
  shiftVehicle,
  stepVehicle,
  torqueAt,
} from "../packages/avante-engine/src/physics.js";

const COUPE = { top: 83, accel: 9.4, grip: 0.82, spool: 0.7 };

/** Drive a car for `seconds` at a fixed step and return it. */
function drive(car, seconds, input = {}, spec = car.spec || COUPE, step = 1 / 60) {
  for (let t = 0; t < seconds; t += step) stepVehicle(car, input, spec, step);
  return car;
}

test("the torque curve peaks in the band and falls to the limiter", () => {
  assert.equal(torqueAt(5200), 1);
  assert.ok(torqueAt(3000) < 0.75);
  assert.ok(torqueAt(REDLINE_RPM) <= 0.4);
  assert.ok(torqueAt(REDLINE_RPM) >= 0.32);
});

test("gears climb from a quarter of top to all of it", () => {
  const top = 83;
  const speeds = GEAR_RATIOS.map((_, index) => gearTopSpeed(index + 1, top));
  for (let index = 1; index < speeds.length; index += 1) {
    assert.ok(speeds[index] > speeds[index - 1], `gear ${index + 1} reaches further than gear ${index}`);
  }
  assert.equal(Math.round(gearTopSpeed(GEAR_RATIOS.length, top)), top);
  assert.ok(gearTopSpeed(1, top) > top * 0.2 && gearTopSpeed(1, top) < top * 0.3);
  assert.equal(gearForSpeed(top * 0.99, top), GEAR_RATIOS.length);
  assert.equal(gearForSpeed(0, top), 1);
});

test("the needle idles at a standstill and pins at the limiter", () => {
  assert.equal(rpmFor(0, 1, 83), IDLE_RPM);
  assert.equal(rpmFor(1_000, 3, 83), REDLINE_RPM);
  assert.equal(rpmFor(gearTopSpeed(4, 83), 4, 83), REDLINE_RPM);
});

test("the rev limiter takes the torque away instead of letting the gear over-rev", () => {
  const top = 83;
  const ceiling = gearTopSpeed(3, top);
  const atLimiter = createVehicle(COUPE);
  atLimiter.gear = 3;
  atLimiter.speed = ceiling * 0.999;
  const before = atLimiter.speed;
  drive(atLimiter, 0.5, { throttle: 1, auto: false });

  const midBand = createVehicle(COUPE);
  midBand.gear = 3;
  midBand.speed = ceiling * 0.6;
  const midBefore = midBand.speed;
  drive(midBand, 0.5, { throttle: 1, auto: false });

  assert.ok(atLimiter.limiter > 0.8, `the needle is on the limiter (${atLimiter.limiter.toFixed(2)})`);
  assert.ok(
    atLimiter.speed - before < (midBand.speed - midBefore) * 0.25,
    "the limiter gains far less speed than the middle of the gear"
  );
});

test("an automatic box works up through every gear and settles in top", () => {
  const car = createVehicle(COUPE);
  const seen = new Set();
  for (let t = 0; t < 90; t += 1 / 60) {
    stepVehicle(car, { throttle: 1 }, COUPE, 1 / 60);
    seen.add(car.gear);
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]);
  assert.equal(car.gear, 6);
  assert.ok(car.speed > COUPE.top * 0.9, `the car reaches its stated top (${car.speed.toFixed(1)} m/s)`);
  assert.ok(car.speed <= COUPE.top * 1.02);
});

test("a manual shift moves one gear and drops boost, and the ends hold", () => {
  const car = createVehicle(COUPE);
  car.boost = 0.8;
  assert.equal(shiftVehicle(car, 1), 2);
  assert.ok(car.boost < 0.8);
  assert.equal(shiftVehicle(car, -1), 1);
  assert.equal(shiftVehicle(car, -1), 1, "first gear is a wall");
  for (let i = 0; i < 10; i += 1) shiftVehicle(car, 1);
  assert.equal(car.gear, GEAR_RATIOS.length, "top gear is a wall");
});

test("the turbo fills under load, empties off it, and buys speed", () => {
  const loaded = createVehicle(COUPE);
  drive(loaded, 1.2, { throttle: 1 });
  assert.ok(loaded.boost > 0.4, `the turbo is on boost (${loaded.boost.toFixed(2)})`);

  const lifted = { ...loaded };
  drive(lifted, 1.2, { throttle: 0 });
  assert.ok(lifted.boost < loaded.boost * 0.35, "lifting takes the boost away");

  const spooled = createVehicle({ ...COUPE, spool: 1 });
  const lazy = createVehicle({ ...COUPE, spool: 0.05 });
  drive(spooled, 2, { throttle: 1 });
  drive(lazy, 2, { throttle: 1 });
  assert.ok(spooled.boost > lazy.boost, "more spool is more boost");
});

test("a tyre that is not asked for grip does not slip", () => {
  const car = createVehicle(COUPE);
  drive(car, 4, { throttle: 1 });
  assert.equal(car.slip, 0);
});

test("the handbrake at speed makes a slide, and counter-steering ends it", () => {
  const car = createVehicle(COUPE);
  drive(car, 5, { throttle: 1 });
  stepVehicle(car, { throttle: 1, steer: 1, handbrake: true }, COUPE, 1 / 60);
  for (let i = 0; i < 40; i += 1) stepVehicle(car, { throttle: 1, steer: 1, handbrake: true }, COUPE, 1 / 60);
  assert.ok(Math.abs(car.slip) > 0.3, `the car is sliding (${car.slip.toFixed(2)})`);
  const sliding = Math.abs(car.slip);

  for (let i = 0; i < 40; i += 1) stepVehicle(car, { steer: -1 }, COUPE, 1 / 60);
  assert.ok(Math.abs(car.slip) < sliding, "turning into the slide gives the grip back");
});

test("a slide scrubs speed the straight car keeps", () => {
  const straight = createVehicle(COUPE);
  drive(straight, 6, { throttle: 1 });
  const drifting = createVehicle(COUPE);
  drive(drifting, 6, { throttle: 1, steer: 1, handbrake: true });
  assert.ok(drifting.speed < straight.speed, "the slide costs road speed");
});

test("the wake is close and behind, and nowhere else", () => {
  assert.equal(draftStrength(0), 0);
  assert.equal(draftStrength(400), 0);
  assert.equal(draftStrength(20), 1);
  assert.ok(draftStrength(100) > 0 && draftStrength(100) < 1);
  assert.ok(draftStrength(80) > draftStrength(150), "closer is a stronger tow");
});

test("a car in the tow ends up faster than the same car alone", () => {
  const solo = createVehicle(COUPE);
  const towed = createVehicle(COUPE);
  // Five seconds from a rolling start: long enough for the tow to matter, short
  // enough that neither car has already run into the same top-speed clamp.
  for (const car of [solo, towed]) car.speed = 30;
  drive(solo, 5, { throttle: 1, draft: 0 });
  drive(towed, 5, { throttle: 1, draft: 1 });
  assert.ok(towed.speed > solo.speed + 0.5, `${towed.speed.toFixed(2)} > ${solo.speed.toFixed(2)}`);
});

test("a step is a function of its state, so a replay is a replay", () => {
  const a = createVehicle(COUPE);
  const b = createVehicle(COUPE);
  const input = { throttle: 1, steer: 0.4, handbrake: false, draft: 0.3 };
  for (let i = 0; i < 240; i += 1) {
    stepVehicle(a, input, COUPE, 1 / 60);
    stepVehicle(b, input, COUPE, 1 / 60);
  }
  assert.deepEqual({ ...a }, { ...b });
});

test("a spec is made safe rather than trusted", () => {
  const safe = sanitizeSpec({ top: 0, accel: -4, grip: 9, spool: Number.NaN });
  assert.equal(safe.top, 83);
  assert.equal(safe.accel, 9.4);
  assert.equal(safe.grip, 1.2);
  assert.ok(safe.spool >= 0.05 && safe.spool <= 1);

  const stopped = createVehicle(COUPE);
  assert.equal(stepVehicle(stopped, { throttle: 1 }, COUPE, 0).speed, 0, "a zero step is not a step");
});
