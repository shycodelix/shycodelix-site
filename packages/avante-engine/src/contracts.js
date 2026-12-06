/* ---------------------------------------------------------------------------
   Avante Engine — contracts and heat.

   Four street contracts, one at a time, each satisfied by something the world
   already measures: gates cleared, drift points, photos taken, heat stars
   reached. A contract is a small pure state machine — `advanceContract` either
   returns the same object (no progress, so React does not re-render) or a new
   one, and it says which contract finished so the caller can pay out once.

   Heat is the other half: it rises from speed, drift and air, and it falls when
   you slow down. It is deliberately boring arithmetic — a wanted level should
   be predictable to the person being chased, not to the person chasing.
   --------------------------------------------------------------------------- */

/** @typedef {{ id: string, label: string, unit: string, target: number, reward: number, rep: number, heat: number, blurb: string }} Contract */

/** @type {Contract[]} */
export const CONTRACTS = [
  {
    id: "trial",
    label: "Midnight Time-Trial",
    unit: "gates",
    target: 3,
    reward: 900,
    rep: 40,
    heat: 1,
    blurb: "Clear three ramp gates on the boulevard before the clock cools. Airtime counts.",
  },
  {
    id: "drift",
    label: "Drift Zone",
    unit: "pts",
    target: 300,
    reward: 700,
    rep: 30,
    heat: 0,
    blurb: "Bank 300 drift points in one run. The handbrake is the whole assignment.",
  },
  {
    id: "photo",
    label: "Creator Photo-Op",
    unit: "frames",
    target: 2,
    reward: 500,
    rep: 25,
    heat: 0,
    blurb: "Frame two scenic shots in photo mode. Viewers do not pay for blur.",
  },
  {
    id: "heat",
    label: "Hot Pursuit",
    unit: "stars",
    target: 3,
    reward: 1200,
    rep: 60,
    heat: 3,
    blurb: "Reach three stars, then lose them at a mod bay. The chase is the product.",
  },
];

const BY_ID = new Map(CONTRACTS.map((contract) => [contract.id, contract]));

/** @param {unknown} id */
export function contractById(id) {
  return typeof id === "string" ? BY_ID.get(id) || null : null;
}

/**
 * The contract list for a seed. Rewards jitter by up to 20% deterministically,
 * so two seeds are worth different money but each seed is stable.
 */
export function contractsFor(seed = 0) {
  return CONTRACTS.map((contract, index) => {
    let state = ((seed >>> 0) + index * 0x9e3779b9) >>> 0;
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const sample = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return { ...contract, reward: Math.round((contract.reward * (1 + sample * 0.2)) / 50) * 50 };
  });
}

/** A fresh contract run. `done` remembers what already paid out. */
export function createContracts() {
  return { index: 0, progress: 0, done: [] };
}

const VALID_IDS = new Set(CONTRACTS.map((contract) => contract.id));

/** Stored contract state, clamped and de-duplicated. */
export function sanitizeContracts(value) {
  if (!value || typeof value !== "object") return createContracts();
  const index = Number.isFinite(value.index) ? Math.min(CONTRACTS.length - 1, Math.max(0, Math.trunc(value.index))) : 0;
  const progress = Number.isFinite(value.progress) ? Math.max(0, value.progress) : 0;
  const done = Array.isArray(value.done) ? [...new Set(value.done.filter((id) => VALID_IDS.has(id)))] : [];
  return { index, progress, done };
}

/** The active contract for a state. Always returns something. */
export function activeContract(state) {
  const safe = sanitizeContracts(state);
  return CONTRACTS[safe.index] || CONTRACTS[0];
}

/**
 * Fold one frame's numbers into the active contract.
 * @param {ReturnType<typeof createContracts>} state
 * @param {{ gates?: number, drift?: number, frames?: number, stars?: number }} event
 */
export function advanceContract(state, event = {}) {
  const safe = sanitizeContracts(state);
  const contract = CONTRACTS[safe.index] || CONTRACTS[0];
  const value = Number(event[contract.unit === "gates" ? "gates" : contract.unit === "pts" ? "drift" : contract.unit === "frames" ? "frames" : "stars"]) || 0;
  const next = Math.max(0, value);
  if (next <= safe.progress) return safe;
  if (next < contract.target) return { ...safe, progress: next };
  return {
    index: (safe.index + 1) % CONTRACTS.length,
    progress: 0,
    done: [...safe.done, contract.id],
    completed: contract.id,
  };
}

/**
 * The star gain from one event. Speed and drift and air each contribute once;
 * the caller decides how high the ceiling is.
 * @param {{ speed?: number, drift?: number, air?: number, handbrake?: boolean }} event
 */
export function heatForEvent(event = {}) {
  const speed = Number(event.speed) || 0;
  const drift = Number(event.drift) || 0;
  const air = Number(event.air) || 0;
  let stars = 0;
  if (speed >= 70) stars += 1;
  if (drift >= 140) stars += 1;
  if (air > 0) stars += 1;
  if (event.handbrake && speed >= 45) stars += 1;
  return Math.min(5, stars);
}

/** Heat falls when nothing reckless is happening. `calm` is seconds at rest. */
export function coolHeat(heat, dt, calm) {
  const current = Number.isFinite(heat) ? Math.max(0, heat) : 0;
  if (calm < 2.5) return current;
  return Math.max(0, Math.round((current - dt * 0.35) * 100) / 100);
}

/** The five-star string the HUD and pause menu share. */
export function heatLabel(heat) {
  const stars = Math.max(0, Math.min(5, Math.round(Number(heat) || 0)));
  return `${"★".repeat(stars)}${"☆".repeat(5 - stars)}`;
}

/** What clearing a bay pays for the chase contract, as a single number. */
export function starsReached(heat) {
  return Math.max(0, Math.min(5, Math.floor(Number(heat) || 0)));
}
