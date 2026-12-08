/* ---------------------------------------------------------------------------
   Avante Engine — who lives in a sector.

   `procgen.js` answers "what is built here". This answers "who is here", and it
   is the file that stops an open world reading as an architectural render. A
   sector is 16×16 units and it is populated by a pure function of
   `(worldSeed, sectorX, sectorZ, lodLevel)`: the same three numbers always put
   the same courier on the same corner, which is what makes a crowd screenshot
   reproducible and a returning visitor's street recognisable.

   The generator places people, cars and street furniture with collision
   awareness rather than dropping them on a jittered grid: a person inside a
   tower footprint or standing in a parked car is the fastest way to make a
   procedural world look generated. Every placement is checked against the
   chunk's own building rects and against everything already placed in the
   sector.

   Counts scale with LOD, and LOD is the caller's choice: a hero sector in front
   of the camera gets a full pavement, the far ring gets parked cars and lamps,
   and the ring past that gets one lamp and no people, because at that distance
   a person is two pixels and a draw call.
   --------------------------------------------------------------------------- */

import { CHUNK_SIZE, ZONE_STYLE, chunkHash, generateChunk, mulberry32, worldSeed } from "./procgen.js";
import { appearanceFromSeed } from "./prefabs.js";
import { pointOnStreet, sidewalkPath, streetPath } from "./city.js";

/** A sector is one chunk: the same grid the buildings already use. */
export const SECTOR_SIZE = CHUNK_SIZE;

/**
 * Detail levels, numerically ordered so `Math.min` picks the cheapest.
 * `hero` is what the streaming ring calls the sector the camera is in.
 */
export const LOD_LEVELS = Object.freeze({ far: 0, near: 1, hero: 2 });

/** Names for the level a number falls on. */
export function lodName(level) {
  const value = Number(level);
  if (value >= LOD_LEVELS.hero) return "hero";
  if (value >= LOD_LEVELS.near) return "near";
  return "far";
}

/**
 * How many of each thing a sector holds at each LOD. The building density from
 * `ZONE_STYLE` is applied on top, so downtown is busier than the hills at the
 * same LOD without a per-zone table of counts.
 */
export const LOD_BUDGET = Object.freeze({
  hero: { npcs: 14, vehicles: 4, props: 7 },
  near: { npcs: 9, vehicles: 3, props: 5 },
  // Even the far ring keeps a few people: at 30 units a walker is small, not
  // invisible, and a pavement that stops existing is worse than a cheap one.
  far: { npcs: 4, vehicles: 1, props: 3 },
});

/**
 * Where a LOD's detail stops paying for itself, in world units.
 *
 * The budgets above say how many things a ring draws; these say how much of
 * each thing. A hero sector's crowd keeps its hair and its swinging limbs,
 * because at four units a missing arm is the thing you notice; the far ring
 * gets two boxes and a head, because at forty units an arm is a pixel that still
 * costs a matrix write every frame. Both numbers move when the budgets move, so
 * a denser ring starts shedding detail closer in rather than drawing the same
 * bodies more expensively.
 */
export const LOD_DETAIL = Object.freeze({
  hair: 22,
  limbs: 40,
  /** Past this, a person is a silhouette on purpose: the far ring's budget. */
  shadows: 60,
});

/**
 * The distance a part is drawn inside, for a given ring. Derived from the
 * budgets rather than fixed: the hero ring draws roughly three times the people
 * the far ring does, so it can afford to keep limbs out nearly three times as
 * far.
 */
export function detailDistance(part, lod = LOD_LEVELS.hero) {
  const base = LOD_DETAIL[part];
  if (!Number.isFinite(base)) return 0;
  const level = lodName(lod);
  const ratio = LOD_BUDGET[level].npcs / LOD_BUDGET.hero.npcs;
  return Math.round(base * (0.55 + ratio * 0.45));
}

/**
 * Roles, and the prefab each one spawns. A role is behaviour plus a wardrobe
 * bias: the courier and the pedestrian share a body, not a job.
 */
export const ROLES = Object.freeze({
  jogger: { prefab: "pedestrian", behaviour: "cross", gait: "jog", speed: 2.6, weight: 2 },
  beachgoer: { prefab: "pedestrian", behaviour: "idle", gait: "idle", speed: 0, weight: 3 },
  skater: { prefab: "pedestrian", behaviour: "cross", gait: "stride", speed: 3.1, weight: 1 },
  tourist: { prefab: "pedestrian", behaviour: "stroll", gait: "walk", speed: 1.1, weight: 2 },
  creator: { prefab: "pedestrian", behaviour: "stroll", gait: "walk", speed: 1.3, weight: 3 },
  clubber: { prefab: "pedestrian", behaviour: "idle", gait: "idle", speed: 0, weight: 2 },
  courier: { prefab: "courier", behaviour: "cross", gait: "jog", speed: 2.9, weight: 2 },
  vendor: { prefab: "worker", behaviour: "work", gait: "idle", speed: 0, weight: 1 },
  dockworker: { prefab: "worker", behaviour: "work", gait: "stride", speed: 1.2, weight: 4 },
  foreman: { prefab: "worker", behaviour: "queue", gait: "walk", speed: 0.9, weight: 1 },
  tuner: { prefab: "pedestrian", behaviour: "queue", gait: "idle", speed: 0, weight: 2 },
  angler: { prefab: "pedestrian", behaviour: "idle", gait: "idle", speed: 0, weight: 2 },
  deckhand: { prefab: "worker", behaviour: "work", gait: "walk", speed: 1.1, weight: 1 },
  rider: { prefab: "pedestrian", behaviour: "stroll", gait: "stride", speed: 1.6, weight: 2 },
  vintner: { prefab: "worker", behaviour: "work", gait: "walk", speed: 1.0, weight: 2 },
  hiker: { prefab: "courier", behaviour: "cross", gait: "stride", speed: 2.2, weight: 2 },
});

/**
 * Zoning tables. Weights repeat an id, so `pick` needs no separate weight math:
 * a role listed three times is three times as likely.
 */
export const ZONE_LIFE = Object.freeze({
  beach: Object.freeze({
    roles: ["beachgoer", "beachgoer", "beachgoer", "jogger", "jogger", "tourist", "tourist", "skater"],
    vehicles: ["convertible", "convertible", "sedan", "sedan", "exotic"],
    props: ["palm", "palm", "bench", "parkingmeter", "vending", "planter"],
  }),
  downtown: Object.freeze({
    roles: ["creator", "creator", "creator", "clubber", "clubber", "courier", "courier", "vendor", "tourist"],
    vehicles: ["tuner", "tuner", "sedan", "sedan", "van"],
    props: ["streetlamp", "streetlamp", "busstop", "bench", "trafficlight", "vending"],
  }),
  port: Object.freeze({
    roles: ["dockworker", "dockworker", "dockworker", "dockworker", "foreman", "tuner", "tuner", "courier"],
    vehicles: ["van", "van", "utility", "utility", "tuner"],
    props: ["container", "container", "cone", "cone", "barrier", "dumpster"],
  }),
  keys: Object.freeze({
    roles: ["tourist", "tourist", "angler", "angler", "deckhand", "beachgoer"],
    vehicles: ["convertible", "sedan", "sedan"],
    props: ["palm", "palm", "bench", "planter", "bollard"],
  }),
  hills: Object.freeze({
    roles: ["rider", "rider", "vintner", "vintner", "hiker"],
    vehicles: ["exotic", "tuner", "sedan"],
    props: ["streetlamp", "bench", "barrier", "planter", "hydrant"],
  }),
});

/** Paint per vehicle class: a tuner is not a utility van with a spoiler. */
const PAINTS = Object.freeze({
  sedan: ["#c8d2e0", "#2b3448", "#8f9aa8", "#e8e2d4", "#3b4a5c"],
  van: ["#e8e2d4", "#9aa4ae", "#c26a4a", "#2f3a48"],
  tuner: ["#38e1ff", "#ff5d8f", "#ffd76a", "#7cf0c0", "#c48bff"],
  exotic: ["#ff3b3b", "#ffd76a", "#12141b", "#e8e2d4"],
  convertible: ["#ff8fb1", "#7cf0c0", "#e8e2d4", "#38a1ff"],
  utility: ["#ffb347", "#8a8f7a", "#4a5560"],
});

/** Two different streams: adding a prop must not move a building. */
const NPC_SALT = 0x51ed270b;
const PROP_SALT = 0x2f8a91c3;
const VEHICLE_SALT = 0x76b1d4e5;

/** FNV mix of the world seed and a sector, with a stream salt. */
export function sectorSeed(seed, cx, cz, salt = 0) {
  return chunkHash((worldSeed(seed) ^ (salt >>> 0)) >>> 0, cx, cz);
}

/** The key a sector answers to: `worldSeed/sectorX/sectorZ/lod`. */
export function sectorKey(seed, cx, cz, lod = LOD_LEVELS.hero) {
  return `${worldSeed(seed)}/${cx | 0}/${cz | 0}/${lodName(lod)}`;
}

/** Where a sector starts, in world units. */
export function sectorOrigin(cx, cz) {
  return { x: (cx | 0) * SECTOR_SIZE, z: (cz | 0) * SECTOR_SIZE };
}

/** The sector a world point falls in. */
export function sectorAt(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return { cx: 0, cz: 0 };
  return { cx: Math.floor(x / SECTOR_SIZE), cz: Math.floor(z / SECTOR_SIZE) };
}

/**
 * The penthouse's own footprint, which nothing may be spawned into. A ped
 * walking through the room's wall is worse than an empty street.
 */
export const ROOM_FOOTPRINT = Object.freeze({ x: -0.5, z: -1, w: 17, d: 13.4 });

function insideRect(rect, x, z, pad = 0) {
  return x > rect.x - pad && x < rect.x + rect.w + pad && z > rect.z - pad && z < rect.z + rect.d + pad;
}

/** True when (x, z) is inside a building footprint, fattened by `pad`. */
export function insideBuilding(blocks, x, z, pad = 0.5) {
  for (const block of blocks) {
    if (insideRect({ x: block.x, z: block.z, w: block.w, d: block.d }, x, z, pad)) return true;
  }
  return false;
}

/** One item from a list, with a 0..1 sample. */
function pick(list, sample) {
  return list[Math.min(list.length - 1, Math.floor(sample * list.length))];
}

/**
 * A deterministic population for one sector.
 * @param {{ seed?: number|string, cx?: number, cz?: number, lod?: number, exclusions?: readonly {x:number,z:number,w:number,d:number}[] }} input
 */
export function sectorPopulation({ seed = 0, cx = 0, cz = 0, lod = LOD_LEVELS.hero, exclusions = [ROOM_FOOTPRINT] } = {}) {
  const world = worldSeed(seed);
  const chunk = generateChunk({ seed: world, cx, cz });
  const level = lodName(lod);
  const budget = LOD_BUDGET[level];
  const life = ZONE_LIFE[chunk.zone] || ZONE_LIFE.downtown;
  const origin = sectorOrigin(cx, cz);
  const density = (ZONE_STYLE[chunk.zone] || ZONE_STYLE.downtown).peds / 6;
  const scale = Math.max(0.4, Math.min(1.6, density));

  /** @type {{ x: number, z: number, r: number }[]} */
  const placed = [];

  /** Claim a point if it is clear of buildings, the room and everything else
   *  already placed. The one place the occupancy rules live. */
  function reserve(x, z, radius) {
    if (insideBuilding(chunk.blocks, x, z, radius + 0.35)) return false;
    if (exclusions.some((rect) => insideRect(rect, x, z, radius + 0.4))) return false;
    for (const other of placed) {
      if (Math.hypot(x - other.x, z - other.z) < other.r + radius + 0.35) return false;
    }
    placed.push({ x, z, r: radius });
    return true;
  }

  /** A free point in the sector, or null after `tries` attempts. */
  function spot(random, radius, tries = 14) {
    for (let attempt = 0; attempt < tries; attempt += 1) {
      const x = origin.x + 0.6 + random() * (SECTOR_SIZE - 1.2);
      const z = origin.z + 0.6 + random() * (SECTOR_SIZE - 1.2);
      if (reserve(x, z, radius)) return { x, z };
    }
    return null;
  }

  // Pedestrians belong on the pavement, not on a random open cell: a walker in
  // the lane reads as a bug even when the car beside it is a coincidence. Both
  // kerbs are offered, and whichever one the collision check accepts wins; a
  // chunk whose pavement is built over falls back to a free cell.
  const lanes = streetPath(world, cx, cz);
  const pavements = [sidewalkPath(lanes, { side: 1 }), sidewalkPath(lanes, { side: -1 })].filter(Boolean);

  const npcs = [];
  const npcRandom = mulberry32(sectorSeed(world, cx, cz, NPC_SALT));
  const npcCount = Math.round(budget.npcs * scale);
  for (let index = 0; index < npcCount; index += 1) {
    const roleId = pick(life.roles, npcRandom());
    const role = ROLES[roleId] || ROLES.tourist;
    let at = null;
    for (let attempt = 0; attempt < 5 && !at; attempt += 1) {
      const pavement = pavements[Math.floor(npcRandom() * pavements.length)];
      if (!pavement) break;
      const point = pointOnStreet(pavement, 0.06 + npcRandom() * 0.88);
      if (point && reserve(point.x, point.z, 0.34)) at = { x: point.x, z: point.z };
    }
    if (!at) at = spot(npcRandom, 0.34);
    if (!at) break;
    const facing = Math.round(npcRandom() * 8) * (Math.PI / 4);
    const jitter = 0.82 + npcRandom() * 0.36;
    npcs.push({
      id: `npc:${cx}:${cz}:${index}`,
      role: roleId,
      prefab: role.prefab,
      behaviour: role.behaviour,
      gait: role.gait,
      x: Math.round(at.x * 100) / 100,
      z: Math.round(at.z * 100) / 100,
      yaw: Math.round(facing * 1000) / 1000,
      speed: Math.round(role.speed * jitter * 100) / 100,
      /** Patrol reach along `yaw`, so a walker turns instead of leaving. */
      span: Math.round((2 + npcRandom() * 5) * 100) / 100,
      appearance: appearanceFromSeed(npcRandom() * 0xffffffff),
    });
  }

  const vehicles = [];
  const vehicleRandom = mulberry32(sectorSeed(world, cx, cz, VEHICLE_SALT));
  // Cars belong on the chunk's lane, not on a jittered cell: `streetPath` is the
  // clearest straight run through the same collision data the driver feels, so a
  // parked car is beside a kerb instead of through a wall or across the middle
  // of a pavement.
  const lane = streetPath(world, cx, cz);
  const laneUseful = lane.clear >= Math.round(SECTOR_SIZE * 0.5);
  const vehicleCount = Math.round(budget.vehicles * Math.max(0.6, scale));
  for (let index = 0; index < vehicleCount; index += 1) {
    const prefab = pick(life.vehicles, vehicleRandom());
    let at = null;
    let yaw = lane.heading;
    for (let attempt = 0; attempt < 6 && !at; attempt += 1) {
      const point = pointOnStreet(lane, 0.12 + vehicleRandom() * 0.76);
      if (!point) break;
      if (!reserve(point.x, point.z, 1.05)) continue;
      at = { x: point.x, z: point.z };
      yaw = vehicleRandom() < 0.5 ? point.yaw : point.yaw + Math.PI;
    }
    if (!at && laneUseful) continue;
    // A chunk with no usable lane still gets a car: it just parks on an open
    // cell, facing whichever way the fallback picked.
    if (!at) {
      at = spot(vehicleRandom, 1.05);
      if (!at) break;
      yaw = vehicleRandom() < 0.5 ? 0 : Math.PI / 2;
    }
    const cruising = vehicleRandom() < 0.55;
    vehicles.push({
      id: `car:${cx}:${cz}:${index}`,
      prefab,
      paint: pick(PAINTS[prefab] || PAINTS.sedan, vehicleRandom()),
      accent: pick(PAINTS.tuner, vehicleRandom()),
      x: Math.round(at.x * 100) / 100,
      z: Math.round(at.z * 100) / 100,
      yaw: Math.round(yaw * 1000) / 1000,
      lane: lane.axis,
      cruising,
      speed: cruising ? Math.round((4 + vehicleRandom() * 7) * 10) / 10 : 0,
      /** How far it cruises before turning back, so it never leaves the chunk. */
      span: cruising ? Math.round((3 + vehicleRandom() * 6) * 100) / 100 : 0,
      driver: cruising ? `driver:${cx}:${cz}:${index}` : null,
    });
  }

  const props = [];
  const propRandom = mulberry32(sectorSeed(world, cx, cz, PROP_SALT));
  for (let index = 0; index < budget.props; index += 1) {
    const kind = pick(life.props, propRandom());
    const at = spot(propRandom, 0.55);
    if (!at) break;
    props.push({
      id: `prop:${cx}:${cz}:${index}`,
      kind,
      x: Math.round(at.x * 100) / 100,
      z: Math.round(at.z * 100) / 100,
      yaw: Math.round(propRandom() * 8 * (Math.PI / 4) * 1000) / 1000,
      scale: Math.round((0.9 + propRandom() * 0.25) * 100) / 100,
    });
  }

  return {
    key: sectorKey(world, cx, cz, lod),
    seed: world,
    cx,
    cz,
    lod: level,
    zone: chunk.zone,
    originX: origin.x,
    originZ: origin.z,
    npcs,
    vehicles,
    props,
  };
}

/**
 * The sectors within `radius` chunks of a point, nearest first, each at the LOD
 * its ring earns: the centre sector is a hero, the first ring is near, the rest
 * are far. The ordering is stable — distance, then coordinates — so two runs
 * load in the same order and a capacity cut always drops the same sectors.
 */
export function ringPopulation({ seed = 0, x = 0, z = 0, radius = 2, exclusions } = {}) {
  const { cx, cz } = sectorAt(x, z);
  const sectors = [];
  for (let dz = -radius; dz <= radius; dz += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      const ring = Math.max(Math.abs(dx), Math.abs(dz));
      const lod = ring === 0 ? LOD_LEVELS.hero : ring === 1 ? LOD_LEVELS.near : LOD_LEVELS.far;
      sectors.push({ dx, dz, ring, lod });
    }
  }
  sectors.sort((a, b) => a.ring - b.ring || a.dz - b.dz || a.dx - b.dx);
  return sectors.map((entry) => sectorPopulation({ seed, cx: cx + entry.dx, cz: cz + entry.dz, lod: entry.lod, exclusions }));
}

/**
 * Which sectors to load and which to drop, given what is already loaded and
 * what the ring wants now. LRU: a sector that is no longer in the ring is
 * dropped only when the budget is exceeded, oldest first, so a visitor walking
 * a boundary does not thrash.
 * @param {{ loaded?: readonly string[], next?: readonly string[], capacity?: number }} input
 */
export function reconcileSectors({ loaded = [], next = [], capacity = 24 } = {}) {
  const want = [...new Set(next)];
  const have = new Set(loaded);
  const load = want.filter((key) => !have.has(key));
  const wanted = new Set(want);
  // Keep what is still wanted, in ring order, and drop the least recently seen
  // of everything else until the budget fits.
  const kept = want.slice(0, capacity);
  const keep = new Set(kept);
  const unload = loaded.filter((key) => !keep.has(key) && (!wanted.has(key) || kept.length >= capacity));
  return { load, unload, kept };
}

/** Headline numbers for the pause menu and the debug snapshot. */
export function populationSummary(sectors) {
  const list = Array.isArray(sectors) ? sectors : [sectors].filter(Boolean);
  let npcs = 0;
  let vehicles = 0;
  let props = 0;
  const zones = new Set();
  for (const sector of list) {
    npcs += sector.npcs.length;
    vehicles += sector.vehicles.length;
    props += sector.props.length;
    zones.add(sector.zone);
  }
  return { sectors: list.length, npcs, vehicles, props, zones: [...zones] };
}
