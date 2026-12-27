/* ---------------------------------------------------------------------------
   Arcade vehicles (Phase 3, feature 1).

   The driving model only — no three.js. A car is a point with a heading, a
   speed and a damage level. driveStep applies throttle, steering, brakes and
   the handbrake, moves the car along its heading, and keeps it honest through
   the subsystem-3 resolver (a wall stops it and adds a little damage). Two CC0
   car presets give the numbers; the glTF bodies are added in the render pass,
   each in docs/assets-ledger.md — no car here ships a binary.

   Invariants proved in scripts/test-world-vehicles.mjs:
     1. a car at rest with no throttle stays at rest; speed decays to 0 (drag);
     2. speed is bounded: never over the preset top speed, never past the reverse
        cap; brake and handbrake only ever slow it;
     3. you cannot steer a parked car — heading only changes while moving;
     4. the car never ends inside a solid or past the bound; a hit adds damage;
     5. damage only ever rises, is capped at 1, and cuts the top speed;
     6. enter/exit: you cannot enter an occupied car; exit drops you clear of it;
     7. a step is deterministic.
   --------------------------------------------------------------------------- */

import { step as moveStep } from "./physics.js";

/** Two CC0 presets. `asset` names the glTF to vendor in the render pass. */
export const CARS = {
  hatch: { name: "Hatch", top: 14, reverse: 4, engine: 9, brake: 18, drag: 0.8, grip: 2.2, half: 0.9, asset: "kenney/hatchback (CC0) — pending render pass" },
  coupe: { name: "Coupe", top: 20, reverse: 5, engine: 12, brake: 16, drag: 0.6, grip: 1.8, half: 1.0, asset: "quaternius/coupe (CC0) — pending render pass" },
};

export const DAMAGE_CAP = 1;
const HANDBRAKE_GRIP = 2.6; // sharper turn-in, but it scrubs speed hard
const HANDBRAKE_SCRUB = 10;
// Track A bounded handling: steering authority ramps from a crawl to full at
// CREEP_SPEED, so a car creeping at 0.05 m/s cannot pivot on the spot; wet road
// keeps 72% of grip and 75% of braking so it turns less and brakes longer.
const CREEP_SPEED = 3;
const WET_GRIP = 0.72;
const WET_BRAKE = 0.75;
// Wet turns scrub a small share of speed per second; dry turns and wet straights
// are untouched, so the rest of the lane model keeps its exact numbers.
const WET_TURN_SCRUB = 0.08;
// Damage cuts steering grip; damage 0 leaves every existing handling number exact.
const DAMAGE_GRIP = 0.5;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** A fresh car of a preset at a spot, facing `heading` radians. */
export function createCar(preset = "hatch", { x = 0, z = 0, heading = 0 } = {}) {
  const spec = CARS[preset] || CARS.hatch;
  return { preset, spec, x, z, heading, speed: 0, damage: 0, driver: null };
}

/** Top speed after damage: a wrecked car (damage 1) tops out at 40% of new. */
export function topSpeed(car) {
  return car.spec.top * (1 - 0.6 * car.damage);
}

/**
 * Advance a car by `dt` under `input` against static `solids` and `bound`.
 * input: { throttle in [-1,1], steer in [-1,1], brake in [0,1], handbrake }.
 * Pure: returns a new car.
 */
export function driveStep(car, input = {}, dt = 1 / 60, world = {}) {
  const step = Math.max(0, Number.isFinite(dt) ? dt : 0);
  const spec = car.spec;
  const throttle = clamp(input.throttle || 0, -1, 1);
  const steer = clamp(input.steer || 0, -1, 1);
  const brake = clamp(input.brake || 0, 0, 1);
  const handbrake = !!input.handbrake;

  // --- longitudinal: engine, drag, brakes, handbrake scrub ---
  let speed = car.speed + throttle * spec.engine * step;
  speed -= spec.drag * speed * step; // drag always opposes motion
  const wet = world.wet === true || world.surface === "wet";
  if (brake) speed -= Math.sign(speed) * Math.min(Math.abs(speed), spec.brake * brake * (wet ? WET_BRAKE : 1) * step);
  if (handbrake) speed -= Math.sign(speed) * Math.min(Math.abs(speed), HANDBRAKE_SCRUB * step);
  if (wet && steer && Math.abs(speed) > 1e-3) {
    speed -= Math.sign(speed) * Math.abs(steer) * Math.abs(speed) * WET_TURN_SCRUB * step;
  }
  if (Math.abs(speed) < 1e-3) speed = 0; // settle to rest, no drift
  speed = clamp(speed, -spec.reverse, topSpeed(car));

  // --- heading: only turns while moving; faster = less twitchy; handbrake bites ---
  let heading = car.heading;
  if (Math.abs(speed) > 1e-3) {
    const grip = (handbrake ? HANDBRAKE_GRIP : spec.grip) * (wet ? WET_GRIP : 1) * (1 - DAMAGE_GRIP * car.damage);
    const creep = Math.min(1, Math.abs(speed) / CREEP_SPEED);
    const effect = (grip / (1 + Math.abs(speed) * 0.15)) * creep;
    heading += steer * effect * Math.sign(speed) * step;
  }

  // --- move along heading, kept honest; a wall stops it and adds damage ---
  const from = { x: car.x, z: car.z };
  const want = { x: from.x + Math.sin(heading) * speed * step, z: from.z + Math.cos(heading) * speed * step };
  const landed = moveStep(from, want, spec.half, world.solids || [], world.bound || null);
  let damage = car.damage;
  let outSpeed = speed;
  if (landed.hit) {
    const wanted = Math.hypot(want.x - from.x, want.z - from.z);
    const got = Math.hypot(landed.x - from.x, landed.z - from.z);
    const lost = Math.max(0, wanted - got); // how much the wall ate
    damage = clamp(damage + (lost / step) * 0.02, 0, DAMAGE_CAP);
    outSpeed = Math.sign(speed) * got / step; // crashed speed is the speed we actually made
  }

  return { ...car, x: landed.x, z: landed.z, heading, speed: outSpeed, damage };
}

/** Put a driver in a car. Refused if already occupied. */
export function enterCar(car, who) {
  if (car.driver) return { ok: false, line: "That car is taken." };
  return { ok: true, car: { ...car, driver: who } };
}

/** Get out. Drops the driver one car-length to the car's left, clear of it. */
export function exitCar(car) {
  if (!car.driver) return { ok: false, line: "No one is driving." };
  const left = car.heading - Math.PI / 2;
  const at = { x: car.x + Math.sin(left) * (car.spec.half + 0.6), z: car.z + Math.cos(left) * (car.spec.half + 0.6) };
  return { ok: true, car: { ...car, driver: null }, at };
}
