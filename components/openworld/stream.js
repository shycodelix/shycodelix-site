/* ---------------------------------------------------------------------------
   Avante Open World — when the district is rebuilt.

   The ring of towers around the visitor is not a level: it is whatever
   `generateNear` says is within reach. Rebuilding it costs one chunk query and
   a handful of instanced matrices, but not every frame — so the decision of
   *when* is separated from the renderer that pays for it, and lives here where
   it can be tested without a GPU.
   --------------------------------------------------------------------------- */

import { CHUNK_SIZE, generateNear } from "../../packages/avante-engine/src/procgen.js";

/** How far the skyline reaches, in world units (blocks, not chunks). */
export const STREAM_RADIUS = 40;

/** Travel needed before the ring is rebuilt. Three quarters of a chunk keeps a
 *  visitor walking a boundary from rebuilding twice, and is short enough that a
 *  car at speed never sees the edge of the built district. */
export const STREAM_STEP = CHUNK_SIZE * 0.75;

/** Does a visitor at (x, z) need the ring rebuilt, given where it was built? */
export function shouldStream(at, x, z, step = STREAM_STEP) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (!at || !Number.isFinite(at.x) || !Number.isFinite(at.z)) return true;
  return Math.hypot(x - at.x, z - at.z) >= step;
}

/** The chunks the ring is built from, for a seed and a place. */
export function streamRing(seed, x, z, radius = STREAM_RADIUS) {
  return generateNear({ seed, x, z, radius });
}

/* ---------- the radius override, and the ring cache ---------- */

/** A review radius is a review radius: clamped so a URL cannot erase the world. */
export const STREAM_MIN_RADIUS = 12;
export const STREAM_MAX_RADIUS = 80;

/** `?stream=28` for a perf review. A bad value is the default, not an error. */
export function parseStreamRadius(search, fallback = STREAM_RADIUS) {
  const raw = new URLSearchParams(search || "").get("stream");
  if (raw === null || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(STREAM_MAX_RADIUS, Math.max(STREAM_MIN_RADIUS, value));
}

/** How many rings are remembered. One ring is ~9 chunks, so 32 is a minute of
 *  driving back and forth through the same blocks. */
export const RING_CACHE_SIZE = 32;

/** The quantum the cache key is rounded to, in world units. Four units keeps a
 *  revisited block free while a rim chunk can never be more than two units out
 *  of place — a gap this side of visible, against a chunk query per rebuild. */
export const RING_CACHE_QUANTUM = 4;

const RING_CACHE = new Map();

/** Hits, misses and evictions since the last seed change. A cache nobody can
 *  measure is a cache nobody can trust, so the room reports these under
 *  `?debug=1`. */
const RING_STATS = { hits: 0, misses: 0, evictions: 0 };

/** The cache's counters, plus its current size, for the debug snapshot. */
export function ringStats() {
  return { ...RING_STATS, size: RING_CACHE.size, cap: RING_CACHE_SIZE };
}

/** The ring for a place, remembered by seed, cell and radius (LRU). */
export function ringFor(seed, x, z, radius = STREAM_RADIUS) {
  const key = `${seed}:${Math.round(x / RING_CACHE_QUANTUM)}:${Math.round(z / RING_CACHE_QUANTUM)}:${radius}`;
  const hit = RING_CACHE.get(key);
  if (hit) {
    RING_STATS.hits += 1;
    RING_CACHE.delete(key);
    RING_CACHE.set(key, hit);
    return hit;
  }
  RING_STATS.misses += 1;
  const ring = streamRing(seed, x, z, radius);
  RING_CACHE.set(key, ring);
  while (RING_CACHE.size > RING_CACHE_SIZE) {
    RING_CACHE.delete(RING_CACHE.keys().next().value);
    RING_STATS.evictions += 1;
  }
  return ring;
}

/** Forget every remembered ring; a new seed starts a new district. */
export function clearRingCache() {
  RING_CACHE.clear();
  RING_STATS.hits = 0;
  RING_STATS.misses = 0;
  RING_STATS.evictions = 0;
}
