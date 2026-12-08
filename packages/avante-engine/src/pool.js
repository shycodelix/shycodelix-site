/* ---------------------------------------------------------------------------
   Avante Engine — the pool.

   Particles, cars, pedestrians and bullets all have the same shape in a game
   loop: a fixed ceiling, a short lifetime, and no interest in the allocator. A
   pool allocates every object once, up front, and then only flips slots between
   free and active. The free list is an `Int32Array`, so acquiring or releasing a
   particle allocates nothing — which is the whole reason to have one.

   `acquire()` returns the object itself, or `null` when the pool is full. A full
   pool refusing is better than a full pool growing: a ceiling that moves is not
   a ceiling.
   --------------------------------------------------------------------------- */

const SLOT = Symbol("avante.pool.slot");

/**
 * @param {number} capacity most objects that can be active at once
 * @param {() => object} create called once per slot, at construction
 */
export function createPool(capacity, create = () => ({})) {
  const size = Math.max(0, Math.floor(Number(capacity) || 0));
  const items = new Array(size);
  const free = new Int32Array(size);
  const active = new Uint8Array(size);

  for (let i = 0; i < size; i += 1) {
    const item = create();
    if (item && typeof item === "object") {
      Object.defineProperty(item, SLOT, { value: i, enumerable: false });
    }
    items[i] = item;
    free[i] = size - 1 - i;
  }

  let freeCount = size;
  let highWater = 0;

  return {
    capacity: size,
    /** The object in a slot, whether it is active or not. */
    at(slot) {
      return slot >= 0 && slot < size ? items[slot] : null;
    },
    /** An object nobody is using, or null when every slot is out. */
    acquire() {
      if (freeCount === 0) return null;
      const slot = free[--freeCount];
      active[slot] = 1;
      if (freeCount < size - highWater) highWater = size - freeCount;
      return items[slot];
    },
    /** Give an object back. True when it belonged to this pool. */
    release(item) {
      const slot = item && item[SLOT];
      if (slot === undefined || !active[slot]) return false;
      active[slot] = 0;
      free[freeCount++] = slot;
      return true;
    },
    /** Release everything, keeping the objects for the next frame. */
    clear() {
      for (let i = 0; i < size; i += 1) active[i] = 0;
      for (let i = 0; i < size; i += 1) free[i] = i;
      freeCount = size;
      return this;
    },
    /** Walk the active slots without allocating a list. */
    forEach(visit) {
      for (let i = 0; i < size; i += 1) {
        if (active[i]) visit(items[i], i);
      }
    },
    get activeCount() { return size - freeCount; },
    get freeCount() { return freeCount; },
    /** The most slots that have ever been out at once — the honest number to
     *  size the pool by after a play session. */
    get highWater() { return highWater; },
  };
}
