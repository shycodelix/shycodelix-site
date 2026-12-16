/* ---------------------------------------------------------------------------
   The world as a graph of cells (Phase 2, subsystem 1).

   The Streamer Room is cell 0, the spawn. A streaming loader keeps the active
   cell and its neighbours live and frees the rest, so the world can grow past
   one room without loading all of it. Everything here is pure and data-first:
   the cells are a table, the functions return new state, and the three.js room
   is the renderer of this model, not its owner.

   Invariants proved in scripts/test-world-cells.mjs:
     1. exactly one spawn, and it is reachable;
     2. every exit points to a real cell — no dangling door;
     3. the loader keeps the active cell and its neighbours (to a radius) live
        and frees the rest; the active cell is always live;
     4. a move is honest — you can only enter a cell an exit leads to, never
        teleport to a cell the active one does not touch;
     5. the save round-trips: deserialize(serialize(state)) is the same state,
        with the live set recomputed, never stored stale.
   --------------------------------------------------------------------------- */

/** The first four cells: the room, out to the corridor, the lift lobby, the street. */
export const CELLS = [
  { id: "room07", name: "Streamer Room", spawn: true, exits: [{ to: "corridor", via: "door" }] },
  { id: "corridor", name: "Tower Corridor", exits: [{ to: "room07", via: "door" }, { to: "lift-lobby", via: "hall" }] },
  { id: "lift-lobby", name: "Lift Lobby", exits: [{ to: "corridor", via: "hall" }, { to: "street", via: "lift" }] },
  { id: "street", name: "Street", exits: [{ to: "lift-lobby", via: "lift" }] },
];

/** A broken world is refused, never a quiet default. */
export function assertWorld(cells = CELLS) {
  if (!Array.isArray(cells) || !cells.length) throw new Error("world: no cells");
  const ids = new Set();
  let spawns = 0;
  for (const cell of cells) {
    if (!cell.id) throw new Error("world: a cell has no id");
    if (ids.has(cell.id)) throw new Error(`world: two cells share the id ${cell.id}`);
    ids.add(cell.id);
    if (cell.spawn) spawns += 1;
    if (!Array.isArray(cell.exits)) throw new Error(`world: cell ${cell.id} has no exits list`);
  }
  if (spawns !== 1) throw new Error(`world: exactly one spawn is required, found ${spawns}`);
  for (const cell of cells) {
    for (const exit of cell.exits) {
      if (!ids.has(exit.to)) throw new Error(`world: cell ${cell.id} has an exit to the unknown cell ${exit.to}`);
    }
  }
  return cells;
}

/** One cell by id, or null. */
export function cellById(id, cells = CELLS) {
  return cells.find((cell) => cell.id === id) || null;
}

/** The spawn cell (cell 0). */
export function spawnCell(cells = CELLS) {
  return cells.find((cell) => cell.spawn) || cells[0];
}

/** The ids an exit of `id` leads to. */
export function exitsOf(id, cells = CELLS) {
  const cell = cellById(id, cells);
  return cell ? cell.exits.map((exit) => exit.to) : [];
}

/** The cells within `radius` hops of `id` (including `id`), by breadth first. */
export function neighbours(id, cells = CELLS, radius = 1) {
  const seen = new Set([id]);
  let frontier = [id];
  for (let hop = 0; hop < radius; hop += 1) {
    const next = [];
    for (const here of frontier) {
      for (const to of exitsOf(here, cells)) {
        if (!seen.has(to)) {
          seen.add(to);
          next.push(to);
        }
      }
    }
    frontier = next;
  }
  return [...seen].sort();
}

/**
 * What the loader keeps live and what it frees for an active cell. The active
 * cell and its neighbours to `radius` are live; every other cell is freed. The
 * active cell is always live.
 * @returns {{live: string[], freed: string[]}}
 */
export function streamAround(activeId, cells = CELLS, { radius = 1 } = {}) {
  const live = new Set(neighbours(activeId, cells, radius));
  live.add(activeId);
  const freed = cells.map((cell) => cell.id).filter((id) => !live.has(id)).sort();
  return { live: [...live].sort(), freed };
}

/** The world's starting state: at the spawn, its neighbourhood live, spawn visited. */
export function initWorld(cells = CELLS, { radius = 1 } = {}) {
  const active = spawnCell(cells).id;
  return {
    active,
    live: streamAround(active, cells, { radius }).live,
    visited: [active],
    radius,
  };
}

/**
 * Enter a cell. Honest: you may only enter a cell the active one has an exit to.
 * Returns `{ ok: true, state }` with a new state (active moved, live recomputed,
 * the cell marked visited), or `{ ok: false, line }` — one clean line — if the
 * cell is unknown or not reachable from where you stand. The input is untouched.
 */
export function enter(state, toId, cells = CELLS) {
  if (!cellById(toId, cells)) return { ok: false, line: `No cell "${toId}".` };
  if (toId === state.active) return { ok: true, moved: false, state };
  if (!exitsOf(state.active, cells).includes(toId)) {
    return { ok: false, line: `No door from ${state.active} to ${toId}.` };
  }
  const radius = state.radius ?? 1;
  const visited = state.visited.includes(toId) ? state.visited : [...state.visited, toId];
  return {
    ok: true,
    moved: true,
    state: { active: toId, live: streamAround(toId, cells, { radius }).live, visited, radius },
  };
}

/** The save blob: what must survive a reload. The live set is derived, not saved. */
export function serialize(state) {
  return JSON.stringify({ v: 1, active: state.active, visited: state.visited, radius: state.radius ?? 1 });
}

/** Load a save blob back into a full state, recomputing the live set from the graph. */
export function deserialize(blob, cells = CELLS) {
  const data = typeof blob === "string" ? JSON.parse(blob) : blob;
  if (!data || data.v !== 1 || !cellById(data.active, cells)) throw new Error("world: not a v1 save for this world");
  const radius = data.radius ?? 1;
  const visited = Array.isArray(data.visited) && data.visited.length ? data.visited : [data.active];
  return { active: data.active, live: streamAround(data.active, cells, { radius }).live, visited, radius };
}
