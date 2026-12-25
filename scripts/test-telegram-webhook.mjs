/**
 * The Telegram transport's tests.
 *
 * `app/api/telegram/webhook/route.server.js` is the one file that stands
 * between Telegram and the lanes, and it was the only part of the bridge with
 * no test: the pure half (`packages/avante-engine/src/agent.js`) is covered by
 * `test-agent.mjs`, but the transport's own rules were checked by hand.
 *
 * What is held here, in the order the handler runs them: the token is
 * configured, the secret matches, the chat is on the allowlist, a repeated
 * `update_id` answers nothing, a real prompt is answered by the lane that
 * answered it (and `/model` reports that lane's real model id), two updates
 * inside the coalesce window become one prompt, and a run where every lane
 * fails says so instead of dressing the built-in bio up as a model answer.
 *
 * The network is a fake: `api.telegram.org`, `/api/chat` and `/api/shell` are
 * answered here, so no key and no live bot are needed.
 *
 * Usage:  node --test scripts/test-telegram-webhook.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as flushImmediate } from "node:timers/promises";

import { POST, GET } from "../app/api/telegram/webhook/route.server.js";
import { botSystemPrompt, contextFromStatus, isStateQuestion, TELEGRAM_COALESCE_MS } from "../packages/avante-engine/src/agent.js";
import MODEL_POLICY from "../packages/avante-engine/registry/models.js";
import { classifyRequest, createReceipt, receiptReport, selectDispatchRun } from "../lib/llm/work-receipt.js";

const ORIGIN = "https://site.test";
const SECRET = "s3cret-webhook-value";
const BOT = "123:test-token";
// The owner first, then the chats this file uses. 999999 is deliberately not
// on it: that is the chat the refusal test asks from.
const ALLOWED = "8576940346,424242,515151,616161,717171,818181,919191,929292,939393,949494,959595,969696,979797,989898,999001,999002,999003,999004,999005,999006";

let sends = [];
let chatRequests = [];
let shellRequests = [];
let rawRequests = [];
let nextChat = () => new Response("{}", { status: 500 });
let nextShell = () => new Response("{}", { status: 500 });
let nextLedger = null;
let nextPatch = null;
const TEST_HEAD = "1234567890abcdef".repeat(2) + "12345678";
const TODAY = new Date().toISOString().slice(0, 10);
const DEFAULT_LEDGER = [
  "| ID | item | repo | files | status | proof | needs |",
  "|---|---|---|---|---|---|---|",
  `| R-001 | Baseline roadmap row | shycodelix/avante | scripts/test.mjs | [x] ${"a".repeat(40)} ${TODAY}T00:30Z buffy | ok | — |`,
  "| R-002 | Pending roadmap row | shycodelix/avante | scripts/test.mjs | `[ ]` | — | — |",
].join("\n");

// Legacy rich status shape, kept for compatibility tests.
const STATUS = {
  schema: 1,
  version: "0.1.0",
  engine: { head: "c2564eb", subject: "the master merge" },
  run: { last: "Pass 20 — the master merge, the lane's answer shape" },
  queue: ["- [ ] site: apply the patches"],
  orders: [{ id: "o1", title: "teach the bot the run's facts", state: "open" }],
  sync: { line: "| 2026-12-10 | 96f50bb | site | 96f50bb | ok | Vercel: live |" },
  memory: ["the site deploys on Vercel"],
  tasks: [{ id: "t1", title: "worker coding step", state: "open", next: "land a patch" }],
  jobs: [{ id: "1", cron: "0 8 * * *", prompt: "check the repos", paused: false, lastRun: "" }],
  generated: "2026-12-10T16:34:09.590Z",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function installFetch(status = STATUS, nextTelegram = () => json({ ok: true, result: {} })) {
  sends = [];
  chatRequests = [];
  shellRequests = [];
  rawRequests = [];
  globalThis.fetch = async (url, init = {}) => {
    const href = typeof url === "string" ? url : url?.href || String(url);
    if (href === "https://github.com/shycodelix/avante/commit/master.patch") {
      rawRequests.push(href);
      const text = nextPatch ?? `From ${TEST_HEAD} Mon Sep 17 00:00:00 2001\nSubject: test\n`;
      return new Response(text, { status: 200 });
    }
    if (href.startsWith("https://raw.githubusercontent.com/")) {
      rawRequests.push(href);
      if (href.includes("ROADMAP_LEDGER.md")) {
        return new Response(nextLedger ?? DEFAULT_LEDGER, { status: 200 });
      }
      return json(status);
    }
    if (href.startsWith("https://api.telegram.org/")) {
      const method = href.split("/").pop();
      sends.push({ method, body: init.body ? JSON.parse(init.body) : {} });
      return nextTelegram(method);
    }
    if (href === `${ORIGIN}/api/chat`) {
      chatRequests.push(JSON.parse(init.body));
      return nextChat();
    }
    if (href === `${ORIGIN}/api/shell`) {
      shellRequests.push(JSON.parse(init.body));
      return nextShell();
    }
    throw new Error(`the test made an unexpected request: ${href}`);
  };
}

function setEnv(values) {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

// The handler reads the environment per request, so each test sets the host it
// means to describe. `TELEGRAM_ALLOWED_CHAT_IDS` carries the owner only.
setEnv({
  TELEGRAM_BOT_TOKEN: BOT,
  TELEGRAM_WEBHOOK_SECRET: SECRET,
  TELEGRAM_ALLOWED_CHAT_IDS: ALLOWED,
  GH_DISPATCH_TOKEN: undefined,
});

let updateId = 5000;

function post(text, chatId = 424242, { secret = SECRET, id = null } = {}) {
  return new Request(`${ORIGIN}/api/telegram/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret },
    body: JSON.stringify({
      update_id: id ?? (updateId += 1),
      message: { chat: { id: chatId }, from: { username: "andy", id: chatId }, text },
    }),
  });
}

/** A real hop: one lane answered, and the provider named the model it resolved. */
function laneAnswer(reply = "the engine is up", model = "recursive/flint-v1.1:free") {
  return () =>
    json({
      reply,
      hops: 1,
      bot: "ava", paidMode: { on: false, reason: "ava-free-only" },
      mode: "auto-rotate",
      route: { id: "openrouter", label: "OpenRouter", model, tier: 1 },
    });
}

function sentText() {
  return sends.filter((entry) => entry.method === "sendMessage").map((entry) => entry.body.text);
}

test("a GET names the deployment without naming a secret", async () => {
  installFetch();
  const res = await GET();
  const body = await res.json();
  assert.equal(body.webhook, true);
  assert.ok(body.limit > 0);
  assert.equal(JSON.stringify(body).includes(BOT), false, "the token is not in the answer");
});

test("no bot token is a 503, not a silent drop", async () => {
  installFetch();
  setEnv({ TELEGRAM_BOT_TOKEN: undefined });
  const res = await POST(post("hello"));
  assert.equal(res.status, 503);
  assert.equal(sends.length, 0);
  setEnv({ TELEGRAM_BOT_TOKEN: BOT });
});

test("a wrong secret is a 403 and nothing is sent", async () => {
  installFetch();
  const res = await POST(post("hello", 424242, { secret: "not-the-secret" }));
  assert.equal(res.status, 403);
  assert.equal(sends.length, 0, "a refused request does not type or answer");
});

test("a missing secret header is refused the same way", async () => {
  installFetch();
  const res = await POST(post("hello", 424242, { secret: "" }));
  assert.equal(res.status, 403);
  assert.equal(sends.length, 0);
});

test("a chat that is not on the allowlist gets no answer", async () => {
  installFetch();
  const res = await POST(post("let me in", 999999));
  assert.equal(res.status, 204);
  assert.equal(sends.length, 0, "an unlisted chat is not even typed at");
});

test("an unset allowlist allows nobody", async () => {
  installFetch();
  setEnv({ TELEGRAM_ALLOWED_CHAT_IDS: undefined });
  const res = await POST(post("let me in", 424242));
  assert.equal(res.status, 204);
  assert.equal(sends.length, 0);
  setEnv({ TELEGRAM_ALLOWED_CHAT_IDS: ALLOWED });
});

test("a repeated update_id is answered once", async () => {
  installFetch();
  nextChat = laneAnswer();
  const id = 7001;
  assert.equal((await POST(post("/start", 424242, { id }))).status, 204);
  const before = sentText().length;
  assert.equal(before, 1);
  assert.equal((await POST(post("/start", 424242, { id }))).status, 204);
  assert.equal(sentText().length, before, "Telegram's retry does not send a second line");
});

test("a real prompt is answered by the lane that answered it", async () => {
  installFetch();
  nextChat = laneAnswer("the engine is up", "recursive/flint-v1.1:free");
  const res = await POST(post("is the engine up?", 424242));
  assert.equal(res.status, 204);
  assert.equal(chatRequests.length, 1, "the prompt went to the multi-lane router");
  assert.equal(chatRequests[0].messages[1].content, "is the engine up?", "the question is the user message");
  assert.match(chatRequests[0].messages[0].content, /Workspace snapshot/, "the facts ride as a system message");
  const [text] = sentText();
  assert.match(text, /the engine is up/);
  // Ordinary chat stays natural: no visible model footer. /model stays explicit.
  assert.doesNotMatch(text, /model:/);
  assert.equal(sends.some((entry) => entry.method === "sendChatAction" && entry.body.action === "typing"), true);
});

test("after an answer, /model reports the provider's real model id", async () => {
  installFetch();
  nextChat = laneAnswer("answered", "nvidia/nemotron-3-ultra-550b-a55b:free");
  await POST(post("read the manifest", 515151));
  sends = [];
  await POST(post("/model", 515151));
  const [text] = sentText();
  assert.match(text, /nvidia\/nemotron-3-ultra-550b-a55b:free/);
  assert.match(text, /OpenRouter/, "the lane is named beside the model");
});

test("/model lists every enabled free lane from the engine model policy", async () => {
  installFetch();
  sends = [];
  await POST(post("/model", 515151));
  const [text] = sentText();
  const lanes = MODEL_POLICY.models.filter((lane) => lane.enabled && lane.tier === "free");
  assert.ok(lanes.length >= 3, "the engine policy has enabled free lanes");
  for (const lane of lanes) assert.ok(text.includes(lane.id), `/model is missing the policy lane ${lane.id}`);
  assert.match(text, new RegExp(`engine model policy v${MODEL_POLICY.version}`, "i"));
});

test("two updates inside the coalesce window become one prompt and one answer", async () => {
  installFetch();
  nextChat = laneAnswer("one answer for one paste");
  const [first, second] = await Promise.all([
    POST(post("first half of the paste", 616161)),
    POST(post("second half of the paste", 616161)),
  ]);
  assert.equal(first.status, 204);
  assert.equal(second.status, 204);
  assert.equal(chatRequests.length, 1, "the window produced one question");
  assert.equal(chatRequests[0].messages[1].content, "first half of the paste\nsecond half of the paste");
  assert.equal(sentText().length, 1, "and one answer");
});

test("a slow typing notification cannot split or reorder an incoming Telegram paste", async (t) => {
  const slowTyping = Promise.withResolvers();
  const accepted = json({ ok: true, result: {} });
  let typingCalls = 0;
  installFetch(STATUS, (method) => {
    if (method === "sendChatAction" && ++typingCalls === 1) return slowTyping.promise;
    return accepted;
  });
  nextChat = laneAnswer("one answer for the ordered paste");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const chatId = 999006;
  const first = POST(post("first paste fragment", chatId));
  await flushImmediate();
  t.mock.timers.tick(Math.floor(TELEGRAM_COALESCE_MS / 2));
  const second = POST(post("second paste fragment", chatId));
  await flushImmediate();
  t.mock.timers.tick(TELEGRAM_COALESCE_MS);
  await flushImmediate();
  slowTyping.resolve(accepted);
  await flushImmediate();
  t.mock.timers.tick(TELEGRAM_COALESCE_MS);

  assert.deepEqual((await Promise.all([first, second])).map((res) => res.status), [204, 204]);
  assert.deepEqual(chatRequests.map((request) => request.messages.at(-1).content), [
    "first paste fragment\nsecond paste fragment",
  ]);
  assert.equal(sentText().length, 1);
});

test("a sleeper from an earlier Telegram paste cannot close the next coalesce window", async (t) => {
  installFetch();
  nextChat = laneAnswer("one answer per paste");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const chatId = 999004;
  const gap = Math.floor(TELEGRAM_COALESCE_MS / 2);

  const first = POST(post("first paste part one", chatId));
  await flushImmediate();
  t.mock.timers.tick(gap);
  const firstFollower = POST(post("first paste part two", chatId));
  await flushImmediate();
  t.mock.timers.tick(TELEGRAM_COALESCE_MS - gap);
  assert.equal((await first).status, 204);

  const second = POST(post("second paste part one", chatId));
  await flushImmediate();
  t.mock.timers.tick(gap);
  assert.equal((await firstFollower).status, 204);
  // The original batch's later sleeper has woken, but the new batch still
  // has half its own window left to collect a second update.
  const secondFollower = POST(post("second paste part two", chatId));
  await flushImmediate();
  t.mock.timers.tick(TELEGRAM_COALESCE_MS);
  assert.deepEqual((await Promise.all([second, secondFollower])).map((res) => res.status), [204, 204]);
  assert.deepEqual(chatRequests.map((request) => request.messages.at(-1).content), [
    "first paste part one\nfirst paste part two",
    "second paste part one\nsecond paste part two",
  ]);
  assert.equal(sentText().length, 2);
});

test("when every lane fails the reply is a diagnostic, never the bio", async () => {
  installFetch();
  nextChat = () => json({ reply: "a stock persona line", mode: "local", hops: 0, route: { id: "local", label: "Built-in responder", model: "none", tier: 2 } });
  nextShell = () => json({ reply: "" }, 429);
  await POST(post("explain the pin guard", 717171));
  const [text] = sentText();
  assert.match(text, /No model lane answered/);
  assert.match(text, /free lane/i);
  assert.equal(shellRequests.length, 0);
  assert.match(text, /resend your original message/i);
  assert.doesNotMatch(text, /your prompt was kept/i);
  assert.equal(text.includes("a stock persona line"), false, "the persona fallback is never presented as an answer");
});

test("a failed split paste is not replayed on a shorthand follow-up", async (t) => {
  installFetch();
  nextChat = () => json({ mode: "local", route: { id: "local" } });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const chatId = 999005;
  const first = POST(post("Prepare the amber sample report.", chatId));
  const second = POST(post("Use the cobalt chart.", chatId));
  await flushImmediate();
  t.mock.timers.tick(TELEGRAM_COALESCE_MS);
  assert.deepEqual((await Promise.all([first, second])).map((res) => res.status), [204, 204]);
  assert.equal(chatRequests.length, 1);
  assert.equal(chatRequests[0].messages.at(-1).content, "Prepare the amber sample report.\nUse the cobalt chart.");
  const [failure] = sentText();
  assert.match(failure, /resend your original message/i);
  assert.doesNotMatch(failure, /kept|saved/i);

  nextChat = laneAnswer("Please provide the original task.");
  const followUp = POST(post("Try again.", chatId));
  await flushImmediate();
  t.mock.timers.tick(TELEGRAM_COALESCE_MS);
  assert.equal((await followUp).status, 204);
  assert.equal(chatRequests.length, 2);
  assert.deepEqual(chatRequests[1].messages.filter((message) => message.role !== "system"), [
    { role: "user", content: "Try again." },
  ]);
  assert.equal(sentText().length, 2);
  assert.equal(shellRequests.length, 0);
});

test("an /improve model outage does not invite repeating a worker command", async () => {
  installFetch();
  nextChat = () => json({}, 503);
  assert.equal((await POST(post("/improve sample-target Check the release notes."))).status, 204);
  const [failure] = sentText();
  assert.match(failure, /check the worker status before running \/improve again/i);
  assert.match(failure, /no Buffy session was dispatched/i);
  assert.doesNotMatch(failure, /resend|your prompt was kept/i);
});

test("a rejected first turn never asks the shell or attributes a model", async () => {
  installFetch();
  nextChat = () => json({ error: "busy" }, 429);
  nextShell = () => json({ reply: "answered by the shell lane" });
  await POST(post("explain the lane order", 818181));
  const [text] = sentText();
  assert.equal(shellRequests.length, 0);
  assert.match(text, /free lane/i);
  assert.match(text, /rate limit/i);
  assert.doesNotMatch(text, /shell lane|model:|API_KEY/);
});

test("a question about the work is answered from the status file, not a lane", async () => {
  installFetch();
  nextChat = () => json({ reply: "a lane that should not be asked", hops: 1, route: { id: "openrouter", label: "OpenRouter", model: "x", tier: 1 } });
  await POST(post("are you doing the updates", 919191));
  const [text] = sentText();
  assert.equal(chatRequests.length, 0, "no model was asked about the work");
  assert.match(text, /Engine master: c2564eb/);
  assert.match(text, /Last recorded run: Pass 20/);
  assert.match(text, /Open work orders: 1/);
  assert.equal(/email/i.test(text), false, "the 00:15 answer cannot come back");
  assert.equal(text.includes("a lane that should not be asked"), false);
  assert.equal(text.includes("Facts only"), true, "the answer says it holds facts, not a model's guess");
});

test("is this being worked on now gets the same facts path", async () => {
  installFetch();
  await POST(post("is this being worked on now", 929292));
  const [text] = sentText();
  assert.match(text, /Avante Engine status/);
  assert.match(text, /Last sync: \| 2026-12-10/);
  assert.equal(chatRequests.length, 0);
});

test("/status carries the facts beside the session counters", async () => {
  installFetch();
  await POST(post("/status", 939393));
  const [text] = sentText();
  assert.match(text, /Last recorded run: Pass 20/);
  assert.match(text, /Queue, as last written/);
});

test("the public build status does not imply that private jobs or work queues are empty", async () => {
  const head = "0123456789abcdef".repeat(2) + "01234567";
  installFetch({ version: "0.4.0", engine: { head }, generated: "2026-12-18T03:26:15.958Z" });
  const { POST: freshPost } = await import("../app/api/telegram/webhook/route.server.js?public-status-test");
  for (const command of ["/status", "are you doing the updates"]) {
    assert.equal((await freshPost(post(command, 939393))).status, 204);
    const text = sentText().at(-1);
    assert.ok(text.includes(head));
    assert.match(text, /0\.4\.0/);
    assert.match(text, /not published/i);
    assert.doesNotMatch(text, /none right now|nothing written/i);
  }
  assert.equal((await freshPost(post("/jobs", 939393))).status, 204);
  assert.match(sentText().at(-1), /not published/i);
  assert.equal(chatRequests.length, 0);
});

test("a model answer opens with an ack, holds one bit and ends with the lane", async () => {
  installFetch();
  nextChat = laneAnswer("the bench row is in", "recursive/flint-v1.1:free");
  await POST(post("add the bench row please", 949494));
  const [text] = sentText();
  const lines = text.split("\n");
  assert.equal(lines[0], "the bench row is in", "a task report leads with the outcome, not an ack");
  assert.equal(text.includes("on it"), false, "no ack in front of the task outcome");
  assert.equal(lines[lines.length - 1], "model: recursive/flint-v1.1:free", "the resolved model is written once, last");
  const bits = ["we are so back", "we are so not back", "this is fine", "it's giving 'on it'.", "no thoughts, head empty. what do you need?"];
  const found = bits.filter((bit) => text.includes(bit));
  assert.ok(found.length <= 1, `one bit per reply, found ${found.join(" | ")}`);
});

test("a total failure gets one short bit and then the plain facts", async () => {
  installFetch();
  nextChat = () => json({ error: "busy" }, 429);
  nextShell = () => json({ reply: "" }, 503);
  await POST(post("summarise the queue", 959595));
  const [text] = sentText();
  assert.match(text, /No model lane answered/);
  assert.match(text, /resend your original message/i);
  assert.equal(/we are so not back|this is fine|we are so back/.test(text), false, "no joke at the expense of a serious outage");
  assert.equal(/email/i.test(text), false, "a failure never sends him to email");
});

test("/jobs and /jobs list read an existing allowed schedule without model or worker dispatch", async () => {
  installFetch();
  const { POST: freshPost } = await import("../app/api/telegram/webhook/route.server.js?jobs-read-test");
  for (const command of ["/jobs", "/jobs list"]) {
    assert.equal((await freshPost(post(command, 969696))).status, 204);
    assert.match(sentText().at(-1), /1 0 8 \* \* \* — check the repos/);
    assert.match(sentText().at(-1), /cached jobs/i);
  }
  assert.equal(chatRequests.length, 0);
  assert.equal(shellRequests.length, 0);
  assert.equal(rawRequests.length, 1, "only the cached status feed was read");
});

test("/jobs list distinguishes absent jobs, an empty feed, and unavailable status", async () => {
  for (const [suffix, status, expected] of [
    ["default", { version: "0.4.0" }, /not published/i],
    ["empty", { version: "0.4.0", jobs: [] }, /no jobs are listed in this status feed/i],
    ["unavailable", null, /could not be reached/i],
  ]) {
    installFetch(status);
    const { POST: freshPost } = await import(`../app/api/telegram/webhook/route.server.js?jobs-${suffix}`);
    assert.equal((await freshPost(post("/jobs list", 969696))).status, 204);
    assert.match(sentText().at(-1), expected);
    assert.doesNotMatch(sentText().at(-1), /add one|no jobs yet/i);
    assert.equal(chatRequests.length, 0);
    assert.equal(shellRequests.length, 0);
  }
});

test("hosted /jobs mutations and malformed commands refuse before any external request except the Telegram reply", async (t) => {
  const sentinel = "synthetic-credential-marker-not-a-secret";
  const commands = [
    `/jobs add 0 8 * * * ${sentinel}`,
    "/jobs pause 1",
    "/jobs resume 1",
    "/jobs rm 1",
    `/jobs unknown ${sentinel}`,
    `/jobs add 0 8 * * * first line\n${sentinel}`,
    `/JOBS ADD 0 8 * * * ${sentinel}`,
    `/jobs add 0 8 * * * check receipt rcpt-0123456789abcdef ${sentinel}`,
    "/jobs@avanteenginebot pause 1",
    "/jobs list unexpected-argument",
  ];
  for (const [index, command] of commands.entries()) {
    await t.test(`refuses mutation form ${index + 1}`, async (st) => {
      installFetch();
      const requests = [];
      const inner = globalThis.fetch;
      globalThis.fetch = async (url, init = {}) => {
        const href = typeof url === "string" ? url : url?.href || String(url);
        requests.push({ href, body: init.body || "" });
        if (href.endsWith("/repos/shycodelix/avante/dispatches")) return new Response(null, { status: 204 });
        return inner(url, init);
      };
      const log = st.mock.method(console, "log");
      const warning = st.mock.method(console, "warn");
      const error = st.mock.method(console, "error");
      setEnv({ GH_DISPATCH_TOKEN: "synthetic-dispatch-token" });
      try {
        const { POST: freshPost } = await import(`../app/api/telegram/webhook/route.server.js?jobs-refuse-${index}`);
        assert.equal((await freshPost(post(command, 989898))).status, 204);
        assert.deepEqual(requests.filter((request) => !request.href.startsWith("https://api.telegram.org/")), []);
        assert.equal(sentText().length, 1);
        assert.match(sentText()[0], /unavailable.*no.*chang/i);
        assert.doesNotMatch(sentText()[0], /worker is applying|GH_DISPATCH_TOKEN/i);
        assert.equal(JSON.stringify(requests).includes(sentinel), false);
        assert.equal(JSON.stringify(sentText()).includes(sentinel), false);
        assert.equal(log.mock.calls.length + warning.mock.calls.length + error.mock.calls.length, 0);
      } finally {
        setEnv({ GH_DISPATCH_TOKEN: undefined });
      }
    });
  }
});

test("unauthorized /jobs mutations stay silent and never contact a worker, model, status feed or Telegram", async () => {
  installFetch();
  const requests = [];
  const inner = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    requests.push(String(url));
    return inner(url, init);
  };
  setEnv({ GH_DISPATCH_TOKEN: "synthetic-dispatch-token" });
  try {
    assert.equal((await POST(post("/jobs pause 1", 999999))).status, 204);
    assert.equal((await POST(post("/jobs add 0 8 * * * synthetic", 969696, { secret: "wrong-secret" }))).status, 403);
    assert.deepEqual(requests, []);
    assert.deepEqual(sentText(), []);
  } finally {
    setEnv({ GH_DISPATCH_TOKEN: undefined });
  }
});

test("a coding request puts the playbook first and keeps the engine facts", async () => {
  installFetch();
  nextChat = laneAnswer("I can outline the smallest patch and test.");
  await POST(post("Fix the Telegram webhook test in Avante", 424242));
  const system = chatRequests[0].messages[0].content;
  assert.match(system, /^Ava coding playbook/);
  assert.match(system, /reproduce/i);
  assert.match(system, /entry point/i);
  assert.match(system, /Do not claim edits, tests, or deploys/i);
  assert.match(system, /Facts:/);
});

test("a Kanda visual build gets the studio loop at the Telegram entry point", async () => {
  installFetch();
  nextChat = laneAnswer("Compare the same camera frame before and after.");
  await POST(post("Improve Kanda's lighting and materials", 424242));
  const system = chatRequests[0].messages[0].content;
  assert.match(system, /^Ava coding playbook/);
  assert.match(system, /reuse the same camera and timestamps/i);
  assert.match(system, /keep the better pass/i);
  assert.match(system, /reviewer reports evidence but never edits/i);
  assert.match(system, /Facts:/);
});

test("studio guidance stays scoped and survives the router cap", async () => {
  const { avaCodingSystem } = await import("../lib/llm/ava-coding.js");
  const { readChatBody } = await import("../lib/llm/router.js");
  const content = avaCodingSystem("Build a realistic 3D scene", "", "Fact: checked. " + "x".repeat(3000));
  const read = readChatBody({ messages: [{ role: "system", content }, { role: "user", content: "build" }] });
  assert.match(read.messages[0].content, /keep the better pass/i);
  assert.match(read.messages[0].content, /Fact: checked/);
  assert.doesNotMatch(avaCodingSystem("Debug the billing API"), /Visual work:/);
  assert.equal(avaCodingSystem("That Kanda lighting looks good", "Normal voice"), "Normal voice");
  assert.equal(avaCodingSystem("How do I open Kanda?", "Normal voice"), "Normal voice");
  assert.equal(avaCodingSystem("Improve the 3D chart in my sponsor deck", "Normal voice"), "Normal voice");
});

test("a normal non-coding chat does not pay for the coding playbook", async () => {
  installFetch();
  nextChat = laneAnswer("Hey.");
  await POST(post("can you fix the sponsor deck", 424242));
  assert.doesNotMatch(chatRequests[0].messages[0].content, /Ava coding playbook/);
});

test("a coding task keeps all playbook instructions inside the router limit even without facts", async () => {
  const { avaCodingSystem } = await import("../lib/llm/ava-coding.js");
  const { readChatBody } = await import("../lib/llm/router.js");
  assert.match(avaCodingSystem("Improve the engine (shycodelix/avante)."), /reproduce/i);
  const content = avaCodingSystem("Diagnose this API error", "Normal voice", "Fact: checked. " + "x".repeat(3000));
  const read = readChatBody({ messages: [{ role: "system", content }, { role: "user", content: "why?" }] });
  assert.match(read.messages[0].content, /Report what changed, the proof and any blocker/);
  assert.match(read.messages[0].content, /Fact: checked/);
});

test("the engine's notes reach the prompt, once each, newest kept", () => {
  // The pure half: the transport caches `status.json` for a minute, so the cap
  // and the order are held here on the functions the route calls, not on a
  // fetch the cache could answer from an earlier test.
  const status = { ...STATUS, memory: Array.from({ length: 70 }, (_, i) => `fact ${i}`) };
  const context = contextFromStatus(status);
  assert.equal(context.memory.length, 60, "the cap holds at 60 notes");
  assert.equal(context.memory[0], "fact 10", "the oldest note kept is the 61st newest");
  assert.equal(context.memory.at(-1), "fact 69", "the newest note is kept");
  const system = botSystemPrompt(context);
  assert.match(system, /What you already know/, "the notes are their own block");
  const written = system.split("\n").map((line) => line.trim()).filter((line) => /^- fact \d+$/.test(line));
  assert.equal(written.length, 60, "each note is written once");
  assert.equal(new Set(written).size, 60, "no note is repeated");
  assert.equal(system.includes("- fact 9\n"), false, "notes past the cap are cut");
  assert.equal(botSystemPrompt(contextFromStatus({ ...STATUS, memory: [] })).includes("What you already know"), false, "no notes, no block");
});

test("earlier turns of the one thread reach the prompt, oldest first", () => {
  const turns = Array.from({ length: 20 }, (_, i) => ({
    who: i % 2 ? "ava" : "andy",
    day: "2026-12-14",
    text: `turn ${i}`,
  }));
  const context = contextFromStatus({ ...STATUS, thread: turns });
  assert.equal(context.thread.length, 12, "the window holds 12 turns");
  assert.equal(context.thread[0].text, "turn 8", "the oldest turn kept is the 12th newest");
  assert.equal(context.thread.at(-1).text, "turn 19", "the newest turn is kept");
  assert.equal(context.thread[0].who, "andy", "who spoke survives");
  const system = botSystemPrompt(context);
  assert.match(system, /What was said before/, "the thread is its own block");
  for (let i = 8; i < 20; i += 1) {
    assert.ok(system.includes(`: turn ${i}\n`), `turn ${i} is written`);
  }
  assert.equal(system.includes("turn 7\n"), false, "turns past the window are cut");
  assert.equal(system.split("turn 19").length - 1, 1, "each turn is written once");
  assert.equal(botSystemPrompt(contextFromStatus({ ...STATUS, thread: [{ who: "andy" }] })).includes("What was said before"), false, "no turns, no block");
  assert.equal(botSystemPrompt(contextFromStatus({ ...STATUS, thread: [] })).includes("What was said before"), false, "an empty thread adds nothing");
});

test("provider credit failures do not tell Telegram users to enter another key", async () => {
  installFetch();
  nextChat = () => json({
    mode: "local", hops: 1, route: { id: "local" },
    attempts: [{ status: 402 }],
  });
  nextShell = () => json({
    reply: "stock facts", source: "facts",
    lane: "keyed lane failed — check OPENAI_API_KEY",
  });
  await POST(post("explain the routing choices", 424242));
  const [text] = sentText();
  assert.match(text, /credit limit/i);
  assert.doesNotMatch(text, /OPENAI_API_KEY|stock facts|set.*key/i);
});

test("Telegram reports provider rate limits without asking the shell", async () => {
  installFetch();
  nextChat = () => json({ mode: "local", route: { id: "local" }, attempts: [{ status: 429 }] });
  nextShell = () => json({ reply: "stock facts", source: "facts", lane: "no lane" });
  await POST(post("explain the free pool", 424242));
  const [text] = sentText();
  assert.match(text, /rate limit/i);
  assert.doesNotMatch(text, /API_KEY|BASE_URL|stock facts/);
});

test("Telegram distinguishes confirmed daily free quota from a transient model limit", async () => {
  installFetch();
  nextChat = () => json({ mode: "local", route: { id: "local" }, attempts: [
    { status: 429 }, { lane: "openrouter:free-quota", status: "daily-free-quota-exhausted" },
  ] });
  await POST(post("explain rain in one sentence", 424242));
  const [text] = sentText();
  assert.match(text, /daily free request limit/i);
  assert.match(text, /00:00 UTC/);
  assert.match(text, /resend your original message after the reset/i);
  assert.doesNotMatch(text, /your prompt was kept|try again shortly|API_KEY|set.*key/i);
});

test("Ava brings a real model exchange into the next Telegram turn only in that chat", async () => {
  installFetch();
  nextChat = laneAnswer("The sample label is indigo.");
  await POST(post("Use indigo as our sample label.", 939393));
  nextChat = laneAnswer("I used it in the heading.");
  await POST(post("Now use it in the heading.", 939393));
  await POST(post("What was the sample label?", 929292));
  const [, followUp, other] = chatRequests;
  assert.equal(followUp.bot, "ava");
  assert.deepEqual(followUp.messages.slice(-3), [
    { role: "user", content: "Use indigo as our sample label." },
    { role: "assistant", content: "The sample label is indigo." },
    { role: "user", content: "Now use it in the heading." },
  ]);
  assert.doesNotMatch(JSON.stringify(other), /indigo/i);
  await POST(post("/reset", 939393));
  await POST(post("What was the sample label?", 939393));
  assert.equal(chatRequests.at(-1).messages.length, 2);
});

test("bare courtesies save a model call but greeting plus task gets a model answer", async () => {
  installFetch();
  nextChat = laneAnswer("Git rebase replays commits on a new base.");
  await POST(post("hey!", 979797));
  assert.equal(chatRequests.length, 0);
  assert.deepEqual(sentText(), ["hey"]);
  sends = [];
  await POST(post("Hey, explain git rebase.", 979797));
  assert.equal(chatRequests.length, 1);
  assert.match(sentText()[0], /replays commits/);
});

test("a failed follow-up never cites yesterday's model or asks a stateless fallback", async () => {
  installFetch();
  nextChat = laneAnswer("First model answer.", "recursive/flint-v1.1:free");
  await POST(post("Give me a sample sentence.", 969696));
  sends = [];
  nextChat = () => json({ mode: "local", route: { id: "local" }, attempts: [{ status: 429 }] });
  nextShell = laneAnswer("a stateless answer should not be used");
  await POST(post("Now shorten it.", 969696));
  assert.equal(shellRequests.length, 0);
  assert.match(sentText()[0], /rate limit/i);
  assert.doesNotMatch(sentText()[0], /model:|stateless answer/);
});

test("Ava's recent context is bounded and does not replay likely credentials", async () => {
  const { modelExchange, modelHistory } = await import("../lib/llm/ava-conversation.js");
  const now = 100_000_000;
  assert.equal(modelExchange("api key: test-secret", "noted", now), null);
  assert.equal(modelExchange("try this", "Bearer abcdefghijklmnop", now), null);
  const rows = Array.from({ length: 8 }, (_, i) => ({ exchange: modelExchange(`prompt ${i}`, `answer ${i}`, now - i) }));
  assert.equal(modelHistory(rows, now).length, 6);
  assert.deepEqual(modelHistory(rows, now + 31 * 60_000), []);
  const long = [{ exchange: modelExchange("x".repeat(800), "y".repeat(800), now) }];
  assert.ok(modelHistory(long, now).every((row) => row.content.length <= 600));
});

test("known skills supply reference hints, not a claim that a check ran", async () => {
  installFetch();
  nextChat = laneAnswer("Here is a plan for checking the build.");
  await POST(post("Help me fix a Rust wasm build.", 989898));
  const system = chatRequests[0].messages[0].content;
  assert.match(system, /Suggested checks: cargo check/);
  assert.match(system, /not executed tools/);
});

test("Ava never promises a paid model pin or counts a non-free response as success", async () => {
  installFetch();
  await POST(post("/model z-ai/glm-5.3-flash", 818181));
  assert.match(sentText()[0], /free lanes only/i);
  assert.doesNotMatch(sentText()[0], /pinned z-ai|paid lanes: on/i);
  nextChat = laneAnswer("unverified", "z-ai/glm-5.3-flash");
  await POST(post("Tell me about sorting.", 818181));
  assert.match(sentText().at(-1), /free lane/i);
  assert.doesNotMatch(sentText().at(-1), /unverified|model:/);
  assert.equal(shellRequests.length, 0);
});

test("Ava's /review delegates one narrow read-only prompt then synthesizes a free reply", async ()=>{
  installFetch();
  let calls=0;
  nextChat=()=>++calls===1 ? laneAnswer("Check for keyboard traps.")() : laneAnswer("Verify Tab and Escape.")();
  const response=await POST(post("/review Check the modal accessibility"));
  assert.equal(response.status,204);
  assert.equal(chatRequests.length,2);
  assert.ok(chatRequests.every((body)=>body.bot==="ava"));
  assert.deepEqual(chatRequests[0].messages.map(m=>m.role),["system","user"],"no chat history or snapshot goes to the reviewer");
  assert.match(chatRequests[0].messages[0].content,/read-only reviewer/i);
  assert.match(chatRequests[1].messages.at(-2).content,/keyboard traps/);
  assert.equal(chatRequests[1].messages.at(-1).content,"Check the modal accessibility");
  assert.ok(sends.some(({method,body})=>method==="sendMessage"&&/Verify Tab and Escape/.test(body.text)));
  assert.equal(shellRequests.length,0);
});

test("Ava skips synthesis when the reviewer confirms the shared daily free quota is exhausted", async () => {
  installFetch();
  nextChat = () => json({ mode: "local", route: { id: "local" }, attempts: [
    { status: 429 }, { lane: "openrouter:free-quota", status: "daily-free-quota-exhausted" },
  ] });
  assert.equal((await POST(post("/review Check the modal's contrast"))).status, 204);
  assert.equal(chatRequests.length, 1);
  assert.equal(chatRequests[0].bot, "ava");
  assert.match(chatRequests[0].messages[0].content, /read-only reviewer/i);
  assert.equal(shellRequests.length, 0);
  const [failure] = sentText();
  assert.match(failure, /daily free request limit.*00:00 UTC/);
  assert.match(failure, /resend your original message after the reset/i);
  assert.doesNotMatch(failure, /single pass|model:/i);
});

for (const status of [429, 503]) {
  test(`Ava still tries one free answer after an unconfirmed review HTTP ${status}`, async () => {
    installFetch();
    let calls = 0;
    nextChat = () => ++calls === 1 ? json({}, status) : laneAnswer("Review contrast and focus.")();
    assert.equal((await POST(post("/review Check the modal's keyboard controls"))).status, 204);
    assert.equal(chatRequests.length, 2);
    assert.ok(chatRequests.every((body) => body.bot === "ava"));
    assert.equal(chatRequests[1].messages.at(-1).content, "Check the modal's keyboard controls");
    assert.equal(shellRequests.length, 0);
    const [reply] = sentText();
    assert.match(reply, /Review contrast and focus/);
    assert.match(reply, /couldn.t get a second look/i);
  });
}


test("Ava refuses secrets or oversized requests before calling either review role",async ()=>{
  for (const text of ["/review api_key=secret-for-test-only", "/review "+"x".repeat(2001)]) {
    installFetch();
    await POST(post(text));
    assert.equal(chatRequests.length,0);
    assert.ok(sends.some(({method,body})=>method==="sendMessage"&&/credential|too long|characters/i.test(body.text)));
  }
});

test("a short Telegram flood wait retries only the rejected chunk without repeating inference", async () => {
  let messages = 0;
  installFetch(STATUS, (method) => {
    if (method === "sendMessage" && ++messages === 2) {
      return json({ ok: false, error_code: 429, parameters: { retry_after: 1 } }, 429);
    }
    return json({ ok: true, result: {} });
  });
  const longReply = "First part of the answer. ".repeat(145) + "\n\n" + "Second part. ".repeat(145);
  nextChat = laneAnswer(longReply);
  const id = 810010;
  assert.equal((await POST(post("Explain how to organize a release checklist", 999001, { id }))).status, 204);
  assert.equal(chatRequests.length, 1);
  const sent = sentText();
  assert.equal(sent.length, 3);
  assert.notEqual(sent[0], sent[1]);
  assert.equal(sent[1], sent[2]);
  assert.equal((await POST(post("Explain how to organize a release checklist", 999001, { id }))).status, 204);
  assert.deepEqual(sentText(), sent);
  assert.equal(chatRequests.length, 1);
});

test("Telegram rejects a long flood wait without replaying the reply", async () => {
  installFetch(STATUS, (method) => method === "sendMessage"
    ? json({ ok: false, error_code: 429, description: "synthetic private data", parameters: { retry_after: 60 } }, 429)
    : json({ ok: true }));
  const warnings = [];
  const warn = console.warn;
  console.warn = (...args) => warnings.push(args);
  try {
    assert.equal((await POST(post("/start", 999002))).status, 204);
  } finally {
    console.warn = warn;
  }
  assert.equal(sentText().length, 1);
  assert.deepEqual(warnings, [["ava.telegram.delivery", { reason: "rate_limited", partial: false }]]);
});

test("an ambiguous Telegram send error is recorded and never resent", async () => {
  installFetch(STATUS, (method) => {
    if (method === "sendMessage") throw new Error("synthetic private data");
    return json({ ok: true });
  });
  const warnings = [];
  const warn = console.warn;
  console.warn = (...args) => warnings.push(args);
  try {
    assert.equal((await POST(post("/start", 999003))).status, 204);
  } finally {
    console.warn = warn;
  }
  assert.equal(sentText().length, 1);
  assert.deepEqual(warnings, [["ava.telegram.delivery", { reason: "unknown_delivery", partial: false }]]);
});

test("Telegram turns Ava preflight failures into specific redacted next steps", async () => {
  const cases = [
    ["missing-config", /OpenRouter access key is missing/i, /Set OPENROUTER_API_KEY/, /No provider request was sent/],
    ["catalog-timeout", /public free-model catalog/i, /deadline/i, /No provider request was sent/],
    ["catalog-unavailable", /catalog is unavailable/i, /OpenRouter status/i, /No provider request was sent/],
    ["catalog-malformed", /unexpected response/i, /Check the catalog format/i, /No provider request was sent/],
    ["catalog-empty", /verified free-model catalog.*no eligible zero-price text lane/i, /Retry later/i, /No provider request was sent/],
    ["all-cooling", /Every verified free lane is cooling/i, /cooldown/i, /No provider request was sent/],
  ];
  for (const [failure, diagnostic, next, noPost] of cases) {
    installFetch();
    nextChat = () => json({
      reply: "No model answered. No verified free lane is available right now. Please try again later. sk-or-secret-sentinel",
      bot: "ava", mode: "local", hops: 0, fallback: true,
      route: { id: null, model: null }, attempts: [],
      paidMode: { on: false, reason: "ava-free-only" },
      failure, secret: "sk-or-secret-sentinel",
    });
    await POST(post(`explain ${failure}`, 424242));
    const [text] = sentText();
    assert.match(text, diagnostic, failure);
    assert.match(text, next, failure);
    assert.match(text, noPost, failure);
    assert.doesNotMatch(text, /sk-or-secret-sentinel/, failure);
    assert.equal(shellRequests.length, 0, failure);
    assert.equal(chatRequests.length, 1, failure);
  }
});

test("Telegram keeps generic provider rate limits distinct from confirmed daily quota codes", async () => {
  installFetch();
  nextChat = () => json({
    reply: "No free lane answered. Requests were temporarily rate-limited. Please try again later.",
    bot: "ava", mode: "local", hops: 0, fallback: true,
    route: { id: null, model: null }, attempts: [{ status: 429 }],
    paidMode: { on: false, reason: "ava-free-only" },
    failure: "rate-limited",
  });
  await POST(post("explain the free pool briefly", 424242));
  const [text] = sentText();
  assert.match(text, /rate limit/i);
  assert.doesNotMatch(text, /daily free request limit|00:00 UTC/i);
  assert.equal(shellRequests.length, 0);
});


test("roadmap and done-row questions are facts-only while task commands stay tasks", () => {
  for (const q of ["What did Buffy ship today?", "Which roadmap items did Hosh complete?", "Show the roadmap"]) {
    assert.equal(isStateQuestion(q), true, q);
  }
  for (const q of ["Update the Ava task parser", "How do I update Node.js?", "Fix the progress indicator"]) {
    assert.equal(isStateQuestion(q), false, q);
  }
});

test("roadmap answers read the current pinned ledger and label the build snapshot separately", async () => {
  const head = TEST_HEAD;
  nextPatch = `From ${head} Mon Sep 17 00:00:00 2001\nSubject: current master\n`;
  nextLedger = [
    "| ID | item | repo | files | status | proof | needs |",
    "|---|---|---|---|---|---|---|",
    `| R-405 | Reconcile stale Engine PR guard | shycodelix/avante | scripts/test.mjs | [x] ${"b".repeat(40)} ${TODAY}T09:00Z buffy | PRIVATE_PROOF_SENTINEL | private queue note |`,
    `| R-406 | Verify local task receipts | shycodelix/avante | scripts/test.mjs | [x] ${"c".repeat(40)} 2026-12-22T10:00Z hosanna | ok | — |`,
    "| R-407 | Pending roadmap row | shycodelix/avante | scripts/test.mjs | `[ ]` | — | — |",
    "| R-408 | Claimed roadmap row | shycodelix/avante | scripts/test.mjs | [~] hosanna r408 2026-12-23T15:00Z | — | — |",
  ].join("\n");
  installFetch({ version: "0.4.0", engine: { head: "f".repeat(40) }, generated: "2026-12-18T03:26:15.958Z" });
  const { POST: freshPost } = await import("../app/api/telegram/webhook/route.server.js?roadmap-pin-test");
  await freshPost(post("What did Buffy ship today?", 424242));
  const [text] = sentText();
  assert.match(text, /R-405/);
  assert.match(text, new RegExp(head));
  assert.match(text, new RegExp(`observed ${TODAY}`));
  assert.match(text, /snapshot/i);
  assert.match(text, /2026-12-18T03:26:15\.958Z/);
  assert.match(text, /stale/i);
  assert.doesNotMatch(text, /PRIVATE_PROOF_SENTINEL|private queue note/);
  assert.equal(chatRequests.length, 0, "facts only, no model call");
  assert.equal(rawRequests.some((href) => href.endsWith(`/${head}/ROADMAP_LEDGER.md`)), true, "ledger pinned at exact source revision");

  installFetch({ version: "0.4.0", engine: { head: "f".repeat(40) }, generated: "2026-12-23T15:50:00.000Z" });
  nextLedger = [
    "| ID | item | repo | files | status | proof | needs |",
    "|---|---|---|---|---|---|---|",
    `| R-405 | Reconcile stale Engine PR guard | shycodelix/avante | scripts/test.mjs | [x] ${"b".repeat(40)} ${TODAY}T09:00Z buffy | ok | — |`,
    `| R-406 | Verify local task receipts | shycodelix/avante | scripts/test.mjs | [x] ${"c".repeat(40)} 2026-12-22T10:00Z hosanna | ok | — |`,
    "| R-407 | Pending roadmap row | shycodelix/avante | scripts/test.mjs | `[ ]` | — | — |",
    "| R-408 | Claimed roadmap row | shycodelix/avante | scripts/test.mjs | [~] hosanna r408 2026-12-23T15:00Z | — | — |",
  ].join("\n");
  await freshPost(post("Which roadmap items did Hosh complete?", 424242));
  assert.match(sentText().at(-1), /R-406/);
  await freshPost(post("Show the roadmap", 424242));
  const shown = sentText().at(-1);
  for (const id of ["R-405", "R-406", "R-407", "R-408"]) assert.match(shown, new RegExp(id));
  assert.match(shown, /2 done/i);
  assert.match(shown, /1 pending/i);
  assert.match(shown, /1 claimed/i);
  assert.equal(chatRequests.length, 0);
});

test("bad pins and malformed ledgers fail closed for roadmap questions", async () => {
  for (const [patch, ledger] of [
    ["not a git patch", "| R-1 | x | x | x | `[ ]` | — | — |"],
    [`From ${TEST_HEAD} Mon Sep 17 00:00:00 2001\n`, "<html>not the ledger</html>"],
    ["From " + "z".repeat(40) + " Mon Sep 17 00:00:00 2001\n", "| R-1 | x | x | x | `[ ]` | — | — |"],
  ]) {
    installFetch();
    nextPatch = patch; nextLedger = ledger;
    await POST(post("Show the roadmap", 424242));
    const text = sentText().at(-1);
    assert.match(text, /cannot read (?:the )?current roadmap|roadmap state is unavailable/i);
    assert.doesNotMatch(text, /R-001/);
    assert.equal(chatRequests.length, 0);
  }
});

test("task commands are not consumed by the facts-only path", async () => {
  for (const task of ["Update the Ava task parser", "How do I update Node.js?", "Fix the progress indicator"]) {
    installFetch();
    nextChat = laneAnswer("real answer");
    await POST(post(task, 424242));
    assert.equal(chatRequests.length, 1, task);
    assert.equal(rawRequests.some((href) => href.includes("ROADMAP_LEDGER.md")), false, `${task} must not fetch the ledger`);
  }
});

test("an unauthorized chat gets no roadmap fetch or reply", async () => {
  installFetch();
  await POST(post("Show the roadmap", 999999));
  assert.equal(sends.length, 0);
  assert.equal(chatRequests.length, 0);
  assert.equal(rawRequests.length, 0);
});


test("R-387: mock free provider gets Ava's original tone contract and task report order without paid fallback", async () => {
  installFetch();
  const before = chatRequests.length;
  nextChat = laneAnswer("Fixed the parser. commit d401882c4\nnext: [ ] verify on CI", "recursive/flint-v1.1:free");
  await POST(post("fix the parser in lib/llm/router.js", 717171));
  assert.equal(chatRequests.length - before, 1, "one bounded free model call");
  const system = chatRequests.at(-1).messages[0].content;
  assert.equal((system.match(/irreverent/gi) || []).length, 1, "Ava tone appears once per route");
  assert.match(system, /fourth-wall|warm sarcasm/i);
  assert.match(system, /no copied character|Deadpool/i);
  assert.match(system, /Never repeat or concatenate the user's message/);
  const text = sentText().at(-1);
  assert.match(text, /^Fixed the parser\./, "outcome leads the report");
  assert.match(text, /commit d401882c4/);
  assert.match(text, /next: \[ \]/);
  assert.match(text, /model: recursive\/flint-v1\.1:free/);
  assert.doesNotMatch(text, /^on it/m);
  assert.doesNotMatch(text, /we are so back/);
  assert.equal(chatRequests.at(-1).messages[1].content, "fix the parser in lib/llm/router.js");
  assert.equal(shellRequests.length, 0);
});


test("R-390: /improve dispatch carries a correlated receipt and never links a competing run", async () => {
  setEnv({ GH_DISPATCH_TOKEN: "test-dispatch-token" });
  installFetch();
  const inner = globalThis.fetch;
  let dispatched = null;
  const jobReads = [];
  globalThis.fetch = async (url, init = {}) => {
    const href = typeof url === "string" ? url : url?.href || String(url);
    if (href.endsWith("/repos/shycodelix/avante/dispatches")) {
      dispatched = JSON.parse(init.body);
      return new Response(null, { status: 204 });
    }
    if (href.includes("/actions/runs/1/jobs")) {
      jobReads.push(href);
      return json({ jobs: [{ name: "Verify (and, with a patch, land) the tree", status: "in_progress", conclusion: null }] });
    }
    if (href.includes("/actions/runs?event=repository_dispatch")) {
      const rid = dispatched?.client_payload?.receipt_id || "missing";
      return json({
        workflow_runs: [
          { id: 999, name: "buffy unrelated", display_title: "buffy unrelated", status: "in_progress", conclusion: null, html_url: "https://github.com/shycodelix/avante/actions/runs/999", created_at: "2026-12-23T20:10:00Z" },
          { id: 1, name: `buffy ${rid}`, display_title: `buffy ${rid}`, status: "in_progress", conclusion: null, html_url: "https://github.com/shycodelix/avante/actions/runs/1", created_at: "2026-12-23T20:09:00Z" },
        ],
      });
    }
    if (href.includes("/actions/runs?per_page=5&status=failure")) return json({ workflow_runs: [] });
    return inner(url, init);
  };
  nextChat = laneAnswer("noted");
  await POST(post("/improve avante Check the release notes.", 999001));
  assert.ok(dispatched, "the positive dispatch happened once");
  const payload = dispatched.client_payload;
  assert.match(payload.receipt_id, /^rcpt-[0-9a-f]{16}$/);
  assert.equal(payload.goal, "Check the release notes.", "payload goal retains the actual user instruction");
  assert.equal(payload.intent_brief.goal, "Check the release notes.");
  assert.ok(["queued", "accepted"].includes(payload.receipt_status), "status starts queued/accepted, not done");
  assert.notEqual(payload.receipt_status, "done");
  assert.equal(payload.instruction.includes("Check the release notes."), true);
  const text = sentText().at(-1);
  assert.match(text, new RegExp(payload.receipt_id));
  assert.match(text, /https:\/\/github\.com\/shycodelix\/avante\/actions\/runs\/1\b/);
  assert.doesNotMatch(text, /runs\/999/, "the newer competing run is never linked");
  assert.deepEqual(jobReads.length, 1, "jobs are read only for the matching run");

  sends = [];
  await POST(post(`/receipt ${payload.receipt_id}`, 999001));
  const follow = sentText().at(-1);
  assert.match(follow, new RegExp(`receipt: ${payload.receipt_id}`));
  assert.match(follow, /status: accepted|status: queued/);
  assert.match(follow, /Verify \(and, with a patch, land\) the tree/);
  assert.match(follow, /runs\/1\b/);
  assert.doesNotMatch(follow, /runs\/999/);

  sends = [];
  await POST(post("/receipt rcpt-0000000000000000", 999001));
  assert.match(sentText().at(-1), /unavailable/i);
  setEnv({ GH_DISPATCH_TOKEN: undefined });
});

test("R-390: a denied /improve dispatch is refused with its receipt, no link and no second execution", async () => {
  setEnv({ GH_DISPATCH_TOKEN: "test-dispatch-token" });
  installFetch();
  const inner = globalThis.fetch;
  let dispatches = 0;
  globalThis.fetch = async (url, init = {}) => {
    const href = typeof url === "string" ? url : url?.href || String(url);
    if (href.endsWith("/repos/shycodelix/avante/dispatches")) {
      dispatches += 1;
      return new Response("denied", { status: 403 });
    }
    if (href.includes("/actions/runs")) return json({ workflow_runs: [] });
    return inner(url, init);
  };
  nextChat = laneAnswer("noted");
  const update = 883001;
  await POST(post("/improve avante Check the release notes.", 999001, { id: update }));
  const text = sentText().at(-1);
  assert.match(text, /No Buffy session was dispatched: GitHub refused the dispatch \(HTTP 403\)/);
  assert.match(text, /rcpt-[0-9a-f]{16}/);
  assert.doesNotMatch(text, /https?:\/\//, "no link on a refusal");
  await POST(post("/improve avante Check the release notes.", 999001, { id: update }));
  assert.equal(dispatches, 1, "Telegram's retry does not dispatch a second session");
  setEnv({ GH_DISPATCH_TOKEN: undefined });
});

test("R-390: a timed-out /improve dispatch is honestly unknown and not retried into a duplicate", async () => {
  setEnv({ GH_DISPATCH_TOKEN: "test-dispatch-token" });
  installFetch();
  const inner = globalThis.fetch;
  let dispatches = 0;
  globalThis.fetch = async (url, init = {}) => {
    const href = typeof url === "string" ? url : url?.href || String(url);
    if (href.endsWith("/repos/shycodelix/avante/dispatches")) {
      dispatches += 1;
      const error = new Error("timed out");
      error.name = "TimeoutError";
      throw error;
    }
    if (href.includes("/actions/runs")) return json({ workflow_runs: [] });
    return inner(url, init);
  };
  nextChat = laneAnswer("noted");
  const update = 883002;
  await POST(post("/improve avante Check the release notes.", 999001, { id: update }));
  const text = sentText().at(-1);
  assert.match(text, /outcome unknown|timed out/i);
  assert.match(text, /rcpt-[0-9a-f]{16}/);
  assert.doesNotMatch(text, /https?:\/\//, "no link when the outcome is unknown");
  await POST(post("/improve avante Check the release notes.", 999001, { id: update }));
  assert.equal(dispatches, 1, "a retry reuses the receipt and does not dispatch again");
  setEnv({ GH_DISPATCH_TOKEN: undefined });
});

test("R-390: receipt helpers keep playback non-executing and select only the matching run", () => {
  assert.equal(classifyRequest("Play the last clip"), "playback");
  const playback = createReceipt({ owner: "8576940346", goal: "Play the last clip", source: "telegram" });
  assert.equal(playback.readOnly, true);
  assert.equal(playback.ok, false);
  const created = createReceipt({ owner: "8576940346", goal: "Check the release notes.", source: "telegram", requestId: "42" });
  assert.equal(created.ok, true);
  assert.ok(["queued", "accepted"].includes(created.receipt.status));
  assert.equal(receiptReport(created.receipt).ok, true);
  const runs = [
    { id: 2, name: "buffy unrelated", display_title: "buffy unrelated" },
    { id: 1, name: `buffy ${created.receipt.id}`, display_title: `buffy ${created.receipt.id}` },
  ];
  const picked = selectDispatchRun(runs, created.receipt.id);
  assert.equal(picked.id, 1, "a competing run is never selected");
  assert.equal(selectDispatchRun(runs, "rcpt-0000000000000000"), null);
});


test("R-390: /improve with no dispatch token fails closed without a receipt or network call", async () => {
  setEnv({ GH_DISPATCH_TOKEN: undefined });
  installFetch();
  const inner = globalThis.fetch;
  let dispatches = 0;
  globalThis.fetch = async (url, init = {}) => {
    const href = typeof url === "string" ? url : url?.href || String(url);
    if (href.endsWith("/dispatches")) {
      dispatches += 1;
      return new Response(null, { status: 204 });
    }
    if (href.includes("/actions/runs?per_page=5&status=failure")) return json({ workflow_runs: [] });
    return inner(url, init);
  };
  nextChat = laneAnswer("noted");
  await POST(post("/improve avante Check the release notes.", 999001));
  const text = sentText().at(-1);
  assert.match(text, /No Buffy session was dispatched: GH_DISPATCH_TOKEN is not set on this host/);
  assert.doesNotMatch(text, /rcpt-[0-9a-f]{16}/);
  assert.equal(dispatches, 0, "missing credentials never reach the network");
});

test("R-390: an unknown job is reported as unavailable evidence, not a done receipt or link", async () => {
  setEnv({ GH_DISPATCH_TOKEN: "test-dispatch-token" });
  installFetch();
  const inner = globalThis.fetch;
  let dispatched = null;
  globalThis.fetch = async (url, init = {}) => {
    const href = typeof url === "string" ? url : url?.href || String(url);
    if (href.endsWith("/repos/shycodelix/avante/dispatches")) {
      dispatched = JSON.parse(init.body);
      return new Response(null, { status: 204 });
    }
    if (href.includes("/actions/runs/1/jobs")) return new Response("not found", { status: 404 });
    if (href.includes("/actions/runs?event=repository_dispatch")) {
      const rid = dispatched?.client_payload?.receipt_id || "missing";
      return json({ workflow_runs: [{ id: 1, name: `buffy ${rid}`, display_title: `buffy ${rid}`, status: "in_progress", conclusion: null, html_url: "https://github.com/shycodelix/avante/actions/runs/1" }] });
    }
    if (href.includes("/actions/runs?per_page=5&status=failure")) return json({ workflow_runs: [] });
    return inner(url, init);
  };
  nextChat = laneAnswer("noted");
  await POST(post("/improve avante Check the release notes.", 999001));
  const payload = dispatched.client_payload;
  const text = sentText().at(-1);
  assert.match(text, /no job evidence yet/i);
  assert.doesNotMatch(text, /https?:\/\//, "no link when the job is unknown");
  assert.notEqual(payload.receipt_status, "done");
  sends = [];
  await POST(post(`/receipt ${payload.receipt_id}`, 999001));
  const follow = sentText().at(-1);
  assert.match(follow, /evidence: unavailable/);
  assert.doesNotMatch(follow, /runs\/1/, "unknown job never becomes a link");
  setEnv({ GH_DISPATCH_TOKEN: undefined });
});

/** Switch the paid lane on for one test, with its provider answered here. */
async function withHaiku(run, respond = () => json({
  model: "anthropic/claude-haiku-5.5", choices: [{ finish_reason: "stop", message: { content: "Haiku here." } }],
})) {
  installFetch();
  const inner = globalThis.fetch;
  const paid = [];
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url?.href || url);
    if (href === "https://openrouter.ai/api/v1/key") {
      return json({ data: { limit: 10, limit_remaining: 9, limit_reset: "monthly" } });
    }
    if (href === "https://openrouter.ai/api/v1/chat/completions") {
      paid.push(JSON.parse(init.body));
      return respond();
    }
    return inner(url, init);
  };
  setEnv({ AVA_HAIKU_ENABLED: "true", AVA_HAIKU_OPENROUTER_API_KEY: "paid-test-key" });
  try {
    await run(paid);
  } finally {
    setEnv({ AVA_HAIKU_ENABLED: undefined, AVA_HAIKU_OPENROUTER_API_KEY: undefined });
  }
}

test("Haiku: an allowlisted chat is answered by the paid lane, with its history", async () => {
  await withHaiku(async (paid) => {
    await POST(post("suggest a name for my cat", 999002));
    await POST(post("a shorter one please", 999002));
    assert.equal(chatRequests.length, 0, "the public endpoint is not asked");
    assert.match(sentText()[0], /Haiku here\./);
    const contents = paid[1].messages.map((entry) => entry.content);
    assert.ok(contents.includes("suggest a name for my cat") && contents.includes("Haiku here."));
    sends = [];
    await POST(post("/model", 999002));
    assert.match(sentText()[0], /Answered by anthropic\/claude-haiku-5\.5/);
    assert.doesNotMatch(sentText()[0], /Free lanes only/);
  });
});

test("Haiku: a stranger or a wrong secret never reaches the paid lane", async () => {
  await withHaiku(async (paid) => {
    await POST(post("hello there friend", 999999));
    await POST(post("hello there friend", 999002, { secret: "wrong" }));
    assert.equal(paid.length, 0);
  });
});

test("Haiku: when it fails, the free lanes still answer", async () => {
  await withHaiku(async () => {
    nextChat = laneAnswer("free answer");
    await POST(post("suggest a name for my dog", 999003));
    assert.match(sentText()[0], /free answer/);
  }, () => json({}, 500));
});
