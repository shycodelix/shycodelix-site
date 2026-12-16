/* ---------------------------------------------------------------------------
   Minimap, compass and interaction prompts (Phase 3, feature 8 — model half).

   The maths the HUD draws: a compass heading and its cardinal, a radar-style
   projection of a world point onto a round minimap (a point past the edge is
   pinned to the rim, never drawn outside), and interaction prompts that are
   hidden by default and only appear when the player is next to something. The
   renderer draws the dots and the prompt; this half is pure.

   Invariants proved in scripts/test-world-minimap.mjs:
     1. a compass heading wraps into [0,360) and names the right cardinal at N,
        E, S, W and the diagonals;
     2. the centre projects to the middle; a point in range scales linearly and
        stays within the radius; a point past the edge pins to exactly the rim;
     3. interaction prompts are hidden by default — no target, nothing shown;
     4. the maths are deterministic.
   --------------------------------------------------------------------------- */

const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const TAU = Math.PI * 2;

/** Normalise an angle in radians to degrees in [0,360). North is 0, clockwise. */
export function headingDegrees(yaw) {
  const deg = ((yaw / TAU) * 360) % 360;
  return (deg + 360) % 360;
}

/** The cardinal for a heading in degrees. */
export function cardinal(deg) {
  const d = ((deg % 360) + 360) % 360;
  return DIRS[Math.round(d / 45) % 8];
}

/** A compass reading from a yaw. */
export function compass(yaw) {
  const degrees = headingDegrees(yaw);
  return { degrees, cardinal: cardinal(degrees) };
}

/**
 * Project a world point onto a round minimap centred on the player. Returns
 * `{ x, y, onEdge }` in minimap pixels from its centre (x east, y north). A
 * point beyond `radius` is pinned to the rim (`onEdge:true`), never past it.
 */
export function minimapProject(point, center, { scale = 1, radius = 60 } = {}) {
  let x = ((point.x ?? 0) - (center.x ?? 0)) * scale;
  let y = ((point.z ?? 0) - (center.z ?? 0)) * scale;
  const dist = Math.hypot(x, y);
  let onEdge = false;
  if (dist > radius) {
    const k = radius / dist;
    x *= k;
    y *= k;
    onEdge = true;
  }
  return { x, y, onEdge };
}

/**
 * The interaction prompt for whatever the player is near. Hidden by default: a
 * null/absent target yields `{ visible:false }`. A target yields its label.
 */
export function interactionPrompt(target) {
  if (!target) return { visible: false, label: "" };
  return { visible: true, label: target.prompt || target.label || "Interact", key: target.key || "E" };
}
