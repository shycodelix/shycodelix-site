/* ---------------------------------------------------------------------------
   test-world-clock — Phase 2 subsystem 4: clock, time of day, weather.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import {
  DAY_MINUTES,
  DEFAULT_START,
  createClock,
  advance,
  timeOfDay,
  phaseOf,
  sunAt,
  sunFor,
  WEATHER_KINDS,
  fogFor,
  weatherForDay,
  weatherFor,
} from "../lib/world/clock.js";

test("INV1 — the clock advances continuously and wraps at the day boundary", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: DAY_MINUTES, noNaN: true }), fc.double({ min: 0, max: 600, noNaN: true }), (start, dt) => {
      const c = createClock({ start, speed: 1 });
      const n = advance(c, dt);
      assert.ok(n.minutes >= 0 && n.minutes < DAY_MINUTES, `${n.minutes} is a valid time`);
      const expected = (start + dt) % DAY_MINUTES;
      assert.ok(Math.abs(n.minutes - expected) < 1e-6, "advance is start + dt, wrapped");
    }),
    { numRuns: 300 },
  );
  // crossing midnight does not jump
  const near = createClock({ start: DAY_MINUTES - 2, speed: 1 });
  assert.ok(advance(near, 5).minutes < 4, "it wrapped past midnight, not overflowed");
  // a bad dt is ignored, not a crash
  assert.equal(advance(createClock({ start: 100, speed: 1 }), Number.NaN).minutes, 100);
});

test("INV2 — sun up by day, below at night; light 0 at night, peaks at noon", () => {
  assert.ok(sunAt(0.5).elevation > 89, "noon is overhead");
  assert.ok(Math.abs(sunAt(0.5).light - 1) < 1e-6, "noon light is full");
  assert.ok(sunAt(0).elevation < -89 && sunAt(0).light === 0, "midnight is below the horizon, dark");
  assert.ok(sunAt(0.0).up === false && sunAt(0.5).up === true);
  fc.assert(
    fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (f) => {
      const s = sunAt(f);
      assert.ok(s.light >= 0 && s.light <= 1, "light is a fraction");
      assert.ok(s.elevation >= -90 - 1e-9 && s.elevation <= 90 + 1e-9, "elevation in range");
      if (s.elevation <= 0) assert.equal(s.light, 0, "no light below the horizon");
    }),
    { numRuns: 200 },
  );
  // continuity: a tiny step in time is a tiny step in elevation
  for (let f = 0; f < 1; f += 0.01) {
    assert.ok(Math.abs(sunAt(f + 0.001).elevation - sunAt(f).elevation) < 1, "elevation is continuous");
  }
});

test("INV3 — the default start is a warm late afternoon", () => {
  const c = createClock();
  const t = timeOfDay(c);
  assert.equal(t.hour, 17, "17:00");
  assert.equal(DEFAULT_START, 17 * 60);
  assert.equal(phaseOf(t.frac), "dusk", "late afternoon reads as dusk");
  const s = sunFor(c);
  assert.ok(s.up, "the sun is still up");
  assert.ok(s.elevation < 45 && s.elevation > 0, "but low");
  assert.ok(s.warmth > 0.5, "and warm");
});

test("INV4 — weather always gives a finite fog >= 0 and a known tint", () => {
  for (const kind of WEATHER_KINDS) {
    const f = fogFor(kind);
    assert.ok(Number.isFinite(f.density) && f.density >= 0, `${kind} fog is finite and non-negative`);
    assert.equal(f.tint.length, 3, `${kind} has an RGB tint`);
    for (const ch of f.tint) assert.ok(ch >= 0 && ch <= 1, "tint channels are fractions");
  }
  // an unknown kind falls back to clear, never blank
  assert.deepEqual(fogFor("blizzard"), fogFor("clear"));
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 9999 }), fc.integer({ min: 1, max: 9999 }), (day, seed) => {
      const w = weatherFor({ minutes: 0, speed: 1 }, { elapsedDays: day, seed });
      assert.ok(WEATHER_KINDS.includes(w.kind), "a known kind");
      assert.ok(w.density >= 0 && Number.isFinite(w.density), "finite fog");
    }),
    { numRuns: 200 },
  );
});

test("INV5 — determinism: same elapsed -> same time, sun and weather", () => {
  const a = advance(createClock({ start: 300, speed: 2 }), 123.5);
  const b = advance(createClock({ start: 300, speed: 2 }), 123.5);
  assert.deepEqual(a, b);
  assert.deepEqual(sunFor(a), sunFor(b));
  assert.equal(weatherForDay(7, 3), weatherForDay(7, 3));
  assert.deepEqual(weatherFor(a, { elapsedDays: 4, seed: 9 }), weatherFor(b, { elapsedDays: 4, seed: 9 }));
});
