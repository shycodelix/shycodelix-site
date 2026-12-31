/* ---------------------------------------------------------------------------
   test-world-traffic — Phase 3 feature 2: streets, traffic and pedestrians.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { LIMITS, GAP, laneLength, positionAt, createAgent, stepAgents, agentPosition } from "../lib/world/traffic.js";

// A straight road lane, a straight sidewalk, and a crossing on the road.
const LANES = {
  road: { points: [{ x: 0, z: -20 }, { x: 0, z: 20 }] },
  walk: { points: [{ x: 3, z: -20 }, { x: 3, z: 20 }] },
};
const dt = 1 / 60;

const run = (agents, seconds, signals = {}) => {
  let a = agents;
  for (let t = 0; t < seconds; t += dt) a = stepAgents(a, dt, LANES, signals);
  return a;
};

test("INV1 — an agent stays on its lane; s never reverses or overruns", () => {
  const len = laneLength(LANES.road);
  assert.ok(Math.abs(len - 40) < 1e-9, "the road is 40 m");
  let agents = [createAgent("road", { s: 0, type: "car" })];
  let lastS = 0;
  for (let t = 0; t < 10; t += dt) {
    agents = stepAgents(agents, dt, LANES);
    const a = agents[0];
    assert.ok(a.s >= lastS - 1e-9, "s never runs backward");
    assert.ok(a.s <= len + 1e-9, "s never overruns the lane");
    const p = agentPosition(a, LANES);
    assert.ok(Math.abs(p.x - 0) < 1e-9, "stays on the road's x");
    assert.ok(p.z >= -20 - 1e-9 && p.z <= 20 + 1e-9, "between the ends");
    lastS = a.s;
  }
  assert.ok(agents[0].s > 35, "it drove most of the road");
});

test("INV2 — car-following keeps the gap (no overlap, no tailgating-through)", () => {
  fc.assert(
    fc.property(fc.array(fc.double({ min: 0, max: 35, noNaN: true }), { minLength: 2, maxLength: 8 }), (starts) => {
      // place cars gap-respecting: sort and spread so they begin at least GAP apart
      const sorted = [...starts].sort((a, b) => a - b);
      const spaced = [];
      let prev = -Infinity;
      for (const s0 of sorted) {
        const s = Math.max(s0, prev + GAP.car);
        spaced.push(createAgent("road", { s, type: "car" }));
        prev = s;
      }
      let agents = spaced;
      for (let t = 0; t < 4; t += dt) {
        agents = stepAgents(agents, dt, LANES);
        const lane = agents.filter((a) => a.laneId === "road").sort((a, b) => a.s - b.s);
        for (let i = 1; i < lane.length; i += 1) {
          assert.ok(lane[i].s - lane[i - 1].s >= GAP.car - 1e-6, `gap kept (${(lane[i].s - lane[i - 1].s).toFixed(3)})`);
        }
      }
    }),
    { numRuns: 120 },
  );
});

test("INV3 — a closed signal stops agents before the stop line", () => {
  const signals = { road: { stopAt: 10, open: false } };
  const agents = run([createAgent("road", { s: 0, type: "car" })], 6, signals);
  assert.ok(agents[0].s <= 10 + 1e-6, `held at the stop line (${agents[0].s.toFixed(2)})`);
  // when it opens, it proceeds past the line
  const after = run(agents, 4, { road: { stopAt: 10, open: true } });
  assert.ok(after[0].s > 12, "it went through on green");
});

test("INV4 — a pedestrian never stands on the road while its crossing is closed", () => {
  // the pedestrian's crossing is modelled as a closed signal at the kerb (s=19)
  const signals = { walk: { stopAt: 19, open: false } };
  const agents = run([createAgent("walk", { s: 0, type: "ped" })], 30, signals);
  assert.ok(agents[0].s <= 19 + 1e-6, "waits at the kerb, not on the road");
  const crossed = run(agents, 5, { walk: { stopAt: 19, open: true } });
  assert.ok(crossed[0].s > 19, "crosses once the light is for them");
});

test("INV5 — speeds stay within [0, the type's limit]", () => {
  fc.assert(
    fc.property(fc.array(fc.record({ lane: fc.constantFrom("road", "walk"), s: fc.double({ min: 0, max: 40, noNaN: true }), type: fc.constantFrom("car", "ped") }), { minLength: 1, maxLength: 10 }), (specs) => {
      let agents = specs.map((spec) => createAgent(spec.lane, { s: spec.s, type: spec.type }));
      for (let t = 0; t < 2; t += dt) {
        agents = stepAgents(agents, dt, LANES);
        for (const a of agents) {
          assert.ok(a.speed >= -1e-9, "never reverses");
          assert.ok(a.speed <= LIMITS[a.type] + 1e-6, `within the ${a.type} limit`);
        }
      }
    }),
    { numRuns: 120 },
  );
});

test("INV6 — a step is deterministic", () => {
  const agents = [createAgent("road", { s: 0, type: "car" }), createAgent("road", { s: 5, type: "car" }), createAgent("walk", { s: 2, type: "ped" })];
  assert.deepEqual(stepAgents(agents, dt, LANES), stepAgents(agents, dt, LANES));
});

test("positionAt gives a heading along the lane", () => {
  const p = positionAt(LANES.road, 10);
  assert.ok(Math.abs(p.z - -10) < 1e-9, "10 m along the 40 m road from z=-20");
  assert.ok(Math.abs(p.heading - 0) < 1e-9, "heading points up +z");
});
