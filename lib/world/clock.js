/* ---------------------------------------------------------------------------
   Game clock, time of day and weather (Phase 2, subsystem 4).

   The model only. The renderer reads sun direction, light and fog from here and
   paints them (one HDRI, one sun, ACES — that is Phase 3). The clock keeps game
   minutes in [0, 1440); the default start is a warm late afternoon (17:00), then
   it runs a real cycle. Everything is pure and deterministic: the same elapsed
   time gives the same sky and the same weather.

   Invariants proved in scripts/test-world-clock.mjs:
     1. the clock advances continuously and wraps cleanly at the day boundary;
     2. the sun is up by day and below the horizon at night; light is 0 at night
        and peaks at noon; elevation is continuous;
     3. the default start is the warm late afternoon the brief asks for;
     4. weather always gives a finite fog >= 0 and a known tint — it never blanks
        (the sign invariant, for the sky);
     5. same elapsed time -> same time of day, sun and weather (determinism).
   --------------------------------------------------------------------------- */

export const DAY_MINUTES = 1440;
export const DEFAULT_START = 17 * 60; // 17:00, a warm late afternoon
export const DEFAULT_SPEED = 1; // game minutes per real second

// A positive remainder is already in [0, DAY_MINUTES): adding a day to it only
// rounds back up to 2880 when it sits a hair below the boundary. The old double
// modulo returned 0 there instead of 1439.9999999999998, so the clock jumped a
// whole day at noon.
const wrap = (m) => {
  const r = m % DAY_MINUTES;
  if (r >= 0) return r === 0 ? 0 : r;
  const positive = r + DAY_MINUTES;
  return positive >= DAY_MINUTES ? 0 : positive;
};

/** A fresh clock. `start` is game minutes; `speed` is game minutes per second. */
export function createClock({ start = DEFAULT_START, speed = DEFAULT_SPEED } = {}) {
  return { minutes: wrap(start), speed };
}

/** Advance by `dtSeconds` of real time. Pure: returns a new clock. */
export function advance(clock, dtSeconds) {
  const dt = Number.isFinite(dtSeconds) && dtSeconds > 0 ? dtSeconds : 0;
  return { minutes: wrap(clock.minutes + dt * clock.speed), speed: clock.speed };
}

/** The clock as a wall time + the fraction of the day elapsed. */
export function timeOfDay(clock) {
  const minutes = wrap(clock.minutes);
  return { hour: Math.floor(minutes / 60), minute: Math.floor(minutes % 60), frac: minutes / DAY_MINUTES };
}

/** Which named phase a day fraction falls in. */
export function phaseOf(frac) {
  const f = ((frac % 1) + 1) % 1;
  if (f < 0.22) return "night";
  if (f < 0.3) return "dawn";
  if (f < 0.7) return "day";
  if (f < 0.8) return "dusk";
  return "night";
}

/**
 * The sun for a day fraction: elevation in degrees (−90 at midnight, +90 at
 * noon), an east→west azimuth, a light level (0 below the horizon, 1 at noon),
 * and warmth (1 at the horizon, 0 overhead) so dawn and dusk read warm.
 */
export function sunAt(frac) {
  const f = ((frac % 1) + 1) % 1;
  const elevation = Math.sin((f - 0.25) * 2 * Math.PI) * 90; // 0 at 06:00, +90 noon, 0 at 18:00
  const azimuth = f * 360; // one full sweep a day
  const light = Math.max(0, elevation / 90);
  const warmth = elevation <= 0 ? 1 : 1 - Math.min(1, elevation / 90);
  return { elevation, azimuth, light, warmth, up: elevation > 0 };
}

/** The sun for a clock. */
export function sunFor(clock) {
  return sunAt(timeOfDay(clock).frac);
}

/* ------------------------------------------------------------------ weather */

/** The weather kinds and their fog. Fog density is always finite and >= 0. */
export const WEATHERS = {
  clear: { fog: 0.012, tint: [0.78, 0.82, 0.9] },
  cloud: { fog: 0.03, tint: [0.7, 0.72, 0.75] },
  rain: { fog: 0.055, tint: [0.55, 0.58, 0.63] },
  fog: { fog: 0.12, tint: [0.66, 0.67, 0.7] },
};

export const WEATHER_KINDS = Object.keys(WEATHERS);

/** The fog for a weather kind — never blank, always a known tint. */
export function fogFor(kind) {
  const w = WEATHERS[kind] || WEATHERS.clear;
  return { density: w.fog, tint: w.tint };
}

/* A deterministic weather for a given day and seed: weather holds for a day,
   then rolls. No randomness at read time, so the sky is reproducible. */
export function weatherForDay(dayIndex, seed = 1) {
  const n = Math.floor(Math.abs(dayIndex)) * 2654435761 + Math.floor(Math.abs(seed)) * 40503;
  return WEATHER_KINDS[n % WEATHER_KINDS.length];
}

/** The weather for a clock: which day we are on decides it. */
export function weatherFor(clock, { elapsedDays = 0, seed = 1 } = {}) {
  const kind = weatherForDay(elapsedDays, seed);
  return { kind, ...fogFor(kind) };
}
