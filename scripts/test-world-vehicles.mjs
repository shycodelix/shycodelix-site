/* ---------------------------------------------------------------------------
   test-world-vehicles — Phase 3 feature 1: the arcade driving model.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { rect, penetrates } from "../lib/world/physics.js";
import { CARS, createCar, driveStep, topSpeed, enterCar, exitCar, DAMAGE_CAP } from "../lib/world/vehicles.js";

const BIG = rect(-200, 200, -200, 200);
const dt = 1 / 60;
const drive = (car, input, seconds, world = { bound: BIG }) => {
  let c = car;
  for (let t = 0; t < seconds; t += dt) c = driveStep(c, input, dt, world);
  return c;
};

test("INV1 — a car at rest with no throttle stays at rest; a rolling car coasts to a stop", () => {
  let c = createCar("hatch");
  c = drive(c, {}, 1);
  assert.equal(c.speed, 0, "no throttle, no motion");
  assert.equal(c.x, 0, "it did not move");
  // get it rolling, then release everything: drag brings it to rest
  c = drive(createCar("coupe"), { throttle: 1 }, 2);
  assert.ok(c.speed > 1, "it accelerated");
  c = drive(c, {}, 12);
  assert.ok(c.speed < 0.05, `it coasted to a stop (${c.speed.toFixed(3)})`);
});

test("INV2 — speed is bounded; brake and handbrake only slow it", () => {
  fc.assert(
    fc.property(
      fc.constantFrom("hatch", "coupe"),
      fc.array(fc.record({ throttle: fc.double({ min: -1, max: 1, noNaN: true }), steer: fc.double({ min: -1, max: 1, noNaN: true }), brake: fc.double({ min: 0, max: 1, noNaN: true }), handbrake: fc.boolean() }), { minLength: 1, maxLength: 200 }),
      (preset, inputs) => {
        let c = createCar(preset);
        for (const i of inputs) {
          const before = Math.abs(c.speed);
          c = driveStep(c, i, dt, { bound: BIG });
          assert.ok(c.speed <= topSpeed(c) + 1e-6, `not over top (${c.speed} <= ${topSpeed(c)})`);
          assert.ok(c.speed >= -c.spec.reverse - 1e-6, "not past reverse cap");
          // with full brake and no throttle, the car cannot speed up
          if (i.brake >= 1 && (i.throttle || 0) === 0) assert.ok(Math.abs(c.speed) <= before + 1e-6, "brake never adds speed");
        }
      },
    ),
    { numRuns: 120 },
  );
});

test("INV3 — you cannot steer a parked car", () => {
  const parked = createCar("hatch");
  const turned = drive(parked, { steer: 1 }, 2); // steering hard, but no throttle
  assert.equal(turned.heading, parked.heading, "heading unchanged while parked");
  // once moving, the same steer does turn it
  let c = drive(createCar("hatch"), { throttle: 1 }, 1);
  const h0 = c.heading;
  c = drive(c, { throttle: 1, steer: 1 }, 1);
  assert.ok(Math.abs(c.heading - h0) > 0.1, "it turns once moving");
});

test("INV4 — the car never ends inside a solid or past the bound; a hit adds damage", () => {
  const ROOM = rect(-10, 10, -10, 10);
  const WALL = rect(-2, 2, 4, 5);
  const world = { solids: [WALL], bound: ROOM };
  // drive straight at the wall
  let c = createCar("coupe", { x: 0, z: 0, heading: 0 }); // heading 0 => +z
  let sawDamage = false;
  for (let t = 0; t < 4; t += dt) {
    c = driveStep(c, { throttle: 1 }, dt, world);
    assert.ok(!penetrates(c.x, c.z, c.spec.half, WALL), "never inside the wall");
    assert.ok(c.z <= ROOM.maxZ - c.spec.half + 1e-6, "inside the bound");
    if (c.damage > 0) sawDamage = true;
  }
  assert.ok(sawDamage, "hitting the wall left damage");
});

test("INV5 — damage only rises, is capped at 1, and cuts the top speed", () => {
  const WALL = rect(-3, 3, 3, 4);
  const world = { solids: [WALL], bound: rect(-10, 10, -10, 10) };
  let c = createCar("coupe", { heading: 0 });
  const fresh = topSpeed(c);
  let last = 0;
  for (let t = 0; t < 8; t += dt) {
    c = driveStep(c, { throttle: 1 }, dt, world);
    assert.ok(c.damage >= last - 1e-9, "damage never decreases");
    assert.ok(c.damage <= DAMAGE_CAP + 1e-9, "capped at 1");
    last = c.damage;
  }
  assert.ok(c.damage > 0, "it got damaged");
  assert.ok(topSpeed(c) < fresh, "a damaged car is slower");
});

test("INV6 — enter/exit: no entering an occupied car; exit drops you clear", () => {
  const c0 = createCar("hatch");
  const a = enterCar(c0, "player");
  assert.ok(a.ok && a.car.driver === "player");
  const b = enterCar(a.car, "npc");
  assert.equal(b.ok, false, "a taken car refuses a second driver");
  const out = exitCar(a.car);
  assert.ok(out.ok && out.car.driver === null, "exit empties the seat");
  assert.ok(Math.hypot(out.at.x - c0.x, out.at.z - c0.z) >= c0.spec.half, "dropped outside the car footprint");
  assert.equal(exitCar(c0).ok, false, "cannot exit an empty car");
});

test("INV7 — a step is deterministic", () => {
  const base = createCar("coupe", { x: 1, z: 2, heading: 0.5 });
  const input = { throttle: 0.8, steer: -0.3, brake: 0.1 };
  assert.deepEqual(driveStep(base, input, dt, { bound: BIG }), driveStep(base, input, dt, { bound: BIG }));
});

test("the two presets differ as a hatch and a coupe should", () => {
  assert.ok(CARS.coupe.top > CARS.hatch.top, "the coupe is faster");
  assert.ok(CARS.hatch.grip > CARS.coupe.grip, "the hatch turns tighter");
});

/* ---------- Track A: bounded handling and wet-road grip improvements ---------- */

test("INV8 — wet road reduces grip and braking, never more than dry", () => {
  const turnOn = (wet) => {
    let c = createCar("coupe");
    c = drive(c, { throttle: 1 }, 2, { bound: BIG, wet });
    const before = c.heading;
    c = drive(c, { throttle: 1, steer: 1 }, 1, { bound: BIG, wet });
    return Math.abs(c.heading - before);
  };
  const dryTurn = turnOn(false);
  const wetTurn = turnOn(true);
  assert.ok(dryTurn > 0.1, `dry car turns (${dryTurn})`);
  assert.ok(wetTurn < dryTurn, `wet turn ${wetTurn} must be less than dry ${dryTurn}`);

  const stopAfter = (wet) => {
    let c = drive(createCar("coupe"), { throttle: 1 }, 2, { bound: BIG, wet });
    const start = c.speed;
    c = driveStep(c, { brake: 1 }, dt, { bound: BIG, wet });
    return start - c.speed;
  };
  const dryDecel = stopAfter(false);
  const wetDecel = stopAfter(true);
  assert.ok(wetDecel < dryDecel, `wet braking ${wetDecel} must be weaker than dry ${dryDecel}`);
  assert.ok(wetDecel > 0, "wet road still brakes");
});

test("INV10 — wet turning scrubs speed; dry turns and wet straights stay identical", () => {
  const run = (wet, steer) => {
    let c = drive(createCar("coupe"), { throttle: 1 }, 2, { bound: BIG, wet });
    c = drive(c, { throttle: 1, steer }, 1, { bound: BIG, wet });
    return c;
  };
  const dryTurn = run(false, 1);
  const wetTurn = run(true, 1);
  const dryStraight = run(false, 0);
  const wetStraight = run(true, 0);
  assert.ok(wetTurn.speed < dryTurn.speed - 0.02, `wet turn ${wetTurn.speed} must scrub speed below dry ${dryTurn.speed}`);
  assert.ok(wetTurn.speed > 0, "the wet car still drives out of the turn");
  assert.ok(Math.abs(wetTurn.heading - dryTurn.heading) > 0.05, "the wet car still turns");
  assert.ok(Math.abs(dryTurn.speed - dryStraight.speed) < 1e-9, "dry turning keeps its exact speed");
  assert.ok(Math.abs(wetStraight.speed - dryStraight.speed) < 1e-9, "wet straight running keeps its exact speed");
});

test("INV9 — a creeping car cannot pivot on the spot; turn per metre is bounded", () => {
  for (const speed of [0.05, 0.1, 0.2, 0.5, 1, 2]) {
    const start = createCar("coupe");
    start.speed = speed;
    const next = driveStep(start, { steer: 1 }, dt, { bound: BIG });
    const moved = Math.hypot(next.x - start.x, next.z - start.z);
    const turned = Math.abs(next.heading - start.heading);
    assert.ok(moved > 0, `speed ${speed} moved`);
    assert.ok(turned / moved <= 1.25, `speed ${speed}: ${(turned / moved).toFixed(2)} rad/m pivots in place`);
  }
  // at normal road speed the same steer still turns the car clearly
  let rolling = drive(createCar("coupe"), { throttle: 1 }, 2, { bound: BIG });
  const h0 = rolling.heading;
  rolling = drive(rolling, { throttle: 0.4, steer: 1 }, 0.5, { bound: BIG });
  assert.ok(Math.abs(rolling.heading - h0) > 0.08, "normal-speed steering is kept");
});

test("INV11 — damage cuts steering grip; fresh handling and straight-line speed stay exact", () => {
  const turn = (damage, wet = false) => {
    let c = createCar("coupe");
    c = drive(c, { throttle: 1 }, 2, { bound: BIG, wet });
    c = { ...c, damage };
    const h0 = c.heading;
    c = drive(c, { throttle: 1, steer: 1 }, 1, { bound: BIG, wet });
    return Math.abs(c.heading - h0);
  };
  const fresh = turn(0);
  const half = turn(0.5);
  const wreck = turn(1);
  assert.ok(fresh > 0.1, `a fresh car turns (${fresh})`);
  assert.ok(half < fresh, `damaged turn ${half} must be less than fresh ${fresh}`);
  assert.ok(wreck < half, `wrecked turn ${wreck} must be less than half-damaged ${half}`);
  assert.ok(wreck > fresh * 0.5, "a wrecked car still steers");
  const wetWreck = turn(1, true);
  assert.ok(wetWreck > 0.02 && wetWreck < wreck, "wet road still reduces damaged grip");

  const straight = (damage) => {
    let c = createCar("coupe");
    c = { ...c, damage };
    return drive(c, { throttle: 1 }, 0.2, { bound: BIG });
  };
  const s0 = straight(0);
  const s1 = straight(1);
  assert.ok(Math.abs(s0.speed - s1.speed) < 1e-9, "damage does not change acceleration or speed");
  assert.equal(s0.x, s1.x);
  assert.equal(s0.z, s1.z);
});
