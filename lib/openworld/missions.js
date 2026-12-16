/* ---------------------------------------------------------------------------
   The district's three side activities, as pure functions.

   A mission is a target and a way to read the world's stats; the component owns
   the hype, the sound and the copy. Keeping the progression here means it can be
   tested without a canvas, which is the only reason the drift payout survived
   the last pass with its arithmetic intact.

   Progress never goes backwards within a mission (`max`), completing one moves
   to the next, and the air mission counts launches *since it became active*
   rather than for the session — otherwise a visitor who had already jumped eight
   times would finish it the moment it appeared.
   --------------------------------------------------------------------------- */

export const MISSIONS = Object.freeze([
  Object.freeze({
    id: "drift",
    label: "DRIFT 300 IN ONE SLIDE",
    short: "Drift",
    target: 300,
    unit: "pts",
    read: (stats) => stats.drift || 0,
  }),
  Object.freeze({
    id: "speed",
    label: "REACH 120 KM/H",
    short: "Top speed",
    target: 120,
    unit: "km/h",
    read: (stats) => stats.speed || 0,
  }),
  Object.freeze({
    id: "air",
    label: "THREE RAMP LAUNCHES",
    short: "Air",
    target: 3,
    unit: "launches",
    read: (stats) => stats.air || 0,
  }),
]);

export function createMissions() {
  return { index: 0, progress: 0, baseline: 0, done: [] };
}

export function missionAt(state) {
  return MISSIONS[(state?.index || 0) % MISSIONS.length];
}

/**
 * Fold the world's stats into the active mission.
 *
 * Returns the *same object* when nothing moved, so a caller in a 4 Hz interval
 * can skip a React render with `===`. Returns a new object on progress or
 * completion, with `completed` telling the caller whether to celebrate.
 */
export function advanceMissions(state, stats) {
  const current = state || createMissions();
  const mission = missionAt(current);
  const raw = mission.read(stats || {});
  const value = mission.id === "air" ? Math.max(0, raw - (current.baseline || 0)) : Math.max(0, raw);
  const progress = Math.min(mission.target, Math.max(current.progress || 0, Math.round(value)));

  if (progress < mission.target) {
    return progress === current.progress ? current : { ...current, progress };
  }

  return {
    index: (current.index + 1) % MISSIONS.length,
    progress: 0,
    // The next mission starts counting launches from here.
    baseline: stats?.air || 0,
    done: [...(current.done || []), mission.id],
  };
}

/** Clamp a stored mission into something `advanceMissions` can trust. */
export function sanitizeMissions(value) {
  if (!value || typeof value !== "object") return createMissions();
  const index = Number.isInteger(value.index) && value.index >= 0 ? value.index % MISSIONS.length : 0;
  const progress = Number.isFinite(value.progress) ? Math.max(0, Math.round(value.progress)) : 0;
  const baseline = Number.isFinite(value.baseline) ? Math.max(0, Math.round(value.baseline)) : 0;
  const done = Array.isArray(value.done)
    ? [...new Set(value.done.filter((id) => MISSIONS.some((mission) => mission.id === id)))]
    : [];
  return { index, progress, baseline, done };
}
