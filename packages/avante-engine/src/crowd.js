/* ---------------------------------------------------------------------------
   Avante Engine — what a crowd actually is, right now.

   The renderer draws the crowd straight out of the workspace's packed buffers,
   so a headless test has no reason to import Three or a canvas to ask the same
   question. `describeCrowd` reads the SoA view and answers in the terms a
   renderer cares about: how many walkers are resident, how far the nearest one
   is, and whether anything has moved since the caller last looked.

   Entity kinds are the DataModel's own numbers (`1` is a character), which keeps
   this module dependency-free — it can be imported by a browser, a worker or a
   test without pulling the prefab registry's `zod` in with it.
   --------------------------------------------------------------------------- */

/** The kind table `workspace.buffers()` indexes with. */
export const CROWD_KIND = Object.freeze({ character: 1, vehicle: 2, prop: 3 });

/**
 * @param {{ positions: Float32Array, yaws: Float32Array, kinds: Uint8Array, capacity: number, dirty?: () => number }} buffers
 *   the workspace's SoA view
 * @param {{ eye?: { x: number, z: number } | null }} [options] where the viewer is
 */
export function describeCrowd(buffers, { eye = null } = {}) {
  const slots = buffers?.positions && buffers?.yaws ? Math.min(buffers.capacity ?? 0, buffers.yaws.length) : 0;
  const out = {
    walkers: 0,
    nearest: null,
    at: null,
    dirtied: typeof buffers?.dirty === "function" ? buffers.dirty() : 0,
    slots,
  };
  if (!slots) return out;
  const kinds = buffers.kinds;
  const positions = buffers.positions;
  const useEye = Boolean(eye) && Number.isFinite(eye.x) && Number.isFinite(eye.z);
  for (let slot = 0; slot < slots; slot += 1) {
    if (kinds && kinds[slot] !== CROWD_KIND.character) continue;
    out.walkers += 1;
    if (!useEye) continue;
    const x = positions[slot * 3];
    const z = positions[slot * 3 + 2];
    const distance = Math.hypot(x - eye.x, z - eye.z);
    if (out.nearest === null || distance < out.nearest) {
      out.nearest = distance;
      out.at = { x, z };
    }
  }
  return out;
}
