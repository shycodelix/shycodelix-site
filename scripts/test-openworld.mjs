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
import {
  GAMES,
  GAME_IDS,
  PRESET_DPI,
  REFERENCE_CM360,
  cm360,
  convertSens,
  edpi,
  formatSens,
  gameById,
  in360,
  lookGain,
  matrix,
} from "../packages/avante-engine/src/sensitivity.js";
import {
  PROFILES,
  SCALE_LADDER,
  bucketRefresh,
  createAdaptiveGovernor,
  percentile,
  profileFor,
  refreshFromDeltas,
  targetFpsFor,
} from "../packages/avante-engine/src/device.js";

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

/* ---------- sensitivity: the turn, not the number ---------- */

test("every shipped preset is the same physical turn at 1600 DPI", () => {
  // The four values the brief pins: VALORANT 0.382, CS2/Apex/Farlight
  // 1.2145892, Roblox 0.094, PUBG 39.
  for (const id of ["valorant", "cs2", "apex", "farlight", "roblox", "pubg"]) {
    const game = gameById(id);
    assert.ok(game?.preset, `${id} has a preset`);
    const cm = cm360(id, game.preset.sens, game.preset.dpi);
    assert.ok(Math.abs(cm - REFERENCE_CM360) < 0.06, `${id} is ${cm} cm, not ~21.38`);
  }
});

test("the catalogue is unique and every id resolves", () => {
  assert.equal(new Set(GAME_IDS).size, GAME_IDS.length);
  assert.equal(GAMES.length, 15);
  for (const id of GAME_IDS) assert.ok(gameById(id), id);
  assert.equal(gameById("overwatch"), null);
});

test("a conversion preserves the turn in both directions", () => {
  const cs2 = convertSens("valorant", "cs2", { dpi: 1600, sens: 0.382 });
  assert.ok(Math.abs(cs2 - 1.2154545) < 1e-5, `got ${cs2}`);
  const back = convertSens("cs2", "valorant", { dpi: 1600, sens: cs2 });
  assert.ok(Math.abs(back - 0.382) < 1e-6);
  const cmA = cm360("valorant", 0.382, 1600);
  const cmB = cm360("cs2", cs2, 1600);
  assert.ok(Math.abs(cmA - cmB) < 1e-6, "the two numbers are one turn");
});

test("a DPI change is folded into the target number", () => {
  const half = convertSens("cs2", "cs2", { dpi: 1600, targetDpi: 800, sens: 1 });
  assert.equal(half, 2, "half the DPI needs twice the sensitivity");
  assert.ok(Math.abs(edpi(0.382, 1600) - 611.2) < 1e-9);
  assert.equal(in360("valorant", 0.382, 1600), cm360("valorant", 0.382, 1600) / 2.54);
});

test("impossible input is null, never Infinity or NaN", () => {
  assert.equal(cm360("cs2", 0, 1600), null);
  assert.equal(cm360("nope", 1, 1600), null);
  assert.equal(cm360("cs2", 1, 0), null);
  assert.equal(convertSens("cs2", "nope", { sens: 1 }), null);
  assert.equal(edpi(0, 1600), null);
  assert.equal(formatSens(Number.NaN), "—");
  assert.equal(formatSens(1.2145892), "1.2146");
  assert.equal(formatSens(0.382), "0.382");
});

test("the matrix converts one source into every game at once", () => {
  const rows = matrix("valorant", { dpi: 1600, sens: 0.382 });
  assert.equal(rows.length, GAMES.length);
  assert.equal(rows.filter((row) => row.same).length, 1);
  const cs2 = rows.find((row) => row.game.id === "cs2");
  assert.ok(Math.abs(cs2.sens - 1.2154545) < 1e-5);
  assert.ok(Math.abs(cs2.cm - REFERENCE_CM360) < 0.06);
});

test("the engine's look gain is 1.0 at the reference feel and clamped outside it", () => {
  assert.ok(Math.abs(lookGain({ game: "valorant", dpi: 1600, sens: 0.382 }) - 1) < 0.01);
  assert.ok(lookGain({ game: "cs2", dpi: 32000, sens: 3 }) <= 4);
  assert.ok(lookGain({ game: "valorant", dpi: 1600, sens: 0.382, sensitivity: 2 }) > 1.9);
  assert.equal(lookGain({ game: "nope", sens: 1 }), 1, "an unknown game is neutral, not a crash");
});

/* ---------- device: what the panel is, and what the frame costs ---------- */

test("refresh rates bucket to names a human recognises", () => {
  assert.equal(bucketRefresh(59.94), 60);
  assert.equal(bucketRefresh(143.9), 144);
  assert.equal(bucketRefresh(164), 165);
  assert.equal(bucketRefresh(0), 60);
  assert.equal(refreshFromDeltas([16.67, 16.7, 16.6, 16.8]), 60);
  assert.equal(refreshFromDeltas([6.94, 6.95, 6.93]), 144);
  // One GC pause must not turn a 144 Hz panel into a 50 Hz one.
  assert.equal(refreshFromDeltas([6.94, 6.94, 300, 6.95]), 144);
  assert.equal(refreshFromDeltas([]), 60);
});

test("profiles fall where the hardware says they should", () => {
  assert.equal(profileFor({ cores: 2, memory: 2 }).id, "potato");
  assert.equal(profileFor({ cores: 4, memory: 4 }).id, "performance");
  assert.equal(profileFor({ cores: 4, memory: 4, reduced: true }).id, "potato");
  assert.equal(profileFor({ cores: 8, memory: 8, refresh: 60 }).id, "high");
  assert.equal(profileFor({ cores: 8, memory: 8, refresh: 120 }).id, "high");
  assert.equal(profileFor({ cores: 12, memory: 16, refresh: 240, gpuTier: 3 }).id, "ultra");
  assert.equal(profileFor({ cores: 4, memory: 3, refresh: 120, mobile: true }).id, "potato");
  for (const id of Object.keys(PROFILES)) {
    assert.ok(PROFILES[id].targetFps >= 60, `${id} promises at least 60`);
  }
});

test("a target follows the display unless it is explicit", () => {
  assert.equal(targetFpsFor("auto", 144), 144);
  assert.equal(targetFpsFor("uncapped", 240), 240);
  assert.equal(targetFpsFor("60", 240), 60);
  assert.equal(targetFpsFor(undefined, 60), 60);
  assert.equal(targetFpsFor("nonsense", 60), 60);
});

test("the governor steps down after two bad windows and up after three good ones", () => {
  const govern = createAdaptiveGovernor({ targetFps: 60, scale: 1, windowMs: 500 });
  assert.ok(SCALE_LADDER.includes(govern.scale));
  const decisions = [];
  // Two seconds of 30 ms frames: way past a 16.6 ms budget.
  for (let index = 0; index < 80; index += 1) {
    const decision = govern.push(30);
    if (decision) decisions.push(decision);
  }
  const first = decisions.find((decision) => decision.direction === "down");
  assert.ok(first, "the governor demoted");
  assert.ok(first.scale < 1, `scale fell to ${first.scale}`);
  const demoted = govern.scale;

  // Now plenty of headroom for three windows: it climbs back.
  // Three clean windows after the polluted one: 500 ms each, 4 ms frames.
  for (let index = 0; index < 620; index += 1) govern.push(4);
  assert.ok(govern.scale > demoted, "the governor climbed after sustained headroom");
  assert.ok(govern.scale <= SCALE_LADDER[SCALE_LADDER.length - 1]);
});

test("the governor ignores nonsense samples and resets cleanly", () => {
  const govern = createAdaptiveGovernor({ targetFps: 60, windowMs: 100 });
  assert.equal(govern.push(Number.NaN), null);
  assert.equal(govern.push(0), null);
  assert.equal(govern.push(-4), null);
  assert.equal(govern.push(9999), null);
  govern.reset();
  assert.equal(govern.p95, 0);
  assert.equal(percentile([], 95), 0);
  assert.equal(percentile([1, 2, 3, 4, 5], 95), 5);
});

test("the new settings fields are part of the schema and the defaults", () => {
  assert.equal(DEFAULT_SETTINGS.dpi, PRESET_DPI);
  assert.equal(DEFAULT_SETTINGS.sensGame, "valorant");
  assert.equal(DEFAULT_SETTINGS.sensValue, 0.382);
  assert.equal(DEFAULT_SETTINGS.targetFps, "auto");
  assert.equal(DEFAULT_SETTINGS.autoScale, true);
  const safe = sanitizeSettings({ dpi: 5, sensValue: 999, targetFps: "9000", sensGame: "halo" });
  assert.equal(safe.dpi, DEFAULT_SETTINGS.dpi);
  assert.equal(safe.sensValue, DEFAULT_SETTINGS.sensValue);
  assert.equal(safe.targetFps, DEFAULT_SETTINGS.targetFps);
  assert.equal(safe.sensGame, DEFAULT_SETTINGS.sensGame);
});
