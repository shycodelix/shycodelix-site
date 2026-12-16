/* ---------------------------------------------------------------------------
   Sky render parameters (Phase 3, feature 5 — the model half).

   The day/night + weather model is the Phase-2 clock (`clock.js`): it gives sun
   elevation, light and warmth, and a weather fog. This turns those into the
   concrete numbers the renderer sets on one sun, one HDRI and ACES tone mapping:
   an exposure, a sun colour and intensity, an ambient level, and a fog density
   and colour. The render wiring (actually setting them on three.js, with
   before/after frame numbers at 390 and 1440) is the CI pass; this half is pure
   and testable.

   Invariants proved in scripts/test-world-sky.mjs:
     1. exposure and ambient are finite and never fall to black (a floor > 0),
        day or night — the sky never blanks;
     2. the sun reads warm near the horizon (r > g > b) and neutral at noon;
     3. fog density is at least the weather's, finite, with a colour in [0,1];
     4. every value is continuous across the day — no popping;
     5. the mapping is deterministic.
   --------------------------------------------------------------------------- */

import { sunFor, weatherFor } from "./clock.js";

export const EXPOSURE_FLOOR = 0.25; // ACES exposure never drops below this (night)
export const EXPOSURE_DAY = 1.0;
export const AMBIENT_FLOOR = 0.12;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** Sun colour for a warmth 0 (overhead/neutral) … 1 (horizon/warm). */
function sunColor(warmth) {
  const w = clamp01(warmth);
  return [1, lerp(1, 0.62, w), lerp(0.98, 0.32, w)]; // white → warm amber
}

/** The render parameters for a given sun + weather. Pure. */
export function skyParams(sun, weather) {
  const light = clamp01(sun.light); // 0 night … 1 noon
  const exposure = lerp(EXPOSURE_FLOOR, EXPOSURE_DAY, light);
  const ambient = lerp(AMBIENT_FLOOR, 0.6, light);
  const sunIntensity = light; // 0 at/below the horizon, rising to 1 at noon — continuous, bounded slope (no pop)
  const base = weather ? weather.density : 0.012;
  // thicker weather and darker sky both raise fog a little, but it starts at the weather's floor
  const fogDensity = base * (1 + 0.4 * (1 - light));
  const tint = weather && weather.tint ? weather.tint : [0.78, 0.82, 0.9];
  const fogColor = tint.map((c) => clamp01(c * lerp(0.5, 1, light))); // fog darkens at night, never negative
  return {
    aces: true,
    exposure,
    ambient,
    sun: { color: sunColor(sun.warmth), intensity: sunIntensity, elevation: sun.elevation, azimuth: sun.azimuth },
    fog: { density: fogDensity, color: fogColor },
  };
}

/** The render parameters straight from a clock. */
export function skyFor(clock, weatherOpts = {}) {
  return skyParams(sunFor(clock), weatherFor(clock, weatherOpts));
}
