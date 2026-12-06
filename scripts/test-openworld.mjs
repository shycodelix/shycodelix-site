import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SETTINGS,
  PRESETS,
  SETTINGS_KEY,
  SettingsSchema,
  applyPreset,
  clearSettings,
  readSettings,
  sanitizeSettings,
  writeSettings,
} from "../lib/openworld/settings.js";
import {
  MISSIONS,
  advanceMissions,
  createMissions,
  missionAt,
  sanitizeMissions,
} from "../lib/openworld/missions.js";

function memoryStore(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    dump: () => Object.fromEntries(map),
  };
}

test("the defaults are a valid settings object", () => {
  assert.equal(SettingsSchema.safeParse(DEFAULT_SETTINGS).success, true);
  assert.equal(DEFAULT_SETTINGS.look, "modern");
  assert.equal(DEFAULT_SETTINGS.quality, "high");
});

test("an empty store opens the world on the defaults", () => {
  assert.deepEqual(readSettings(memoryStore()), DEFAULT_SETTINGS);
});

test("a stored object round-trips through the schema", () => {
  const store = memoryStore();
  writeSettings({ ...DEFAULT_SETTINGS, look: "psx", frameCap: 32, sound: true }, store);
  const loaded = readSettings(store);
  assert.equal(loaded.look, "psx");
  assert.equal(loaded.frameCap, 32);
  assert.equal(loaded.sound, true);
});

test("a hand-edited value falls back per field, not as a whole", () => {
  const safe = sanitizeSettings({
    look: "sepia", // not a look, and never coming back
    quality: "ultra",
    frameCap: 999,
    station: 2,
    nonsense: true,
  });
  assert.equal(safe.look, DEFAULT_SETTINGS.look);
  assert.equal(safe.quality, "ultra");
  assert.equal(safe.frameCap, DEFAULT_SETTINGS.frameCap);
  assert.equal(safe.station, 2);
  assert.equal(Object.hasOwn(safe, "nonsense"), false);
});

test("garbage in storage does not throw and does not poison the world", () => {
  assert.deepEqual(readSettings(memoryStore({ [SETTINGS_KEY]: "{not json" })), DEFAULT_SETTINGS);
  assert.deepEqual(readSettings(memoryStore({ [SETTINGS_KEY]: "null" })), DEFAULT_SETTINGS);
  assert.deepEqual(readSettings(memoryStore({ [SETTINGS_KEY]: '"psx"' })), DEFAULT_SETTINGS);
});

test("a preset merges over the current settings and stays valid", () => {
  const low = applyPreset({ ...DEFAULT_SETTINGS, sound: true }, "lowpoly");
  assert.equal(low.look, "psx");
  assert.equal(low.quality, "performance");
  assert.equal(low.sound, true);
  assert.equal(SettingsSchema.safeParse(low).success, true);
  assert.equal(applyPreset(DEFAULT_SETTINGS, "nope").look, "modern");
});

test("every preset is itself valid", () => {
  for (const [id, preset] of Object.entries(PRESETS)) {
    assert.equal(SettingsSchema.partial().safeParse(preset).success, true, id);
  }
});

test("reset forgets the key and returns the defaults", () => {
  const store = memoryStore();
  writeSettings({ ...DEFAULT_SETTINGS, look: "psx" }, store);
  assert.ok(store.getItem(SETTINGS_KEY));
  const next = clearSettings(store);
  assert.equal(store.getItem(SETTINGS_KEY), null);
  assert.deepEqual(next, DEFAULT_SETTINGS);
});

test("a fresh mission set starts on the drift activity at zero", () => {
  const state = createMissions();
  assert.equal(missionAt(state).id, "drift");
  assert.equal(state.progress, 0);
  assert.deepEqual(state.done, []);
  assert.equal(MISSIONS.length, 3);
});

test("progress takes the best value and never moves backwards", () => {
  const first = advanceMissions(createMissions(), { drift: 120 });
  assert.notEqual(first, createMissions());
  assert.equal(first.progress, 120);
  const smaller = advanceMissions(first, { drift: 40 });
  assert.equal(smaller, first, "a smaller drift must return the same object, so no render happens");
});

test("completing an activity advances it and records it", () => {
  const done = advanceMissions({ ...createMissions(), progress: 280 }, { drift: 302 });
  assert.equal(done.index, 1);
  assert.equal(done.progress, 0);
  assert.deepEqual(done.done, ["drift"]);
  assert.equal(missionAt(done).id, "speed");
});

test("the air activity counts launches since it started, not all of them", () => {
  // Two launches happened before the activity became active.
  const state = { index: 2, progress: 0, baseline: 2, done: [] };
  const one = advanceMissions(state, { air: 3 });
  assert.equal(one.progress, 1, "one launch after the baseline counts as one, not three");
  assert.notEqual(one, state);
  const two = advanceMissions(state, { air: 4 });
  assert.equal(two.progress, 2);
  const three = advanceMissions(two, { air: 5 });
  assert.equal(three.index, 0);
  assert.deepEqual(three.done, ["air"]);
});

test("stored mission state is clamped and de-duplicated", () => {
  assert.deepEqual(sanitizeMissions("nope"), createMissions());
  const safe = sanitizeMissions({ index: 9, progress: -4, baseline: "x", done: ["drift", "nope", "drift"] });
  assert.equal(safe.index, 0);
  assert.equal(safe.progress, 0);
  assert.equal(safe.baseline, 0);
  assert.deepEqual(safe.done, ["drift"], "unknown ids dropped and duplicates folded");
});

test("a store that refuses writes is not a crash", () => {
  const blocked = { getItem: () => null, setItem: () => { throw new Error("quota"); }, removeItem: () => { throw new Error("quota"); } };
  assert.doesNotThrow(() => writeSettings(DEFAULT_SETTINGS, blocked));
  assert.deepEqual(clearSettings(blocked), DEFAULT_SETTINGS);
});
