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

test("a store that refuses writes is not a crash", () => {
  const blocked = { getItem: () => null, setItem: () => { throw new Error("quota"); }, removeItem: () => { throw new Error("quota"); } };
  assert.doesNotThrow(() => writeSettings(DEFAULT_SETTINGS, blocked));
  assert.deepEqual(clearSettings(blocked), DEFAULT_SETTINGS);
});
