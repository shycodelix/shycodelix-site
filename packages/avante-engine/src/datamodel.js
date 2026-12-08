/* ---------------------------------------------------------------------------
   Avante Engine — the DataModel.

   Roblox's `game` is a tree of services with events, and Unity's ECS is a
   fixed-timestep loop over component buffers. A modern district needs both:
   services a game mode can reach for without importing a renderer, and a loop
   that runs physics at a fixed rate whether or not the display dropped a frame.

   So this file is the sandbox runtime:
     Workspace             entities, sector streaming, spawn/despawn, SoA buffers
     ReplicatedStorage     the validated prefab registry, cloned per spawn
     Lighting              the time-of-day presets the renderer reads
     Players               who is driving, and their character
     StarterCharacterScripts / StarterPlayerScripts  hooks that run per spawn

   It is deliberately renderer-agnostic. The renderer reads `workspace.children`
   and draws them; it never owns them. That is what lets the same population
   drive the Three.js view, a future wgpu view, and a test with no GPU at all.

   Memory: transforms live in packed `Float32Array`s indexed by slot, with a
   free list and a generation on every handle, so a despawned entity's stale
   handle can never touch a reused slot.
   --------------------------------------------------------------------------- */

import { createLifecycle, createSignalBag } from "./signal.js";
import { ringPopulation, reconcileSectors, sectorAt, sectorKey, sectorPopulation } from "./population.js";
import { PREFABS, clonePrefab, prefabById, prefabList, prefabStats, registerPrefab } from "./prefabs.js";

/** The typed services every world has, the same names Roblox uses. */
export const SERVICES = Object.freeze([
  "Workspace",
  "ReplicatedStorage",
  "Lighting",
  "Players",
  "StarterCharacterScripts",
  "StarterPlayerScripts",
]);

/** Physics runs here, not on the display's clock. */
export const FIXED_HZ = 120;
export const FIXED_DT = 1 / FIXED_HZ;

/** The four shipped times of day, as numbers a renderer can interpolate. */
export const LIGHTING_PRESETS = Object.freeze({
  dawn: Object.freeze({ id: "dawn", sunElevation: 0.18, sunIntensity: 1.5, ambient: 0.5, fogDensity: 0.028, wet: 0.45 }),
  day: Object.freeze({ id: "day", sunElevation: 0.75, sunIntensity: 2.1, ambient: 0.8, fogDensity: 0.018, wet: 0.16 }),
  dusk: Object.freeze({ id: "dusk", sunElevation: 0.14, sunIntensity: 1.7, ambient: 0.45, fogDensity: 0.026, wet: 0.58 }),
  night: Object.freeze({ id: "night", sunElevation: 0.35, sunIntensity: 0.35, ambient: 0.22, fogDensity: 0.034, wet: 0.72 }),
});

const ENTITY_KIND = Object.freeze({ character: 1, vehicle: 2, prop: 3 });

/**
 * The workspace: a fixed-capacity entity store with packed transform buffers.
 * `spawn` refuses at capacity rather than growing — a ceiling that moves is not
 * a ceiling.
 */
function createWorkspace({ seed, capacity, sectorCapacity, signals, recycleLimit }) {
  const size = Math.max(0, Math.floor(capacity));
  const positions = new Float32Array(size * 3);
  const yaws = new Float32Array(size);
  const kinds = new Uint8Array(size);
  const owners = new Uint16Array(size); // sector index + 1, 0 for hand-spawned
  const free = new Int32Array(size);
  const generation = new Uint32Array(size);

  /** @type {Array<Record<string, any> | null>} */
  const slots = new Array(size).fill(null);
  /** Resident sectors, nearest first. */
  const resident = [];
  const entityById = new Map();
  /**
   * Validated component clones that came back when a sector streamed out, keyed
   * by prefab. A ring swap despawns and respawns the same pedestrians, so
   * without this the streamer pays a `zod` parse per pedestrian per ring — the
   * single most expensive thing in a district rebuild. Only components are
   * recycled: an entity object is never handed out twice, because a stale handle
   * has to stay stale.
   */
  const recycled = new Map();
  let reuseCount = 0;
  // One ring's worth per prefab. A drive that despawns the same prefab a
  // thousand times must not retain a thousand clones: past this the bucket stops
  // growing and the allocator takes over, which is the behaviour it had before.
  const bucketCap = Math.max(32, Math.floor(recycleLimit));
  /** Bumped on every transform write, so a view can tell a still frame from one
   *  it has to redraw without diffing every slot. */
  let transformStamp = 0;

  for (let index = 0; index < size; index += 1) free[index] = size - 1 - index;
  let freeCount = size;
  let nextId = 1;
  let highWater = 0;
  let streaming = true;

  function writeTransform(slot) {
    const entity = slots[slot];
    if (!entity) return;
    transformStamp += 1;
    positions[slot * 3] = entity.x;
    positions[slot * 3 + 1] = entity.y;
    positions[slot * 3 + 2] = entity.z;
    yaws[slot] = entity.yaw;
  }

  function allocate() {
    while (freeCount > 0) {
      const slot = free[--freeCount];
      if (slots[slot]) continue;
      generation[slot] = (generation[slot] + 1) >>> 0;
      if (size - freeCount > highWater) highWater = size - freeCount;
      return slot;
    }
    return -1;
  }

  /**
   * Spawn a prefab. Overrides go through the prefab validator, so a spawn
   * cannot introduce a component field the schema does not know.
   */
  function spawn(prefabId, overrides = {}) {
    const custom = overrides.components && typeof overrides.components === "object" ? overrides.components : null;
    const bucket = custom ? null : recycled.get(prefabId);
    const pooled = bucket && bucket.length ? bucket.pop() : null;
    const prefab = pooled ? prefabById(prefabId) : clonePrefab(prefabId, custom ? { components: custom } : {});
    if (!prefab) return null;
    if (pooled) reuseCount += 1;
    const slot = allocate();
    if (slot < 0) return null;
    const transform = { ...prefab.components.transform, ...(overrides.transform || {}) };
    if (Number.isFinite(overrides.x)) transform.x = overrides.x;
    if (Number.isFinite(overrides.y)) transform.y = overrides.y;
    if (Number.isFinite(overrides.z)) transform.z = overrides.z;
    if (Number.isFinite(overrides.yaw)) transform.yaw = overrides.yaw;
    const entity = {
      handle: { id: nextId, gen: generation[slot], slot },
      id: nextId,
      slot,
      prefab: prefab.id,
      kind: prefab.kind,
      label: prefab.label,
      tags: prefab.tags,
      components: pooled || prefab.components,
      // A spawn that overrode its components owns a bespoke clone; a district
      // one is the prefab's own shape and may go back in the bucket untouched.
      recyclable: !custom,
      x: transform.x,
      y: transform.y,
      z: transform.z,
      yaw: transform.yaw,
      owner: null,
      ...(overrides.data || {}),
    };
    nextId += 1;
    slots[slot] = entity;
    kinds[slot] = ENTITY_KIND[entity.kind] || 0;
    owners[slot] = 0;
    entityById.set(entity.id, entity);
    writeTransform(slot);
    signals.fire("Spawned", entity);
    return entity;
  }

  function release(entity) {
    if (!entity || !Number.isFinite(entity.slot)) return false;
    const slot = entity.slot;
    const live = slots[slot];
    // Generation check: a stale handle must not free a reused slot.
    if (!live || live.handle.gen !== entity.handle.gen) return false;
    slots[slot] = null;
    kinds[slot] = 0;
    owners[slot] = 0;
    positions[slot * 3] = 0;
    positions[slot * 3 + 1] = 0;
    positions[slot * 3 + 2] = 0;
    yaws[slot] = 0;
    free[freeCount++] = slot;
    entityById.delete(entity.id);
    // The components were validated on spawn and never mutated in place, so the
    // clone can be handed to the next entity of the same prefab as-is.
    if (entity.recyclable && entity.components) {
      let bucket = recycled.get(entity.prefab);
      if (!bucket) {
        bucket = [];
        recycled.set(entity.prefab, bucket);
      }
      if (bucket.length < bucketCap) bucket.push(entity.components);
    }
    return true;
  }

  function despawn(entity) {
    const freed = release(entity);
    if (freed) signals.fire("Despawned", entity);
    return freed;
  }

  /**
   * Everything the toucher is now within reach of, with an action to offer.
   * Roblox's `Touched` fires per contact; this fires per contact that has an
   * `Interactable`, because a signal nobody can act on is noise in a HUD.
   */
  function fireTouches(entity) {
    const radius = entity.components?.rigidBody?.radius ?? 0.3;
    for (let slot = 0; slot < size; slot += 1) {
      const other = slots[slot];
      if (!other || other === entity) continue;
      const action = other.components?.interactable;
      if (!action || action.action === "none") continue;
      if (Math.hypot(other.x - entity.x, other.z - entity.z) <= action.radius + radius) {
        signals.fire("Touched", { toucher: entity, target: other, action: action.action });
      }
    }
  }

  /** Move an entity; the SoA buffer follows, so a reader is never a frame behind. */
  function moveTo(entity, x, z, yaw = entity?.yaw) {
    const live = slots[entity?.slot ?? -1];
    if (!live || live.handle.gen !== entity.handle.gen) return false;
    live.x = x;
    live.z = z;
    live.yaw = yaw;
    writeTransform(live.slot);
    fireTouches(live);
    return true;
  }

  /**
   * The first entity a ground ray meets, or null. Marched rather than swept: the
   * workspace holds a few hundred colliders on a 16-unit grid, so a 0.3-unit
   * step reaches further than any interaction prompt needs and is exact enough
   * to point at the thing under the cursor.
   */
  function raycast(origin, direction, { maxDistance = 40, step = 0.3 } = {}) {
    if (!origin || !direction || !Number.isFinite(maxDistance)) return null;
    const length = Math.hypot(Number(direction.x) || 0, Number(direction.z) || 0);
    if (!(length > 0)) return null;
    const dx = direction.x / length;
    const dz = direction.z / length;
    for (let travelled = 0; travelled <= maxDistance; travelled += step) {
      const x = origin.x + dx * travelled;
      const z = origin.z + dz * travelled;
      let best = null;
      for (let slot = 0; slot < size; slot += 1) {
        const entity = slots[slot];
        if (!entity) continue;
        const radius = entity.components?.rigidBody?.radius ?? 0.3;
        const gap = Math.hypot(entity.x - x, entity.z - z);
        if (gap > radius) continue;
        if (!best || gap < best.gap) best = { entity, gap };
      }
      if (best) return { entity: best.entity, distance: travelled, point: { x, z } };
    }
    return null;
  }

  function get(id) {
    return entityById.get(id) || null;
  }

  /**
   * Visit every live entity without building an array first: the fixed-step
   * systems run up to eight times per frame, and an allocation per tick is a
   * per-tick garbage bill.
   */
  function forEach(visit) {
    let visited = 0;
    for (let slot = 0; slot < size; slot += 1) {
      const entity = slots[slot];
      if (!entity) continue;
      visited += 1;
      visit(entity, slot);
    }
    return visited;
  }

  /** Everything alive, in slot order. Cheap enough for a render pass. */
  function children() {
    const out = [];
    for (let slot = 0; slot < size; slot += 1) {
      const entity = slots[slot];
      if (entity) out.push(entity);
    }
    return out;
  }

  function despawnSector(key) {
    const index = resident.findIndex((record) => record.key === key);
    if (index < 0) return 0;
    const record = resident[index];
    let removed = 0;
    for (const id of record.entities) {
      const entity = entityById.get(id);
      if (entity && release(entity)) removed += 1;
    }
    resident.splice(index, 1);
    return removed;
  }

  /** A car's seat, in world units. Rotating the offset by the car's yaw is the
   *  whole difference between a driver and a person standing in the road. */
  function seatOf(entity) {
    const seat = entity?.components?.seat;
    if (!seat) return null;
    const yaw = Number.isFinite(entity.yaw) ? entity.yaw : 0;
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    return {
      x: entity.x + seat.x * cos + seat.z * sin,
      z: entity.z - seat.x * sin + seat.z * cos,
      yaw: yaw + (Number.isFinite(seat.yaw) ? seat.yaw : 0),
    };
  }

  function loadSector(sector) {
    const record = { key: sector.key, entities: [], lod: sector.lod };
    resident.push(record);
    const index = resident.length - 1;
    const pack = (list, spawnOne) => {
      for (const entry of list) {
        const entity = spawnOne(entry);
        if (!entity) continue;
        entity.owner = sector.key;
        entity.sector = sector.key;
        entity.zone = sector.zone;
        owners[entity.slot] = index + 1;
        record.entities.push(entity.id);
      }
    };
    pack(sector.npcs, (npc) => spawn(npc.prefab, { x: npc.x, z: npc.z, yaw: npc.yaw, data: { npc, population: true } }));
    pack(sector.vehicles, (car) => spawn(car.prefab, { x: car.x, z: car.z, yaw: car.yaw, data: { vehicle: car, population: true } }));
    pack(sector.props, (prop) => spawn(prop.kind, { x: prop.x, z: prop.z, yaw: prop.yaw, data: { prop, population: true } }));

    // Every cruising car gets a driver in its seat. Without one, a car that
    // moves on its own is the most procedural thing in the frame.
    for (const id of [...record.entities]) {
      const car = entityById.get(id);
      if (!car?.vehicle?.cruising) continue;
      const seat = seatOf(car);
      if (!seat) continue;
      const driver = spawn("pedestrian", {
        x: seat.x,
        z: seat.z,
        yaw: seat.yaw,
        data: { driverOf: car.id, driverKey: car.vehicle.id, sector: sector.key, population: true },
      });
      if (!driver) continue;
      driver.owner = sector.key;
      driver.zone = sector.zone;
      owners[driver.slot] = index + 1;
      record.entities.push(driver.id);
    }
    signals.fire("SectorLoaded", { key: sector.key, zone: sector.zone, lod: sector.lod, entities: record.entities });
    return record;
  }

  /**
   * Stream the ring around a point. Returns what changed, so a caller can skip
   * rebuilding a render layer when nothing did.
   */
  function streamTo(x, z, { radius = 2, force = false } = {}) {
    if (!streaming) return { loaded: [], unloaded: [], changed: false, cx: null, cz: null };
    const { cx, cz } = sectorAt(x, z);
    if (!force && cx === streamTo.cx && cz === streamTo.cz) {
      return { loaded: [], unloaded: [], changed: false, cx, cz };
    }
    streamTo.cx = cx;
    streamTo.cz = cz;
    const ring = ringPopulation({ seed, x, z, radius });
    const byKey = new Map(ring.map((sector) => [sector.key, sector]));
    const { load, unload } = reconcileSectors({
      loaded: resident.map((record) => record.key),
      next: [...byKey.keys()],
      capacity: sectorCapacity,
    });
    const unloaded = [];
    for (const key of unload) {
      const removed = despawnSector(key);
      unloaded.push(key);
      signals.fire("SectorUnloaded", { key, removed });
    }
    const loaded = [];
    for (const key of load) {
      const sector = byKey.get(key);
      if (!sector || resident.length >= sectorCapacity) continue;
      loadSector(sector);
      loaded.push(key);
    }
    if (loaded.length || unloaded.length) {
      signals.fire("StateChanged", { loaded, unloaded, sectors: resident.length, entities: entityById.size });
    }
    return { loaded, unloaded, changed: Boolean(loaded.length || unloaded.length), cx, cz };
  }
  streamTo.cx = NaN;
  streamTo.cz = NaN;

  function clear() {
    for (const record of [...resident]) despawnSector(record.key);
    for (const entity of children()) release(entity);
    resident.length = 0;
    recycled.clear();
    reuseCount = 0;
  }

  function stats() {
    return {
      entities: entityById.size,
      sectors: resident.length,
      sectorKeys: resident.map((record) => record.key),
      capacity: size,
      free: freeCount,
      highWater,
      streaming,
      reused: reuseCount,
      retained: (() => {
        let total = 0;
        for (const bucket of recycled.values()) total += bucket.length;
        return total;
      })(),
    };
  }

  return {
    spawn,
    despawn,
    moveTo,
    raycast,
    get,
    children,
    forEach,
    seatOf,
    has: (id) => entityById.has(id),
    streamTo,
    setStreaming(on) {
      streaming = Boolean(on);
      return streaming;
    },
    /** The SoA views, for a renderer that wants to copy rather than iterate.
     *  `dirty()` is a monotonic counter bumped by every transform write: compare
     *  it with the value you drew and a still frame needs no redraw. */
    buffers: () => ({ positions, yaws, kinds, owners, capacity: size, active: size - freeCount, dirty: () => transformStamp }),
    stats,
    clear,
    sectorKeys: () => resident.map((record) => record.key),
    get sectorCount() {
      return resident.length;
    },
    get count() {
      return entityById.size;
    },
    locate: (x, z) => sectorAt(x, z),
  };
}

/**
 * Build a world. Nothing here touches `window`, `navigator` or a canvas: a test
 * can create a DataModel, stream it and assert on the entities with no GPU.
 */
export function createDataModel({ seed = 0, tier = "high", capacity = 640, sectorCapacity = 25, fixedHz = FIXED_HZ, recycleLimit = 200 } = {}) {
  const signals = createSignalBag("dataModel", [
    "Spawned",
    "Despawned",
    "Touched",
    "SectorLoaded",
    "SectorUnloaded",
    "StateChanged",
    "PlayerAdded",
    "LightingChanged",
  ]);
  const lifecycle = createLifecycle();
  const workspace = createWorkspace({ seed, capacity, sectorCapacity, signals, recycleLimit });

  /** ReplicatedStorage is the prefab registry, not a copy of it. */
  const replicatedStorage = {
    get: (id) => prefabById(id),
    list: (kind) => prefabList(kind),
    clone: (id, overrides) => clonePrefab(id, overrides),
    register: (prefab) => registerPrefab(prefab),
    stats: () => prefabStats(),
    templates: () => PREFABS,
  };

  const lighting = {
    preset: "night",
    setPreset(id) {
      const next = LIGHTING_PRESETS[id];
      if (!next || id === lighting.preset) return lighting.preset;
      lighting.preset = id;
      signals.fire("LightingChanged", next);
      return id;
    },
    get values() {
      return LIGHTING_PRESETS[lighting.preset] || LIGHTING_PRESETS.night;
    },
    presets: LIGHTING_PRESETS,
  };

  /** The two script containers: one runs per character, one once per world. */
  function createScriptContainer(name) {
    /** @type {Map<string, (...args: unknown[]) => void>} */
    const scripts = new Map();
    return {
      name,
      install(id, hook) {
        if (!id || typeof hook !== "function") return false;
        scripts.set(id, hook);
        return true;
      },
      remove: (id) => scripts.delete(id),
      clear: () => scripts.clear(),
      run(...args) {
        for (const hook of [...scripts.values()]) hook(...args);
        return scripts.size;
      },
      get size() {
        return scripts.size;
      },
    };
  }
  const starterCharacterScripts = createScriptContainer("StarterCharacterScripts");
  const starterPlayerScripts = createScriptContainer("StarterPlayerScripts");

  const players = {
    localPlayer: { id: "local", name: "Creator", character: null },
    setCharacter(prefabId, overrides = {}) {
      if (players.localPlayer.character) workspace.despawn(players.localPlayer.character);
      const character = workspace.spawn(prefabId, overrides);
      players.localPlayer.character = character;
      if (character) {
        starterCharacterScripts.run(character);
        signals.fire("PlayerAdded", { player: players.localPlayer, character });
      }
      return character;
    },
    get character() {
      return players.localPlayer.character;
    },
  };

  /**
   * Traffic drives on the fixed clock.
   *
   * A car moved in `Update` moves with the display: at 30 fps it teleports a
   * frame's worth of road, and a 144 Hz monitor drives it three times faster
   * than a laptop. `FixedUpdate` runs at 120 Hz whatever the display did, and a
   * ping-pong around the spot the sector put the car keeps it inside its own
   * chunk — the streamer can drop that chunk at any moment, so a car that
   * wandered out would keep driving over nothing.
   */
  lifecycle.on("FixedUpdate", (dt) => {
    const step = Number.isFinite(dt) ? dt : FIXED_DT;
    workspace.forEach((entity) => {
      const car = entity.vehicle;
      if (!car?.cruising) return;
      const speed = Math.max(0, Number(car.speed) || 0);
      if (speed <= 0) return;
      const reach = Math.max(1, Number(car.span) || 3);
      const anchor = entity.cruiseAnchor || (entity.cruiseAnchor = { x: entity.x, z: entity.z });
      const state = entity.cruise || (entity.cruise = { t: 0, dir: 1 });
      state.t += speed * step * state.dir;
      if (state.t >= reach) {
        state.t = reach;
        state.dir = -1;
      } else if (state.t <= -reach) {
        state.t = -reach;
        state.dir = 1;
      }
      const yaw = Number.isFinite(entity.yaw) ? entity.yaw : 0;
      workspace.moveTo(entity, anchor.x + Math.sin(yaw) * state.t, anchor.z + Math.cos(yaw) * state.t, yaw);
    });

    // The driver rides separately, so it is placed from the car's seat after
    // every car has moved: reading a seat mid-pass would put half the drivers
    // one tick behind their own car.
    workspace.forEach((entity) => {
      if (!entity.driverOf) return;
      const car = workspace.get(entity.driverOf);
      if (!car) return;
      const seat = workspace.seatOf(car);
      if (seat) workspace.moveTo(entity, seat.x, seat.z, seat.yaw);
    });
  });

  let elapsed = 0;
  let accumulator = 0;
  let ticks = 0;
  let disposed = false;
  const stepSeconds = 1 / Math.max(15, Number(fixedHz) || FIXED_HZ);

  return {
    seed,
    tier,
    services: {
      Workspace: workspace,
      ReplicatedStorage: replicatedStorage,
      Lighting: lighting,
      Players: players,
      StarterCharacterScripts: starterCharacterScripts,
      StarterPlayerScripts: starterPlayerScripts,
    },
    workspace,
    replicatedStorage,
    lighting,
    players,
    signals,
    /** Every event name, so a caller can check one exists before connecting. */
    on(name, listener) {
      const signal = signals.at(name);
      if (!signal) throw new TypeError(`unknown event: ${name}`);
      return signal.connect(listener);
    },
    onInit: (hook) => lifecycle.on("Init", hook),
    onFixedUpdate: (hook) => lifecycle.on("FixedUpdate", hook),
    onUpdate: (hook) => lifecycle.on("Update", hook),
    onRender: (hook) => lifecycle.on("Render", hook),
    /**
     * One frame. Physics runs at `fixedHz` in as many whole steps as the frame
     * earned (capped, because a tab that was backgrounded for a minute must not
     * simulate a minute in one frame), then Update runs once with the real dt.
     * @param {number} dtMs
     */
    step(dtMs) {
      if (disposed) return { fixed: 0, elapsed };
      const frame = Math.min(0.25, Math.max(0, (Number(dtMs) || 0) / 1000));
      elapsed += frame;
      accumulator += frame;
      let fixed = 0;
      while (accumulator >= stepSeconds && fixed < 8) {
        lifecycle.run("FixedUpdate", stepSeconds);
        accumulator -= stepSeconds;
        fixed += 1;
        ticks += 1;
      }
      lifecycle.run("Update", frame, elapsed);
      return { fixed, elapsed };
    },
    render() {
      if (disposed) return 0;
      return lifecycle.run("Render");
    },
    get disposed() {
      return disposed;
    },
    get ticks() {
      return ticks;
    },
    snapshot() {
      return {
        seed,
        tier,
        elapsed: Math.round(elapsed * 1000) / 1000,
        fixedTicks: ticks,
        lighting: lighting.preset,
        population: workspace.stats(),
        prefabs: prefabStats(),
        hooks: lifecycle.stats(),
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      lifecycle.run("Dispose");
      starterCharacterScripts.clear();
      starterPlayerScripts.clear();
      workspace.clear();
      signals.clear();
    },
  };
}

export { sectorKey, sectorPopulation };
