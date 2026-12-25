/**
 * The paid Haiku lane for allowlisted Telegram chats.
 *
 * What is held here: it is off unless it is switched on with its own key, it
 * never spends without a monthly limit the provider enforces, each chat has a
 * daily allowance, and every failure hands the turn back to the free lanes.
 *
 * The network is a fake, so no key is needed and nothing is billed.
 *
 * Usage:  node --test scripts/test-ava-haiku.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";

import { askHaiku, createHaikuState, HAIKU_MODEL } from "../lib/llm/ava-haiku.js";
import { resetBalanceCache } from "../lib/llm/balance.js";

const KEY = "paid-key-for-tests";
const ENV = { AVA_HAIKU_ENABLED: "true", AVA_HAIKU_OPENROUTER_API_KEY: KEY, OPENROUTER_API_KEY: "free-key" };
const MONTHLY = { limit: 10, limit_remaining: 9, limit_reset: "monthly" };
const NOON = Date.UTC(2026, 11, 25, 12);

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const answer = (content, finish = "stop", model = HAIKU_MODEL) =>
  () => json({ model, choices: [{ finish_reason: finish, message: { content } }] });

/** Ask once against a fake provider; `calls` holds the billed requests only. */
function desk({ env = ENV, key = MONTHLY, chat = answer("Booked for 3pm."), state = createHaikuState() } = {}) {
  const calls = [];
  const all = [];
  const fetchImpl = async (url, init = {}) => {
    all.push(String(url));
    if (String(url).endsWith("/api/v1/key")) return json({ data: key });
    calls.push({ auth: init.headers.authorization, body: JSON.parse(init.body) });
    return chat(init);
  };
  const ask = ({ chatId = 1, now = NOON, content = "Plan my day", timeoutMs = 1000 } = {}) => {
    resetBalanceCache();
    return askHaiku({ env, chatId, now, timeoutMs, state, fetchImpl, messages: [{ role: "user", content }] });
  };
  return { ask, calls, all };
}

test("Haiku answers a chat with its own key", async () => {
  const { ask, calls } = desk();
  const out = await ask();
  assert.equal(out.reply, "Booked for 3pm.");
  assert.equal(out.model, HAIKU_MODEL);
  assert.equal(calls[0].auth, `Bearer ${KEY}`);
});

test("the request is capped in price, length and thinking", async () => {
  const { ask, calls } = desk();
  await ask({ content: "x".repeat(50_000) });
  const { body } = calls[0];
  assert.equal(body.model, "anthropic/claude-haiku-5.5");
  assert.deepEqual(body.provider.max_price, { prompt: 0.1, completion: 0.5 });
  assert.equal(body.max_tokens, 2000);
  assert.deepEqual(body.reasoning, { effort: "low" });
  // Haiku 5.5 refuses a non-default temperature.
  assert.equal("temperature" in body, false);
  assert.equal(body.messages.at(-1).content.length, 8000);
  assert.match(body.messages[0].content, /You are Ava/);
});

for (const [name, env] of [
  ["the switch is missing", { AVA_HAIKU_OPENROUTER_API_KEY: KEY }],
  ["the switch is not exactly true", { ...ENV, AVA_HAIKU_ENABLED: "yes" }],
  ["only the free key is set", { AVA_HAIKU_ENABLED: "true", OPENROUTER_API_KEY: "free-key" }],
]) {
  test(`nothing is contacted when ${name}`, async () => {
    const { ask, all } = desk({ env });
    assert.equal(await ask(), null);
    assert.deepEqual(all, []);
  });
}

for (const [name, key] of [
  ["has no limit", { limit: null, limit_remaining: null, limit_reset: null }],
  ["has a limit that never resets", { ...MONTHLY, limit_reset: null }],
  ["resets daily", { ...MONTHLY, limit_reset: "daily" }],
  ["has nothing left", { ...MONTHLY, limit_remaining: 0 }],
]) {
  test(`nothing is spent when the key ${name}`, async () => {
    const { ask, calls } = desk({ key });
    assert.equal(await ask(), null);
    assert.equal(calls.length, 0);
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
  ["a server error", () => json({}, 500)],
  ["an empty reply", answer("")],
  ["a different model", answer("hi", "stop", "someone/else")],
  ["an error inside a 200", () => json({ error: { code: 502 } })],
  ["a dropped connection", () => { throw new Error("offline"); }],
]) {
  test(`${name} hands the turn back to the free lanes`, async () => {
    assert.equal(await desk({ chat }).ask(), null);
  });
}

test("a hung provider is abandoned at the timeout", async () => {
  const { ask } = desk({ chat: () => new Promise(() => {}) });
  assert.equal(await ask({ timeoutMs: 30 }), null);
});

test("a spent budget pauses Haiku instead of asking again", async () => {
  for (const status of [402, 403]) {
    const { ask, calls } = desk({ chat: () => json({ error: { code: status } }, status) });
    assert.equal(await ask(), null);
    assert.equal(await ask({ now: NOON + 60_000 }), null);
    assert.equal(calls.length, 1, String(status));
    await ask({ now: NOON + 11 * 60_000 });
    assert.equal(calls.length, 2, "it is tried again after the pause");
  }
});

test("a safety refusal is final, never retried on a free model", async () => {
  for (const chat of [
    answer("", "content_filter"),
    () => json({ error: { code: 403, metadata: { reasons: ["violence"] } } }, 403),
    () => json({ error: { code: 403, metadata: { error_type: "refusal" } } }, 403),
    () => json({ error: { code: 403, metadata: { error_type: "content_policy_violation" } } }, 403),
  ]) {
    const { ask, calls } = desk({ chat });
    const out = await ask();
    assert.match(out.reply, /can.t help with that/i);
    await ask();
    assert.equal(calls.length, 2, "one refused request does not pause the lane");
  }
});

test("a reply that hits the length limit is kept and marked", async () => {
  const out = await desk({ chat: answer("One. Two. Thr", "length") }).ask();
  assert.equal(out.reply, "One. Two.\n(Cut short: ask me to continue.)");
});

test("ordinary secretary wording survives", async () => {
  const text = "I can draft that.\nLet me know which day suits you.";
  assert.equal((await desk({ chat: answer(text) }).ask()).reply, text);
});
