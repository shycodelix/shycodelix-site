/* ---------------------------------------------------------------------------
   test-self-review — the review-before-done gate (plugin, ported from the SDK).

   Invariants:
     - a "done" claim with a blocker or an important finding does NOT pass;
     - a claim with only nits passes;
     - blockOn is honoured (downgrading what blocks changes the verdict);
     - the gate only speaks on a "done" claim — any other check passes through;
     - the plugin composes in the host under the `check` stage with a free licence.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { reviewGate, renderReview, selfReviewGate, REVIEW_SEVERITIES } from "../packages/avante-engine/src/plugins/self-review-gate.js";
import { createPluginHost } from "../packages/avante-engine/src/plugins/index.js";

test("severities are the three grades", () => {
  assert.deepEqual(REVIEW_SEVERITIES, ["blocker", "important", "nit"]);
});

test("a blocker or an important finding holds the claim; only nits pass", () => {
  assert.equal(reviewGate([{ severity: "blocker" }]).ok, false);
  assert.equal(reviewGate([{ severity: "important" }]).ok, false);
  assert.equal(reviewGate([{ severity: "nit" }, { severity: "nit" }]).ok, true);
  assert.equal(reviewGate([]).ok, true, "no findings is a clean pass");
});

test("counts are tallied and an unknown grade defaults to important (blocking)", () => {
  const gate = reviewGate([{ severity: "blocker" }, { severity: "nit" }, { note: "no grade" }, { severity: "whatever" }]);
  assert.deepEqual(gate.counts, { blocker: 1, important: 2, nit: 1 });
  assert.equal(gate.ok, false);
  assert.equal(gate.blocking.length, 3);
});

test("blockOn is honoured: downgrade what blocks and the verdict changes", () => {
  const findings = [{ severity: "important" }];
  assert.equal(reviewGate(findings).ok, false);
  assert.equal(reviewGate(findings, { blockOn: ["blocker"] }).ok, true, "important no longer blocks");
});

test("renderReview is one honest line each way", () => {
  const pass = renderReview(reviewGate([{ severity: "nit" }]));
  assert.match(pass, /Review passed/);
  assert.ok(!pass.includes("\n"));
  const held = renderReview(reviewGate([{ severity: "blocker" }]));
  assert.match(held, /holds the claim/);
  assert.ok(!held.includes("\n"));
});

test("the plugin only speaks on a done claim; else it passes through", () => {
  const hooks = selfReviewGate.create();
  assert.equal(hooks.check({ claim: "draft", findings: [{ severity: "blocker" }] }), undefined);
  const verdict = hooks.check({ claim: "done", findings: [{ severity: "blocker" }] });
  assert.equal(verdict.ok, false);
  assert.equal(verdict.gate, "self-review");
});

test("it composes in the host under the check stage with a free licence", () => {
  assert.match(selfReviewGate.licence, /^(MIT|Apache-2\.0|BSD|ISC|CC0-1\.0|Unlicense)$/);
  const host = createPluginHost();
  assert.ok(host.list().some((p) => p.id === "self-review-gate"));
  const results = host.run("check", { claim: "done", findings: [{ severity: "important" }] });
  const mine = results.find((r) => r.plugin === "self-review-gate");
  assert.ok(mine && mine.value.ok === false, "the gate runs and holds the claim in the host");
});
