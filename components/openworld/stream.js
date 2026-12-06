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
