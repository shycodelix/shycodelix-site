/* ---------------------------------------------------------------------------
   Streets: traffic and pedestrians (Phase 3, feature 2).

   The model only. A lane is a polyline; an agent (a car or a pedestrian) rides
   it by distance `s`. A step moves every agent forward, but never closer than a
   gap to the agent ahead (car-following), and never past a closed signal's stop
   line. Cars ride road lanes, pedestrians ride sidewalk lanes and cross only
   when the crossing is open. Deterministic: the same agents and signals step to
   the same places.

   Invariants proved in scripts/test-world-traffic.mjs:
     1. an agent stays on its lane — its position is on the polyline, between the
        ends, and `s` never runs backward or past the lane end;
     2. car-following keeps the gap: agents that start a gap apart never close
        below it (no overlap, no tailgating through each other);
     3. a closed signal stops agents before its stop line — none crosses on red;
     4. a pedestrian never stands on the road while its crossing is closed;
     5. speeds stay within [0, the type's limit];
     6. a step is deterministic.
   --------------------------------------------------------------------------- */

export const LIMITS = { car: 12, ped: 1.4 }; // m/s
export const GAP = { car: 2.5, ped: 0.6 }; // m to the agent ahead

/** Total length of a lane polyline. */
export function laneLength(lane) {
  let total = 0;
  for (let i = 1; i < lane.points.length; i += 1) {
    total += Math.hypot(lane.points[i].x - lane.points[i - 1].x, lane.points[i].z - lane.points[i - 1].z);
  }
  return total;
}

/** The point and heading at distance `s` along a lane (clamped to its ends). */
export function positionAt(lane, s) {
  const pts = lane.points;
  const len = laneLength(lane);
  const d = Math.min(len, Math.max(0, s));
  let acc = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.z - a.z);
    if (d <= acc + seg || i === pts.length - 1) {
      const k = seg > 0 ? Math.min(1, (d - acc) / seg) : 0;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, heading: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    acc += seg;
  }
  const last = pts[pts.length - 1];
  return { x: last.x, z: last.z, heading: 0 };
}

/** A new agent on a lane. */
export function createAgent(laneId, { s = 0, type = "car" } = {}) {
  return { laneId, s, speed: 0, type };
}

/**
 * Advance every agent by `dt`. `lanes` is a map of laneId → lane. `signals` is a
 * map of laneId → { stopAt, open } (a closed signal halts agents at `stopAt`).
 * Pure: returns a new, laneId-then-s sorted agent array.
 */
export function stepAgents(agents, dt, lanes, signals = {}) {
  const step = Math.max(0, Number.isFinite(dt) ? dt : 0);
  // sort a copy by lane then position so each agent can see the one ahead
  const sorted = [...agents].sort((a, b) => (a.laneId < b.laneId ? -1 : a.laneId > b.laneId ? 1 : a.s - b.s));
  const out = sorted.map((a) => ({ ...a }));
  for (let i = 0; i < out.length; i += 1) {
    const agent = out[i];
    const lane = lanes[agent.laneId];
    const limit = LIMITS[agent.type] ?? LIMITS.car;
    const gap = GAP[agent.type] ?? GAP.car;
    let ceiling = laneLength(lane);
    // the nearest agent ahead on the same lane
    const ahead = out.find((o, j) => j > i && o.laneId === agent.laneId && o.s >= agent.s);
    if (ahead) ceiling = Math.min(ceiling, ahead.s - gap);
    // a closed signal stops agents at its line
    const sig = signals[agent.laneId];
    if (sig && !sig.open && agent.s <= sig.stopAt) ceiling = Math.min(ceiling, sig.stopAt);
    const nextS = Math.max(agent.s, Math.min(agent.s + limit * step, ceiling));
    agent.speed = step > 0 ? (nextS - agent.s) / step : 0;
    agent.s = nextS;
  }
  return out;
}

/** The world position of an agent, for the renderer. */
export function agentPosition(agent, lanes) {
  return positionAt(lanes[agent.laneId], agent.s);
}
