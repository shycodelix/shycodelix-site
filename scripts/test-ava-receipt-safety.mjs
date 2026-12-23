import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/telegram/webhook/route.server.js";
import { classifyRequest, selectDispatchRun } from "../lib/llm/work-receipt.js";

const origin = "https://r421.test";
let updateId = 421000;
test("R-421 receipt follow-up is caller-bound and whole-run status cannot be false green", async (t) => {
  const env = { TELEGRAM_BOT_TOKEN: "123:r421", TELEGRAM_WEBHOOK_SECRET: "r421-secret", TELEGRAM_ALLOWED_CHAT_IDS: "424242,515151", GH_DISPATCH_TOKEN: "mock-only" };
  const saved = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  });
  Object.assign(process.env, env);
  const json = (value) => new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } });
  const sends = [], dispatches = [], jobReads = [];
  let runConclusion = "failure";
  let jobConclusion = "failure";
  let jobsVisible = true;
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url);
    if (href.startsWith("https://raw.githubusercontent.com/")) return json({ schema: 1, engine: { head: "abcdef0" }, generated: "2026-12-23T18:00:00Z" });
    if (href.startsWith("https://api.telegram.org/")) {
      if (href.endsWith("/sendMessage")) sends.push(JSON.parse(init.body).text);
      return json({ ok: true, result: {} });
    }
    if (href === origin + "/api/chat") return json({ reply: "noted", hops: 1, bot: "ava", paidMode: { on: false, reason: "ava-free-only" }, mode: "auto-rotate", route: { id: "openrouter", label: "OpenRouter", model: "recursive/flint-v1.1:free" } });
    if (href.endsWith("/dispatches")) { dispatches.push(JSON.parse(init.body).client_payload); return new Response(null, { status: 204 }); }
    if (href.includes("/actions/runs?event=repository_dispatch")) {
      const id = dispatches.at(-1).receipt_id;
      return json({ workflow_runs: [
        { id: 99, name: "buffy " + id + "extra", status: "completed", conclusion: "success", html_url: "https://github.com/example/actions/runs/99" },
        { id: 1, name: "buffy " + id, status: "completed", conclusion: runConclusion, html_url: "https://github.com/example/actions/runs/1" },
      ] });
    }
    if (href.includes("/actions/runs/") && href.endsWith("/jobs")) {
      jobReads.push(href);
      if (!jobsVisible) return json({ total_count: 2, jobs: [] });
      return json({ total_count: 2, jobs: [
        { name: "first check", status: "completed", conclusion: "success" },
        { name: "second check", status: jobConclusion === null ? "in_progress" : "completed", conclusion: jobConclusion },
      ] });
    }
    if (href.includes("/actions/runs?per_page=5&status=failure")) return json({ workflow_runs: [] });
    throw new Error("Unexpected mock request: " + href);
  };
  const post = async (text, chat = 424242, from = chat) => {
    const response = await POST(new Request(origin + "/api/telegram/webhook", {
      method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": env.TELEGRAM_WEBHOOK_SECRET },
      body: JSON.stringify({ update_id: ++updateId, message: { chat: { id: chat }, from: { id: from, username: "andy" }, text } }),
    }));
    assert.equal(response.status, 204);
    return sends.at(-1);
  };
  const goal = "Fix private demo receipt";
  await post("/improve avante " + goal);
  const id = dispatches.at(-1).receipt_id;
  assert.ok(id);
  assert.ok(jobReads.every(href => href.includes("/runs/1/jobs")), "never read a substring-match competing run");
  const failed = await post("/receipt " + id);
  assert.match(failed, /status: failed/);
  assert.doesNotMatch(failed, /status: done/);
  jobsVisible = false;
  assert.match(await post("/receipt " + id), /status: failed/);
  jobsVisible = true;
  const reads = jobReads.length;
  for (const [chat, from] of [[515151, 515151], [424242, 515151]]) {
    const denied = await post("/receipt " + id, chat, from);
    assert.match(denied, /unavailable/i);
    assert.ok(!denied.includes(goal));
    assert.doesNotMatch(denied, /first check|runs\/1/);
  }
  assert.equal(jobReads.length, reads, "unauthorized lookup makes no job reads");
  runConclusion = "success";
  for (const conclusion of [null, "skipped", "failure"]) {
    jobConclusion = conclusion;
    const reply = await post("/receipt " + id);
    assert.doesNotMatch(reply, /status: done/);
  }
  jobConclusion = "success";
  const green = await post("/receipt " + id);
  assert.match(green, /status: accepted/);
  assert.match(green, /work acceptance evidence unavailable/);
  assert.doesNotMatch(green, /status: done/);
  const before = dispatches.length;
  for (const goalText of ["plan only", "show the proposed plan first, don't execute yet", "no execution, just draft it"]) {
    const response = await post("/improve avante Fix demo; " + goalText);
    assert.match(response, /no (?:work |buffy session was )?dispatch|not dispatched/i);
  }
  assert.equal(dispatches.length, before, "explicit plan-only work never dispatches");
});

test("R-421 exact run-name token rejects embedded id and commit-message claims", () => {
  const id = "rcpt-1234567890abcdef";
  const candidates = [{ id: 1, name: id + "extra" }, { id: 2, name: "random", head_commit: { message: id } }, { id: 3, display_title: "buffy " + id }];
  assert.equal(selectDispatchRun(candidates, id)?.id, 3);
  assert.equal(classifyRequest("Fix X, no changes to Y"), "work");
  assert.equal(classifyRequest("Fix X, do not run test Y"), "work");
  assert.equal(classifyRequest("Fix X, do not write to docs/README.md"), "work");
});
