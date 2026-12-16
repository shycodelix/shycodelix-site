/* ---------------------------------------------------------------------------
   Cell-transition doors (Phase 2, subsystem 7).

   A door sits at a spot in one cell and leads to another. Standing within its
   radius and using it moves you to the target cell — through the same honest
   cells.enter, so a door can never take you somewhere the cell graph forbids —
   and drops you at the paired door's entry point in the new cell. This is the
   way out of the Streamer Room: room → corridor → lift lobby → street, and back.

   Invariants proved in scripts/test-world-doors.mjs:
     1. every door agrees with the graph — its cell and target are real cells and
        its target is an exit of its cell (no door the graph forbids);
     2. a door only fires when you are inside its radius (property);
     3. using a door moves you to the target cell and recomputes the live set;
     4. doors are reversible — every door has a return door, and its entry point
        is the return door's spot (you arrive where you can walk back);
     5. tryDoor is deterministic and never mutates the state it is given.
   --------------------------------------------------------------------------- */

import { CELLS, enter, exitsOf } from "./cells.js";

/** The doors of the first four cells. Each leads to a graph exit of its cell. */
export const DOORS = [
  { id: "room-out", cell: "room07", to: "corridor", via: "door", at: { x: 0.1, z: 1.6 }, r: 0.8, entry: { x: 0, z: -1.6 } },
  { id: "corr-to-room", cell: "corridor", to: "room07", via: "door", at: { x: 0, z: -1.6 }, r: 0.8, entry: { x: 0.1, z: 1.6 } },
  { id: "corr-to-lobby", cell: "corridor", to: "lift-lobby", via: "hall", at: { x: 0, z: 2 }, r: 0.8, entry: { x: 0, z: -2 } },
  { id: "lobby-to-corr", cell: "lift-lobby", to: "corridor", via: "hall", at: { x: 0, z: -2 }, r: 0.8, entry: { x: 0, z: 2 } },
  { id: "lobby-to-street", cell: "lift-lobby", to: "street", via: "lift", at: { x: 2, z: 0 }, r: 1.0, entry: { x: -3, z: 0 } },
  { id: "street-to-lobby", cell: "street", to: "lift-lobby", via: "lift", at: { x: -3, z: 0 }, r: 1.0, entry: { x: 2, z: 0 } },
];

/** Refuse a door set that disagrees with the cell graph. */
export function assertDoors(doors = DOORS, cells = CELLS) {
  const ids = new Set(cells.map((c) => c.id));
  for (const door of doors) {
    if (!ids.has(door.cell)) throw new Error(`door ${door.id}: unknown cell ${door.cell}`);
    if (!ids.has(door.to)) throw new Error(`door ${door.id}: unknown target ${door.to}`);
    if (!exitsOf(door.cell, cells).includes(door.to)) {
      throw new Error(`door ${door.id}: the graph has no exit ${door.cell} → ${door.to}`);
    }
  }
  return doors;
}

/** The doors standing in a cell. */
export function doorsIn(cellId, doors = DOORS) {
  return doors.filter((door) => door.cell === cellId);
}

/** The nearest door in `cellId` whose radius contains `pos`, or null. */
export function nearDoor(cellId, pos, doors = DOORS) {
  let best = null;
  let bestD = Infinity;
  for (const door of doorsIn(cellId, doors)) {
    const d = Math.hypot((pos.x ?? 0) - door.at.x, (pos.z ?? 0) - door.at.z);
    if (d <= door.r && d < bestD) {
      best = door;
      bestD = d;
    }
  }
  return best;
}

/**
 * Try to use a door from where the character stands. If a door in the active
 * cell contains `pos` and the move is legal, returns
 * `{ ok:true, door, state, entry }` — a new cell state and the entry point to
 * place the character at. Otherwise `{ ok:false }`. The input state is untouched.
 */
export function tryDoor(state, pos, doors = DOORS, cells = CELLS) {
  const door = nearDoor(state.active, pos, doors);
  if (!door) return { ok: false };
  const moved = enter(state, door.to, cells);
  if (!moved.ok || !moved.moved) return { ok: false };
  return { ok: true, door, state: moved.state, entry: { ...door.entry } };
}
