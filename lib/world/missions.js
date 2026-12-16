/* ---------------------------------------------------------------------------
   Missions (Phase 3, feature 4).

   Each mission is a short runner: an ordered list of objectives, each with a
   world marker, and a reward paid once when the last one is done. Objectives
   complete strictly in order — reaching a later marker before the current one
   does nothing — so progress only ever moves forward. Two missions start from
   the Streamer Room's door. The model is pure; the renderer draws the active
   mission's current marker and the HUD reads its progress.

   Invariants proved in scripts/test-world-missions.mjs:
     1. there are two missions and both start in the room (cell 0);
     2. objectives complete strictly in order; an out-of-order marker is a no-op;
     3. a mission completes only when every objective is done, and the reward is
        paid exactly on that step — never early, never twice in one run;
     4. you cannot complete an objective with no active mission, or start one
        that is already active;
     5. progress runs 0 → 1 monotonically; abandon drops back with no reward;
     6. the reducer is deterministic and never mutates its input.
   --------------------------------------------------------------------------- */

export const MISSIONS = [
  {
    id: "courier",
    name: "Courier Run",
    startCell: "room07",
    reward: 250,
    objectives: [
      { id: "grab", label: "Grab the parcel at the desk", at: { cell: "room07", x: 0.55, z: -1.2 } },
      { id: "lobby", label: "Carry it to the lift lobby", at: { cell: "lift-lobby", x: 0, z: 0 } },
      { id: "drop", label: "Drop it on the street", at: { cell: "street", x: 0, z: 0 } },
    ],
  },
  {
    id: "sightseer",
    name: "Sightseer",
    startCell: "room07",
    reward: 150,
    objectives: [
      { id: "street", label: "Reach the street", at: { cell: "street", x: -3, z: 0 } },
      { id: "home", label: "Return to the room", at: { cell: "room07", x: 0.1, z: 1.5 } },
    ],
  },
];

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id) || null;
}

/** Missions a cell can start. */
export function missionsFrom(cellId) {
  return MISSIONS.filter((m) => m.startCell === cellId);
}

/** Fresh state: nothing active, nothing earned. */
export function createMissionState() {
  return { active: null, step: 0, earned: 0, completed: [] };
}

/** The objective the player must reach now, or null if none is active. */
export function currentObjective(state) {
  if (!state.active) return null;
  const m = missionById(state.active);
  return m ? m.objectives[state.step] || null : null;
}

/** How far through the active mission, 0 → 1 (0 when none active). */
export function progressFrac(state) {
  if (!state.active) return 0;
  const m = missionById(state.active);
  return m ? state.step / m.objectives.length : 0;
}

/** Start a mission. Refused if unknown or one is already active. */
export function startMission(state, id) {
  if (state.active) return { ok: false, line: "Finish or drop the current mission first.", state };
  if (!missionById(id)) return { ok: false, line: `No mission "${id}".`, state };
  return { ok: true, state: { ...state, active: id, step: 0 } };
}

/**
 * Reach a marker. If it is the current objective of the active mission, advance.
 * On the last objective this completes the mission and pays the reward once.
 * Returns { ok, state, reward, completed }. An out-of-order or wrong marker is a
 * no-op (ok:false). Input untouched.
 */
export function reachObjective(state, objectiveId) {
  const m = state.active && missionById(state.active);
  if (!m) return { ok: false, state, reward: 0 };
  const current = m.objectives[state.step];
  if (!current || current.id !== objectiveId) return { ok: false, state, reward: 0 };
  const step = state.step + 1;
  if (step >= m.objectives.length) {
    return {
      ok: true,
      completed: m.id,
      reward: m.reward,
      state: { active: null, step: 0, earned: state.earned + m.reward, completed: [...state.completed, m.id] },
    };
  }
  return { ok: true, reward: 0, state: { ...state, step } };
}

/** Abandon the active mission. No reward, no progress kept. */
export function abandonMission(state) {
  if (!state.active) return { ok: false, state };
  return { ok: true, state: { ...state, active: null, step: 0 } };
}
