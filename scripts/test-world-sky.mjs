/* ---------------------------------------------------------------------------
   test-world-sky — Phase 3 feature 5 (model half): sky render parameters.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { createClock, sunAt, fogFor } from "../lib/world/clock.js";
import { skyParams, skyFor, EXPOSURE_FLOOR, AMBIENT_FLOOR } from "../lib/world/sky.js";

const weather = (kind) => ({ kind, ...fogFor(kind) });

test("INV1 — exposure and ambient never fall to black, day or night", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.constantFrom("clear", "cloud", "rain", "fog"), (f, kind) => {
      const p = skyParams(sunAt(f), weather(kind));
      assert.ok(Number.isFinite(p.exposure) && p.exposure >= EXPOSURE_FLOOR - 1e-9, `exposure floored (${p.exposure})`);
      assert.ok(Number.isFinite(p.ambient) && p.ambient >= AMBIENT_FLOOR - 1e-9, "ambient floored");
      assert.ok(p.sun.intensity >= 0, "sun intensity non-negative");
      assert.equal(p.aces, true, "ACES on");
    }),
    { numRuns: 300 },
  );
  // midnight is dim but not black
  const night = skyParams(sunAt(0), weather("clear"));
  assert.ok(Math.abs(night.exposure - EXPOSURE_FLOOR) < 1e-9, "midnight sits at the exposure floor");
  assert.equal(night.sun.intensity, 0, "the sun disc is off at midnight");
});

test("INV2 — the sun reads warm near the horizon and neutral at noon", () => {
  const dusk = skyParams(sunAt(0.72), weather("clear")).sun.color; // ~17:15, low sun
  assert.ok(dusk[0] > dusk[1] && dusk[1] > dusk[2], `warm at dusk: ${dusk.map((c) => c.toFixed(2))}`);
  const noon = skyParams(sunAt(0.5), weather("clear")).sun.color;
  assert.ok(Math.abs(noon[0] - noon[1]) < 0.1 && Math.abs(noon[1] - noon[2]) < 0.1, `neutral at noon: ${noon.map((c) => c.toFixed(2))}`);
});

test("INV3 — fog is at least the weather's, finite, colour in [0,1]", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.constantFrom("clear", "cloud", "rain", "fog"), (f, kind) => {
      const w = weather(kind);
      const p = skyParams(sunAt(f), w);
      assert.ok(Number.isFinite(p.fog.density) && p.fog.density >= w.density - 1e-9, "fog at least the weather floor");
      assert.equal(p.fog.color.length, 3);
      for (const c of p.fog.color) assert.ok(c >= 0 && c <= 1, `fog colour channel in [0,1] (${c})`);
    }),
    { numRuns: 300 },
  );
});

test("INV4 — every value is continuous across the day", () => {
  const vals = (f) => {
    const p = skyParams(sunAt(f), weather("clear"));
    return [p.exposure, p.ambient, p.sun.intensity, p.fog.density, ...p.sun.color, ...p.fog.color];
  };
  for (let f = 0; f < 1; f += 0.005) {
    const a = vals(f);
    const b = vals(f + 0.002);
    for (let i = 0; i < a.length; i += 1) assert.ok(Math.abs(a[i] - b[i]) < 0.05, `value ${i} continuous at ${f.toFixed(3)}`);
  }
});

test("INV5 — deterministic, and skyFor reads a clock", () => {
  const c = createClock();
  assert.deepEqual(skyFor(c, { elapsedDays: 0, seed: 1 }), skyFor(c, { elapsedDays: 0, seed: 1 }));
  const p = skyFor(c);
  assert.ok(p.sun.color[0] >= p.sun.color[2], "the 17:00 default sun is warm");
});
