/* ---------------------------------------------------------------------------
   Avante Engine — the camera rig.

   Screen shake is trauma, not noise: an event adds trauma, trauma decays, and
   the offset is trauma squared — so a small hit is a nudge and a big one is a
   shove, without a per-event curve. The roll and the offsets come from a seeded
   PRNG, which means a replay shakes exactly as it did the first time and a test
   can assert the numbers rather than "it moved".

   The rig produces an offset; it does not touch a matrix. The renderer decides
   whether that offset is a translation in world units, pixels, or both.
   --------------------------------------------------------------------------- */

export function createCameraRig({ decay = 1.8, maxOffset = 16, maxRoll = 0.035, seed = 0x51f2 } = {}) {
  const falloff = Math.max(0.01, Number(decay) || 1.8);
  const offsetCeiling = Math.max(0, Number(maxOffset) || 0);
  const rollCeiling = Math.max(0, Number(maxRoll) || 0);
  const random = mulberry32(seed >>> 0);
  let trauma = 0;
  let x = 0;
  let y = 0;
  let roll = 0;

  return {
    /**
     * Add trauma, 0–1. Events add a share; the rig never takes more than one.
     * @param {number} amount
     */
    shake(amount = 0.25) {
      trauma = clamp(trauma + (Number(amount) || 0), 0, 1);
      return trauma;
    },

    /** Decay by `dt` seconds and resample the offset. Call once per frame. */
    step(dt) {
      const time = Math.max(0, Number(dt) || 0);
      trauma = Math.max(0, trauma - falloff * time);
      const strength = trauma * trauma;
      if (strength <= 0) {
        x = 0; y = 0; roll = 0;
        return this;
      }
      // Two independent draws per axis pair: a shake that reuses one number for
      // x and y only ever moves on the diagonal.
      x = (random() * 2 - 1) * offsetCeiling * strength;
      y = (random() * 2 - 1) * offsetCeiling * strength;
      roll = (random() * 2 - 1) * rollCeiling * strength;
      return this;
    },

    /** The current offset. Read it; do not mutate it. */
    get offset() { return { x, y, roll }; },
    get trauma() { return trauma; },

    /** Back to a still camera (a new level, a photo mode). */
    reset() {
      trauma = 0; x = 0; y = 0; roll = 0;
      return this;
    },
  };
}

/** A small, fast, seedable PRNG. Same seed, same sequence, every run. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}
