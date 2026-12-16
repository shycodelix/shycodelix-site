/* ---------------------------------------------------------------------------
   The balance gate: may the engine spend money, and does it say so honestly?

   Andy's rule in five clauses, one test each. The cost of a wrong answer is his
   card, so the defaults are all "no".
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";

import {
  BALANCE_ENDPOINT,
  BALANCE_TTL_MS,
  MIN_CREDIT_RESERVE_USD,
  moneyLabel,
  noteBudgetRefusal,
  paidBlocked,
  paidMode,
  readBalance,
  resetBalanceCache,
} from "../lib/llm/balance.js";
import { buildPool, createCircuit, healthSnapshot, markFailure, runChat } from "../lib/llm/router.js";

const keyResponse = (data, status = 200) =>
  new Response(JSON.stringify({ data }), { status, headers: { "content-type": "application/json" } });

const funded = (limitRemaining, extra = {}) => ({
  limit: 10,
  limit_remaining: limitRemaining,
  limit_reset: "monthly",
  effective_budget: limitRemaining,
  usage_monthly: 0.5,
  ...extra,
});

test("the probe reads the key's money and asks the documented endpoint", async () => {
  resetBalanceCache();
  const seen = [];
  const fetchImpl = async (url) => {
    seen.push(url);
    return keyResponse(funded(1.75));
  };
  const balance = await readBalance({ OPENROUTER_API_KEY: "k" }, fetchImpl, 1_000);
  assert.deepEqual(seen, [BALANCE_ENDPOINT]);
  assert.equal(BALANCE_ENDPOINT, "https://openrouter.ai/api/v1/key");
  assert.equal(balance.ok, true);
  assert.equal(balance.limitRemaining, 1.75);
  assert.equal(balance.limit, 10);
  assert.equal(balance.resetAt, "monthly");
  assert.equal(balance.effectiveBudget, 1.75);
  assert.equal(balance.usageMonthly, 0.5);
});

test("one read is good for a minute, and no longer", async () => {
  resetBalanceCache();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return keyResponse(funded(1));
  };
  await readBalance({ OPENROUTER_API_KEY: "k" }, fetchImpl, 10_000);
  await readBalance({ OPENROUTER_API_KEY: "k" }, fetchImpl, 10_000 + BALANCE_TTL_MS - 1);
  assert.equal(calls, 1, "a second chat within the minute must not ask again");
  await readBalance({ OPENROUTER_API_KEY: "k" }, fetchImpl, 10_000 + BALANCE_TTL_MS + 1);
  assert.equal(calls, 2, "after the minute it asks again");
});

test("paid mode needs the flag, and only the flag, to be true", async () => {
  resetBalanceCache();
  const balance = await readBalance({ OPENROUTER_API_KEY: "k" }, async () => keyResponse(funded(5)), 1);
  assert.equal(paidMode({}, balance).on, false);
  assert.equal(paidMode({ AVANTE_PAID_LANES_ENABLED: "false" }, balance).reason, "flag-off");
  assert.equal(paidMode({ AVANTE_PAID_LANES_ENABLED: "yes" }, balance).reason, "flag-off");
  const on = paidMode({ AVANTE_PAID_LANES_ENABLED: "true" }, balance);
  assert.equal(on.on, true);
  assert.equal(on.reason, "funded");
});

test("a null limit is not money: it is unknown, and unknown does not spend", async () => {
  resetBalanceCache();
  const balance = await readBalance(
    { OPENROUTER_API_KEY: "k" },
    async () => keyResponse({ limit: null, limit_remaining: null, usage_monthly: 0.03 }),
    1,
  );
  assert.equal(balance.ok, true);
  assert.equal(balance.limitRemaining, null);
  const gate = paidMode({ AVANTE_PAID_LANES_ENABLED: "true" }, balance);
  assert.equal(gate.on, false);
  assert.equal(gate.reason, "no-limit");
  assert.equal(moneyLabel(balance), "Free $0 tier");
});

test("the reserve is a floor, and it can be moved", () => {
  const balance = { ok: true, limitRemaining: 0.2 };
  assert.equal(paidMode({ AVANTE_PAID_LANES_ENABLED: "true" }, balance).reason, "below-reserve");
  assert.equal(paidMode({ AVANTE_PAID_LANES_ENABLED: "true", AVANTE_MIN_CREDIT_RESERVE_USD: "0.1" }, balance).on, true);
  assert.equal(MIN_CREDIT_RESERVE_USD, 0.25);
  assert.equal(paidMode({ AVANTE_PAID_LANES_ENABLED: "true" }, { ok: true, limitRemaining: 1 }).reserve, 0.25);
});

test("an unreadable balance is never a funded one", async () => {
  resetBalanceCache();
  const unreachable = await readBalance({ OPENROUTER_API_KEY: "k" }, async () => { throw new Error("no network"); }, 1);
  assert.equal(unreachable.ok, false);
  assert.equal(paidMode({ AVANTE_PAID_LANES_ENABLED: "true" }, unreachable).reason, "unreachable");
  assert.equal(moneyLabel(unreachable), "Free $0 tier");
  const noKey = await readBalance({}, async () => keyResponse(funded(9)), 1);
  assert.equal(noKey.reason, "no-key");
});

test("the money line is a real balance or the honest free tier", () => {
  assert.equal(moneyLabel({ ok: true, limitRemaining: 2.5 }), "$2.50 left");
  assert.equal(moneyLabel({ ok: true, limitRemaining: 0 }), "$0.00 left");
  assert.equal(moneyLabel(null), "Free $0 tier");
});

test("a 402 drops every paid lane at once, with the reason kept", async () => {
  const env = { OPENROUTER_API_KEY: "k" };
  const circuit = createCircuit();
  const called = [];
  const fetchImpl = async (url, init) => {
    if (url === BALANCE_ENDPOINT) return keyResponse(funded(5));
    const model = JSON.parse(init.body).model;
    called.push(model);
    if (model === "z-ai/glm-5.3-flash") {
      return new Response(JSON.stringify({ error: { code: 402, message: "openrouter_credits" } }), { status: 402 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: "free answer." } }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  // Pinned to a paid lane: the provider says there is no money.
  await runChat({ env, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, paidOn: true, pinned: "openrouter:z-ai/glm-5.3-flash", fallback: () => "facts" });
  const blocked = paidBlocked(circuit);
  assert.equal(blocked.reason, "credits");
  assert.equal(blocked.status, 402);
  assert.equal(blocked.lane, "openrouter:z-ai/glm-5.3-flash");

  // With the refusal recorded, the caller passes paidOn: false, and no paid lane
  // is in the pool it races.
  called.length = 0;
  const out = await runChat({ env, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, paidOn: false, fallback: () => "facts" });
  assert.ok(!called.some((model) => model.endsWith("-flash") || model.includes("flash-1017")), `a paid lane was asked: ${called.join(", ")}`);
  assert.equal(out.fallback, false);
});

test("health hides the paid lanes in Free Mode and names the money", async () => {
  resetBalanceCache();
  const env = { OPENROUTER_API_KEY: "k" };
  const circuit = createCircuit();
  const free = healthSnapshot(env, circuit, Date.now(), null);
  assert.equal(free.money, "Free $0 tier");
  assert.equal(free.paidMode.on, false);
  assert.ok(free.providers.every((provider) => !provider.paid), "a paid lane is listed in Free Mode");

  const balance = await readBalance(env, async () => keyResponse(funded(3)), 1);
  const fundedHealth = healthSnapshot(env, { ...circuit }, Date.now(), balance);
  // The flag is not set in this env, so the lanes stay hidden even with money.
  assert.ok(fundedHealth.providers.every((provider) => !provider.paid));
  const rich = { ...env, AVANTE_PAID_LANES_ENABLED: "true" };
  const paidHealth = healthSnapshot(rich, createCircuit(), Date.now(), balance);
  assert.equal(paidHealth.paidMode.on, true);
  assert.equal(paidHealth.money, "$3.00 left");
  assert.equal(paidHealth.providers.filter((provider) => provider.paid).length, 3);
});

test("paid lanes are last, and a free lane still answers first", () => {
  const env = { OPENROUTER_API_KEY: "k", AVANTE_PAID_LANES_ENABLED: "true" };
  const pool = buildPool(env);
  const firstFree = pool.findIndex((lane) => !lane.paid);
  const firstPaid = pool.findIndex((lane) => lane.paid);
  assert.ok(firstFree >= 0 && firstPaid > firstFree, "a paid lane is ahead of a free one");
  assert.deepEqual(
    pool.filter((lane) => lane.paid).map((lane) => lane.model),
    ["z-ai/glm-5.3-flash", "deepseek/deepseek-v4.1-flash-1017", "minimax/minimax-m3.1-flash"],
    "Andy's value order",
  );
});

test("a failure on a free lane does not touch the paid tier", () => {
  const circuit = createCircuit();
  markFailure(circuit, "openrouter:google/gemma-4-26b-a4b-it:free", Date.now(), { status: 500 });
  assert.equal(paidBlocked(circuit), null);
  assert.equal(noteBudgetRefusal(circuit, { id: "lane" }, 500), null);
  assert.equal(paidBlocked(circuit), null);
});
