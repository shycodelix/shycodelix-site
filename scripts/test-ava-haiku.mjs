/**
 * The paid Haiku lane for allowlisted Telegram chats.
 *
 * What is held here: it is off unless it is switched on with its own key, each
 * chat has a daily allowance, a rejected key pauses the lane, and every failure
 * hands the turn back to the free lanes.
 *
 * The network is a fake, so no key is needed and nothing is billed.
 *
 * Usage:  node --test scripts/test-ava-haiku.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";

import { askHaiku, createHaikuState, HAIKU_MODEL } from "../lib/llm/ava-haiku.js";

const KEY = "paid-key-for-tests";
const ENV = { AVA_HAIKU_ENABLED: "true", AVA_HAIKU_ANTHROPIC_API_KEY: KEY, OPENROUTER_API_KEY: "free-key" };
const NOON = Date.UTC(2026, 11, 25, 12);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const failure = (status, type = "invalid_request_error") =>
  () => json({ type: "error", error: { type, message: "refused by the test" } }, status);
// Haiku thinks first, so a real reply can open with an empty thinking block.
const answer = (text, stop = "end_turn", model = HAIKU_MODEL) => () => json({
  type: "message", role: "assistant", model, stop_reason: stop,
  content: [{ type: "thinking", thinking: "", signature: "s" }, ...(text ? [{ type: "text", text }] : [])],
});

/** Ask against a fake provider; `calls` holds every request that left. */
function desk({ env = ENV, chat = answer("Booked for 3pm."), state = createHaikuState() } = {}) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), headers: new Headers(init.headers), body: JSON.parse(init.body) });
    return chat(init);
  };
  const ask = ({ chatId = 1, now = NOON, content = "Plan my day", timeoutMs = 1000 } = {}) =>
    askHaiku({
      env, chatId, now, timeoutMs, state, fetchImpl,
      messages: [{ role: "system", content: "Workspace facts" }, { role: "user", content }],
    });
  return { ask, calls };
}

test("Haiku answers a chat with its own key", async () => {
  const { ask, calls } = desk();
  const out = await ask();
  assert.equal(out.reply, "Booked for 3pm.");
  assert.equal(out.model, HAIKU_MODEL);
  assert.equal(calls[0].url, "https://api.anthropic.com/v1/messages");
  assert.equal(calls[0].headers.get("authorization"), `Bearer ${KEY}`);
});

test("the request is capped in length and thinking", async () => {
  const { ask, calls } = desk();
  await ask({ content: "x".repeat(50_000) });
  const { body } = calls[0];
  assert.equal(body.model, "claude-haiku-5-5");
  assert.equal(body.max_tokens, 2000);
  assert.deepEqual(body.output_config, { effort: "low" });
  // Haiku 5.5 refuses a non-default temperature.
  assert.equal("temperature" in body, false);
  assert.equal(body.messages.at(-1).content.length, 8000);
  // The Claude API takes instructions beside the conversation, not inside it.
  assert.match(body.system, /You are Ava[\s\S]*Workspace facts/);
  assert.deepEqual(body.messages.map((entry) => entry.role), ["user"]);
});

for (const [name, env] of [
  ["the switch is missing", { AVA_HAIKU_ANTHROPIC_API_KEY: KEY }],
  ["the switch is not exactly true", { ...ENV, AVA_HAIKU_ENABLED: "yes" }],
  ["only other keys are set", { AVA_HAIKU_ENABLED: "true", OPENROUTER_API_KEY: "free-key", ANTHROPIC_API_KEY: "someone-elses" }],
]) {
  test(`nothing is contacted when ${name}`, async () => {
    const { ask, calls } = desk({ env });
    assert.equal(await ask(), null);
    assert.deepEqual(calls, []);
  });
}

test("each chat has its own daily allowance, renewed the next UTC day", async () => {
  const { ask, calls } = desk({ env: { ...ENV, AVA_HAIKU_DAILY_LIMIT: "2" } });
  assert.ok(await ask());
  assert.ok(await ask());
  assert.equal(await ask(), null, "the third message goes back to the free lanes");
  assert.equal(calls.length, 2);
  assert.ok(await ask({ chatId: 2 }), "another chat is not affected");
  assert.ok(await ask({ now: NOON + 24 * 60 * 60_000 }));
});

test("the default allowance is forty messages, and a bad setting does not lift it", async () => {
  for (const limit of [undefined, "lots", "-1"]) {
    const { ask, calls } = desk({ env: { ...ENV, AVA_HAIKU_DAILY_LIMIT: limit } });
    for (let i = 0; i < 41; i += 1) await ask();
    assert.equal(calls.length, 40, String(limit));
  }
});

test("messages sent together cannot slip past the allowance", async () => {
  const { ask, calls } = desk({ env: { ...ENV, AVA_HAIKU_DAILY_LIMIT: "1" } });
  await Promise.all([ask(), ask(), ask()]);
  assert.equal(calls.length, 1);
});

for (const [name, chat] of [
  ["a server error", failure(500, "api_error")],
  ["an empty reply", answer("")],
  ["a different model", answer("hi", "end_turn", "claude-opus-5-6")],
  ["a dropped connection", () => { throw new Error("offline"); }],
]) {
  test(`${name} hands the turn back to the free lanes`, async () => {
    const { ask, calls } = desk({ chat });
    assert.equal(await ask(), null);
    assert.equal(calls.length, 1, "a billed request is never repeated by the SDK");
  });
}

test("a hung provider is abandoned at the timeout", async () => {
  const { ask } = desk({ chat: () => new Promise(() => {}) });
  assert.equal(await ask({ timeoutMs: 30 }), null);
});

test("a spent limit or a refused key pauses Haiku instead of asking again", async () => {
  // A workspace spend limit answers 400; the tier's own cap answers 429.
  for (const status of [400, 401, 402, 403, 429]) {
    const { ask, calls } = desk({ chat: failure(status) });
    assert.equal(await ask(), null);
    assert.equal(await ask({ now: NOON + 60_000 }), null);
    assert.equal(calls.length, 1, String(status));
    await ask({ now: NOON + 11 * 60_000 });
    assert.equal(calls.length, 2, "it is tried again after the pause");
  }
});

test("an outage does not pause Haiku", async () => {
  const { ask, calls } = desk({ chat: failure(529, "overloaded_error") });
  await ask();
  await ask();
  assert.equal(calls.length, 2);
});

test("a safety refusal is final, never retried on a free model", async () => {
  const { ask, calls } = desk({ chat: answer("Partial text", "refusal") });
  assert.match((await ask()).reply, /can.t help with that/i);
  await ask();
  assert.equal(calls.length, 2, "one refused request does not pause the lane");
});

test("a reply that hits the length limit is kept and marked", async () => {
  const out = await desk({ chat: answer("One. Two. Thr", "max_tokens") }).ask();
  assert.equal(out.reply, "One. Two.\n(Cut short: ask me to continue.)");
});

test("ordinary secretary wording survives", async () => {
  const text = "I can draft that.\nLet me know which day suits you.";
  assert.equal((await desk({ chat: answer(text) }).ask()).reply, text);
});
