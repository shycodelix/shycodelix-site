/* ---------------------------------------------------------------------------
   A health check that says zero forever is not a health check.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";

import { createCircuit, healthSnapshot, markSuccess } from "../lib/llm/router.js";
import { resetWarm, warmIfCold } from "../lib/llm/warm.js";

const env = { OPENROUTER_API_KEY: "test-key" };

test("a cold circuit is warmed by the health request itself", async () => {
  resetWarm();
  const circuit = createCircuit();
  const before = healthSnapshot(env, circuit);
  assert.equal(before.ready.length, 0, "nothing is known before the warm");

  const asked = [];
  const runChat = async ({ circuit: live }) => {
    // The router records the hop; the warm only has to ask.
    markSuccess(live, before.providers[0].id, 200);
    asked.push(before.providers[0].id);
  };
  const result = await warmIfCold({ env, circuit, runChat });
  assert.equal(result.warmed, true);
  assert.equal(asked.length, 1, "exactly one lane is asked");

  const after = healthSnapshot(env, circuit);
  assert.ok(after.ready.length > 0, "the health payload now has a lane that answered");
});

test("a warm circuit is not asked again", async () => {
  resetWarm();
  const circuit = createCircuit();
  const id = healthSnapshot(env, circuit).providers[0].id;
  const runChat = async ({ circuit: live }) => markSuccess(live, id, 200);

  await warmIfCold({ env, circuit, runChat });
  let calls = 0;
  const again = await warmIfCold({ env, circuit, runChat: async () => { calls += 1; } });
  assert.equal(again.warmed, false);
  assert.equal(again.reason, "ready");
  assert.equal(calls, 0, "a lane that answered is not asked again by a health check");
});

test("with no key the only lane is the built-in, and it is the one measured", async () => {
  resetWarm();
  const circuit = createCircuit();
  const bare = healthSnapshot({}, circuit);
  assert.equal(bare.providers.length, 1, "a keyless deployment is one built-in lane, not zero");
  const runChat = async ({ circuit: live }) => markSuccess(live, bare.providers[0].id, 5);
  const result = await warmIfCold({ env: {}, circuit, runChat });
  assert.equal(result.warmed, true);
  assert.equal(healthSnapshot({}, circuit).ready.length, 1);
});

