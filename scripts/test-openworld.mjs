import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createDistrictKit, writeInstanceMatrix } from "../components/openworld/district3d.js";
import { fitAvatar, fitVehicle, loadManifestModels, tagVehiclePaint, wheelSpinNodes } from "../components/openworld/gltf.js";
import {
  GARAGE,
  REFERENCE_CARS,
  REFERENCE_NOTE,
  REFERENCE_PREFIX,
  garageById,
  garageClasses,
  nextGarageId,
} from "../lib/openworld/garage.js";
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
  WORLD_PRESETS,
  CHUNK_SIZE,
  generateAround,
  generateChunk,
  generateNear,
  mulberry32,
  seedLabel,
  worldSeed,
  worldSummary,
  ZONE_IDS,
  ZONE_LABELS,
  ZONE_STYLE,
  zoneAt,
} from "../packages/avante-engine/src/procgen.js";
import { ASSETS, assetById, assetsInZone, chunkProps, interactiveAssets, scatterProps, stations } from "../packages/avante-engine/src/assets.js";
import {
  DRIVE_BY_CODE,
  driveFromComment,
  profileFromFields,
  parseSpecificationText,
  rosterFromSpecifications,
  rosterSummary,
} from "../packages/avante-engine/src/asakura.js";
import {
  LOD_BANDS,
  MANIFEST,
  MANIFEST_CATEGORIES,
  OPEN_KITS,
  buildManifest,
  detailAt,
  lodAt,
  manifestById,
  manifestCategory,
  manifestStats,
} from "../lib/openworld/manifest.js";
import {
  DEFAULT_MODS,
  VEHICLES,
  applyMods,
  nextPaint,
  nextVehicle,
  sanitizeMods,
  vehicleById,
} from "../packages/avante-engine/src/vehicles.js";
import {
  CONTRACTS,
  activeContract,
  advanceContract,
  contractsFor,
  coolHeat,
  createContracts,
  heatForEvent,
  heatLabel,
  sanitizeContracts,
} from "../packages/avante-engine/src/contracts.js";
import { STREAM_STEP, shouldStream, streamRing } from "../components/openworld/stream.js";
import {
  GATES,
  TRIAL_SEEDS,
  clearTrialGate,
  createTrial,
  finishTrial,
  gateAt,
  gatesCleared,
  sanitizeTrial,
  trialClock,
  trialFor,
  withTrial,
} from "../packages/avante-engine/src/gates.js";
import { DEFAULT_SAVE, SAVE_KEY, SaveSchema, readWorldSave, resetWorldSave, saveSummary, sanitizeSave, writeWorldSave } from "../lib/openworld/save.js";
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
  DETAIL_STEPS,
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

test("the governor sheds effects after two bad windows and never the scale", () => {
  const govern = createAdaptiveGovernor({ targetFps: 60, windowMs: 500 });
  assert.equal(govern.scale, 1, "the picture is drawn at the display's resolution");
  assert.equal(govern.detail.id, "full");
  const decisions = [];
  // Two seconds of 30 ms frames: way past a 16.6 ms budget.
  for (let index = 0; index < 80; index += 1) {
    const decision = govern.push(30);
    if (decision) decisions.push(decision);
  }
  const first = decisions.find((decision) => decision.direction === "down");
  assert.ok(first, "the governor shed a rung");
  // Shadow resolution first, and the render scale untouched: a budget is paid
  // in effects here, never in pixels.
  assert.equal(first.detail.id, "shadows");
  assert.equal(first.detail.shadowMap, 512);
  assert.equal(first.scale, 1, `scale stayed 1, was ${first.scale}`);
  assert.equal(govern.scale, 1);

  // A budget that never recovers walks to the end of the ladder and stops.
  for (let index = 0; index < 600; index += 1) govern.push(30);
  assert.equal(govern.detail.id, "draw");
  assert.equal(govern.detail.effects, false);
  assert.equal(govern.scale, 1);
  const demoted = govern.step;

  // Now plenty of headroom for three windows: it climbs back the same way.
  for (let index = 0; index < 900; index += 1) govern.push(4);
  assert.ok(govern.step < demoted, "the governor climbed after sustained headroom");
  assert.equal(govern.scale, 1);
  // One order, on the way down and on the way up.
  assert.deepEqual(DETAIL_STEPS.map((step) => step.id), ["full", "shadows", "effects", "draw"]);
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

test("the camera's fov and the hour's look are settings, validated as such", () => {
  // 74° is the picture the room shipped with, so the default must not be a
  // change to what a returning visitor already looks at.
  assert.equal(DEFAULT_SETTINGS.fov, 74);
  assert.equal(DEFAULT_SETTINGS.timeOfDay, "auto");
  assert.equal(SettingsSchema.safeParse(DEFAULT_SETTINGS).success, true);

  const store = memoryStore();
  writeSettings({ ...DEFAULT_SETTINGS, fov: 105, timeOfDay: "DUSK" }, store);
  const loaded = readSettings(store);
  assert.equal(loaded.fov, 105);
  assert.equal(loaded.timeOfDay, "DUSK");

  // A hand-edited fov or a phase that no longer exists falls back per field,
  // which is the rule every other setting already obeys.
  const safe = sanitizeSettings({ fov: 9001, fov2: 74, timeOfDay: "GOLDEN", frameCap: 20 });
  assert.equal(safe.fov, DEFAULT_SETTINGS.fov);
  assert.equal(safe.timeOfDay, DEFAULT_SETTINGS.timeOfDay);
  assert.equal(safe.frameCap, 20, "the good field beside it survives");
});

test("the HUD starts clean and its tooltips start hidden", () => {
  // The console HUD is the default: a visitor who never opens the settings sees
  // the radar, the district and the interaction pill, not four cards narrating
  // the world and a wall of keys over the picture.
  assert.equal(DEFAULT_SETTINGS.hud, true);
  assert.equal(DEFAULT_SETTINGS.hudDetail, "clean");
  assert.equal(DEFAULT_SETTINGS.hints, false);
  assert.equal(SettingsSchema.safeParse(DEFAULT_SETTINGS).success, true);

  // Both are settings a visitor can change, and both are validated like the
  // rest: a hand-edited mode or hint flag falls back per field.
  const safe = sanitizeSettings({ hudDetail: "everything", hints: "yes", radar: false });
  assert.equal(safe.hudDetail, DEFAULT_SETTINGS.hudDetail);
  assert.equal(safe.hints, DEFAULT_SETTINGS.hints);
  assert.equal(safe.radar, false, "the good field beside them survives");

  const store = memoryStore();
  writeSettings({ ...DEFAULT_SETTINGS, hudDetail: "full", hints: true }, store);
  const loaded = readSettings(store);
  assert.equal(loaded.hudDetail, "full");
  assert.equal(loaded.hints, true);
});

/* ---------- procedural districts ---------- */

test("a seed is a city, and the same city every time", () => {
  const seed = worldSeed("bayshore");
  assert.equal(seed, WORLD_PRESETS.bayshore.seed);
  assert.deepEqual(generateChunk({ seed, cx: 2, cz: -1 }), generateChunk({ seed, cx: 2, cz: -1 }));
  assert.notDeepEqual(generateChunk({ seed, cx: 2, cz: -1 }), generateChunk({ seed, cx: 2, cz: 0 }));
});

test("the shipped vector is pinned in both languages", () => {
  // The Rust test asserts the same numbers; if either side drifts, one fails.
  const chunk = generateChunk({ seed: 0x8a17c0de, cx: 0, cz: 0 });
  assert.equal(chunk.zone, "beach");
  assert.equal(chunk.blocks.length, 6);
  assert.deepEqual(chunk.blocks.map((block) => block.height), [3, 3, 2, 6, 6, 4]);
  assert.equal(chunk.palms.length, 6);
  assert.equal(chunk.traffic.length, 2);
  assert.equal(chunk.peds.length, 4);
});

test("world seeds accept presets, numbers and words", () => {
  assert.equal(worldSeed("neon"), WORLD_PRESETS.neon.seed);
  assert.equal(worldSeed("NEON"), WORLD_PRESETS.neon.seed);
  assert.equal(worldSeed("12345"), 12345);
  assert.equal(worldSeed(99), 99);
  assert.equal(worldSeed("my-city"), worldSeed("my-city"));
  assert.notEqual(worldSeed("my-city"), worldSeed("your-city"));
  assert.equal(seedLabel("neon"), "Neon Midnight");
  assert.match(seedLabel("my-city"), /^Seed \d+$/);
});

test("the crowd's packed instance matrices match the scene graph's own maths", () => {
  // The draw composes Rx·Ry·Rz by hand into the instance buffer to avoid an
  // Object3D and a Matrix4 per body part per frame. This holds it to the
  // transform Three would have produced for the same rotation, scale and
  // translation, so the shortcut can never drift into a wrong pose.
  const object = new THREE.Object3D();
  const out = new Float32Array(16);
  const poses = [
    [0, 0, 0, 0, 1, 0, 0],
    [4, 1.2, -3, Math.PI / 2, 1, 0, 0],
    [-8, 0.4, 6, 0.3, 0.95, 0.07, 0],
    [2, 0.9, 1, -2.4, 1.08, 0, 0.08],
    [12, 0.2, -11, 5.1, 0.9, -0.12, -0.08],
  ];
  for (const [x, y, z, yaw, scale, lean, roll] of poses) {
    object.position.set(x, y, z);
    object.rotation.set(lean, yaw, roll);
    object.scale.setScalar(scale);
    object.updateMatrix();
    writeInstanceMatrix(out, 0, x, y, z, yaw, scale, lean, roll);
    for (let index = 0; index < 16; index += 1) {
      const expected = object.matrix.elements[index];
      assert.ok(
        Math.abs(out[index] - expected) < 1e-6,
        `pose ${yaw.toFixed(2)} element ${index}: ${out[index]} vs ${expected}`,
      );
    }
  }
});

test("the district's living layers update without a GPU, and every matrix is finite", () => {
  // The renderer's hot path is plain arithmetic, so it can be run headless — and
  // it must be: an exception inside `update()` reaches the browser as a dead
  // WebGL view with no error on screen. This drives both layers for two frames
  // and reads the matrices the GPU would have been handed.
  const kit = createDistrictKit(THREE);
  const camera = new THREE.PerspectiveCamera(68, 1.6, 0.04, 140);
  camera.position.set(6, 1.6, 4);

  const npc = (x, z, speed) => ({
    x, z, yaw: 0.4, speed, span: 2,
    appearance: { scale: 1, topTone: "#38e1ff", skinTone: "#c99a72", hairTone: "#14100d", bottomTone: "#1b2230" },
  });
  const crowd = kit.crowd([npc(3, 3, 1), npc(40, 40, 0), npc(-9, 12, 2.5)]);
  assert.equal(crowd.userData.count, 3);

  const car = (x, z, speed, driver) => ({
    x, z, yaw: Math.PI / 3, speed, paint: "#c8d2e0", driver, cruising: Boolean(speed),
  });
  const traffic = kit.trafficField([car(2, 2, 9, { id: 1 }), car(14, -3, 0, null)]);
  assert.equal(traffic.userData.count, 2);

  const matrices = (node) => node.children
    .filter((mesh) => mesh.isInstancedMesh)
    .map((mesh) => Array.from(mesh.instanceMatrix.array));

  const first = matrices(crowd);
  const firstCars = matrices(traffic);
  crowd.userData.update(1 / 60, 1.2, camera);
  traffic.userData.update(1 / 60, 1.2);
  const second = matrices(crowd);
  const secondCars = matrices(traffic);

  for (const layer of [second, secondCars]) {
    for (const array of layer) {
      assert.ok(array.every((value) => Number.isFinite(value)), "a matrix with a NaN in it draws nothing and never says why");
    }
  }
  assert.notDeepEqual(second, first, "the crowd walks between frames");
  assert.notDeepEqual(secondCars, firstCars, "traffic moves between frames");

  // Past the detail bands the parts fade to zero instead of popping out.
  const far = kit.crowd([npc(400, 400, 1)]);
  const farMesh = far.children.find((mesh) => mesh.isInstancedMesh && mesh.count === 1 && mesh.instanceMatrix.array.length === 16);
  far.userData.update(1 / 60, 2, camera);
  assert.ok(farMesh.instanceMatrix.array.every((value) => Number.isFinite(value)), "a culled walker still has a finite matrix");
});

test("the street's traffic is the vendored car, instanced per part", () => {
  // The lane was boxes because a box per car per part is a draw call per car.
  // The fix is the model's own parts — one `InstancedMesh` each for the whole
  // street — which only works if every part's place inside the car travels with
  // it, so this holds the body, the paint, the heading and the fallback.
  const kit = createDistrictKit(THREE);
  const model = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 1), new THREE.MeshStandardMaterial({ name: "Kit white" }));
  body.position.set(0, 0.5, 0);
  const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ name: "Kit black" }));
  wheel.position.set(0.7, 0.2, 0.4);
  model.add(body, wheel);
  assert.ok(fitVehicle(THREE, model, 1.9), "the street's body is fitted exactly like the coupe's");

  const car = (x, z, speed, paint, yaw = 0) => ({ x, z, yaw, speed, paint, driver: { id: 1 } });
  const street = kit.trafficField(
    [car(2, 2, 9, "#ff0000"), car(14, -3, 0, "#0000ff", Math.PI)],
    { model: { gltf: { scene: model } } },
  );
  assert.equal(street.userData.body, "model");
  assert.equal(street.userData.count, 2);
  assert.equal(street.userData.parts, 2, "one instanced pass per part of the model");

  const passes = street.children.filter((child) => child.isInstancedMesh);
  assert.equal(street.userData.draws, passes.length, "the reported draw count is the passes it made");
  const bodies = passes.filter((mesh) => mesh.userData.shared);
  assert.equal(bodies.length, 2, "the model's own parts are the body, and they are shared");
  for (const mesh of bodies) {
    assert.equal(mesh.count, 2, "one instance per car");
    assert.equal(mesh.instanceColor?.count, 2, "one paint per car");
  }
  // The parts are the model's own geometry: the clone shares them, so a rebuild
  // costs no download and the coupe keeps the car it is wearing.
  const geometries = new Set();
  model.traverse((object) => object.isMesh && geometries.add(object.geometry));
  for (const mesh of bodies) assert.ok(geometries.has(mesh.geometry), "a pass draws the model's own geometry");
  assert.equal(model.parent, null, "the source scene is never re-parented into the street");

  const placement = new THREE.Matrix4();
  // The fitted car's nose is +X and the lane's forward is (sin yaw, cos yaw):
  // at yaw 0 the nose must run along +Z, and at yaw π along −Z. The fitted body
  // carries the model's own scale — 0.95 here, because a 2 m box is fitted to a
  // 1.9 m car — so the axis is read as a direction: a column of the matrix is
  // not a unit vector once the model has been fitted, and asserting on its raw
  // length tested the fit, not the heading.
  const noseAt = (index) => {
    bodies[0].getMatrixAt(index, placement);
    return new THREE.Vector3(placement.elements[0], placement.elements[1], placement.elements[2]).normalize();
  };
  const nose = noseAt(0);
  assert.ok(
    Math.abs(nose.z - 1) < 1e-6 && Math.abs(nose.x) < 1e-6,
    `a car at yaw 0 faces +Z (got ${nose.z.toFixed(4)}, ${nose.x.toFixed(4)})`,
  );
  const backwards = noseAt(1);
  assert.ok(Math.abs(backwards.z + 1) < 1e-6, `a car at yaw π faces −Z (got ${backwards.z.toFixed(4)})`);
  // The parked car sits where the workspace put it, give or take its own extent.
  bodies[0].getMatrixAt(1, placement);
  const parked = new THREE.Vector3(placement.elements[12], placement.elements[13], placement.elements[14]);
  assert.ok(Math.hypot(parked.x - 14, parked.z + 3) < 2.5, `the parked car is off its anchor at ${parked.x},${parked.z}`);

  const read = () => passes.map((mesh) => Array.from(mesh.instanceMatrix.array));
  const first = read();
  street.userData.update(1 / 60, 1.2);
  const second = read();
  street.userData.update(1 / 60, 1.4);
  for (const array of second.concat(read())) {
    assert.ok(array.every((value) => Number.isFinite(value)), "a matrix with a NaN in it draws nothing and never says why");
  }
  assert.notDeepEqual(second, first, "the cruising car moves between frames");

  // No model, no meshes, and no cars at all: each keeps the boxes rather than
  // an empty lane or a strut standing in for a car.
  assert.equal(kit.trafficField([car(2, 2, 0, null)]).userData.body, "boxes");
  assert.equal(
    kit.trafficField([car(2, 2, 0, null)], { model: { gltf: { scene: new THREE.Group() } } }).userData.body,
    "boxes",
    "a model with no mesh in it is not a body",
  );
  assert.equal(kit.trafficField([]).userData.count, 0);
});

test("the generator is a function, not a stream", () => {
  const seed = 0x1234;
  const first = generateChunk({ seed, cx: 0, cz: 0 });
  generateChunk({ seed, cx: 40, cz: -12 });
  generateChunk({ seed, cx: 1, cz: 1 });
  assert.deepEqual(generateChunk({ seed, cx: 0, cz: 0 }), first);
});

test("every block sits inside its chunk and every zone is known", () => {
  const seed = worldSeed("keys");
  for (let cx = -3; cx <= 3; cx += 1) {
    for (let cz = -3; cz <= 3; cz += 1) {
      const chunk = generateChunk({ seed, cx, cz });
      assert.ok(ZONE_IDS.includes(chunk.zone), `${chunk.zone} is a district`);
      assert.equal(chunk.zone, zoneAt(seed, cx, cz));
      for (const block of chunk.blocks) {
        assert.ok(block.x >= cx * 16 && block.x + block.w <= cx * 16 + 16, `${block.x} ${block.w}`);
        assert.ok(block.z >= cz * 16 && block.z + block.d <= cz * 16 + 16);
        assert.ok(block.height >= 1);
      }
    }
  }
});

test("a ring is nine chunks, nearest first, and adds up", () => {
  const seed = worldSeed("bayshore");
  const ring = generateAround({ seed, radius: 1 });
  assert.equal(ring.length, 9);
  assert.equal(ring[0].cx, 0);
  assert.equal(ring[0].cz, 0);
  const summary = worldSummary(seed, 1);
  assert.equal(summary.chunks, 9);
  assert.equal(summary.blocks, ring.reduce((sum, chunk) => sum + chunk.blocks.length, 0));
  assert.equal(summary.palms, ring.reduce((sum, chunk) => sum + chunk.palms.length, 0));
  assert.equal(summary.traffic, ring.reduce((sum, chunk) => sum + chunk.traffic.length, 0));
  assert.equal(summary.peds, ring.reduce((sum, chunk) => sum + chunk.peds.length, 0));
  assert.ok(summary.zones.length >= 2);
});

test("the PRNG is the documented one", () => {
  const random = mulberry32(1);
  const values = [random(), random(), random()];
  for (const value of values) assert.ok(value >= 0 && value < 1);
  assert.notDeepEqual(values, [0, 0, 0]);
  const repeat = mulberry32(1);
  assert.deepEqual([repeat(), repeat(), repeat()], values);
});

/* ---------- the asset registry ---------- */

test("the registry has unique ids and every interactive asset can be used", () => {
  const ids = ASSETS.map((asset) => asset.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const asset of ASSETS) {
    assert.ok(asset.label.length > 2, asset.id);
    assert.ok(asset.collider > 0 && asset.collider <= 1, asset.id);
    for (const zone of asset.zones) assert.ok(["beach", "downtown", "port", "keys", "any"].includes(zone));
    if (asset.action && asset.action !== "talk") assert.ok(["atm", "vending", "payphone", "modbay", "charging", "hydrant"].includes(asset.action), asset.id);
    if (asset.action === "talk") assert.ok(Array.isArray(asset.lines) && asset.lines.length >= 1, asset.id);
  }
  assert.ok(assetById("modbay")?.action === "modbay");
  assert.equal(assetById("nope"), null);
  assert.ok(interactiveAssets().length >= 10);
  assert.ok(stations().every((asset) => asset.action));
});

test("every zone has something to place", () => {
  for (const zone of ["beach", "downtown", "port", "keys"]) {
    const pool = assetsInZone(zone);
    assert.ok(pool.length >= 6, `${zone} has ${pool.length}`);
    assert.ok(pool.some((asset) => asset.zones.includes(zone) || asset.zones.includes("any")));
  }
});

test("scatter is deterministic, inside the chunk and never inside a building", () => {
  const seed = worldSeed("neon");
  const chunk = generateChunk({ seed, cx: 1, cz: 1 });
  const first = scatterProps({ seed, chunk });
  assert.deepEqual(scatterProps({ seed, chunk }), first);
  assert.ok(first.length >= 1);
  for (const prop of first) {
    assert.ok(assetById(prop.id), prop.id);
    assert.ok(prop.x >= chunk.originX && prop.x < chunk.originX + 16);
    assert.ok(prop.z >= chunk.originZ && prop.z < chunk.originZ + 16);
    const inside = chunk.blocks.some((block) => prop.x >= block.x - 1 && prop.x <= block.x + block.w && prop.z >= block.z - 1 && prop.z <= block.z + block.d);
    assert.equal(inside, false, `${prop.id} at ${prop.x},${prop.z}`);
  }
});

/* ---------- the garage ---------- */

test("five vehicles, five arguments", () => {
  assert.equal(VEHICLES.length, 5);
  assert.equal(new Set(VEHICLES.map((vehicle) => vehicle.id)).size, 5);
  assert.equal(new Set(VEHICLES.map((vehicle) => vehicle.top)).size, 5, "no two share a top speed");
  assert.equal(vehicleById("speedboat")?.water, true);
  assert.equal(nextVehicle("coupe"), "convertible");
  assert.equal(nextVehicle("speedboat"), "coupe");
  assert.equal(nextVehicle("nope"), "coupe");
});

test("a respray and a tune change the car's numbers, not the catalogue", () => {
  const stock = vehicleById("muscle");
  const tuned = applyMods(stock, { paint: "#ff5d8f", underglow: "#38e1ff", tune: "drift" });
  assert.equal(tuned.color, "#ff5d8f");
  assert.equal(tuned.underglow, "#38e1ff");
  assert.ok(tuned.grip < stock.grip, "drift tune grips less");
  assert.ok(tuned.drift > stock.drift);
  assert.equal(stock.color, "#2f6b3f", "the catalogue is untouched");
  const grip = applyMods(stock, { tune: "grip" });
  assert.ok(grip.grip > stock.grip);
  assert.equal(applyMods(stock, DEFAULT_MODS).color, stock.color);
});

test("a hand-edited mod falls back per field", () => {
  assert.deepEqual(sanitizeMods(null), DEFAULT_MODS);
  assert.equal(sanitizeMods({ paint: "red", tune: "rocket" }).paint, null);
  assert.equal(sanitizeMods({ paint: "#abcdef", tune: "rocket" }).paint, "#abcdef");
  assert.equal(sanitizeMods({ tune: "rocket" }).tune, "street");
  assert.notEqual(nextPaint("#ff5d8f"), "#ff5d8f");
});

/* ---------- contracts, heat and the save ---------- */

test("a contract advances and pays exactly once", () => {
  const state = createContracts();
  assert.equal(activeContract(state).id, "trial");
  const one = advanceContract(state, { gates: 1 });
  assert.equal(one.progress, 1);
  const two = advanceContract(one, { gates: 2 });
  assert.equal(two.progress, 2);
  const done = advanceContract(two, { gates: 3 });
  assert.deepEqual(done.done, ["trial"]);
  assert.equal(done.completed, "trial");
  assert.equal(done.index, 1);
  assert.equal(activeContract(done).id, "drift");
  // A repeat of the same event is not a second completion.
  const again = advanceContract(done, { drift: 0 });
  assert.equal(again.completed, undefined);
  assert.equal(again.index, done.index);
  assert.deepEqual(again.done, done.done);
});

test("stored contract state is clamped and de-duplicated", () => {
  assert.deepEqual(sanitizeContracts("nope"), createContracts());
  const safe = sanitizeContracts({ index: 99, progress: -4, done: ["trial", "nope", "trial"] });
  assert.equal(safe.index, CONTRACTS.length - 1);
  assert.equal(safe.progress, 0);
  assert.deepEqual(safe.done, ["trial"]);
});

test("contract rewards are seed-aware and stable", () => {
  const a = contractsFor(worldSeed("bayshore"));
  const b = contractsFor(worldSeed("bayshore"));
  const c = contractsFor(worldSeed("neon"));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a[0].label, "Midnight Time-Trial");
});

test("heat rises from the things a chase is made of and cools when you behave", () => {
  assert.equal(heatForEvent({}), 0);
  assert.ok(heatForEvent({ speed: 80 }) >= 1);
  assert.ok(heatForEvent({ drift: 200 }) >= 1);
  assert.ok(heatForEvent({ speed: 80, drift: 200, air: 1 }) >= 3);
  assert.equal(coolHeat(4, 1, 0), 4, "no cooling while still reckless");
  assert.ok(coolHeat(4, 2, 5) < 4);
  assert.ok(coolHeat(0.2, 3, 9) >= 0);
  assert.equal(heatLabel(0), "☆☆☆☆☆");
  assert.equal(heatLabel(3), "★★★☆☆");
});

test("the save is a schema, a guard and a fallback in one", () => {
  assert.equal(SaveSchema.safeParse(DEFAULT_SAVE).success, true);
  assert.equal(DEFAULT_SAVE.seed, "bayshore");
  assert.equal(DEFAULT_SAVE.cash, 750);

  const store = memoryStore();
  const written = writeWorldSave({ ...DEFAULT_SAVE, cash: 4200, rep: 7, seed: "neon", vehicle: "muscle" }, store);
  assert.equal(written.cash, 4200);
  const loaded = readWorldSave(store);
  assert.equal(loaded.cash, 4200);
  assert.equal(loaded.seed, "neon");
  assert.equal(loaded.vehicle, "muscle");
  assert.ok(loaded.owned.includes("muscle"), "a saved car is in the garage");
  assert.deepEqual(resetWorldSave(store), sanitizeSave(null));
  assert.equal(store.dump()[SAVE_KEY], undefined);
});

test("a hand-edited save falls back per field and never breaks the world", () => {
  const safe = sanitizeSave({
    cash: -50,
    rep: 400,
    heat: 9,
    seed: "!!!",
    vehicle: "tank",
    paint: "red",
    tune: "rocket",
    contracts: { index: 9, progress: -2, done: ["nope"] },
    landmarks: ["helipad", "nope"],
  });
  assert.equal(safe.cash, DEFAULT_SAVE.cash);
  assert.equal(safe.rep, DEFAULT_SAVE.rep);
  assert.equal(safe.heat, DEFAULT_SAVE.heat);
  assert.equal(safe.seed, DEFAULT_SAVE.seed);
  assert.equal(safe.vehicle, DEFAULT_SAVE.vehicle);
  assert.equal(safe.paint, null);
  assert.equal(safe.tune, "street");
  // The save's rule is per-field fallback, not clamping: an out-of-range index
  // becomes the default rather than the nearest legal contract.
  assert.equal(safe.contracts.index, DEFAULT_SAVE.contracts.index);
  assert.deepEqual(safe.contracts.done, []);
  assert.deepEqual(safe.landmarks, ["helipad"]);
  assert.match(saveSummary(safe), /^\$/);
  assert.doesNotThrow(() => writeWorldSave(DEFAULT_SAVE, { getItem: () => null, setItem: () => { throw new Error("quota"); }, removeItem: () => {} }));
});

test("generateNear streams only the chunks the radius touches", () => {
  // At the origin a radius of 8 reaches the four chunks that meet there and no
  // others; the streaming caller asks in world units, not chunk counts.
  const near = generateNear({ seed: "bayshore", x: 0, z: 0, radius: 8 });
  assert.equal(near.length, 4);
  const wide = generateNear({ seed: "bayshore", x: 0, z: 0, radius: 40 });
  assert.ok(wide.length > near.length);
  for (const chunk of wide) {
    const left = chunk.cx * CHUNK_SIZE;
    const top = chunk.cz * CHUNK_SIZE;
    const nx = Math.max(left, Math.min(0, left + CHUNK_SIZE));
    const nz = Math.max(top, Math.min(0, top + CHUNK_SIZE));
    assert.ok(Math.hypot(nx, nz) <= 40, `chunk (${chunk.cx},${chunk.cz}) is outside the radius`);
  }
  assert.deepEqual(generateNear({ seed: "bayshore", x: 0, z: 0, radius: 40 }), wide);
});

test("a half-cleared time trial survives a reload, per seed", () => {
  const store = memoryStore();
  const run = { gates: [GATES[0].id, GATES[1].id], elapsed: 19.5, best: 33 };
  const saved = writeWorldSave({ ...DEFAULT_SAVE, seed: "neon", trials: withTrial({}, { ...createTrial("neon"), ...run }) }, store);
  assert.deepEqual(saved.trials.neon.gates, run.gates);

  const loaded = readWorldSave(store);
  assert.deepEqual(trialFor(loaded.trials, "neon"), { seed: "neon", gates: run.gates, elapsed: 19.5, best: 33, runs: 0, times: [] });
  assert.deepEqual(trialFor(loaded.trials, "bayshore").gates, []);

  // Garbage in one run costs that run only, and the whole object still parses.
  const junk = sanitizeSave({ trials: { neon: { gates: ["nope"], elapsed: -1 }, "!!": { gates: [] } } });
  assert.deepEqual(junk.trials.neon.gates, []);
  assert.equal(junk.trials.neon.elapsed, 0);
  assert.equal(Object.hasOwn(junk.trials, "!!"), false);
  assert.equal(SaveSchema.safeParse(sanitizeSave({ trials: { neon: { gates: ["nope"] } } })).success, true);
  const many = Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`seed-${index}`, { gates: [], elapsed: 0, best: null, runs: 0, times: [] }]));
  assert.equal(Object.keys(sanitizeSave({ trials: many }).trials).length, TRIAL_SEEDS);
});

test("a save from before versions existed is migrated, not reset", () => {
  const legacy = { ...DEFAULT_SAVE, cash: 420 };
  delete legacy.version;
  const safe = sanitizeSave(legacy);
  assert.equal(safe.version, 2);
  assert.equal(safe.cash, 420);
  assert.equal(sanitizeSave(null).version, 2);
  // A v1 save with the old top-level gate list keeps its hoops under its seed.
  const v1 = sanitizeSave({ version: 1, seed: "neon", gates: [GATES[0].id, GATES[1].id] });
  assert.equal(v1.version, 2);
  assert.deepEqual(v1.trials.neon.gates, [GATES[0].id, GATES[1].id]);
  assert.equal(SaveSchema.safeParse(DEFAULT_SAVE).success, true);
});

test("the skyline is instanced: one facade pass and one per zone tint", async () => {
  const { createDistrictKit: makeDistrictKit } = await import("../components/openworld/district3d.js");
  const kit = makeDistrictKit(THREE);
  const chunks = generateNear({ seed: "bayshore", x: 0, z: 0, radius: 40 });
  const node = kit.skyline(chunks, { center: { x: 0, z: 0 } });
  const meshes = node.children;
  // Flora only now: trunk, crown and planters. The architecture is
  // `instanceTown()` from the vendored buildings, so a returned facade here
  // would mean the primitive skyline came back.
  assert.equal(node.userData.towers, 0, "the block skyline must not draw towers");
  assert.ok(meshes.length >= 1 && meshes.length <= 4, `skyline drew ${meshes.length} passes`);
  assert.ok(meshes.every((mesh) => mesh.isInstancedMesh === true));
  assert.equal(node.userData.draws, meshes.length);
  // Dispose is part of the contract, and it is where the tower removal left a
  // reference to geometry that no longer existed — which took the world route
  // down in the browser while every assertion above still passed.
  assert.doesNotThrow(() => node.userData.dispose(), "skyline dispose must not reference removed tower state");
  // The thing this replaced: a facade mesh and a strip mesh per tower.
  // One pass per flora family: the skyline's budget is flora now, and the town
  // carries the buildings under its own instanced budget.
  assert.ok(node.userData.draws <= 4, `skyline spent ${node.userData.draws} passes`);

  // The room is never grown through: every tower sits outside the hole.
  const placement = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  for (let index = 0; index < meshes[0].count; index += 1) {
    meshes[0].getMatrixAt(index, placement);
    placement.decompose(position, rotation, scale);
    assert.ok(Math.hypot(position.x, position.z) >= 30, `tower at ${position.x},${position.z} is inside the room`);
  }
});

test("a re-centred ring keeps the towers it shares with the old one", () => {
  const chunks = generateNear({ seed: "bayshore", x: 0, z: 0, radius: 40 });
  // Absolute chunk positions: the same chunk always answers with the same
  // footprint, so streaming cannot slide the skyline under the visitor.
  const at0 = chunks.find((chunk) => chunk.cx === 2 && chunk.cz === 1);
  const at12 = generateNear({ seed: "bayshore", x: 12, z: 0, radius: 40 }).find((chunk) => chunk.cx === 2 && chunk.cz === 1);
  assert.ok(at0 && at12);
  assert.deepEqual(at0.blocks, at12.blocks);
});

test("200 seeds of streaming stay in the radius and out of the room", async () => {
  const { createDistrictKit: makeDistrictKit } = await import("../components/openworld/district3d.js");
  const kit = makeDistrictKit(THREE);
  const placement = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const radius = 40;
  for (let index = 0; index < 200; index += 1) {
    const x = (index % 13) * 6 - 36;
    const z = Math.floor(index / 13) * 5 - 38;
    const chunks = generateNear({ seed: index * 7919, x, z, radius });
    assert.ok(chunks.length > 0, `seed ${index} streamed nothing`);
    for (const chunk of chunks) {
      const left = chunk.cx * CHUNK_SIZE;
      const top = chunk.cz * CHUNK_SIZE;
      const nx = Math.max(left, Math.min(x, left + CHUNK_SIZE));
      const nz = Math.max(top, Math.min(z, top + CHUNK_SIZE));
      assert.ok(Math.hypot(nx - x, nz - z) <= radius + 1e-9);
    }
    const node = kit.skyline(chunks, { center: { x, z } });
    assert.ok(node.userData.draws <= 8);
    for (let tower = 0; tower < node.children[0].count; tower += 1) {
      node.children[0].getMatrixAt(tower, placement);
      placement.decompose(position, rotation, scale);
      assert.ok(Math.hypot(position.x - x, position.z - z) >= 30);
    }
  }
});

test("the ring rebuilds on travel and holds still otherwise", () => {
  assert.equal(shouldStream({ x: 0, z: 0 }, 0, 0), false);
  assert.equal(shouldStream({ x: 0, z: 0 }, STREAM_STEP - 0.5, 0), false);
  assert.equal(shouldStream({ x: 0, z: 0 }, STREAM_STEP, 0), true);
  assert.equal(shouldStream({ x: 0, z: 0 }, 0, -STREAM_STEP), true);
  // Nothing is rebuilt for a visitor whose position is not a number yet.
  assert.equal(shouldStream({ x: 0, z: 0 }, NaN, 4), false);
  // A ring that was never built is built immediately, at the origin included.
  assert.equal(shouldStream(null, 0, 0), true);
});

test("streamRing is the skyline's chunk set, and it is deterministic", () => {
  const ring = streamRing("bayshore", 4, -6);
  assert.ok(ring.length > 0);
  assert.deepEqual(streamRing("bayshore", 4, -6), ring);
  for (const chunk of ring) {
    const left = chunk.cx * CHUNK_SIZE;
    const top = chunk.cz * CHUNK_SIZE;
    const nx = Math.max(left, Math.min(4, left + CHUNK_SIZE));
    const nz = Math.max(top, Math.min(-6, top + CHUNK_SIZE));
    assert.ok(Math.hypot(nx - 4, nz + 6) <= 40);
  }
});

test("a gate is passed once, and only inside its hoop", () => {
  const gate = GATES[0];
  assert.equal(gateAt(gate.x, gate.z, []), gate);
  assert.equal(gateAt(gate.x + gate.r - 0.01, gate.z, []), gate);
  assert.equal(gateAt(gate.x + gate.r + 0.1, gate.z, []), null);
  // A cleared hoop does not fire again, and its neighbours still do.
  assert.equal(gateAt(gate.x, gate.z, [gate.id]), null);
  assert.equal(gateAt(GATES[1].x, GATES[1].z, [gate.id]).id, GATES[1].id);
  // No position, no gate.
  assert.equal(gateAt(NaN, 0, []), null);
  assert.equal(gatesCleared([gate.id, "nope"]), 1);
  assert.equal(gatesCleared(GATES.map((entry) => entry.id)), GATES.length);
});

test("a time-trial run is a per-seed stopwatch the save can hold", () => {
  assert.equal(trialClock(0), "00:00.00");
  assert.equal(trialClock(83.29), "01:23.29");
  assert.equal(trialClock(-4), "00:00.00");
  assert.equal(trialClock(NaN), "00:00.00");

  const fresh = createTrial("neon");
  assert.deepEqual(fresh.gates, []);
  assert.equal(fresh.elapsed, 0);
  assert.equal(fresh.best, null);

  const once = clearTrialGate(clearTrialGate(fresh, GATES[0].id), "nope");
  assert.deepEqual(once.gates, [GATES[0].id], "only a real gate counts, and only once");
  assert.deepEqual(clearTrialGate(once, GATES[0].id).gates, [GATES[0].id]);

  const two = clearTrialGate(once, GATES[1].id);
  const map = withTrial(withTrial({}, { ...two, elapsed: 12.5 }), { ...createTrial("keys"), gates: [GATES[2].id], elapsed: 4 });
  assert.deepEqual(trialFor(map, "neon").gates, [GATES[0].id, GATES[1].id]);
  assert.equal(trialFor(map, "neon").elapsed, 12.5);
  assert.deepEqual(trialFor(map, "keys").gates, [GATES[2].id]);
  assert.deepEqual(trialFor(map, "bayshore").gates, [], "an unknown seed starts clean");

  const finished = finishTrial({ ...two, elapsed: 41.25 });
  assert.equal(finished.best, 41.25);
  assert.deepEqual(finished.gates, []);
  assert.equal(finished.elapsed, 0);
  assert.equal(finished.runs, 1);
  assert.deepEqual(finished.times, [41.25], "a finished run joins the board");
  const slower = finishTrial({ ...finished, elapsed: 50, gates: [GATES[0].id] });
  assert.equal(slower.best, 41.25, "a slower run keeps the best");
  assert.deepEqual(slower.times, [41.25, 50], "the fastest lap leads the board");
  assert.equal(slower.runs, 2);
  assert.equal(finishTrial({ ...two, elapsed: 0, best: 41.25 }).best, 41.25, "a run with no clock does not count");
  assert.equal(finishTrial({ ...two, elapsed: 0, best: 41.25 }).runs, 0);
  const board = [1, 2, 3, 4, 5, 6, 7].reduce((run, time) => finishTrial({ ...run, gates: [GATES[0].id], elapsed: time, best: run.best, times: run.times, runs: run.runs }), createTrial("bayshore"));
  assert.equal(board.times.length, 5, "the board keeps five times");
  assert.deepEqual(board.times, [1, 2, 3, 4, 5], "fastest first, slow laps left off");

  const junk = sanitizeTrial({ seed: "Neon", gates: [GATES[0].id, GATES[0].id, "nope"], elapsed: -3, best: "fast", runs: -9, times: [4, "x", -1, 9, 8, 7] }, "Neon");
  assert.deepEqual(junk.gates, [GATES[0].id]);
  assert.equal(junk.elapsed, 0);
  assert.equal(junk.best, null);
  assert.equal(junk.seed, "Neon");
  assert.equal(junk.runs, 0);
  assert.deepEqual(junk.times, [4, 7, 8, 9], "only positive numbers, sorted, five kept");

  // The board's rule, over 500 random runs: a best never goes backwards and a
  // time is always positive.
  let propertyRun = createTrial("bayshore");
  let propertyBest = null;
  let state = 7;
  for (let index = 0; index < 500; index += 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const elapsed = Math.round((state / 2147483648) * 400 * 100) / 100;
    propertyRun = finishTrial({ ...propertyRun, gates: [GATES[index % GATES.length].id], elapsed });
    if (elapsed > 0) propertyBest = propertyBest === null ? elapsed : Math.min(propertyBest, elapsed);
    assert.equal(propertyRun.best, propertyBest, `best moved the wrong way at run ${index}`);
    assert.ok(propertyRun.times.length <= 5, "the board never grows past its cap");
    for (let slot = 1; slot < propertyRun.times.length; slot += 1) {
      assert.ok(propertyRun.times[slot] >= propertyRun.times[slot - 1], "the board stays fastest first");
    }
    for (const time of propertyRun.times) assert.ok(time > 0, "a board time is positive");
  }

  // The map is a cache with a ceiling: the oldest seed goes first.
  let capped = {};
  for (let index = 0; index < TRIAL_SEEDS + 3; index += 1) capped = withTrial(capped, createTrial(`seed-${index}`));
  assert.equal(Object.keys(capped).length, TRIAL_SEEDS);
  assert.equal(Object.hasOwn(capped, "seed-0"), false);
  assert.equal(Object.hasOwn(capped, `seed-${TRIAL_SEEDS + 1}`), true);
});

test("the three hoops sit where the coupe can reach them", () => {
  assert.equal(GATES.length, 3);
  for (const gate of GATES) {
    assert.ok(gate.x > 1 && gate.x < 15, `${gate.id} is off the boulevard`);
    // Not on the coupe's spawn: entering the car must not clear a hoop.
    assert.ok(Math.hypot(gate.x - 8.4, gate.z - 9.3) > gate.r, `${gate.id} covers the spawn`);
    assert.ok(Math.abs(gate.z - 9.6) < 0.6, `${gate.id} drifted off the lane`);
    assert.ok(gate.r >= 1.2 && gate.r <= 2.2, `${gate.id} hoop is the wrong size`);
  }
});

test("per-chunk props are deterministic, in-bounds and clear of the blocks", () => {
  const chunks = generateNear({ seed: "bayshore", x: 0, z: 0, radius: 20 });
  for (const chunk of chunks) {
    const props = chunkProps({ seed: 0x8a17c0de, chunk });
    assert.deepEqual(chunkProps({ seed: 0x8a17c0de, chunk }), props);
    for (const prop of props) {
      assert.ok(prop.x >= chunk.originX && prop.x < chunk.originX + CHUNK_SIZE, "prop left its chunk");
      assert.ok(prop.z >= chunk.originZ && prop.z < chunk.originZ + CHUNK_SIZE, "prop left its chunk");
      assert.ok(!chunk.blocks.some((block) => prop.x >= block.x - 1 && prop.x <= block.x + block.w && prop.z >= block.z - 1 && prop.z <= block.z + block.d), "prop inside a building");
    }
  }
});

test("the trial advances on gates, not airtime", () => {
  const start = { index: 0, progress: 0, done: [] };
  assert.equal(advanceContract(start, { gates: 2, air: 9 }).progress, 2);
  const done = advanceContract({ index: 0, progress: 2, done: [] }, { gates: 3 });
  assert.equal(done.completed, "trial");
  assert.deepEqual(done.done, ["trial"]);
  // A hoop count that goes backwards never rewinds a contract.
  assert.equal(advanceContract({ index: 0, progress: 2, done: [] }, { gates: 1 }).progress, 2);
});

test("Avante advance reports fixed steps so HUD clocks need no state snapshots", async () => {
  const { createEngine } = await import("../packages/avante-engine/src/engine.js");
  const engine = await createEngine({ seed: 0x1a3e, tier: "performance" });
  let ticks = 0;
  for (let frame = 0; frame < 60; frame += 1) ticks += engine.advance(1 / 60, {});
  assert.ok(ticks > 0);
  assert.equal(ticks, engine.state().ticks);
  engine.dispose();
});

test("the asset manifest validates every registry asset, once, with a licence and a box", () => {
  assert.equal(MANIFEST.length, ASSETS.length, "every registry asset is in the manifest");
  const ids = new Set(MANIFEST.map((entry) => entry.id));
  assert.equal(ids.size, MANIFEST.length, "no id appears twice");
  for (const asset of ASSETS) {
    const entry = manifestById(asset.id);
    assert.ok(entry, `${asset.id} is missing from the manifest`);
    assert.ok(MANIFEST_CATEGORIES.includes(entry.category), `${asset.id} has an unknown category`);
    assert.equal(entry.sourceLicense, "custom", `${asset.id} is built here, so it is not CC0`);
    assert.equal(entry.source, "procedural");
    assert.ok(entry.collisionBox.w > 0 && entry.collisionBox.h > 0 && entry.collisionBox.d > 0, `${asset.id} has no collision box`);
    assert.equal(entry.transform.scale, 1);
    // Bands ascend, so `lodAt` can stop at the first match.
    for (let index = 1; index < entry.lodTiers.length; index += 1) {
      assert.ok(entry.lodTiers[index].distance > entry.lodTiers[index - 1].distance, `${asset.id} LOD bands are out of order`);
    }
  }
  // The categories are the engine's, translated once: signage is a reading
  // distance choice, not a new registry field.
  assert.equal(manifestCategory({ id: "billboard", category: "structure" }), "signage");
  assert.equal(manifestCategory({ id: "palm", category: "foliage" }), "foliage");
  assert.equal(manifestCategory({ id: "coupe", category: "vehicle" }), "vehicle");
  assert.equal(manifestCategory({ id: "bench", category: "furniture" }), "prop");
  assert.equal(manifestCategory(null), "prop");
});

test("LOD answers by distance, and past the last band it culls", () => {
  const palm = manifestById("palm");
  const bands = LOD_BANDS.foliage;
  assert.equal(lodAt(palm, 0), "near");
  assert.equal(lodAt(palm, bands[0].distance), "near", "the band edge is still inside the band");
  assert.equal(lodAt(palm, bands[0].distance + 0.01), "mid");
  assert.equal(lodAt(palm, bands[1].distance + 0.01), "far");
  assert.equal(lodAt(palm, bands[2].distance + 0.01), "cull");
  assert.equal(lodAt(palm, Number.NaN), "cull", "a bad distance is not a reason to draw at full detail");
  assert.equal(lodAt(null, 3), "cull");
  assert.equal(detailAt(palm, 1), 1);
  assert.ok(detailAt(palm, bands[1].distance + 0.01) < 1, "a far tier draws fewer parts");
  assert.equal(detailAt(palm, 10_000), 0);
});

test("a CC0 drop is validated before it reaches a renderer", () => {
  const good = {
    id: "kit-tower",
    category: "building",
    sourceLicense: "CC0",
    source: "glb",
    kit: OPEN_KITS[0].id,
    path: "/models/kit-tower.glb",
  };
  const accepted = buildManifest({ drops: [good] });
  assert.deepEqual(accepted.errors, []);
  assert.equal(accepted.manifest.length, ASSETS.length + 1);
  const drop = accepted.manifest.find((entry) => entry.id === "kit-tower");
  assert.equal(drop?.source, "glb");
  assert.equal(drop?.lodTiers.length, LOD_BANDS.building.length, "a drop inherits its category's LOD bands");
  assert.equal(manifestStats(accepted.manifest).drops, 1);

  // A CC0 row that does not name a known kit is provenance the manifest cannot
  // check, so it is rejected rather than trusted.
  const unknownKit = buildManifest({ drops: [{ ...good, kit: "made-up-kit" }] });
  assert.equal(unknownKit.manifest.length, 0);
  assert.match(unknownKit.errors.join(" "), /known kit/);

  // A drop with no file is a row pointing at nothing.
  const noPath = buildManifest({ drops: [{ ...good, path: undefined }] });
  assert.equal(noPath.manifest.length, 0);
  assert.match(noPath.errors.join(" "), /needs a path/);

  // A path is a public .glb path, not an arbitrary URL or an escape.
  const sneaky = buildManifest({ drops: [{ ...good, path: "../../etc/passwd" }] });
  assert.equal(sneaky.manifest.length, 0);

  // Duplicates are caught against the registry, not only against each other.
  const duplicate = buildManifest({ drops: [{ ...good, id: "bench" }] });
  assert.equal(duplicate.manifest.length, 0);
  assert.match(duplicate.errors.join(" "), /duplicate asset id/);

  // A band that does not widen would freeze `lodAt` at the near tier.
  const backwards = buildManifest({
    drops: [{
      ...good,
      lodTiers: [{ tier: "near", distance: 40, detail: 1 }, { tier: "mid", distance: 12, detail: 0.5 }],
    }],
  });
  assert.equal(backwards.manifest.length, 0);
  assert.match(backwards.errors.join(" "), /ascend/);

  // A bad drop must cost that drop, not the world: the errors come back as
  // data so the caller can log them and keep the procedural district.
  assert.ok(Array.isArray(buildManifest({ drops: "nonsense" }).errors));
});

test("a specification sheet is parsed as data, never evaluated", () => {
  const sheet = [
    "-- a comment before anything",
    'CarNameFor2Dtest = "SPRINTER TRUENO GT APEX",',
    'CarMakerName = "TOYOTA",',
    "Horsepower1st = 130, --130 ps",
    "DriveSystem = 0, --FR",
    "MissionNumber = 1, --5-speed",
    'EngineDisplacement = "1587",',
    "ExistSupercharger = 0, --NA",
    "PureTireWidthFront = 185,",
    'SomethingDangerous = os.execute("rm -rf /"),',
  ].join("\r\n");
  const parsed = parseSpecificationText(sheet);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.fields.Horsepower1st, 130);
  assert.equal(parsed.fields.CarNameFor2Dtest, "SPRINTER TRUENO GT APEX");
  assert.equal(parsed.fields.EngineDisplacement, "1587", "a numeric string stays a string");
  assert.equal(parsed.comments.DriveSystem, "FR");
  assert.equal(parsed.fields.SomethingDangerous, 'os.execute("rm -rf /")', "a value is not code that runs");
  assert.equal(parseSpecificationText("").ok, false);
  assert.equal(parseSpecificationText("no assignments here").ok, false);
});

test("the drivetrain is read from the sheet's own words before its code table", () => {
  assert.equal(driveFromComment("FR"), "RWD");
  assert.equal(driveFromComment("4WD"), "AWD");
  assert.equal(driveFromComment("M4WD"), "AWD");
  assert.equal(driveFromComment("FF"), "FWD");
  assert.equal(driveFromComment("MR"), "MR");
  assert.equal(driveFromComment(""), null);
  // Codes that occur in the sheets: 0 FR, 2 MR, 3 4WD, 4 M4WD, 6 FF.
  assert.equal(DRIVE_BY_CODE[0], "RWD");
  assert.equal(DRIVE_BY_CODE[2], "MR");
  assert.equal(DRIVE_BY_CODE[3], "AWD");
  assert.equal(DRIVE_BY_CODE[4], "AWD");
  assert.equal(DRIVE_BY_CODE[6], "FWD");
  // A code the table does not know is a rear-drive car, not a crash.
  assert.equal(profileFromFields({ Horsepower1st: 280, DriveSystem: 99 }).drive, "RWD");
});

test("a spec becomes the engine's five numbers, and the curves point the right way", () => {
  const slow = profileFromFields({ Horsepower1st: 130, DriveSystem: 0, MissionNumber: 1, ExistSupercharger: 0 }, { DriveSystem: "FR" });
  const fast = profileFromFields({ Horsepower1st: 560, DriveSystem: 0, MissionNumber: 3, ExistSupercharger: 1 }, { DriveSystem: "FR" });
  assert.ok(fast.top > slow.top, "more power is a higher ceiling");
  assert.ok(fast.accel > slow.accel, "more power is quicker");
  assert.ok(fast.drift > slow.drift, "more power is looser");
  assert.ok(fast.top <= 104 && slow.top >= 46, "the ceiling is clamped to the map");
  assert.ok(fast.accel <= 14.5 && slow.accel >= 5.2);

  // The drivetrain is the argument: four driven wheels grip, two driven wheels
  // slide, and a mid engine sits between them.
  const awd = profileFromFields({ Horsepower1st: 280, DriveSystem: 3 }, { DriveSystem: "4WD" });
  const rwd = profileFromFields({ Horsepower1st: 280, DriveSystem: 0 }, { DriveSystem: "FR" });
  const fwd = profileFromFields({ Horsepower1st: 280, DriveSystem: 6 }, { DriveSystem: "FF" });
  const mr = profileFromFields({ Horsepower1st: 280, DriveSystem: 2 }, { DriveSystem: "MR" });
  assert.equal(awd.drive, "AWD");
  assert.equal(fwd.drive, "FWD");
  assert.equal(mr.drive, "MR");
  assert.ok(awd.grip > rwd.grip && rwd.grip > fwd.grip, "grip is 4WD > FR > FF");
  assert.ok(rwd.drift > mr.drift && mr.drift > awd.drift && awd.drift > fwd.drift, "drift is FR > MR > 4WD > FF");
  assert.ok(awd.accel > rwd.accel, "four driven wheels launch harder");
  assert.ok(awd.grip <= 0.95 && fwd.drift >= 0.6, "drivetrain terms stay inside the model's limits");

  // Wider rubber is grip, and only a little.
  const narrow = profileFromFields({ Horsepower1st: 280, PureTireWidthFront: 185 });
  const wide = profileFromFields({ Horsepower1st: 280, PureTireWidthFront: 295 });
  assert.ok(wide.grip > narrow.grip, "wider tyres grip more");
  assert.ok(wide.grip - narrow.grip < 0.15, "and not so much that it is a different car");

  // Induction: a turbo spools later than an engine with nothing to spool.
  const turbo = profileFromFields({ Horsepower1st: 280, ExistSupercharger: 1 });
  const na = profileFromFields({ Horsepower1st: 280, ExistSupercharger: 0 });
  assert.ok(na.spool > turbo.spool);
});

test("a roster keeps the facts, derives the feel, and reports what it lost", () => {
  const awdSheet = 'CarNameFor2Dtest = "TEST AWD",\nCarMakerName = "TEST",\nModelIDName = "s_TST1",\nHorsepower1st = 280,\nDriveSystem = 3, --4WD\nMissionNumber = 2,\nEngineDisplacement = "2000",\nExistSupercharger = 1,\nPureTireWidthFront = 235,';
  const fwdSheet = 'CarNameFor2Dtest = "TEST FWD",\nModelIDName = "s_TST2",\nHorsepower1st = 200,\nDriveSystem = 6, --FF\nMissionNumber = 1,\nEngineDisplacement = "1600",\nExistSupercharger = 0,';
  const { roster, errors } = rosterFromSpecifications([
    { file: "a.lua", text: awdSheet },
    { file: "b.lua", text: fwdSheet },
    { file: "c.lua", text: "no horsepower here = 0," },
  ]);
  assert.equal(roster.length, 2);
  assert.equal(errors.length, 1, "a sheet without power is reported, not invented");
  assert.deepEqual(roster.map((car) => car.id), ["TST1", "TST2"], "the roster is stable and sorted");
  assert.equal(roster[0].drive, "AWD");
  assert.equal(roster[0].driveBy, "comment");
  assert.equal(roster[1].driveBy, "comment");
  assert.equal(roster[0].hp, 280);
  assert.equal(roster[0].gears, 6);
  assert.ok(roster[0].notes.length === 0, "a complete sheet has nothing to report");
  const summary = rosterSummary(roster);
  assert.equal(summary.cars, 2);
  assert.equal(summary.byDrive.AWD, 1);
  assert.equal(summary.turbo, 1);
  assert.equal(summary.na, 1);
});

test("the garage is the stock five plus a validated reference class", () => {
  assert.equal(REFERENCE_CARS.length, 18, "every recompiled car is offered");
  assert.equal(GARAGE.length, VEHICLES.length + REFERENCE_CARS.length);
  const ids = GARAGE.map((vehicle) => vehicle.id);
  assert.equal(new Set(ids).size, ids.length, "one id per car");
  for (const car of REFERENCE_CARS) {
    assert.ok(car.id.startsWith(REFERENCE_PREFIX), `${car.id} is namespaced apart from the stock cars`);
    assert.ok(VEHICLES.every((stock) => stock.id !== car.id), `${car.id} does not shadow a stock car`);
    for (const key of ["top", "accel", "grip", "spool", "drift"]) {
      assert.ok(Number.isFinite(car[key]), `${car.id} has no ${key}`);
    }
    assert.ok(car.top > 40 && car.top <= 104, `${car.id} top speed is off the map`);
    assert.ok(car.grip >= 0.5 && car.grip <= 1, `${car.id} grip is off the model`);
    assert.ok(car.drift >= 0.5 && car.drift <= 1.7, `${car.id} drift is off the model`);
    assert.match(car.color, /^#[0-9a-f]{6}$/i);
    assert.match(car.underglow, /^#[0-9a-f]{6}$/i);
    assert.equal(car.body, "coupe", "the district has one drivable body");
    assert.equal(car.reference, true);
    assert.ok(car.blurb.includes(String(car.hp)), "the reference blurb states the real numbers");
  }
});

test("the garage lookup, its cycling and its groups agree", () => {
  assert.equal(garageById("coupe")?.id, "coupe");
  assert.equal(garageById("ref:M6")?.id, "ref:M6");
  assert.equal(garageById("ref:nope"), null);
  assert.equal(garageById(null), null);
  // Cycling walks the whole garage in both directions and wraps.
  let id = GARAGE[0].id;
  const seen = new Set();
  for (let index = 0; index < GARAGE.length; index += 1) {
    seen.add(id);
    id = nextGarageId(id);
  }
  assert.equal(seen.size, GARAGE.length, "cycling reaches every car");
  assert.equal(id, GARAGE[0].id, "and wraps to the start");
  assert.equal(nextGarageId(GARAGE[0].id, -1), GARAGE[GARAGE.length - 1].id);
  assert.equal(nextGarageId("ref:gone"), GARAGE[0].id, "an unknown id starts the garage over");
  const groups = garageClasses();
  assert.deepEqual(groups.map((group) => group.id), ["district", "reference"]);
  assert.equal(groups[0].cars.length, VEHICLES.length);
  assert.equal(groups[1].cars.length, REFERENCE_CARS.length);
  assert.ok(REFERENCE_NOTE.length > 0, "the menu can state where the numbers came from");
});

test("a save stores a reference car, and junk ids still cost only themselves", () => {
  const chosen = REFERENCE_CARS[0].id;
  const saved = sanitizeSave({ vehicle: chosen, owned: [chosen, "ref:bogus", "coupe"] });
  assert.equal(saved.vehicle, chosen, "a reference car survives a reload");
  assert.deepEqual(saved.owned, [chosen, "coupe"], "an unknown id is dropped, not the garage");
  assert.equal(SaveSchema.safeParse(saved).success, true, "the stored save validates");
  // A reference car selected but missing from `owned` is added back, exactly as
  // a stock car is.
  const repaired = sanitizeSave({ vehicle: REFERENCE_CARS[3].id, owned: [] });
  assert.ok(repaired.owned.includes(REFERENCE_CARS[3].id));
  // The old default still loads untouched.
  assert.equal(sanitizeSave(null).vehicle, "coupe");
});

test("the hills are a district like any other, with a style of their own", () => {
  for (const zone of ZONE_IDS) {
    assert.ok(ZONE_LABELS[zone], `${zone} has a name`);
    assert.ok(ZONE_STYLE[zone], `${zone} has a style`);
    assert.ok(ZONE_STYLE[zone].kinds.length > 0);
  }
  assert.equal(ZONE_LABELS.hills, "Hillside Switchbacks");
  // The quiet end of the map: fewer palms, fewer cars and fewer people than
  // downtown, because a switchback road is the point of going there.
  assert.ok(ZONE_STYLE.hills.traffic <= ZONE_STYLE.downtown.traffic);
  assert.ok(ZONE_STYLE.hills.peds <= ZONE_STYLE.downtown.peds);
  assert.ok(ZONE_STYLE.hills.palms < ZONE_STYLE.beach.palms, "fewer palms than the beachfront");
});

test("every district can be found within a few rings of the middle", () => {
  const seed = worldSeed("bayshore");
  const found = new Set();
  for (let cz = -6; cz <= 6; cz += 1) {
    for (let cx = -6; cx <= 6; cx += 1) found.add(zoneAt(seed, cx, cz));
  }
  for (const zone of ZONE_IDS) assert.ok(found.has(zone), `${zone} exists in a 13×13 sweep`);
});

test("a manifest that cannot be read yields no models, never an error", async () => {
  const broken = "data:application/json,this-is-not-json";
  assert.deepEqual(await loadManifestModels(THREE, { manifestUrl: broken }), []);
  const empty = `data:application/json,${encodeURIComponent(JSON.stringify({ assets: [] }))}`;
  assert.deepEqual(await loadManifestModels(THREE, { manifestUrl: empty }), []);
  const unreachable = "data:application/json,";
  assert.deepEqual(await loadManifestModels(THREE, { manifestUrl: unreachable }), []);
});

test("a vehicle fits the coupe's slot: 1.9 m long, tyres on the road, nose on +X", () => {
  const scene = new THREE.Group();
  // Long on Z (a car authored nose-along-Z), off centre, two metres tall.
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 4));
  body.position.set(6, 1, -3);
  scene.add(body);

  const fitted = fitVehicle(THREE, scene, 1.9);
  assert.ok(fitted, "a model with extent fits");
  const box = new THREE.Box3().setFromObject(fitted);
  const size = new THREE.Vector3();
  box.getSize(size);
  assert.ok(Math.abs(size.x - 1.9) < 1e-6, `the car is 1.9 m nose to tail (got ${size.x})`);
  assert.ok(Math.abs(box.min.y) < 1e-6, `the tyres rest on the road (got ${box.min.y})`);
  const centre = new THREE.Vector3();
  box.getCenter(centre);
  assert.ok(Math.abs(centre.x) < 1e-6 && Math.abs(centre.z) < 1e-6, "the car is centred on its own axis");
  assert.equal(fitVehicle(THREE, new THREE.Group(), 1.9), null, "a model with no extent is refused");
});

test("the respray tags paint, and only paint", () => {
  const scene = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ name: "Kit white" });
  const accent = new THREE.MeshStandardMaterial({ name: "Kit blue" });
  const glass = new THREE.MeshStandardMaterial({ name: "Kit glass" });
  const rubber = new THREE.MeshStandardMaterial({ name: "Kit black" });
  for (const material of [paint, accent, glass, rubber]) {
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material));
  }
  assert.deepEqual(tagVehiclePaint(scene).sort(), ["Kit blue", "Kit white"]);
  assert.equal(paint.userData.body, true);
  assert.equal(accent.userData.body, true);
  assert.equal(glass.userData.body, undefined, "a window is not paint");
  assert.equal(rubber.userData.body, undefined, "a tyre is not paint");
  assert.deepEqual(tagVehiclePaint(scene), [], "tagging twice tags nothing new");
});

test("a wheel spins in place, or it is not spun at all", () => {
  const scene = new THREE.Group();
  const centred = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12), new THREE.MeshStandardMaterial());
  centred.name = "Polygon tyre 001";
  const orbiting = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial());
  orbiting.name = "Wheel hub 002";
  orbiting.geometry.translate(5, 0, 0); // geometry is not on its own origin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  cabin.name = "Passenger cabin 010";
  scene.add(centred, orbiting, cabin);

  const wheels = wheelSpinNodes(THREE, scene);
  // Both wheels are animated, because both now spin in place: the offset one has
  // had its hub moved onto its pivot instead of being skipped. The kit authors its
  // wheels away from the origin, so skipping them found zero wheels on every car.
  assert.equal(wheels.length, 2, "a wheel with an offset hub is re-centred, not skipped");
  assert.equal(wheels[0].name, "Polygon tyre 001");
  assert.equal(wheels[0].userData.spinBase, 0, "the base pose is kept so a spin does not tilt the wheel");
  // The invariant: after the call, every animated wheel's hub IS its pivot, and the
  // wheel has not moved on the car — the geometry was shifted, the position matched.
  for (const wheel of wheels) {
    const geometry = wheel.isMesh ? wheel.geometry : wheel.children.find((child) => child.isMesh).geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const hub = new THREE.Vector3();
    geometry.boundingBox.getCenter(hub);
    assert.ok(hub.length() < 1e-6, `${wheel.name} turns about its own hub`);
  }
  const recentred = wheels.find((wheel) => wheel.name === "Wheel hub 002");
  assert.ok(recentred, "the offset wheel is the one that was re-centred");
  assert.ok(Math.abs(recentred.position.x - 5) < 1e-6, "the wheel stays where it was on the car");
});

test("a loaded model fits an avatar slot: human height, feet on zero, centred", () => {
  const scene = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1));
  body.position.set(4, 1, -6); // off centre, feet at y = 0, two metres tall
  scene.add(body);
  const fitted = fitAvatar(THREE, scene, 1.7);
  assert.ok(fitted, "a model with extent fits");
  const box = new THREE.Box3().setFromObject(fitted);
  const size = new THREE.Vector3();
  box.getSize(size);
  assert.ok(Math.abs(size.y - 1.7) < 1e-6, `the body stands 1.7 tall (got ${size.y})`);
  assert.ok(Math.abs(box.min.y) < 1e-6, `the feet rest on the floor (got ${box.min.y})`);
  const centre = new THREE.Vector3();
  box.getCenter(centre);
  assert.ok(Math.abs(centre.x) < 1e-6 && Math.abs(centre.z) < 1e-6, "the body is centred on its own axis");
  // A model with no extent on any axis is refused rather than divided by zero.
  const flat = new THREE.Group();
  flat.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0, 1)));
  assert.equal(fitAvatar(THREE, flat, 1.7), null);
});
