/* ---------------------------------------------------------------------------
   test-waves — parallel waves (ported from the SDK's planWaves).

   Invariants:
     - independent tasks share a wave; a dependency waits for a later wave;
     - concurrency caps how many run at once within a wave (batches);
     - a cycle is reported, never silently ordered;
     - collectResults reads outcomes without running, splitting done/failed/missing.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { planWaves, renderWaves, collectResults } from "../packages/avante-engine/src/agent.js";

const t = (id, blockedBy = [], repo = "r", title = id) => ({ id, repo, title, blockedBy });

test("independent tasks share wave 1; a dependency waits", () => {
  const plan = planWaves([t("a"), t("b"), t("c", ["a"])]);
  assert.deepEqual(plan.waves[0].tasks, ["a", "b"], "a and b have no blockers");
  assert.deepEqual(plan.waves[1].tasks, ["c"], "c waits for a");
  assert.equal(plan.waves.length, 2);
});

test("a chain is one task per wave", () => {
  const plan = planWaves([t("a"), t("b", ["a"]), t("c", ["b"])]);
  assert.deepEqual(plan.waves.map((w) => w.tasks), [["a"], ["b"], ["c"]]);
});

test("concurrency caps a wave into batches, but the wave is still one level", () => {
  const plan = planWaves([t("a"), t("b"), t("c"), t("d"), t("e")], { concurrency: 2 });
  assert.equal(plan.waves.length, 1, "all five are independent → one wave");
  assert.deepEqual(plan.waves[0].batches, [["a", "b"], ["c", "d"], ["e"]]);
});

test("concurrency Infinity (default) is one batch per wave", () => {
  const plan = planWaves([t("a"), t("b"), t("c")]);
  assert.deepEqual(plan.waves[0].batches, [["a", "b", "c"]]);
});

test("a cycle is reported, never ordered into a wave", () => {
  const plan = planWaves([t("a", ["b"]), t("b", ["a"])]);
  assert.deepEqual(plan.waves, [], "nothing is runnable");
  assert.deepEqual(plan.cycles, ["a", "b"]);
  assert.match(renderWaves(plan), /cannot order \(a cycle\)/);
});

test("duplicates are folded before waves are built", () => {
  const plan = planWaves([t("one", [], "r", "Fix the bench"), t("two", [], "r", "fix the bench")]);
  assert.equal(plan.duplicates.length, 1);
  assert.deepEqual(plan.waves[0].tasks, ["one"]);
});

test("renderWaves reads back plainly", () => {
  const plan = planWaves([t("a", [], "r", "do a"), t("b", [], "r", "do b"), t("c", ["a"], "r", "do c")]);
  const text = renderWaves(plan);
  assert.match(text, /Wave 1 \(2 in parallel\):/);
  assert.match(text, /do a \(a\)/);
  assert.match(text, /Wave 2:/);
});

test("collectResults reads outcomes without running: done / failed / missing", () => {
  const got = collectResults(["a", "b", "c"], { a: { ok: true }, b: { ok: false } });
  assert.deepEqual(got.completed, ["a"]);
  assert.deepEqual(got.failed, ["b"]);
  assert.deepEqual(got.missing, ["c"]);
});

test("empty plan says so, no throw", () => {
  const plan = planWaves([]);
  assert.deepEqual(plan.waves, []);
  assert.match(renderWaves(plan), /Nothing to run/);
});
