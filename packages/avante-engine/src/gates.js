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

/* ---------- the run: cleared hoops and a stopwatch, per seed ---------- */

/** The gate ids, for the save's allow-list. */
export const GATE_IDS = GATES.map((gate) => gate.id);

/** How many seeds keep a stored run. A cache, not a museum. */
export const TRIAL_SEEDS = 6;

const CLOCK_CEILING = 3600;

/** How many finished times a seed keeps. A board of the fastest, not a log. */
export const TRIAL_TIMES = 5;

/** A fresh run on one seed: no hoops, a clock at zero, no best time yet. */
export function createTrial(seed = "") {
  return { seed: String(seed || "").slice(0, 24), gates: [], elapsed: 0, best: null, runs: 0, times: [] };
}

/**
 * A stored run, clamped and de-duplicated. Like the save, a bad field falls
 * back alone: a hand-edited clock cannot erase the hoops you cleared.
 */
export function sanitizeTrial(value, seed = "") {
  const run = value && typeof value === "object" ? value : {};
  const key = typeof seed === "string" && seed ? seed : typeof run.seed === "string" ? run.seed : "";
  const gates = Array.isArray(run.gates)
    ? [...new Set(run.gates.filter((id) => GATE_IDS.includes(id)))]
    : [];
  const elapsed = Number.isFinite(run.elapsed) ? Math.min(CLOCK_CEILING, Math.max(0, run.elapsed)) : 0;
  const best = Number.isFinite(run.best) && run.best > 0 ? Math.min(CLOCK_CEILING, run.best) : null;
  const runs = Number.isFinite(run.runs) ? Math.min(9999, Math.max(0, Math.trunc(run.runs))) : 0;
  const times = Array.isArray(run.times)
    ? [...new Set(run.times
      .filter((time) => Number.isFinite(time) && time > 0)
      .map((time) => Math.round(Math.min(CLOCK_CEILING, time) * 100) / 100))]
      .sort((a, b) => a - b)
      .slice(0, TRIAL_TIMES)
    : [];
  return {
    seed: key.slice(0, 24),
    gates,
    elapsed: Math.round(elapsed * 100) / 100,
    best: best === null ? null : Math.round(best * 100) / 100,
    runs,
    times,
  };
}

/** The stored run for a seed, or a clean one. */
export function trialFor(trials, seed) {
  const map = trials && typeof trials === "object" ? trials : {};
  const run = typeof seed === "string" && Object.hasOwn(map, seed) ? map[seed] : null;
  return sanitizeTrial(run, seed);
}

/** Store one run under its seed, keeping the newest `cap` seeds. */
export function withTrial(trials, trial, cap = TRIAL_SEEDS) {
  const run = sanitizeTrial(trial, trial?.seed);
  const map = {};
  if (trials && typeof trials === "object") {
    for (const [seed, value] of Object.entries(trials)) map[seed] = value;
  }
  map[run.seed] = { gates: run.gates, elapsed: run.elapsed, best: run.best, runs: run.runs, times: run.times };
  const seeds = Object.keys(map);
  // Insertion order is age order: a new run appends, so drop from the front.
  while (seeds.length > Math.max(1, cap)) delete map[seeds.shift()];
  return map;
}

/** Add one cleared hoop to a run; a gate it already has changes nothing. */
export function clearTrialGate(trial, gateId) {
  const run = sanitizeTrial(trial, trial?.seed);
  if (!GATE_IDS.includes(gateId) || run.gates.includes(gateId)) return run;
  return { ...run, gates: [...run.gates, gateId] };
}

/**
 * Finish a run: the clock becomes the best time if it beat it, and the hoops
 * reset so the lane is ready for the next attempt.
 */
export function finishTrial(trial) {
  const run = sanitizeTrial(trial, trial?.seed);
  if (!(run.elapsed > 0)) return { ...run, gates: [], elapsed: 0 };
  const best = run.best === null ? run.elapsed : Math.min(run.best, run.elapsed);
  return {
    ...run,
    gates: [],
    elapsed: 0,
    best,
    runs: run.runs + 1,
    // Fastest first: the board is your five best laps on this seed. A slower
    // finish still counts as a run, but it does not push a faster one out.
    times: [...new Set([run.elapsed, ...run.times])].sort((a, b) => a - b).slice(0, TRIAL_TIMES),
  };
}

/** The HUD's clock: `mm:ss.cc`, because a time trial is won in hundredths. */
export function trialClock(seconds) {
  const total = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(total / 60);
  const whole = Math.floor(total % 60);
  const hundredths = Math.floor((total * 100) % 100);
  return `${String(minutes).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}
