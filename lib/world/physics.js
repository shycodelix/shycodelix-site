/* ---------------------------------------------------------------------------
   Collision honesty (Phase 2, subsystem 3).

   A mover is a point on the floor with a radius (a person or a camera dolly).
   Solids are axis-aligned rectangles in the X–Z plane (walls, the desk, the
   shelf). A bound is the rectangle the mover must stay inside (the room). The
   job: given a desired move, return a position that is never inside a solid and
   never outside the bound — and that slides along a wall instead of stopping
   dead, so a diagonal push past a wall keeps the part of the motion the wall
   does not block.

   This is the Phase-1 "camera never leaves the room through a wall" invariant
   at world scale, and the floor of the character controller to come.

   Invariants proved in scripts/test-world-physics.mjs:
     1. after a step the mover overlaps no solid (penetration within epsilon);
     2. after a step the mover is inside the bound (inflated by its radius);
     3. a clear move — no solid in the way, inside the bound — is unchanged;
     4. a move blocked on one axis keeps its motion on the other (it slides);
     5. resolve is deterministic and idempotent (resolving twice changes nothing).
   --------------------------------------------------------------------------- */

export const EPS = 1e-6;

/** A rectangle in X–Z: {minX, maxX, minZ, maxZ}. */
export function rect(minX, maxX, minZ, maxZ) {
  return { minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ) };
}

/** A rectangle grown by `r` on every side (Minkowski inflation for a radius). */
function inflate(r0, r) {
  return { minX: r0.minX - r, maxX: r0.maxX + r, minZ: r0.minZ - r, maxZ: r0.maxZ + r };
}

/** Does point (x,z) lie inside rectangle r0 (open interior)? */
function within(x, z, r0) {
  return x > r0.minX + EPS && x < r0.maxX - EPS && z > r0.minZ + EPS && z < r0.maxZ - EPS;
}

/** True if the mover at (x,z) radius r penetrates the solid. */
export function penetrates(x, z, r, solid) {
  return within(x, z, inflate(solid, r));
}

/* Push (x,z) out of one inflated solid `s` to its nearest face. When an `inner`
   bound is given (the bound shrunk by the radius), prefer a face that keeps the
   mover inside it, so we never shove it through the room wall to escape a solid
   flush against that wall. */
function pushOut(x, z, s, inner) {
  const cands = [
    { x: s.minX, z, d: x - s.minX }, // exit left
    { x: s.maxX, z, d: s.maxX - x }, // exit right
    { x, z: s.minZ, d: z - s.minZ }, // exit toward -z
    { x, z: s.maxZ, d: s.maxZ - z }, // exit toward +z
  ];
  const insideInner = (c) =>
    !inner || (c.x >= inner.minX - EPS && c.x <= inner.maxX + EPS && c.z >= inner.minZ - EPS && c.z <= inner.maxZ + EPS);
  const pool = cands.filter(insideInner);
  (pool.length ? pool : cands).sort((a, b) => a.d - b.d);
  const best = (pool.length ? pool : cands)[0];
  return { x: best.x, z: best.z };
}

/** Clamp a point to stay inside the bound, inflated inward by the radius. */
export function clampToBound(x, z, r, bound) {
  if (!bound) return { x, z };
  const b = inflate(bound, -r);
  return {
    x: Math.min(b.maxX, Math.max(b.minX, x)),
    z: Math.min(b.maxZ, Math.max(b.minZ, z)),
  };
}

/**
 * Resolve a position so it sits inside the bound and outside every solid.
 * Iterates a few times so a corner (two solids at once) settles. Pure.
 */
export function resolve(x, z, r, solids = [], bound = null) {
  let px = x;
  let pz = z;
  const inner = bound ? inflate(bound, -r) : null;
  for (let pass = 0; pass < 6; pass += 1) {
    let moved = false;
    const c = clampToBound(px, pz, r, bound);
    if (c.x !== px || c.z !== pz) {
      px = c.x;
      pz = c.z;
      moved = true;
    }
    for (const solid of solids) {
      if (penetrates(px, pz, r, solid)) {
        const out = pushOut(px, pz, inflate(solid, r), inner);
        px = out.x;
        pz = out.z;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return { x: px, z: pz };
}

/**
 * Move from `from` toward `to`, then resolve. `hit` is true when the resolved
 * landing differs from the requested target — i.e. a wall or the bound changed
 * the move. The mover ends up honest: never in a solid, never past the bound.
 */
export function step(from, to, r, solids = [], bound = null) {
  const landed = resolve(to.x, to.z, r, solids, bound);
  const hit = Math.abs(landed.x - to.x) > EPS || Math.abs(landed.z - to.z) > EPS;
  return { x: landed.x, z: landed.z, hit };
}
