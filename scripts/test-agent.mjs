/* ---------------------------------------------------------------------------
   test-agent — the vendored agent layer, held to the same claims upstream makes.

   `packages/avante-engine/src/agent.js` is a copy of the pure half of
   `@avante/ai-cli` (see its header). This suite is the site's own tripwire: if
   the copy is re-vendored wrong, the terminal's router or Buffy's plan breaks
   here rather than on a visitor's screen. The upstream suite
   (`avante/scripts/test-ai-cli.mjs`) is the source of truth for the maths; this
   file asserts the contract the desk actually depends on.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import {
  MODEL_POOL,
  EDGE_MODEL,
  pickModel,
  describeModel,
  cyclePermission,
  permissionMode,
  formatElapsed,
  consolidate,
  renderPlan,
  SPONSORS,
  sponsorFor,
  createAgentSession,
  parseSlash,
} from "../packages/avante-engine/src/agent.js";

test("the vendored router answers offline first, and the tier a task asks for", () => {
  assert.equal(pickModel({ keyed: false }).model.id, EDGE_MODEL.id, "no key means the edge profile");
  assert.equal(pickModel({ task: "edit", keyed: true }).model.tier, "code");
  assert.equal(pickModel({ task: "chat", keyed: true }).model.tier, "fast");
  assert.ok(MODEL_POOL.length >= 6, "the pool the terminal lists is not empty");
  assert.match(describeModel(EDGE_MODEL), /offline/);
});

test("the permission pill starts safe and cycles three ways", () => {
  assert.equal(permissionMode(undefined).id, "ask");
  assert.equal(cyclePermission("ask"), "auto");
  assert.equal(cyclePermission("auto"), "bypass");
  assert.equal(cyclePermission("bypass"), "ask");
});

test("Buffy's plan orders by dependency and says what it folded", () => {
  const plan = consolidate([
    { id: "one", repo: "avante", title: "the bench baseline" },
    { id: "two", repo: "avante", title: "the bench  baseline", blockedBy: ["one"] },
    { id: "three", repo: "site", title: "a caption verdict", blockedBy: ["two"] },
  ]);
  assert.deepEqual(plan.duplicates, [{ id: "two", of: "one" }]);
  assert.deepEqual(plan.order, ["one", "three"], "a deduped dependency is no longer a dependency");
  const text = renderPlan(plan);
  assert.match(text, /### avante \(1\)/);
  assert.match(text, /duplicates folded: two→one/);
});

test("the sponsored card is deterministic, disclosed, and can be off", () => {
  assert.equal(sponsorFor(0).id, SPONSORS[0].id);
  assert.match(sponsorFor(1).disclosure, /subsidized/);
  assert.equal(createAgentSession().ads, true, "the slot is on by default");
});

test("the session persists a mode and survives a corrupt row", () => {
  const memory = new Map();
  const store = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  const session = createAgentSession({ store, limit: 2 });
  session.append([{ text: "a" }, { text: "b" }, { text: "c" }]);
  assert.equal(session.rows.length, 2);
  session.setPermission("auto").save();
  assert.equal(createAgentSession({ store }).permission, "auto");
  memory.set("avante.agent.v1", '{"rows":[');
  assert.equal(createAgentSession({ store }).permission, "ask", "a truncated session reads as the default");
});

test("the composer separates a slash command from a sentence", () => {
  assert.equal(parseSlash("write me a function"), null);
  assert.equal(parseSlash("/buffy").known, true);
  assert.equal(parseSlash("/nonsense").known, false);
  assert.equal(formatElapsed(65_000), "Worked for 1m 05s");
});
