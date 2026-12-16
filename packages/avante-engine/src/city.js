/* ---------------------------------------------------------------------------
   Avante Engine — the city as a place a wheel can be on.

   `procgen.js` answers "what is in this chunk". This answers a different
   question: "can I drive there". Same inputs, same answers — no clock, no
   `Math.random`, no state that survives except a chunk cache of pure data — so
   a collision test is as testable as the generator it reads.

   The room's own floor plan stops at its walls. Past them the road is the
   city: a cell is blocked when it falls inside a building footprint, and the
   world ends at `CITY_LIMIT_CHUNKS` so a driver cannot reach the edge of what
   was generated and find nothing.
   --------------------------------------------------------------------------- */

import {
  CHUNK_SIZE,
  ZONE_IDS,
  generateChunk,
  worldSeed,
  zoneAt,
} from "./procgen.js";

/** The edge of the built city, in chunks from the middle. A soft wall, but a wall. */
export const CITY_LIMIT_CHUNKS = 60;

/** Half a car's width, near enough: a footprint is fattened by this much. */
export const ROAD_MARGIN = 0.45;

/* A chunk is pure, so remembering one is free correctness-wise. Two lookups a
   frame (x, then z) would otherwise regenerate nine chunks each time. */
const CACHE = new Map();
const CACHE_MAX = 128;

function chunkBlocks(seed, cx, cz) {
  const key = `${seed}:${cx},${cz}`;
  const hit = CACHE.get(key);
  if (hit) return hit;
  const blocks = generateChunk({ seed, cx, cz }).blocks;
  if (CACHE.size >= CACHE_MAX) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(key, blocks);
  return blocks;
}

/** The chunk a world point falls in. Chunks start at 0 and run up, so this floors. */
export function chunkAt(x, z) {
  return { cx: Math.floor(x / CHUNK_SIZE), cz: Math.floor(z / CHUNK_SIZE) };
}

/** Every building a car at (x, z) could touch: its own chunk and the eight around it. */
export function blocksNear(seed, x, z) {
  const world = worldSeed(seed);
  const { cx, cz } = chunkAt(x, z);
  const blocks = [];
  for (let dz = -1; dz <= 1; dz += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      blocks.push(...chunkBlocks(world, cx + dx, cz + dz));
    }
  }
  return blocks;
}

/**
 * Is a car at (x, z) inside a building, or past the end of the city?
 * A non-finite coordinate is blocked: a NaN position is not a road.
 */
export function blockedAt(seed, x, z, margin = ROAD_MARGIN) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return true;
  const { cx, cz } = chunkAt(x, z);
  if (Math.abs(cx) > CITY_LIMIT_CHUNKS || Math.abs(cz) > CITY_LIMIT_CHUNKS) return true;
  for (const block of blocksNear(seed, x, z)) {
    if (
      x > block.x - margin &&
      x < block.x + block.w + margin &&
      z > block.z - margin &&
      z < block.z + block.d + margin
    ) {
      return true;
    }
  }
  return false;
}

/**
 * The nearest open cell to a point, searched in rings so the answer does not
 * depend on iteration order. `null` when everything within reach is built on.
 */
export function freeNear(seed, x, z, reach = 6) {
  if (!blockedAt(seed, x, z)) return { x, z };
  for (let radius = 1; radius <= reach; radius += 1) {
    for (let dz = -radius; dz <= radius; dz += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
        const nx = x + dx;
        const nz = z + dz;
        if (!blockedAt(seed, nx, nz)) return { x: nx, z: nz };
      }
    }
  }
  return null;
}

/**
 * Where a district starts: the first chunk of that district walking out from
 * the middle, with the car put on the nearest open cell inside it. Same seed
 * and district always give the same road, and an unknown district gives `null`
 * rather than an invented place.
 */
export function districtSpawn(seed, district, { reach = 8 } = {}) {
  if (!ZONE_IDS.includes(district)) return null;
  const world = worldSeed(seed);
  for (let radius = 0; radius <= reach; radius += 1) {
    for (let cz = -radius; cz <= radius; cz += 1) {
      for (let cx = -radius; cx <= radius; cx += 1) {
        if (Math.max(Math.abs(cx), Math.abs(cz)) !== radius) continue;
        if (zoneAt(world, cx, cz) !== district) continue;
        const centre = {
          x: cx * CHUNK_SIZE + CHUNK_SIZE / 2,
          z: cz * CHUNK_SIZE + CHUNK_SIZE / 2,
        };
        const free = freeNear(world, centre.x, centre.z, 6);
        if (!free) continue;
        return { district, cx, cz, x: free.x, z: free.z };
      }
    }
  }
  return null;
}

/**
 * The lane a chunk's traffic belongs on: the clearest straight run through it,
 * with an axis and a heading. Same seed, same lane — a car parked on a pavement
 * is the fastest way to make a generated street read as generated, and a lane is
 * cheaper to compute than a road network to build.
 *
 * The scan is a column-then-row clear-count over the chunk's own cells, so the
 * answer comes from the same collision data the driver feels. `clear` is how
 * many cells of the run are open; a caller can refuse a lane that is more wall
 * than road.
 * @param {number|string} seed
 * @param {number} cx
 * @param {number} cz
 */
export function streetPath(seed, cx, cz) {
  const world = worldSeed(seed);
  const ox = (cx | 0) * CHUNK_SIZE;
  const oz = (cz | 0) * CHUNK_SIZE;
  let alongZ = { at: oz + CHUNK_SIZE / 2, clear: -1 };
  let alongX = { at: ox + CHUNK_SIZE / 2, clear: -1 };

  for (let index = 0; index < CHUNK_SIZE; index += 1) {
    const x = ox + index + 0.5;
    const z = oz + index + 0.5;
    let clearZ = 0;
    let clearX = 0;
    for (let step = 0; step < CHUNK_SIZE; step += 1) {
      if (!blockedAt(world, x, oz + step + 0.5)) clearZ += 1;
      if (!blockedAt(world, ox + step + 0.5, z)) clearX += 1;
    }
    if (clearZ > alongZ.clear) alongZ = { at: x, clear: clearZ };
    if (clearX > alongX.clear) alongX = { at: z, clear: clearX };
  }

  // A run along x is a row at a fixed z; a run along z is a column at a fixed x.
  const horizontal = alongX.clear >= alongZ.clear;
  return {
    cx: cx | 0,
    cz: cz | 0,
    axis: horizontal ? "x" : "z",
    /** World coordinate of the lane's centreline on the fixed axis. */
    lane: horizontal ? alongX.at : alongZ.at,
    /** Open cells along the run, out of `CHUNK_SIZE`. */
    clear: horizontal ? alongX.clear : alongZ.clear,
    /** Which way a car on this lane faces, in radians. */
    heading: horizontal ? Math.PI / 2 : 0,
  };
}

/** A point on a chunk's lane, `t` in 0..1 across the run. */
export function pointOnStreet(path, t = 0.5) {
  if (!path) return null;
  const clamp = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0.5));
  const along = clamp * CHUNK_SIZE;
  return path.axis === "x"
    ? { x: path.cx * CHUNK_SIZE + along, z: path.lane, yaw: path.heading }
    : { x: path.lane, z: path.cz * CHUNK_SIZE + along, yaw: path.heading };
}

/**
 * The pavement beside a lane, in the same shape `streetPath` returns, so
 * `pointOnStreet` walks it unchanged. `side` is +1 or -1 and `width` is how far
 * the kerb sits from the centreline: a walker belongs beside the asphalt, not
 * on it, and a crowd that reads as generated is the one standing in the road.
 * The caller still collision-checks the points it takes — a pavement can run
 * into the same tower the lane avoided.
 */
export function sidewalkPath(path, { side = 1, width = 1.7 } = {}) {
  if (!path) return null;
  const offset = (Number.isFinite(side) && side < 0 ? -1 : 1) * Math.max(0.6, Number(width) || 1.7);
  return {
    ...path,
    lane: path.lane + offset,
    /** Marks this as a pavement, so a caller can tell the two apart. */
    walkway: true,
    side: offset > 0 ? 1 : -1,
  };
}

/** The district a world point is in, and how far out it is — for the HUD. */
export function districtAt(seed, x, z) {
  const { cx, cz } = chunkAt(x, z);
  return { cx, cz, zone: zoneAt(worldSeed(seed), cx, cz), rings: Math.hypot(cx, cz) };
}

/** Tests only: drop the chunk cache so a suite starts from nothing. */
export function clearCityCache() {
  CACHE.clear();
}
