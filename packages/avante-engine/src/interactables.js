/* ---------------------------------------------------------------------------
   Avante Engine — what is in reach.

   Every prefab can carry an `interactable` component: an action ("mount",
   "talk", "buy", "sit"…) and a radius. The DataModel already fires `Touched`
   for those, but a HUD needs a different question — *what can I press E on right
   now, and which one is nearest* — and asking it by walking the renderer's
   meshes is how interaction ends up in a React component instead of the engine.

   So this is the registry: entities register their own reach when they spawn,
   the world says who is closest to a point, and the answer is the same whether
   the view is Three.js, wgpu or a test with no GPU.
   --------------------------------------------------------------------------- */

/** Actions a prompt can offer, in the order one wins a tie. */
const ACTION_PRIORITY = Object.freeze(["mount", "sit", "buy", "talk", "photo", "none"]);

function priority(action) {
  const index = ACTION_PRIORITY.indexOf(action);
  return index < 0 ? ACTION_PRIORITY.length : index;
}

/**
 * A registry of things that can be used. `register` returns a handle's key, and
 * a later `unregister` for the same key is a no-op — a sector unloaded twice
 * must not remove somebody else's bench.
 */
export function createInteractableRegistry() {
  /** @type {Map<string, {key:string, entityId:number|null, action:string, label:string, radius:number, x:number, z:number}>} */
  const entries = new Map();

  const keyOf = (entity) => (entity && Number.isFinite(entity.id) ? `entity:${entity.id}` : null);

  function register(entry = {}) {
    const action = typeof entry.action === "string" ? entry.action : "none";
    if (action === "none") return null;
    const radius = Math.max(0, Number(entry.radius) || 0);
    if (radius <= 0) return null;
    const key = entry.key || keyOf(entry.entity) || `at:${entry.x}:${entry.z}`;
    entries.set(key, {
      key,
      entityId: Number.isFinite(entry.entityId) ? entry.entityId : (entry.entity?.id ?? null),
      action,
      label: entry.label || action,
      radius,
      x: Number(entry.x) || 0,
      z: Number(entry.z) || 0,
    });
    return key;
  }

  /** Register an entity from the DataModel, if it has something to offer. */
  function registerEntity(entity) {
    const interactable = entity?.components?.interactable;
    if (!interactable) return null;
    return register({
      entity,
      action: interactable.action,
      radius: interactable.radius,
      label: entity.label || entity.prefab || interactable.action,
      x: entity.x,
      z: entity.z,
    });
  }

  function move(key, x, z) {
    const entry = entries.get(key);
    if (!entry) return false;
    entry.x = Number(x) || 0;
    entry.z = Number(z) || 0;
    return true;
  }

  function unregister(key) {
    return entries.delete(key);
  }

  function clear() {
    entries.clear();
  }

  /**
   * The nearest usable thing within its own radius of a point. Distance decides;
   * action priority only breaks a near-tie, so a bench you are standing on
   * beats a car two metres away even though mounting outranks sitting. A prompt
   * that jumps to whatever is more interesting is a prompt you fight with.
   */
  function nearest(x, z, { action = null, maxDistance = Infinity } = {}) {
    let best = null;
    for (const entry of entries.values()) {
      if (action && entry.action !== action) continue;
      const distance = Math.hypot(entry.x - x, entry.z - z);
      if (distance > entry.radius || distance > maxDistance) continue;
      const candidate = { ...entry, distance };
      if (!best || closer(candidate, best)) best = candidate;
    }
    return best;
  }

  /** Within a millimetre, a nearer thing wins; at the same spot, the action does. */
  function closer(candidate, best) {
    if (candidate.distance < best.distance - 1e-3) return true;
    if (candidate.distance > best.distance + 1e-3) return false;
    return priority(candidate.action) < priority(best.action);
  }

  /** Everything in reach, nearest first: what a prompt carousel would show. */
  function inReach(x, z) {
    const out = [];
    for (const entry of entries.values()) {
      const distance = Math.hypot(entry.x - x, entry.z - z);
      if (distance <= entry.radius) out.push({ ...entry, distance });
    }
    out.sort((a, b) => a.distance - b.distance || priority(a.action) - priority(b.action));
    return out;
  }

  return {
    register,
    registerEntity,
    move,
    unregister,
    clear,
    nearest,
    inReach,
    list: () => [...entries.values()],
    get size() {
      return entries.size;
    },
  };
}
