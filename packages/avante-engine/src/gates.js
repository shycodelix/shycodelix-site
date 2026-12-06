/* ---------------------------------------------------------------------------
   Avante Engine — the boulevard gates.

   The time-trial contract counts gates, not launches: three hoops on the
   boulevard, in order, that the coupe has to pass through. The geometry and the
   rule live here together, so the renderer draws exactly the hoops the sim
   checks and neither can quietly disagree.
   --------------------------------------------------------------------------- */

/**
 * Three gates along the boulevard, east to west. `r` is the radius the car's
 * centre has to come within; a gate is a hoop, not a wall, so it has no collider.
 * @type {{ id: string, x: number, z: number, r: number, label: string }[]}
 */
// Placed on the clear stretches of the lane: between the street lamp and the
// ramp, east of the parked coupe, and past the bench. None of them covers the
// coupe's spawn, so entering the car never clears a gate for free.
export const GATES = [
  { id: "gate-west", x: 4.6, z: 9.6, r: 1.3, label: "West gate" },
  { id: "gate-mid", x: 10.2, z: 9.6, r: 1.3, label: "Mid gate" },
  { id: "gate-east", x: 14.0, z: 9.6, r: 1.3, label: "East gate" },
];

const BY_ID = new Map(GATES.map((gate) => [gate.id, gate]));

export function gateById(id) {
  return typeof id === "string" ? BY_ID.get(id) || null : null;
}

/**
 * The gate a position passes, if any, ignoring the ones already cleared.
 * Returns the gate or null; a caller decides what a pass means.
 */
export function gateAt(x, z, cleared = [], gates = GATES) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const done = new Set(cleared);
  for (const gate of gates) {
    if (done.has(gate.id)) continue;
    if (Math.hypot(x - gate.x, z - gate.z) <= gate.r) return gate;
  }
  return null;
}

/** How many of the gates are cleared, for the contract's progress bar. */
export function gatesCleared(cleared, gates = GATES) {
  const done = new Set(cleared);
  return gates.filter((gate) => done.has(gate.id)).length;
}
