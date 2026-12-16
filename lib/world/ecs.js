/* ---------------------------------------------------------------------------
   A tiny entity–component store (Phase 2, subsystem 2).

   Entities are ids. Components are named tables, each a Map from id to data.
   This is the one place mutation is allowed: the store is updated in place so a
   frame does not allocate. It is still deterministic — ids are a monotonic
   counter, and iteration follows a component's insertion order (a JS Map keeps
   it), so the same operations always give the same order.

   Invariants proved in scripts/test-world-ecs.mjs:
     1. ids are unique and monotonic; despawn frees the entity;
     2. set/get/has/remove round-trip; a miss is undefined, never a throw;
     3. query/each return exactly the entities that have ALL named components;
     4. despawn leaves no component data behind — no dangling row;
     5. iteration is deterministic: each() visits the query set in id order and
        each() agrees with query() every time.
   --------------------------------------------------------------------------- */

/** A fresh, empty store. */
export function createWorld() {
  return { seq: 0, alive: new Set(), comps: new Map() };
}

/** A new entity id — monotonic, never reused. */
export function spawn(world) {
  const id = (world.seq += 1);
  world.alive.add(id);
  return id;
}

/** Is this a live entity? */
export function alive(world, id) {
  return world.alive.has(id);
}

/** Remove an entity and every component it carries. No dangling row survives. */
export function despawn(world, id) {
  world.alive.delete(id);
  for (const table of world.comps.values()) table.delete(id);
  return world;
}

const tableFor = (world, name) => {
  let table = world.comps.get(name);
  if (!table) {
    table = new Map();
    world.comps.set(name, table);
  }
  return table;
};

/** Attach or replace a component on a live entity. Setting on a dead id is a no-op. */
export function set(world, id, name, data) {
  if (!world.alive.has(id)) return world;
  tableFor(world, name).set(id, data);
  return world;
}

/** The component data, or undefined if the entity does not carry it. */
export function get(world, id, name) {
  const table = world.comps.get(name);
  return table ? table.get(id) : undefined;
}

/** Does the entity carry this component? */
export function has(world, id, name) {
  const table = world.comps.get(name);
  return table ? table.has(id) : false;
}

/** Remove one component from one entity. A miss is a no-op. */
export function remove(world, id, name) {
  const table = world.comps.get(name);
  if (table) table.delete(id);
  return world;
}

/** How many entities carry this component. */
export function count(world, name) {
  const table = world.comps.get(name);
  return table ? table.size : 0;
}

/* The component to drive iteration from: the smallest table named, so a query
   walks the fewest rows. Returns null if any named component is absent. */
function driver(world, names) {
  let best = null;
  for (const name of names) {
    const table = world.comps.get(name);
    if (!table) return null; // no entity can have them all
    if (!best || table.size < best.size) best = table;
  }
  return best;
}

/**
 * Visit every live entity that carries ALL named components, in ascending id
 * order, calling `fn(id, world)`. Allocates one small id array per call (to fix
 * the order) and nothing per entity.
 */
export function each(world, names, fn) {
  const first = driver(world, names);
  if (!first) return;
  const ids = [];
  for (const id of first.keys()) {
    if (!world.alive.has(id)) continue;
    let ok = true;
    for (const name of names) {
      if (!world.comps.get(name).has(id)) {
        ok = false;
        break;
      }
    }
    if (ok) ids.push(id);
  }
  ids.sort((a, b) => a - b);
  for (const id of ids) fn(id, world);
}

/** The entities that carry ALL named components, as an ascending id array. */
export function query(world, ...names) {
  const out = [];
  each(world, names, (id) => out.push(id));
  return out;
}
