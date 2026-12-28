/* ---------------------------------------------------------------------------
   test-world-phone — Phase 3 feature 3: the in-game phone.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { TABS, TRACKS, createPhone, activeTab, phoneReducer, keyToAction } from "../lib/world/phone.js";

const valid = (p) =>
  typeof p.open === "boolean" && Number.isInteger(p.tab) && p.tab >= 0 && p.tab < TABS.length && TRACKS.includes(p.music.track) && typeof p.music.playing === "boolean";

test("INV1 — exactly three tabs; initial state is valid", () => {
  assert.equal(TABS.length, 3, "three tabs");
  assert.deepEqual(TABS.map((t) => t.id), ["map", "missions", "music"]);
  const p = createPhone();
  assert.ok(valid(p) && !p.open && activeTab(p).id === "map");
});

test("INV2 — Up and P both toggle; closing keeps the tab", () => {
  let p = createPhone();
  p = phoneReducer(p, keyToAction("ArrowUp", p)); // open
  assert.ok(p.open);
  p = phoneReducer(p, { type: "next" }); // to Missions
  assert.equal(activeTab(p).id, "missions");
  p = phoneReducer(p, keyToAction("p", p)); // P closes
  assert.ok(!p.open);
  assert.equal(activeTab(p).id, "missions", "the tab survived the close");
  p = phoneReducer(p, keyToAction("P", p)); // capital P opens
  assert.ok(p.open);
});

test("INV3 — next/prev cycle and wrap, never out of range", () => {
  fc.assert(
    fc.property(fc.array(fc.constantFrom("next", "prev", "toggle"), { minLength: 0, maxLength: 60 }), (actions) => {
      let p = createPhone();
      for (const type of actions) {
        p = phoneReducer(p, { type });
        assert.ok(valid(p), "state stays valid");
      }
    }),
    { numRuns: 200 },
  );
  // a full cycle of next returns to the start
  let p = createPhone();
  const start = activeTab(p).id;
  for (let i = 0; i < TABS.length; i += 1) p = phoneReducer(p, { type: "next" });
  assert.equal(activeTab(p).id, start, "three nexts wrap back");
});

test("INV4 — an unknown tab id is a no-op", () => {
  const p = phoneReducer(createPhone(), { type: "tab", id: "music" });
  assert.equal(activeTab(p).id, "music");
  const same = phoneReducer(p, { type: "tab", id: "camera" });
  assert.deepEqual(same, p, "unknown tab changes nothing");
});

test("INV5 — the music player holds a real track and a boolean; silence never plays", () => {
  let p = phoneReducer(createPhone(), { type: "music", track: "synth", playing: true });
  assert.equal(p.music.track, "synth");
  assert.ok(p.music.playing);
  // an unknown track is ignored
  p = phoneReducer(p, { type: "music", track: "dubstep" });
  assert.equal(p.music.track, "synth", "unknown track ignored");
  // switching to off stops playback
  p = phoneReducer(p, { type: "music", track: "off", playing: true });
  assert.equal(p.music.track, "off");
  assert.equal(p.music.playing, false, "silence is never playing");
  fc.assert(
    fc.property(fc.constantFrom(...TRACKS, "bogus"), fc.boolean(), (track, playing) => {
      const out = phoneReducer(createPhone(), { type: "music", track, playing });
      assert.ok(TRACKS.includes(out.music.track), "track always valid");
      assert.ok(typeof out.music.playing === "boolean");
    }),
    { numRuns: 100 },
  );
});

test("INV6 — the reducer is deterministic and does not mutate its input", () => {
  const p = createPhone();
  const frozen = JSON.stringify(p);
  const a = phoneReducer(p, { type: "next" });
  const b = phoneReducer(p, { type: "next" });
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(p), frozen, "input untouched");
});

test("keys do nothing while the phone is closed (except the toggle keys)", () => {
  const p = createPhone();
  assert.equal(keyToAction("ArrowRight", p), null, "arrows ignored when closed");
  assert.deepEqual(keyToAction("ArrowUp", p), { type: "toggle" });
});
