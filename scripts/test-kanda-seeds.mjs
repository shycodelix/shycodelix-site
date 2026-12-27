import assert from "node:assert/strict";
import test from "node:test";
import { generateCrowd, generateKandaWorld, generateStreet } from "../packages/avante-engine/src/kanda-seeds.js";
import { STABILITY_FAIL_CODES, createStabilityGate } from "../packages/avante-engine/src/stability-gate.js";

test("site mirror of Kanda seeds is byte-identical for one seed", () => {
  assert.equal(JSON.stringify(generateKandaWorld(42)), JSON.stringify(generateKandaWorld(42)));
  assert.equal(JSON.stringify(generateStreet(7)), JSON.stringify(generateStreet(7)));
  const crowd = generateCrowd(42);
  assert.equal(crowd.instanced, false);
  assert.equal(crowd.drawCalls, 0);
  assert.ok(crowd.people.length > 0 && crowd.people.length <= 48);
});

test("site mirror of the stability gate blocks merge on a failed invariant", () => {
  const gate = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  for (let i = 0; i < 30; i += 1) gate.frame(9);
  gate.state("world", "same");
  assert.equal(gate.allowsMerge(), true);
  const bad = createStabilityGate({ budgets: { frameMs: 16.7, p95Ms: 16, memoryMB: 512 } });
  bad.frame(30);
  assert.equal(bad.result().ok, false);
  assert.equal(bad.result().code, STABILITY_FAIL_CODES.FRAME_BUDGET);
});
