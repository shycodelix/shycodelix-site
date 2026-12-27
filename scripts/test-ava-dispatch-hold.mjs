import test from "node:test";
import assert from "node:assert/strict";

test("R-423 hosted work is not dispatched across cold instances without durable worker contract", async (t) => {
  const env = { TELEGRAM_BOT_TOKEN: "123:r423", TELEGRAM_WEBHOOK_SECRET: "r423-secret", TELEGRAM_ALLOWED_CHAT_IDS: "424242,515151", GH_DISPATCH_TOKEN: "mock-only" };
  const saved = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  });
  Object.assign(process.env, env);
  const a = await import("../app/api/telegram/webhook/route.server.js?r423cold=a");
  const b = await import("../app/api/telegram/webhook/route.server.js?r423cold=b");
  const origin = "https://r423.test";
  const sends = [], dispatches = [], jobReads = [], modelCalls = [];
  const json = value => new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } });
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url);
    if (href.startsWith("https://raw.githubusercontent.com/")) return json({ schema: 1, engine: { head: "abcdef0" }, generated: "2026-12-23T18:00:00Z" });
    if (href.startsWith("https://api.telegram.org/")) {
      if (href.endsWith("/sendMessage")) sends.push(JSON.parse(init.body).text);
      return json({ ok: true, result: {} });
    }
    if (href.endsWith("/dispatches")) { dispatches.push(JSON.parse(init.body).client_payload); return new Response(null, { status: 204 }); }
    if (href.includes("/actions/runs?event=repository_dispatch")) {
      const id = dispatches.at(-1)?.receipt_id || "missing";
      return json({ workflow_runs: [{ id: 1, name: "buffy " + id, status: "completed", conclusion: "success", html_url: "https://github.com/example/actions/runs/1" }] });
    }
    if (href.includes("/actions/runs/") && href.endsWith("/jobs")) { jobReads.push(href); return json({ total_count: 1, jobs: [{name:"check",status:"completed",conclusion:"success"}] }); }
    if (href.includes("/actions/runs?per_page=5&status=failure")) return json({ workflow_runs: [] });
    if (href === origin + "/api/chat") { modelCalls.push(JSON.parse(init.body)); return json({ reply: "A plan was proposed", hops: 1, bot: "ava", paidMode: { on: false, reason: "ava-free-only" }, mode: "auto-rotate", route: { id: "openrouter", label: "OpenRouter", model: "recursive/flint-v1.1:free" } }); }
    throw new Error("Unexpected mock request: " + href);
  };
  const post = async (module, text, update_id, chat = 424242, from = chat) => {
    const response = await module.POST(new Request(origin + "/api/telegram/webhook", {
      method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": env.TELEGRAM_WEBHOOK_SECRET },
      body: JSON.stringify({ update_id, message: { chat: { id: chat }, from: { id: from, username: "andy" }, text } }),
    }));
    assert.equal(response.status, 204);
    return sends.at(-1);
  };
  const one = await post(a, "/improve avante Fix a synthetic test", 423001);
  const two = await post(b, "/improve avante Fix a synthetic test", 423001);
  assert.equal(dispatches.length, 0, "no write dispatch from either independent host, even with token");
  assert.equal(jobReads.length, 0);
  assert.equal(modelCalls.length, 0, "deterministic read-only scan has no model call");
  for (const reply of [one, two]) {
    assert.match(reply, /No (?:Buffy session was )?dispatch/i);
    assert.match(reply, /read.only plan/i);
    assert.doesNotMatch(reply, /rcpt-|status: (?:queued|accepted|done)|runs\/1/);
    assert.match(reply, /durable.*worker/i);
  }
  const all = await post(a, "/improve all Fix a synthetic test", 423002);
  assert.match(all, /No (?:Buffy session was )?dispatch/i);
  assert.equal(dispatches.length, 0);
  const plan = await post(b, "/improve avante show the proposed plan first, don't execute yet", 423003);
  assert.match(plan, /no dispatch/i);
  assert.equal(dispatches.length, 0);
  for (const chat of [424242, 515151]) {
    const receipt = await post(a, "/receipt rcpt-0123456789abcdef", 423004+chat, chat);
    assert.match(receipt, /unavailable/i);
    assert.doesNotMatch(receipt, /status: (?:queued|accepted|done)|runs\/1/);
  }
  assert.equal(jobReads.length, 0);
});
