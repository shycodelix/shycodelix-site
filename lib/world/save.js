/* ---------------------------------------------------------------------------
   Whole-world save (Phase 2, subsystem 6).

   One versioned blob holds everything that must survive a reload: where you are
   in the cell graph, the entity-component store, the clock, the character, and
   which day/seed the weather is on. Loading rebuilds the live state — the cell
   loader's live set is recomputed from the graph, never trusted from the blob,
   so a stale or tampered live set can never desync the world.

   Invariants proved in scripts/test-world-save.mjs:
     1. the whole world round-trips: load(save(state)) is the same state, with
        the live set recomputed;
     2. the entity-component store round-trips — entities, components and ids
        (numbers, not the JSON string keys) all survive;
     3. the live set is derived on load, not read from the blob;
     4. a bad or future version is refused, never half-loaded.
   --------------------------------------------------------------------------- */

import { createWorld } from "./ecs.js";
import { CELLS, deserialize as loadCells, streamAround } from "./cells.js";

export const SAVE_VERSION = 1;

/* The ECS store is plain fields (seq, a Set, a Map of Maps); flatten it to JSON
   and back, turning component ids back into numbers on the way in. */
function serializeEcs(world) {
  const comps = {};
  for (const [name, table] of world.comps) {
    comps[name] = {};
    for (const [id, data] of table) comps[name][id] = data;
  }
  return { seq: world.seq, alive: [...world.alive], comps };
}

function deserializeEcs(blob) {
  const world = createWorld();
  world.seq = Number(blob?.seq) || 0;
  for (const id of blob?.alive || []) world.alive.add(Number(id));
  for (const [name, table] of Object.entries(blob?.comps || {})) {
    const map = new Map();
    for (const [id, data] of Object.entries(table)) map.set(Number(id), data);
    world.comps.set(name, map);
  }
  return world;
}

/** Serialise the whole world to a blob string. */
export function saveWorld(state) {
  const cells = state.cells || {};
  const clock = state.clock || {};
  return JSON.stringify({
    v: SAVE_VERSION,
    cells: { active: cells.active, visited: cells.visited || [cells.active], radius: cells.radius ?? 1 },
    clock: { minutes: clock.minutes ?? 0, speed: clock.speed ?? 1 },
    controller: state.controller ?? null,
    ecs: serializeEcs(state.ecs || createWorld()),
    elapsedDays: state.elapsedDays ?? 0,
    seed: state.seed ?? 1,
  });
}

/** Load a blob back into a full world state, recomputing the live set. */
export function loadWorld(blob, cells = CELLS) {
  const data = typeof blob === "string" ? JSON.parse(blob) : blob;
  if (!data || data.v !== SAVE_VERSION) throw new Error(`world save: not a v${SAVE_VERSION} blob`);
  // loadCells both validates the active cell and recomputes live from the graph.
  const cellState = loadCells({ v: 1, active: data.cells.active, visited: data.cells.visited, radius: data.cells.radius }, cells);
  return {
    cells: cellState,
    clock: { minutes: data.clock.minutes, speed: data.clock.speed },
    controller: data.controller,
    ecs: deserializeEcs(data.ecs),
    elapsedDays: data.elapsedDays ?? 0,
    seed: data.seed ?? 1,
  };
}

/** The live set a loaded state should have — exported so callers can assert it. */
export function liveFor(cellState, cells = CELLS) {
  return streamAround(cellState.active, cells, { radius: cellState.radius ?? 1 }).live;
}
