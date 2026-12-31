import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/telegram/webhook/route.server.js";
import { lessonContext } from "../lib/llm/ava-lessons.js";
import { readChatBody } from "../lib/llm/router.js";

const query = "Debug native local chat oversize input token budget";
const unrelated = "best sourdough bread recipe with butter";

function checkLesson(text) {
  assert.match(text, /\[k-0029\] partial evidence \(not complete\)/);
  assert.match(text, /\/v1\/chat\/completions\/input_tokens/);
  assert.match(text, /\/props slot context/);
  assert.match(text, /4096 with 1200 reserved/);
  assert.match(text, /without remote fallback/);
  assert.match(text, /c331a0c08ea40a62d3daaea621fd791c758b196f/);
  assert.match(text, /Mac smoke cancelled 158823643856/);
  assert.doesNotMatch(text, /\[k-0026\]|byte upper bound|Rust budget tests written but unrun/);
}

test("R-419 retrieves the corrected native chat lesson and not superseded advice", () => {
  const text = lessonContext(query);
  checkLesson(text);
  assert.ok(text.length <= 900);
  assert.equal(lessonContext(unrelated), "");
});

test("R-419 hosted Telegram passes the current partial lesson through the router cap once", async (t) => {
  const origin = "https://r419.test";
  const token = "123:r419-test";
  const secret = "r419-test-webhook";
  const allowed = "424242,515151";
  const env = { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret, TELEGRAM_ALLOWED_CHAT_IDS: allowed, GH_DISPATCH_TOKEN: undefined };
  const saved = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  const requests = [];
  const json = (value) => new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } });
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url);
    if (href.includes("raw.githubusercontent.com/") && href.endsWith("status.json")) return json({
      schema: 1, version: "0.1.0", engine: { head: "c2564eb", subject: "baseline" }, generated: "2026-12-23T18:00:00.000Z",
      memory: ["the site deploys on Vercel"],
    });
    if (href.startsWith("https://api.telegram.org/")) return json({ ok: true, result: {} });
    if (href === origin + "/api/chat") {
      requests.push(JSON.parse(init.body));
      return json({ reply: "Use the exact count.", hops: 1, bot: "ava", paidMode: { on: false, reason: "ava-free-only" }, mode: "auto-rotate", route: { id: "openrouter", label: "OpenRouter", model: "recursive/flint-v1.1:free" } });
    }
    throw new Error("Unexpected mock request: " + href);
  };
  const post = (text, id) => POST(new Request(origin + "/api/telegram/webhook", {
    method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret },
    body: JSON.stringify({ update_id: id, message: { chat: { id: 424242 }, from: { id: 424242, username: "andy" }, text } }),
  }));
  const res = await post(query, 419001);
  assert.equal(res.status, 204); // Telegram acknowledges every handled update with no content.
  assert.equal(requests.length, 1);
  const body = readChatBody(requests[0]);
  assert.equal(body.bot, "ava");
  assert.equal(body.rtk, false);
  const system = body.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  checkLesson(system);
  assert.equal((system.match(/\[k-0029\]/g) || []).length, 1);
});

function mockFreeRoute(t) {
  const origin = "https://r339.test";
  const token = "123:r339-test";
  const secret = "r339-test-webhook";
  const allowed = "424242,515151";
  const env = { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret, TELEGRAM_ALLOWED_CHAT_IDS: allowed, GH_DISPATCH_TOKEN: undefined };
  const saved = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  const requests = [];
  const json = (value) => new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } });
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url);
    if (href.includes("raw.githubusercontent.com/") && href.endsWith("status.json")) return json({
      schema: 1, version: "0.1.0", engine: { head: "c2564eb", subject: "baseline" }, generated: "2026-12-23T18:00:00.000Z",
      memory: ["the site deploys on Vercel"],
    });
    if (href.startsWith("https://api.telegram.org/")) return json({ ok: true, result: {} });
    if (href === origin + "/api/chat") {
      requests.push(JSON.parse(init.body));
      return json({ reply: "Use the current lesson.", hops: 1, bot: "ava", paidMode: { on: false, reason: "ava-free-only" }, mode: "auto-rotate", route: { id: "openrouter", label: "OpenRouter", model: "recursive/flint-v1.1:free" } });
    }
    throw new Error("Unexpected mock request: " + href);
  };
  const post = (text, id) => POST(new Request(origin + "/api/telegram/webhook", {
    method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret },
    body: JSON.stringify({ update_id: id, message: { chat: { id: 424242 }, from: { id: 424242, username: "andy" }, text } }),
  }));
  return { post, requests };
}

test("R-339 Kanda playtest lesson enters the mocked free-only route only for Kanda development prompts", async (t) => {
  const { post, requests } = mockFreeRoute(t);
  const systemFor = (index) => requests[index].messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  const relevant = [
    "How should we playtest the Kanda penthouse archive return before expanding the map?",
    "How can we verify the Room 03 archive return in Kanda?",
    "How should we verify Kanda street player input?",
  ];
  let id = 339001;
  for (const text of relevant) {
    const before = requests.length;
    assert.equal((await post(text, id++)).status, 204);
    assert.equal(requests.length, before + 1);
    assert.equal(requests[before].bot, "ava");
    const system = systemFor(before);
    assert.equal((system.match(/\[k-0041\]/g) || []).length, 1, text);
    assert.match(system, /\[k-0041\] verified/);
    assert.match(system, /greybox one playable street or room before expanding the map or adding art/);
    assert.match(system, /Label playable, scripted and render-only proof separately/);
    assert.match(system, /390 touch emulation is not a physical phone/);
  }
  const unrelatedPrompts = [
    "Where should I stay in Kanda on my trip?",
    "Can you verify my hotel room booking in Kanda?",
    "Can you verify the street address of my hotel in Kanda?",
    "How do we playtest the archive room return path in another game?",
    "What is the rights review for the original Kanda radio fixture?",
  ];
  for (const text of unrelatedPrompts) {
    const before = requests.length;
    assert.equal((await post(text, id++)).status, 204);
    assert.equal(requests.length, before + 1);
    const system = systemFor(before);
    assert.doesNotMatch(system, /\[k-0041\]|greybox one playable street or room/, text);
    assert.equal(lessonContext(text), "", text);
  }
});
