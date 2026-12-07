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

/** The district a world point is in, and how far out it is — for the HUD. */
export function districtAt(seed, x, z) {
  const { cx, cz } = chunkAt(x, z);
  return { cx, cz, zone: zoneAt(worldSeed(seed), cx, cz), rings: Math.hypot(cx, cz) };
}

/** Tests only: drop the chunk cache so a suite starts from nothing. */
export function clearCityCache() {
  CACHE.clear();
}
