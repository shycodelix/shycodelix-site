/* ---------------------------------------------------------------------------
   One run of the expressway: the clock, the finish, the pause and the result.

   A cabinet run has an end. Without one the mileage climbs for ever and the
   player has no reason to look at the clock; with one, the timer is the rival
   that never overtakes you. Three minutes or the course's distance, whichever
   comes first, and a result the player can race again from.

   Pure state, so the gate can run a whole race in a millisecond and a paused
   frame cannot count towards the time.
   --------------------------------------------------------------------------- */

/** A run lasts this long, in milliseconds. */
export const RACE_MS = 180_000;

/** ...or this far, in metres. The Wangan course is 5.2 km; this is its length. */
export const DISTANCE_GOAL = 5_200;

export function createRace(startedAt = 0) {
  return { startedAt, elapsed: 0, paused: false, finished: false, reason: null, distance: 0 };
}

/**
 * One frame.
 *
 * A paused or finished run takes no time and no distance: `dtMs` is dropped on
 * the floor, so a paused tab cannot advance the clock, which is the whole point
 * of a pause. `elapsed` stops at the limit rather than passing it.
 */
export function stepRace(race, dtMs, distance) {
  if (!race) return race;
  const at = Number.isFinite(distance) ? Math.max(0, distance) : race.distance;
  if (race.finished || race.paused) return { ...race, distance: at };
  const elapsed = race.elapsed + Math.max(0, Number.isFinite(dtMs) ? dtMs : 0);
  const there = at >= DISTANCE_GOAL;
  const timeUp = elapsed >= RACE_MS;
  return {
    ...race,
    elapsed: Math.min(elapsed, RACE_MS),
    distance: at,
    finished: there || timeUp,
    reason: there ? "distance" : timeUp ? "time" : null,
  };
}

export function pauseRace(race) {
  return race && !race.finished ? { ...race, paused: true } : race;
}

export function resumeRace(race) {
  return race ? { ...race, paused: false } : race;
}

export function togglePause(race) {
  if (!race || race.finished) return race;
  return race.paused ? resumeRace(race) : pauseRace(race);
}

export function remainingMs(race) {
  return Math.max(0, RACE_MS - (race?.elapsed || 0));
}

/** `m:ss`, the way a cabinet counts down. */
export function formatClock(ms) {
  const total = Math.max(0, Math.round((Number.isFinite(ms) ? ms : 0) / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** What the result screen reads, and what the card is written from. */
export function raceResult(race) {
  return {
    finished: Boolean(race?.finished),
    reason: race?.reason || null,
    elapsedMs: race?.elapsed || 0,
    clock: formatClock(race?.elapsed || 0),
    distance: Math.round(race?.distance || 0),
  };
}
