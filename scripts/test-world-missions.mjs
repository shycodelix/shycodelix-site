/* ---------------------------------------------------------------------------
   test-world-missions — Phase 3 feature 4: missions.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import {
  MISSIONS,
  missionsFrom,
  createMissionState,
  currentObjective,
  progressFrac,
  startMission,
  reachObjective,
  abandonMission,
} from "../lib/world/missions.js";

test("INV1 — two missions, both start in the room", () => {
  assert.equal(MISSIONS.length, 2);
  assert.deepEqual(missionsFrom("room07").map((m) => m.id).sort(), ["courier", "sightseer"]);
});

test("INV2 — objectives complete strictly in order; a wrong marker is a no-op", () => {
  let s = startMission(createMissionState(), "courier").state;
  assert.equal(currentObjective(s).id, "grab");
  // reaching a later marker first does nothing
  const skip = reachObjective(s, "drop");
  assert.equal(skip.ok, false, "cannot skip to the last objective");
  assert.deepEqual(skip.state, s, "state unchanged");
  // the correct one advances
  s = reachObjective(s, "grab").state;
  assert.equal(currentObjective(s).id, "lobby");
});

test("INV3 — completes only when all objectives done; reward paid once, on the last step", () => {
  let s = startMission(createMissionState(), "sightseer").state; // 2 objectives, reward 150
  let r = reachObjective(s, "street");
  assert.ok(r.ok && r.reward === 0, "no reward mid-mission");
  s = r.state;
  r = reachObjective(s, "home");
  assert.ok(r.ok && r.reward === 150, "reward paid on completion");
  assert.equal(r.completed, "sightseer");
  s = r.state;
  assert.equal(s.active, null, "mission cleared");
  assert.equal(s.earned, 150, "earnings banked once");
  assert.deepEqual(s.completed, ["sightseer"]);
});

test("INV4 — cannot complete with no active mission, or start one twice", () => {
  const fresh = createMissionState();
  assert.equal(reachObjective(fresh, "grab").ok, false, "no active mission");
  const started = startMission(fresh, "courier");
  assert.ok(started.ok);
  const again = startMission(started.state, "sightseer");
  assert.equal(again.ok, false, "one mission at a time");
  assert.equal(startMission(fresh, "ghost").ok, false, "unknown mission refused");
});

test("INV5 — progress runs 0 → 1 monotonically; abandon drops back with no reward", () => {
  fc.assert(
    fc.property(fc.constantFrom("courier", "sightseer"), (id) => {
      let s = startMission(createMissionState(), id).state;
      let last = progressFrac(s);
      assert.equal(last, 0, "starts at 0");
      const m = MISSIONS.find((x) => x.id === id);
      for (const obj of m.objectives) {
        const r = reachObjective(s, obj.id);
        assert.ok(r.ok);
        s = r.state;
        const now = s.active ? progressFrac(s) : 1;
        assert.ok(now >= last, "progress never goes backward");
        last = now;
      }
      assert.equal(last, 1, "ends complete");
    }),
    { numRuns: 50 },
  );
  // abandon: no reward, mission cleared
  let s = startMission(createMissionState(), "courier").state;
  s = reachObjective(s, "grab").state;
  const ab = abandonMission(s);
  assert.ok(ab.ok && ab.state.active === null && ab.state.earned === 0, "abandoned, nothing earned");
});

test("INV6 — reducer is deterministic and does not mutate input", () => {
  const s = startMission(createMissionState(), "courier").state;
  const frozen = JSON.stringify(s);
  assert.deepEqual(reachObjective(s, "grab"), reachObjective(s, "grab"));
  assert.equal(JSON.stringify(s), frozen, "input untouched");
});
