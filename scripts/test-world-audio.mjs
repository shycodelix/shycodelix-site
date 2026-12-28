/* ---------------------------------------------------------------------------
   test-world-audio — Phase 3 feature 6 (model half): the sound mixer.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { CHANNELS, createMixer, toggleMute, setMaster, setChannel, effectiveGain, mixSnapshot } from "../lib/world/audio.js";

test("INV1 — starts muted; while muted every effective gain is 0", () => {
  const m = createMixer();
  assert.equal(m.muted, true, "muted by default");
  for (const ch of CHANNELS) assert.equal(effectiveGain(m, ch), 0, `${ch} silent while muted`);
  // even cranking a channel up changes nothing while muted
  const loud = setChannel(setMaster(m, 1), "engine", 1);
  assert.equal(effectiveGain(loud, "engine"), 0, "still silent while muted");
});

test("INV2 — one toggle unmutes; effective = master × channel", () => {
  let m = toggleMute(createMixer());
  assert.equal(m.muted, false);
  m = setMaster(m, 0.5);
  m = setChannel(m, "radio", 0.8);
  assert.ok(Math.abs(effectiveGain(m, "radio") - 0.4) < 1e-9, "0.5 × 0.8 = 0.4");
  assert.equal(toggleMute(m).muted, true, "toggle again re-mutes");
});

test("INV3 — channel gains clamp to [0,1]; unknown channel ignored", () => {
  fc.assert(
    fc.property(fc.constantFrom(...CHANNELS), fc.double({ min: -5, max: 5, noNaN: true }), (ch, g) => {
      const m = setChannel(createMixer(), ch, g);
      assert.ok(m.channels[ch] >= 0 && m.channels[ch] <= 1, "channel clamped");
    }),
    { numRuns: 100 },
  );
  const before = createMixer();
  const after = setChannel(before, "subwoofer", 1);
  assert.deepEqual(after, before, "unknown channel changes nothing");
  assert.equal(effectiveGain(toggleMute(before), "subwoofer"), 0, "unknown channel is silent");
});

test("INV4 — the four named channels always exist", () => {
  assert.deepEqual(CHANNELS, ["tone", "footsteps", "engine", "radio"]);
  const snap = mixSnapshot(toggleMute(createMixer()));
  assert.deepEqual(Object.keys(snap).sort(), [...CHANNELS].sort());
});

test("INV5 — deterministic and immutable", () => {
  const m = createMixer();
  const frozen = JSON.stringify(m);
  const a = setChannel(m, "engine", 0.3);
  const b = setChannel(m, "engine", 0.3);
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(m), frozen, "input untouched");
});
