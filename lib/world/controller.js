/* ---------------------------------------------------------------------------
   Third-person character controller (Phase 2, subsystem 5).

   The model only — no three.js. A step takes the current state, an input and a
   real dt, and returns new state: the body walks/runs/jumps/crouches on the
   floor, the camera follows with weight (it eases, never snaps) and pushes its
   FOV with speed, and both the body and the camera are kept honest by the
   subsystem-3 resolver — neither ends inside a solid or past the room bound, so
   the camera never passes through a wall.

   Invariants proved in scripts/test-world-controller.mjs:
     1. the body never ends inside a solid or past the bound (walk honesty);
     2. stance speeds order crouch < walk < run;
     3. a jump only leaves the ground when grounded; gravity returns it; it lands
        back on the floor and never falls through it;
     4. the camera has weight — it eases a fraction toward its target, never
        overshoots, and converges when the body is still;
     5. the FOV pushes up with speed and eases back to base, always in range;
     6. the camera is honest too — never inside a solid or past the bound;
     7. a step is deterministic.
   --------------------------------------------------------------------------- */

import { step as moveStep, resolve as resolvePoint } from "./physics.js";

export const WALK = 2.2; // m/s
export const RUN = 4.4;
export const CROUCH_SPEED = 1.1;
export const GRAVITY = -18; // m/s^2
export const JUMP = 6; // m/s impulse
export const GROUND_Y = 0;
export const EYE_STAND = 1.6;
export const EYE_CROUCH = 1.1;
export const BODY_R = 0.3;
export const CAM_R = 0.2;
export const CAM_DIST = 3; // metres behind
export const FOV_BASE = 56;
export const FOV_PUSH = 10; // degrees added at full speed
export const FOV_MAX = FOV_BASE + FOV_PUSH;
const POS_TAU = 0.12; // camera follow time constant (s)
const FOV_TAU = 0.25;

/** A smoothing fraction for a time constant — dt-correct, always in [0,1). */
const smoothing = (dt, tau) => 1 - Math.exp(-Math.max(0, dt) / tau);

/** A fresh controller at a spawn point. */
export function createController({ x = 0, z = 0, y = GROUND_Y } = {}) {
  return {
    pos: { x, y, z },
    vy: 0,
    grounded: y <= GROUND_Y + 1e-9,
    stance: "stand",
    speed: 0,
    cam: { x, z: z + CAM_DIST, fov: FOV_BASE },
  };
}

/** The speed a stance/input asks for. Crouch overrides run. */
export function speedFor(input) {
  if (input.crouch) return CROUCH_SPEED;
  if (input.run) return RUN;
  return WALK;
}

/** Eye height for a stance. */
export function eyeHeight(stance) {
  return stance === "crouch" ? EYE_CROUCH : EYE_STAND;
}

/**
 * Advance the controller by `dt` seconds under `input`, against the world's
 * static `solids` and `bound`. Pure: returns new state.
 *
 * input: { move:{x,z} in [-1,1], run, jump, crouch }
 */
export function controllerStep(state, input = {}, dt = 1 / 60, world = {}) {
  const solids = world.solids || [];
  const bound = world.bound || null;
  const step = Math.max(0, Number.isFinite(dt) ? dt : 0);

  // --- stance + desired horizontal velocity ---
  const stance = input.crouch ? "crouch" : "stand";
  const speed = speedFor(input);
  const mv = input.move || { x: 0, z: 0 };
  const len = Math.hypot(mv.x || 0, mv.z || 0);
  const nx = len > 1 ? mv.x / len : mv.x || 0; // clamp to unit so diagonals aren't faster
  const nz = len > 1 ? mv.z / len : mv.z || 0;

  // --- horizontal move, kept honest by the resolver ---
  const from = { x: state.pos.x, z: state.pos.z };
  const want = { x: from.x + nx * speed * step, z: from.z + nz * speed * step };
  const landed = moveStep(from, want, BODY_R, solids, bound);
  const movedDist = Math.hypot(landed.x - from.x, landed.z - from.z);
  const actualSpeed = step > 0 ? movedDist / step : 0;

  // --- vertical: jump impulse, gravity, land on the floor ---
  let vy = state.vy;
  let grounded = state.grounded;
  if (grounded && input.jump) {
    vy = JUMP;
    grounded = false;
  }
  vy += GRAVITY * step;
  let y = state.pos.y + vy * step;
  if (y <= GROUND_Y) {
    y = GROUND_Y;
    vy = 0;
    grounded = true;
  }

  // --- camera: ease toward a point behind the body (weight), then stay honest ---
  const target = { x: landed.x, z: landed.z + CAM_DIST };
  const s = smoothing(step, POS_TAU);
  const eased = { x: state.cam.x + (target.x - state.cam.x) * s, z: state.cam.z + (target.z - state.cam.z) * s };
  const camHonest = resolvePoint(eased.x, eased.z, CAM_R, solids, bound);

  // --- FOV pushes with speed, eases back ---
  const fovTarget = FOV_BASE + FOV_PUSH * Math.min(1, actualSpeed / RUN);
  const fs = smoothing(step, FOV_TAU);
  const fov = state.cam.fov + (fovTarget - state.cam.fov) * fs;

  return {
    pos: { x: landed.x, y, z: landed.z },
    vy,
    grounded,
    stance,
    speed: actualSpeed,
    eye: eyeHeight(stance),
    moving: movedDist > 1e-6,
    cam: { x: camHonest.x, z: camHonest.z, fov: Math.min(FOV_MAX, Math.max(FOV_BASE, fov)) },
    // exposed for tests/renderer: where the camera wanted to be before honesty
    _camTarget: target,
    _camEased: eased,
  };
}
