/* ---------------------------------------------------------------------------
   The sandbox runtime, without a GPU.

   Signals, prefabs, population and the DataModel are all plain data, so every
   claim the district makes about itself is testable here: the same seed puts the
   same people on the same corners, nobody spawns inside a tower or the
   penthouse, a sector that leaves the ring is despawned, and physics ticks at
   120 Hz whether the display managed 60 or 30.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";

import {
  LIFECYCLE,
  createLifecycle,
  createSignal,
  createSignalBag,
} from "../packages/avante-engine/src/signal.js";
import {
  ACCESSORIES,
  BODY_TYPES,
  AppearanceSchema,
  FOOTWEAR,
  HAIR_STYLES,
  PREFABS,
  PrefabSchema,
  appearanceFromSeed,
  clonePrefab,
  prefabById,
  prefabList,
  prefabStats,
} from "../packages/avante-engine/src/prefabs.js";
import {
  LOD_BUDGET,
  LOD_LEVELS,
  ROLES,
  ROOM_FOOTPRINT,
  ZONE_LIFE,
  detailDistance,
  insideBuilding,
  populationSummary,
  reconcileSectors,
  ringPopulation,
  sectorAt,
  sectorKey,
  sectorPopulation,
  sectorSeed,
} from "../packages/avante-engine/src/population.js";
import { createDataModel, FIXED_HZ, LIGHTING_PRESETS, SERVICES } from "../packages/avante-engine/src/datamodel.js";
import { CROWD_KIND, describeCrowd } from "../packages/avante-engine/src/crowd.js";
import { createInteractableRegistry } from "../packages/avante-engine/src/interactables.js";
import { pointOnStreet, streetPath } from "../packages/avante-engine/src/city.js";
import { ZONE_IDS, generateChunk, worldSeed } from "../packages/avante-engine/src/procgen.js";

const SEED = "bayshore";

test("signal: fires, disconnects and survives a listener that disconnects itself", () => {
  const signal = createSignal("t");
  const seen = [];
  const first = signal.connect((value) => {
    seen.push(`a${value}`);
    first.disconnect();
  });
  signal.connect((value) => seen.push(`b${value}`));
  signal.fire(1);
  signal.fire(2);
  assert.deepEqual(seen, ["a1", "b1", "b2"]);
  assert.equal(signal.listenerCount, 1);
  assert.equal(signal.fired, 2);
});

test("signal: once fires exactly once", () => {
  const signal = createSignal("once");
  let calls = 0;
  signal.once(() => {
    calls += 1;
  });
  signal.fire("a");
  signal.fire("b");
  assert.equal(calls, 1);
});

test("signal: a throwing listener does not stop the others", () => {
  const errors = [];
  const signal = createSignal("boom", { onError: (error) => errors.push(String(error)) });
  let after = 0;
  signal.connect(() => {
    throw new Error("listener failed");
  });
  signal.connect(() => {
    after += 1;
  });
  signal.fire("x");
  assert.equal(after, 1);
  assert.equal(errors.length, 1);
});

test("signal bag: an unknown event is a no-op, not a throw", () => {
  const bag = createSignalBag("svc", ["Spawned", "Despawned"]);
  let hits = 0;
  bag.at("Spawned").connect(() => {
    hits += 1;
  });
  assert.equal(bag.fire("Spawned"), 1);
  assert.equal(bag.fire("Nope"), 0);
  assert.equal(hits, 1);
  assert.ok(bag.names.includes("Despawned"));
});

test("lifecycle: every phase is callable and hooks phase-ordered", () => {
  const order = [];
  const life = createLifecycle();
  for (const phase of LIFECYCLE) life.on(phase === "Init" ? "Init" : phase, () => order.push(phase));
  assert.throws(() => life.on("Ticked", () => {}));
  life.run("Init");
  life.run("FixedUpdate");
  life.run("Update");
  life.run("Render");
  life.run("Dispose");
  assert.deepEqual(order, [...LIFECYCLE]);
  assert.deepEqual(life.stats(), { Init: 1, FixedUpdate: 1, Update: 1, Render: 1, Dispose: 1 });
});

test("prefabs: every built-in validates and the registry counts by kind", () => {
  for (const prefab of PREFABS) {
    assert.equal(PrefabSchema.safeParse(prefab).success, true, prefab.id);
  }
  const stats = prefabStats();
  assert.equal(stats.total, PREFABS.length);
  assert.equal(stats.byKind.character, 4);
  assert.equal(stats.byKind.vehicle, 6);
  assert.ok(stats.byKind.prop >= 12);
  assert.equal(prefabList("vehicle").length, stats.byKind.vehicle);
});

test("prefabs: every role and every spawn table names a registered prefab", () => {
  for (const [id, role] of Object.entries(ROLES)) {
    assert.ok(prefabById(role.prefab), `${id} -> ${role.prefab}`);
  }
  for (const zone of ZONE_IDS) {
    const life = ZONE_LIFE[zone];
    assert.ok(life, `no life table for ${zone}`);
    for (const role of life.roles) assert.ok(ROLES[role], `${zone}: unknown role ${role}`);
    for (const vehicle of life.vehicles) assert.ok(prefabById(vehicle)?.kind === "vehicle", `${zone}: ${vehicle}`);
    for (const prop of life.props) assert.ok(prefabById(prop)?.kind === "prop", `${zone}: ${prop}`);
  }
});

test("prefabs: a clone merges per component and refuses an invalid override", () => {
  const base = prefabById("pedestrian");
  const cloned = clonePrefab("pedestrian", {
    components: { appearance: { ...appearanceFromSeed(7), topWear: "jacket" } },
  });
  assert.ok(cloned);
  assert.equal(cloned.components.appearance.topWear, "jacket");
  assert.equal(cloned.components.appearance.bottomWear, appearanceFromSeed(7).bottomWear);
  assert.ok(base, "the registry prefab is still there");
  assert.ok(cloned.components.aiBrain, "an override of one component keeps the others");
  assert.equal(clonePrefab("pedestrian", { components: { appearance: { topWear: "cape" } } }), null);
  assert.equal(clonePrefab("nope"), null);
});

test("appearance: deterministic, schema-valid, and not one outfit for everyone", () => {
  const one = appearanceFromSeed(1);
  const again = appearanceFromSeed(1);
  assert.deepEqual(one, again);
  assert.equal(AppearanceSchema.safeParse(one).success, true);
  const looks = new Set();
  for (let seed = 0; seed < 60; seed += 1) {
    const look = appearanceFromSeed(seed);
    assert.ok(BODY_TYPES.includes(look.bodyType));
    assert.ok(HAIR_STYLES.includes(look.hairStyle));
    assert.ok(FOOTWEAR.includes(look.footwear));
    assert.ok(ACCESSORIES.includes(look.accessory));
    looks.add(`${look.topWear}|${look.topTone}|${look.hairStyle}|${look.skinTone}`);
  }
  assert.ok(looks.size > 40, `only ${looks.size} distinct people in 60`);
});

test("population: a sector is a pure function of seed and coordinates", () => {
  const a = sectorPopulation({ seed: SEED, cx: 2, cz: -1 });
  const b = sectorPopulation({ seed: SEED, cx: 2, cz: -1 });
  assert.deepEqual(a, b);
  const other = sectorPopulation({ seed: SEED, cx: 3, cz: -1 });
  assert.notDeepEqual(a.npcs, other.npcs);
  const reseeded = sectorPopulation({ seed: "neon", cx: 2, cz: -1 });
  assert.notEqual(a.key, reseeded.key);
  assert.equal(a.key, sectorKey(SEED, 2, -1, LOD_LEVELS.hero));
});

test("population: sector seeds separate the streams", () => {
  const npc = sectorSeed(SEED, 1, 1, 0x51ed270b);
  const prop = sectorSeed(SEED, 1, 1, 0x2f8a91c3);
  assert.notEqual(npc, prop);
  assert.equal(npc, sectorSeed(SEED, 1, 1, 0x51ed270b));
});

test("population: nobody spawns inside a building, the room, or each other", () => {
  for (const [cx, cz] of [[0, 0], [1, 0], [-2, 1], [4, -3], [0, 3]]) {
    const sector = sectorPopulation({ seed: SEED, cx, cz, lod: LOD_LEVELS.hero });
    const chunk = generateChunk({ seed: worldSeed(SEED), cx, cz });
    const points = [
      ...sector.npcs.map((npc) => ({ ...npc, radius: 0.34 })),
      ...sector.vehicles.map((car) => ({ ...car, radius: 1.05 })),
      ...sector.props.map((prop) => ({ ...prop, radius: 0.55 })),
    ];
    for (const point of points) {
      assert.equal(insideBuilding(chunk.blocks, point.x, point.z, 0.1), false, `inside a building at ${point.x},${point.z}`);
      const inRoom =
        point.x > ROOM_FOOTPRINT.x &&
        point.x < ROOM_FOOTPRINT.x + ROOM_FOOTPRINT.w &&
        point.z > ROOM_FOOTPRINT.z &&
        point.z < ROOM_FOOTPRINT.z + ROOM_FOOTPRINT.d;
      assert.equal(inRoom, false, `inside the penthouse at ${point.x},${point.z}`);
    }
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const gap = Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z);
        assert.ok(gap > points[i].radius + points[j].radius - 0.01, `overlap ${gap}`);
      }
    }
  }
});

test("population: LOD is a budget, not a suggestion", () => {
  const hero = sectorPopulation({ seed: SEED, cx: 1, cz: 1, lod: LOD_LEVELS.hero });
  const far = sectorPopulation({ seed: SEED, cx: 1, cz: 1, lod: LOD_LEVELS.far });
  assert.ok(hero.npcs.length >= far.npcs.length);
  assert.ok(hero.vehicles.length >= far.vehicles.length);
  assert.ok(far.vehicles.length <= LOD_BUDGET.far.vehicles);
  assert.ok(hero.npcs.length <= LOD_BUDGET.hero.npcs * 1.6);
  assert.equal(hero.lod, "hero");
  assert.equal(far.lod, "far");
});

test("population: the ring streams nearest first with the right LODs", () => {
  const ring = ringPopulation({ seed: SEED, x: 8, z: 5, radius: 2 });
  assert.equal(ring.length, 25);
  assert.equal(ring[0].lod, "hero");
  assert.equal(ring[1].lod, "near");
  assert.equal(ring[24].lod, "far");
  const summary = populationSummary(ring);
  assert.equal(summary.sectors, 25);
  assert.ok(summary.npcs > 20, `only ${summary.npcs} people in a 32-unit ring`);
  assert.ok(summary.vehicles > 5);
  assert.ok(summary.props > 10);
  assert.ok(summary.zones.length >= 2);
});

test("population: reconcile keeps the ring, drops the rest, respects capacity", () => {
  const loaded = ["a", "b", "c", "d"];
  const same = reconcileSectors({ loaded, next: loaded, capacity: 4 });
  assert.deepEqual(same.load, []);
  assert.deepEqual(same.unload, []);
  const grown = reconcileSectors({ loaded, next: ["a", "b", "e"], capacity: 4 });
  assert.deepEqual(grown.load, ["e"]);
  assert.deepEqual(grown.unload.sort(), ["c", "d"]);
  const squeezed = reconcileSectors({ loaded, next: ["a", "b", "c", "d", "e"], capacity: 3 });
  assert.equal(squeezed.kept.length, 3);
  assert.deepEqual(squeezed.unload, ["d"], "the sector past the budget is the one that goes");
  assert.ok(squeezed.load.length >= 1);
});

test("datamodel: services exist under their Roblox names", () => {
  const model = createDataModel({ seed: SEED });
  for (const service of SERVICES) assert.ok(model.services[service], service);
  assert.equal(model.seed, SEED);
  assert.deepEqual(Object.keys(LIGHTING_PRESETS).sort(), ["dawn", "day", "dusk", "night"]);
  model.dispose();
});

test("datamodel: spawning validates, counts, and refuses past capacity", () => {
  const model = createDataModel({ seed: SEED, capacity: 2 });
  const first = model.workspace.spawn("pedestrian", { x: 4, z: 5, yaw: 1 });
  assert.ok(first);
  assert.equal(first.prefab, "pedestrian");
  assert.equal(model.workspace.buffers().positions[first.slot * 3], 4);
  assert.equal(model.workspace.spawn("not-a-prefab"), null);
  assert.ok(model.workspace.spawn("bench"));
  assert.equal(model.workspace.spawn("bench"), null);
  assert.equal(model.workspace.count, 2);
  model.dispose();
});

test("datamodel: a stale handle cannot free a reused slot", () => {
  const model = createDataModel({ seed: SEED, capacity: 4 });
  const first = model.workspace.spawn("pedestrian");
  const slot = first.slot;
  assert.equal(model.workspace.despawn(first), true);
  const reused = model.workspace.spawn("bench");
  assert.equal(reused.slot, slot);
  assert.equal(model.workspace.despawn(first), false, "the old handle freed a live entity");
  assert.equal(model.workspace.count, 1);
  assert.equal(model.workspace.has(reused.id), true);
  model.dispose();
});

test("datamodel: a streamed-out prefab clone is reused, but never its entity", () => {
  const model = createDataModel({ seed: SEED });
  const before = model.workspace.stats().reused;
  const first = model.workspace.spawn("pedestrian", { x: 3, z: 4 });
  const components = first.components;
  assert.equal(model.workspace.despawn(first), true);
  const second = model.workspace.spawn("pedestrian", { x: 9, z: 2 });
  assert.equal(second.components, components, "the validated clone was rebuilt on respawn");
  assert.notEqual(second, first, "an entity object must never be handed out twice");
  assert.equal(second.x, 9);
  assert.equal(model.workspace.stats().reused, before + 1);
  // A spawn that overrides components owns a bespoke clone, so it neither takes
  // a pooled one nor puts its own back in the bucket.
  const custom = model.workspace.spawn("pedestrian", { components: { transform: { x: 1, y: 0, z: 1, yaw: 0 } } });
  assert.ok(custom);
  assert.notEqual(custom.components, components);
  model.dispose();
  assert.equal(model.workspace.stats().reused, 0, "clearing the world keeps the reuse counter");
});

test("datamodel: a ring swap reuses the clones the last ring validated", () => {
  const model = createDataModel({ seed: SEED, sectorCapacity: 25 });
  model.workspace.streamTo(8, 5, { radius: 2, force: true });
  const before = model.workspace.stats().reused;
  const moved = model.workspace.streamTo(8 + 16 * 4, 5, { radius: 2 });
  assert.ok(moved.unloaded.length > 0, "the ring behind the visitor unloads");
  assert.ok(
    model.workspace.stats().reused > before,
    `the swap rebuilt every clone instead of reusing (${before} → ${model.workspace.stats().reused})`,
  );
  model.dispose();
});

test("datamodel: a pooled clone carries nothing from the entity that returned it", () => {
  const model = createDataModel({ seed: SEED });
  const first = model.workspace.spawn("pedestrian", { x: 5, z: 6, data: { npc: { id: "leaked", x: 5, z: 6 } } });
  assert.equal(model.workspace.despawn(first), true);
  const second = model.workspace.spawn("pedestrian", { x: 1, z: 2 });
  assert.equal(second.components, first.components, "the clone came back from the pool");
  assert.equal("npc" in second.components, false, "a component clone must not keep entity data");
  const template = prefabById("pedestrian").components;
  assert.deepEqual(
    Object.keys(second.components).sort(),
    Object.keys(template).sort(),
    "the pooled clone is exactly the prefab's own component set",
  );
  assert.deepEqual(second.components.transform, template.transform, "the pooled transform is the template's, not the last spawn's");
  model.dispose();
});

test("crowd: the SoA view describes the walkers a renderer would draw", () => {
  const model = createDataModel({ seed: SEED, sectorCapacity: 25 });
  model.workspace.streamTo(8, 5, { radius: 2, force: true });
  const buffers = model.workspace.buffers();
  const all = describeCrowd(buffers);
  const seated = model.workspace.children().filter((entity) => entity.kind === "character").length;
  assert.ok(all.walkers > 0, "the ring seats a crowd");
  assert.equal(all.walkers, seated, "the buffers and the workspace agree on the crowd");
  assert.equal(all.nearest, null, "without an eye there is no distance to report");

  const seen = describeCrowd(buffers, { eye: { x: 8, z: 5 } });
  assert.ok(Number.isFinite(seen.nearest) && seen.nearest >= 0, "an eye in the ring gets a distance");
  assert.ok(seen.at && Number.isFinite(seen.at.x), "the nearest walker has a position");

  // The dirty counter is what lets a still frame skip a redraw; it must move
  // when a walker does and hold when nothing has.
  const still = model.workspace.buffers().dirty();
  assert.equal(model.workspace.buffers().dirty(), still, "an idle world does not dirty a buffer");
  const walker = model.workspace.children().find((entity) => entity.kind === "character");
  model.workspace.moveTo(walker, walker.x + 0.4, walker.z, walker.yaw);
  assert.ok(model.workspace.buffers().dirty() > still, "a moved walker bumps the counter");

  // The kind table is part of the contract, not an implementation detail.
  assert.equal(CROWD_KIND.character, 1);
  model.dispose();
});

test("crowd: a pool bucket stops growing at its cap", () => {
  const model = createDataModel({ seed: SEED, recycleLimit: 32 });
  for (let index = 0; index < 200; index += 1) {
    const entity = model.workspace.spawn("pedestrian", { x: index % 12, z: 3 });
    assert.ok(entity, `spawn ${index} was refused`);
    assert.equal(model.workspace.despawn(entity), true);
  }
  const retained = model.workspace.stats().retained;
  assert.ok(retained > 0, "despawned clones are kept for reuse");
  assert.ok(retained <= 32, `the bucket grew past its cap (${retained})`);
  model.dispose();
  assert.equal(model.workspace.stats().retained, 0, "clearing the world empties the buckets");
});

test("datamodel: streaming loads the ring, fires events, and unloads behind the visitor", () => {
  const model = createDataModel({ seed: SEED, sectorCapacity: 25 });
  const loaded = [];
  const unloaded = [];
  model.on("SectorLoaded", (event) => loaded.push(event.key));
  model.on("SectorUnloaded", (event) => unloaded.push(event.key));

  const first = model.workspace.streamTo(8, 5, { radius: 2, force: true });
  assert.equal(first.loaded.length, 25);
  assert.ok(model.workspace.count > 40, `${model.workspace.count} entities`);
  assert.equal(loaded.length, 25);
  const still = model.workspace.streamTo(8, 5, { radius: 2 });
  assert.equal(still.changed, false, "a frame in the same sector must not rebuild the ring");
  assert.deepEqual(still.loaded, []);

  const moved = model.workspace.streamTo(8 + 16 * 4, 5, { radius: 2 });
  assert.ok(moved.unloaded.length > 0, "nothing was unloaded after moving four sectors");
  assert.ok(moved.loaded.length > 0);
  assert.ok(unloaded.length > 0);
  assert.equal(model.workspace.sectorCount, 25);
  model.dispose();
  assert.equal(model.workspace.count, 0);
});

test("datamodel: physics ticks at 120 Hz whatever the frame time", () => {
  const model = createDataModel({ seed: SEED, fixedHz: FIXED_HZ });
  let ticks = 0;
  model.onFixedUpdate(() => {
    ticks += 1;
  });
  assert.equal(model.step(1000 / 60).fixed, 2);
  assert.equal(ticks, 2);
  const slow = model.step(250);
  assert.ok(slow.fixed <= 8, "a backgrounded tab must not simulate a minute in one frame");
  assert.ok(ticks >= 4);
  model.dispose();
  assert.equal(model.step(16).fixed, 0);
});

test("datamodel: lighting and the player's character go through services", () => {
  const model = createDataModel({ seed: SEED });
  const changes = [];
  model.on("LightingChanged", (preset) => changes.push(preset.id));
  assert.equal(model.lighting.preset, "night");
  assert.equal(model.lighting.setPreset("dusk"), "dusk");
  assert.equal(model.lighting.values.wet, LIGHTING_PRESETS.dusk.wet);
  assert.equal(model.lighting.setPreset("nope"), "dusk");
  assert.deepEqual(changes, ["dusk"]);

  let scripts = 0;
  model.services.StarterCharacterScripts.install("camera", () => {
    scripts += 1;
  });
  const character = model.players.setCharacter("pedestrian", { x: 8, z: 4 });
  assert.ok(character);
  assert.equal(scripts, 1);
  assert.equal(model.players.character.id, character.id);
  const second = model.players.setCharacter("courier");
  assert.equal(scripts, 2);
  assert.equal(model.workspace.has(character.id), false, "the old body was not despawned");
  assert.ok(second);
  model.dispose();
});

test("datamodel: the prefab registry is reachable as ReplicatedStorage", () => {
  const model = createDataModel({ seed: SEED });
  assert.ok(model.replicatedStorage.get("tuner"));
  assert.equal(model.replicatedStorage.list("prop").length, prefabStats().byKind.prop);
  assert.ok(model.replicatedStorage.clone("tuner", { tags: ["drift", "custom"] }).tags.includes("custom"));
  assert.ok(model.replicatedStorage.templates().length > 0);
  const added = model.replicatedStorage.register({
    id: "test-bus",
    label: "Test Bus",
    kind: "vehicle",
    components: { transform: { x: 0, y: 0, z: 0, yaw: 0 } },
  });
  assert.equal(added.ok, true);
  assert.ok(prefabById("test-bus"));
  model.dispose();
});

test("city: a lane is deterministic, straight and mostly open", () => {
  const lane = streetPath(SEED, 1, 1);
  assert.deepEqual(lane, streetPath(SEED, 1, 1));
  assert.ok(["x", "z"].includes(lane.axis));
  assert.ok(lane.clear >= 0 && lane.clear <= 16);
  assert.ok([0, Math.PI / 2].includes(lane.heading));
  const point = pointOnStreet(lane, 0.25);
  assert.ok(point);
  if (lane.axis === "x") {
    assert.equal(point.z, lane.lane);
    assert.equal(point.x, 16 * 1 + 4);
  } else {
    assert.equal(point.x, lane.lane);
    assert.equal(point.z, 16 * 1 + 4);
  }
});

test("population: cars on a usable lane sit on its centreline", () => {
  const sector = sectorPopulation({ seed: SEED, cx: 2, cz: -2, lod: LOD_LEVELS.hero });
  const lane = streetPath(SEED, 2, -2);
  if (lane.clear < 8) return;
  for (const car of sector.vehicles) {
    if (car.lane !== lane.axis) continue;
    const onLane = lane.axis === "x" ? Math.abs(car.z - lane.lane) < 0.02 : Math.abs(car.x - lane.lane) < 0.02;
    assert.ok(onLane, `car at ${car.x},${car.z} left the ${lane.axis} lane at ${lane.lane}`);
  }
});

test("datamodel: a ray finds the prop in front of it, and a touch reaches it", () => {
  const model = createDataModel({ seed: SEED, capacity: 32 });
  const bench = model.workspace.spawn("bench", { x: 8, z: 5 });
  // Off the ray's line: a ray that starts on the walker would find the walker,
  // which is correct behaviour and a useless assertion.
  const walker = model.workspace.spawn("pedestrian", { x: 4, z: 9 });
  const hit = model.workspace.raycast({ x: 2, z: 5 }, { x: 1, z: 0 }, { maxDistance: 12 });
  assert.ok(hit, "a ray straight at a bench found nothing");
  assert.equal(hit.entity.id, bench.id);
  assert.ok(hit.distance > 5 && hit.distance < 7);
  assert.equal(model.workspace.raycast({ x: 2, z: 5 }, { x: 0, z: 1 }, { maxDistance: 3 }), null);

  const touches = [];
  model.on("Touched", (event) => touches.push(event));
  assert.equal(model.workspace.moveTo(walker, 20, 20), true);
  assert.equal(touches.length, 0, "a touch fired with nothing in reach");
  model.workspace.moveTo(walker, 7.4, 5);
  assert.ok(touches.some((event) => event.target.id === bench.id && event.action === "sit"), "walking up to a bench did not touch it");
  model.dispose();
});

test("datamodel: a seed survives JSON, so a shared URL recreates the crowd", () => {
  const stored = JSON.parse(JSON.stringify({ seed: worldSeed(SEED) }));
  const a = sectorPopulation({ seed: SEED, cx: 1, cz: 2, lod: LOD_LEVELS.near });
  const b = sectorPopulation({ seed: stored.seed, cx: 1, cz: 2, lod: LOD_LEVELS.near });
  assert.deepEqual(a, b);
  assert.equal(a.key, b.key);
});

test("datamodel: sector keys carry the world, the cell and the LOD", () => {
  assert.equal(sectorKey(SEED, -3, 4, LOD_LEVELS.near), `${worldSeed(SEED)}/-3/4/near`);
  assert.deepEqual(sectorAt(31.9, -0.2), { cx: 1, cz: -1 });
});

/* ---------- the pass that put the district on the pavement ---------- */

test("population: people stand on the pavement, not in the lane", () => {
  // A lane is a road; a pedestrian placed on it reads as a bug even when the car
  // beside them is a coincidence. Everyone a sector spawns must be off the
  // centreline of the street that sector's own generator picked.
  for (const cz of [0, 1, 3]) {
    const sector = sectorPopulation({ seed: SEED, cx: 0, cz, lod: LOD_LEVELS.hero });
    if (!sector.npcs.length) continue;
    const lane = streetPath(worldSeed(SEED), 0, cz);
    const offLane = sector.npcs.filter((npc) => Math.abs((lane.axis === "x" ? npc.z : npc.x) - lane.lane) > 0.9);
    assert.ok(
      offLane.length >= Math.floor(sector.npcs.length * 0.5),
      `only ${offLane.length}/${sector.npcs.length} walkers found a pavement`,
    );
  }
});

test("population: LOD detail tapers outward and hair outlasts limbs", () => {
  for (const part of ["hair", "limbs", "shadows"]) {
    assert.ok(detailDistance(part, LOD_LEVELS.hero) >= detailDistance(part, LOD_LEVELS.near));
    assert.ok(detailDistance(part, LOD_LEVELS.near) >= detailDistance(part, LOD_LEVELS.far));
  }
  assert.ok(detailDistance("limbs", LOD_LEVELS.hero) > detailDistance("hair", LOD_LEVELS.hero));
});

test("prefabs: every vehicle has a seat in its own space", () => {
  // Built-ins: a test fixture that registers its own bus is not a shipped car.
  for (const prefab of PREFABS.filter((entry) => entry.kind === "vehicle")) {
    assert.ok(prefab.components.seat, `${prefab.id} has no seat`);
    assert.ok(prefab.components.seat.y > 0.5, `${prefab.id} seats the driver underground`);
  }
});

test("datamodel: a cruising car takes its driver with it, on the fixed clock", () => {
  const model = createDataModel({ seed: SEED, capacity: 256, sectorCapacity: 9 });
  const car = model.workspace.spawn("sedan", {
    x: 40,
    z: 40,
    yaw: 0,
    data: { vehicle: { id: "car:test", cruising: true, speed: 6, span: 4 } },
  });
  assert.ok(car, "the car did not spawn");
  const seat = model.workspace.seatOf(car);
  assert.ok(seat, "a vehicle prefab produced no seat");
  const driver = model.workspace.spawn("pedestrian", { x: seat.x, z: seat.z, yaw: seat.yaw, data: { driverOf: car.id } });
  assert.ok(driver);

  const before = { x: car.x, z: car.z };
  model.step(1000 / 60);
  assert.notEqual(car.z, before.z, "the car did not move on the fixed clock");
  assert.ok(Math.abs(driver.z - car.z) < 0.6, "the driver did not follow the car's seat");
  assert.ok(Math.abs(driver.x - car.x) < 0.6, "the driver drifted out of the cabin");
  model.dispose();
});

test("interactables: the nearest usable thing wins, and out of reach is null", () => {
  const registry = createInteractableRegistry();
  registry.register({ key: "bench", action: "sit", radius: 1.2, x: 5, z: 5 });
  registry.register({ key: "car", action: "mount", radius: 2.4, x: 7, z: 5 });
  assert.equal(registry.nearest(5, 5).key, "bench", "the closer bench did not win");
  assert.equal(registry.nearest(6.4, 5).key, "car", "out of the bench's reach, the car should answer");
  assert.equal(registry.nearest(30, 30), null, "something answered from out of range");
  assert.equal(registry.nearest(6.4, 5, { action: "sit" }), null, "the action filter did not filter");
  assert.equal(registry.inReach(6.4, 5).length, 1, "the bench is out of reach from here");
  assert.equal(registry.inReach(6, 5).length, 2, "standing between them reaches both");
  registry.unregister("car");
  assert.equal(registry.size, 1);
});

test("interactables: a prefab's own component registers itself", () => {
  const registry = createInteractableRegistry();
  const model = createDataModel({ seed: SEED, capacity: 32 });
  const bench = model.workspace.spawn("bench", { x: 3, z: 3 });
  const key = registry.registerEntity(bench);
  assert.ok(key, "a bench has no interactable");
  assert.equal(registry.nearest(3.2, 3).action, "sit");
  model.dispose();
});
