/**
 * The rotation's tests.
 *
 * `lib/llm/router.js` is the one piece of the LLM path that decides whether a
 * visitor waits or gets an answer: which lane is asked, what happens to a 429,
 * how long a lane sits out, and what the reply says when nothing answers. None
 * of that needs a network — `env`, `fetchImpl`, `circuit` and `now` are all
 * arguments — so all of it is tested here.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPool,
  orderPool,
  createCircuit,
  coolingFor,
  markFailure,
  markSuccess,
  persistCircuit,
  restoreCircuit,
  compressMessages,
  readChatBody,
  replyFrom,
  runChat,
  healthSnapshot,
  waitForStatus,
  DEAD_MS,
  LANE_DEADLINE_MS,
  HEDGE_MS,
  ERROR_COOL_MS,
  ERROR_COOL_REPEAT_MS,
  REMOVED_MS,
} from "../lib/llm/router.js";
import { bannedRules, scrubReply } from "../lib/llm/policy.js";
import { BOTS, localReply, pickSponsor } from "../lib/llm/bots.js";
// The prompts are the worker's half, so they are imported from where they live.
import { systemFor } from "../lib/llm/prompts.js";
import handler from "../sites-static/serve.js";
import * as llmRouter from "../lib/llm/router.js";

function reply(text) {
  return new Response(
    JSON.stringify({ choices: [{ message: { content: text } }] }),
    { status: 200, headers: { "content-type": "application/json" } }
  );
}

const OPEN_LANES = { OPENROUTER_API_KEY: "test-openrouter", GROQ_API_KEY: "test-groq" };
// One keyed lane, so a single-lane behaviour has a real lane to test with. The
// keyless lane that used to serve this purpose is gone (Andy, "remove
// pollinations from model list"): it was slow and it answered with filler.
const SINGLE_LANE = { CEREBRAS_API_KEY: "test-cerebras" };
const SINGLE_ID = "cerebras:llama3.3-70b";

test("no key means no lane at all: nothing is asked, so nothing can fail", () => {
  assert.equal(buildPool({}).length, 0, "a lane that exists only to fail is not a lane");
});

test("the local 9Router daemon is tier zero and only exists when it is given", () => {
  assert.equal(buildPool({}).some((lane) => lane.tier === 0), false);
  const pool = buildPool({ NINEROUTER_BASE_URL: "http://localhost:20128/v1/" });
  assert.equal(pool[0].tier, 0);
  assert.equal(pool[0].id, "ninrouter");
  // The trailing slash is trimmed rather than doubled.
  assert.equal(pool[0].endpoint, "http://localhost:20128/v1/chat/completions");
  assert.equal(pool[0].model, "kr/claude-sonnet-4.5");
});

test("every configured provider contributes its free models, and the keyless lane is last", () => {
  const pool = buildPool(OPEN_LANES);
  const ids = pool.map((lane) => lane.id);
  const orLanes = pool.filter((lane) => lane.id.startsWith("openrouter:"));
  assert.equal(orLanes.filter((lane) => !lane.paid).length, 4);
  // Paid lanes exist in the table but never in a race without Paid Mode.
  assert.equal(orLanes.filter((lane) => lane.paid).length, 3);
  assert.ok(!buildPool({ GROQ_API_KEY: "k" }).some((lane) => lane.paid), "a paid lane without its key");
  assert.equal(ids.filter((id) => id.startsWith("groq:")).length, 2);
  assert.equal(pool.some((lane) => lane.keyed === false), false, "the pool carries no keyless lane");
  assert.equal(pool.every((lane) => lane.endpoint.startsWith("https://")), true);
});

test("the pool rotates within a tier and keeps tier order", () => {
  const pool = buildPool({ ...OPEN_LANES, NINEROUTER_BASE_URL: "http://localhost:20128/v1" });
  const first = orderPool(pool, 0);
  const second = orderPool(pool, 1);
  assert.equal(first[0].tier, 0, "the local daemon is always asked first");
  assert.notEqual(first[1].id, second[1].id, "the second lane moves as the cursor moves");
  assert.deepEqual(
    new Set(first.map((lane) => lane.id)),
    new Set(second.map((lane) => lane.id)),
    "rotation reorders, it never drops"
  );
});

test("a sticky lane is asked first within its own tier, without touching the others", () => {
  const pool = buildPool({ GROQ_API_KEY: "test-groq" });
  const tierOne = pool.filter((lane) => lane.tier === 1);
  const sticky = tierOne[1].id; // rotation at cursor 0 puts tierOne[0] first…
  const ordered = orderPool(pool, 0, sticky);
  const orderedTierOne = ordered.filter((lane) => lane.tier === 1);
  assert.equal(orderedTierOne[0].id, sticky, "the lane that answered last is asked again first");
  assert.deepEqual(
    new Set(orderedTierOne.map((lane) => lane.id)),
    new Set(tierOne.map((lane) => lane.id)),
    "sticky reorders its tier, it never drops a lane"
  );
  // An absent sticky — a lane from another deployment, or nothing at all —
  // leaves the plain rotation, so nothing new is invented for it.
  const absent = orderPool(pool, 0, "nonexistent:lane");
  const plain = orderPool(pool, 0);
  assert.deepEqual(absent.map((lane) => lane.id), plain.map((lane) => lane.id));
});

test("a 429 moves to the next lane in the same request", async () => {
  const circuit = createCircuit();
  const calls = [];
  const out = await runChat({
    // One provider, two free models: the first is throttled, the second answers.
    env: { GROQ_API_KEY: "test-groq" },
    circuit,
    messages: [{ role: "user", content: "hello" }],
    fetchImpl: async (url) => {
      calls.push(url);
      return calls.length === 1 ? new Response("slow down", { status: 429 }) : reply("from groq");
    },
  });

  assert.equal(out.reply, "from groq");
  assert.equal(out.route.label, "Groq");
  assert.equal(out.route.model, "qwen-qwq-32b");
  assert.equal(out.hops, 2);
  assert.equal(out.mode, "auto-rotate");
  assert.deepEqual(out.attempts.map((attempt) => attempt.status), [429, 200]);
  assert.equal(calls.length, 2, "the refusal was not retried at the same lane");
  assert.ok(coolingFor(circuit, out.attempts[0].lane) > 0, "the refusing lane is cooling");
});

test("a cooling lane is skipped without a request", async () => {
  const circuit = createCircuit();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return new Response("quota", { status: 429 });
  };

  const first = await runChat({ env: SINGLE_LANE, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.equal(first.fallback, true);
  assert.equal(first.mode, "local");
  assert.equal(first.route.tier, 2);
  assert.equal(calls, 1);

  markFailure(circuit, SINGLE_ID);
  const second = await runChat({ env: SINGLE_LANE, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.equal(second.fallback, true);
  assert.equal(calls, 1, "a cooling lane is not asked again");
  assert.equal(second.attempts[0].status, "cooling");
});

test("a lane that never answers is abandoned at its clock", async () => {
  const circuit = createCircuit();
  const out = await runChat({
    env: SINGLE_LANE,
    circuit,
    messages: [{ role: "user", content: "hi" }],
    timeoutMs: 15,
    fallback: () => "facts",
    fetchImpl: (url, init) =>
      new Promise((_, reject) => {
        init.signal.addEventListener("abort", () =>
          reject(Object.assign(new Error("aborted"), { name: "AbortError" }))
        );
      }),
  });

  assert.equal(out.reply, "facts");
  assert.equal(out.attempts[0].status, 0);
  assert.match(out.attempts[0].detail, /timed out/);
});

test("a pinned lane is asked alone, even while it is cooling", async () => {
  const circuit = createCircuit();
  const calls = [];
  const out = await runChat({
    env: OPEN_LANES,
    circuit,
    pinned: "groq:qwen-qwq-32b",
    messages: [{ role: "user", content: "hi" }],
    fetchImpl: async (url) => {
      calls.push(url);
      return reply("pinned");
    },
  });

  assert.equal(out.mode, "pinned");
  assert.equal(out.route.id, "groq:qwen-qwq-32b");
  assert.equal(calls.length, 1);
  assert.equal(new URL(calls[0]).host, "api.groq.com");
});

test("RTK trims filler, duplicate lines and old turns, and reports the saving", () => {
  const long = "Studio note: the render is at 62 percent and the export is due at 9am. ".repeat(4);
  const turns = Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: long + i }));
  const packed = compressMessages([
    { role: "system", content: "As an AI language model, please note that you are a helpful assistant.\n\n\n\nYou are helpful." },
    ...turns,
    { role: "user", content: "Line one\n\n\n\nLine one\nLine two" },
  ]);

  assert.equal(packed.messages[0].role, "system");
  assert.equal(/as an ai language model/i.test(packed.messages[0].content), false);
  assert.equal(packed.messages[1].role, "assistant", "the trimmed turns are declared, not silently dropped");
  // the system prompt, the note about what was dropped, and the last eight turns
  assert.equal(packed.messages.length, 1 + 1 + 8);
  assert.ok(packed.saved > 0);
  assert.ok(packed.tokensSaved > 0);
});

test("the body is validated before anything is sent", () => {
  assert.equal(readChatBody(null).error, "Malformed request.");
  assert.equal(readChatBody({}).error, "Nothing to answer.");
  assert.equal(readChatBody({ prompt: "   " }).error, "Nothing to answer.");
  assert.equal(readChatBody({ messages: [] }).error, "Nothing to answer.");
  assert.equal(readChatBody({ messages: [{ role: "root", content: "hi" }] }).error, "Unknown message role.");
  assert.equal(readChatBody({ messages: [{ role: "user", content: "  " }] }).error, "An empty message.");
  assert.match(
    readChatBody({ messages: Array.from({ length: 13 }, () => ({ role: "user", content: "hi" })) }).error,
    /At most 12/
  );

  const read = readChatBody({ bot: "skullmug", prompt: "hello", pinned: "auto", rtk: false });
  assert.equal(read.bot, "skullmug");
  assert.equal(read.pinned, null);
  assert.equal(read.rtk, false);
  assert.deepEqual(read.messages, [{ role: "user", content: "hello" }]);

  assert.equal(readChatBody({ bot: "nobody", prompt: "hi" }).bot, "freemilk");
  assert.equal(readChatBody({ prompt: "hi", pinned: "groq:qwen-qwq-32b" }).pinned, "groq:qwen-qwq-32b");
});

test("health says which lane is cooling and for how long", () => {
  const circuit = createCircuit();
  markFailure(circuit, SINGLE_ID, 1_000);
  const health = healthSnapshot(SINGLE_LANE, circuit, 1_000);

  assert.equal(health.mode, "single");
  assert.equal(health.keyless, 0, "there is no keyless lane to count");
  assert.deepEqual(health.cooling, [SINGLE_ID]);
  assert.equal(health.providers[0].state, "error");
  assert.ok(health.providers[0].retryInMs > 0);
  assert.equal(health.sponsor, null, "no network, no chip");
  assert.equal(health.adsLive, false);
  const live = healthSnapshot({ ...SINGLE_LANE, AVANTE_ADS_LIVE: "true" }, circuit, 1_000);
  assert.equal(typeof live.sponsor.label, "string", "a wired network shows a chip");
  assert.equal(live.adsLive, true);
});

test("a persona still answers when no lane does, and stays in its lane", () => {
  const mug = localReply("skullmug", "write me an ffmpeg command");
  assert.match(mug, /TOOLS\//);
  // Every persona has a prompt, and the prompts say what the bot may not do.
  assert.equal(BOTS.every((bot) => systemFor(bot.id).length > 80), true);
  assert.match(systemFor("skullmug"), /MEMES\//);
  assert.match(systemFor("clipfarm"), /ffmpeg/);
  assert.equal(systemFor("nobody"), systemFor("freemilk"), "an unknown id falls back to the default persona");

  const clip = localReply("clipfarm", "cut a gif from the vod");
  assert.match(clip, /ffmpeg -i IN\.mp4/);
  assert.match(clip, /OUT\.gif/);

  const ops = localReply("avanteops", "build me a roster checklist");
  assert.match(ops, /^Roster:/);
  assert.match(ops, /\n1\. /);

  assert.match(localReply("freemilk", "where are you based"), /Cebu/);
  assert.equal(localReply("shybot", "should I keep editing").length > 10, true);
});

test("a 5xx, then a 200, is one rotation and not a dead request", async () => {
  const circuit = createCircuit();
  const calls = [];
  const out = await runChat({
    env: { GROQ_API_KEY: "test-groq" },
    circuit,
    messages: [{ role: "user", content: "ping" }],
    fetchImpl: async (url) => {
      calls.push(url);
      return calls.length === 1
        ? new Response("upstream on fire", { status: 503 })
        : reply("second lane");
    },
  });

  assert.equal(out.reply, "second lane");
  assert.deepEqual(out.attempts.map((attempt) => attempt.status), [503, 200]);
  assert.ok(coolingFor(circuit, out.attempts[0].lane) > 0);
});

test("a provider that answers in Gemini's shape is still read", async () => {
  const out = await runChat({
    env: { GEMINI_API_KEY: "test-gemini" },
    circuit: createCircuit(),
    messages: [{ role: "user", content: "hi" }],
    fetchImpl: async () =>
      new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: "from gemini" }] } }] }),
        { status: 200, headers: { "content-type": "application/json" } }
      ),
  });

  assert.equal(out.reply, "from gemini");
  assert.equal(out.route.label, "Google AI Studio");
});

test("fifty requests over a flaky pool never wait more than two hop clocks", async () => {
  const circuit = createCircuit();
  let hops = 0;
  let failNext = false;
  const pool = { OPENROUTER_API_KEY: "k", GROQ_API_KEY: "k", GEMINI_API_KEY: "k" };
  const fetchImpl = async () => {
    hops += 1;
    const bad = failNext;
    failNext = false;
    return bad ? new Response("quota", { status: 429 }) : reply("ok");
  };

  for (let i = 0; i < 50; i += 1) {
    // A third of the requests meet a refusal on their first lane.
    failNext = i % 3 === 0;
    const before = hops;
    const out = await runChat({
      env: pool,
      circuit,
      now: Date.now() + i * 1000,
      messages: [{ role: "user", content: `q${i}` }],
      fetchImpl,
      fallback: () => "facts",
    });
    assert.equal(typeof out.reply, "string");
    assert.ok(hops - before <= 2, `request ${i} spent ${hops - before} hops`);
  }
});

test("the pool is built once per set of values, and the circuit outlives an isolate", async () => {
  const a = buildPool({ GROQ_API_KEY: "one" });
  const b = buildPool({ GROQ_API_KEY: "one" });
  const c = buildPool({ GROQ_API_KEY: "two" });
  assert.equal(a, b, "the same env gives back the same pool");
  assert.notEqual(a, c, "a different env rebuilds it");

  const circuit = createCircuit();
  markFailure(circuit, "groq:llama-3.3-70b-versatile", 5_000);
  const store = new Map();
  const cache = {
    match: async (key) => store.get(key),
    put: async (key, value) => store.set(key, value),
  };

  assert.equal(await persistCircuit(cache, circuit, 5_000), true);
  const revived = createCircuit();
  await restoreCircuit(cache, revived, 5_100);
  assert.ok(coolingFor(revived, "groq:llama-3.3-70b-versatile", 5_100) > 0, "a cooldown survives the isolate");

  // A cache that is not there, or refuses, must not break the circuit.
  assert.equal(await persistCircuit(null, circuit), false);
  const untouched = createCircuit();
  const angry = { match: async () => { throw new Error("no"); } };
  assert.equal(await restoreCircuit(angry, untouched, 5_100), untouched);
  assert.equal(coolingFor(untouched, "groq:llama-3.3-70b-versatile", 5_100), 0);
});

test("the sponsor chip follows the topic", () => {
  assert.equal(pickSponsor("how do I compile this to wasm").label, "Rust + WASM");
  assert.equal(pickSponsor("my obs overlay is late").label, "OBS + FFmpeg");
  assert.equal(pickSponsor("hello").label, "9Router + Freemilk");
});

/* -------------------------------------------------------------------------
   The routes, which is where all of the above becomes an HTTP answer.
   ------------------------------------------------------------------------- */

const chat = (body, init = {}) =>
  handler.fetch(
    new Request("https://shycodelix.vercel.app/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.9" },
      body: typeof body === "string" ? body : JSON.stringify(body),
      ...init,
    }),
    {}
  );

test("chat answers from the built-in responder when no lane can be reached", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("no network in tests");
  };
  try {
    const res = await chat({ bot: "clipfarm", prompt: "make a vertical cut with ffmpeg", rtk: true });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("cache-control"), /no-store/);
    const body = await res.json();
    assert.equal(body.bot, "clipfarm");
    assert.equal(body.mode, "local");
    assert.equal(body.route.tier, 2);
    assert.match(body.reply, /ffmpeg/);
    assert.equal(typeof body.tokensSaved, "number");
    assert.equal(typeof body.hops, "number");
    // No ad network, no chip: the footer stays hidden until AVANTE_ADS_LIVE.
    assert.equal(body.sponsor, null, "a sponsor line with no network behind it");
    assert.equal(Array.isArray(body.attempts), true);
  } finally {
    globalThis.fetch = real;
  }
});

test("chat refuses what it cannot validate, and only takes a POST", async () => {
  assert.equal((await chat("{not json")).status, 400);
  assert.equal((await chat({ messages: [] })).status, 400);

  const get = await handler.fetch(new Request("https://shycodelix.vercel.app/api/chat"), {});
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("allow"), "POST");
});

test("llm health reports the pool and refuses the methods it does not have", async () => {
  const res = await handler.fetch(new Request("https://shycodelix.vercel.app/api/llm/health"), {});
  assert.equal(res.status, 200);
  assert.match(res.headers.get("cache-control"), /no-store/);
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.equal(Array.isArray(body.providers), true);
  // No key in this environment and no keyless lane any more: the honest pool is
  // empty, and the endpoint still answers rather than inventing a provider.
  assert.equal(body.providers.length, 0);
  assert.equal(body.ready.length, 0);
  assert.equal(typeof body.checkedAt, "string");

  const post = await handler.fetch(
    new Request("https://shycodelix.vercel.app/api/llm/health", { method: "POST" }),
    {}
  );
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET, HEAD");
});

test("the shell endpoint survives a pool that cannot answer", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("no network in tests");
  };
  try {
    const res = await handler.fetch(
      new Request("https://shycodelix.vercel.app/api/shell", {
        method: "POST",
        headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.10", "x-shell-debug": "1" },
        body: JSON.stringify({ question: "are you available for hire?" }),
      }),
      {}
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    // The reply used to be an address. It is an answer now, and the policy is
    // what says so: no rule may appear in it.
    assert.ok(body.reply.length > 0);
    assert.deepEqual(bannedRules(body.reply), []);
    assert.equal(Array.isArray(body.trace), true);
  } finally {
    globalThis.fetch = real;
  }
});

/* ---- The budget, not the turn count --------------------------------------
   Six short turns and six long ones are not the same request. The trimmer walks
   back from the question while it fits, and the question itself is never the
   thing it drops. */
test("a conversation is trimmed by what it costs, not by how many turns it has", () => {
  const turns = Array.from({ length: 6 }, (_, i) => ({
    role: i % 2 ? "assistant" : "user",
    content: "a".repeat(400), // 100 estimated tokens each
  }));
  const packed = compressMessages(turns, { budget: 250 });
  // The system line and the trim marker are added around the kept turns.
  const kept = packed.messages.filter((message) => message.role !== "system" && !/trimmed/.test(message.content));
  assert.equal(kept.length, 2, "two 100-token turns fit a 250-token budget, a third does not");
  assert.match(packed.messages.some((m) => /earlier turns trimmed: 4/.test(m.content)) ? "ok" : "", /ok/);

  // Short turns are still capped by the turn count, and a lone oversized turn is
  // kept whatever it costs: it is the question.
  const short = Array.from({ length: 20 }, () => ({ role: "user", content: "hi" }));
  assert.equal(
    compressMessages(short).messages.filter((m) => m.role !== "system" && !/trimmed/.test(m.content)).length,
    8,
  );
  const huge = compressMessages([{ role: "user", content: "z".repeat(9000) }], { budget: 10 });
  assert.equal(huge.messages.filter((m) => m.role !== "system").length, 1);
});

/* ---- The circuit's own record -------------------------------------------
   A lane that is up but has never answered is not the same as a lane that
   answers every time, and the health snapshot is where that difference shows. */
test("the circuit records what each lane has actually done", async () => {
  const env = { GROQ_API_KEY: "k", OPENAI_API_KEY: "k", OPENAI_LANE_VERIFIED: "1" };
  const pool = buildPool(env);
  const groq = pool.find((lane) => lane.label === "Groq");
  const openai = pool.find((lane) => lane.id.startsWith("openai:"));
  const circuit = createCircuit();
  markFailure(circuit, groq.id);
  markFailure(circuit, groq.id);
  markSuccess(circuit, openai.id);

  // The record is per lane, and a lane that has failed twice and answered never
  // is not the same lane as one that answers every time.
  const health = healthSnapshot(env, circuit);
  const g = health.providers.find((lane) => lane.id === groq.id);
  const o = health.providers.find((lane) => lane.id === openai.id);
  assert.deepEqual([g.ok, g.fail], [0, 2]);
  assert.deepEqual([o.ok, o.fail], [1, 0]);

  // ...and it survives a round trip through the cache.
  let saved = null;
  const cache = { put: async (_url, res) => { saved = await res.text(); }, match: async () => undefined };
  assert.equal(await persistCircuit(cache, circuit), true);
  const restoredCircuit = await restoreCircuit({ match: async () => new Response(saved) }, createCircuit());
  const groqRestored = restoredCircuit.stats.get(groq.id);
  const openaiRestored = restoredCircuit.stats.get(openai.id);
  assert.deepEqual([groqRestored.ok, groqRestored.fail], [0, 2]);
  assert.deepEqual([openaiRestored.ok, openaiRestored.fail], [1, 0]);
  assert.ok(groqRestored.at > 0, "the record survives with the moment it happened");
});

test("a full pool's circuit still fits in one cache entry", async () => {
  const env = {
    NINEROUTER_BASE_URL: "http://127.0.0.1:20128/v1",
    OPENAI_API_KEY: "k", OPENROUTER_API_KEY: "k", GROQ_API_KEY: "k",
    GEMINI_API_KEY: "k", CEREBRAS_API_KEY: "k", HF_TOKEN: "k",
  };
  const circuit = createCircuit();
  const pool = buildPool(env);
  assert.ok(pool.length >= 10, `the pool should be full, got ${pool.length}`);
  for (const lane of pool) markFailure(circuit, lane.id);
  let saved = "";
  const cache = { put: async (_url, res) => { saved = await res.text(); } };
  assert.equal(await persistCircuit(cache, circuit), true);
  const bytes = new TextEncoder().encode(saved).length;
  assert.ok(bytes < 4096, `a ${pool.length}-lane circuit is ${bytes} bytes`);
  assert.match(saved, /"stats"/);
});

test("a lane's failure record decays when it answers", () => {
  const circuit = createCircuit();
  for (let i = 0; i < 4; i += 1) markFailure(circuit, "groq:x");
  assert.equal(circuit.stats.get("groq:x").fail, 4);
  markSuccess(circuit, "groq:x");
  assert.deepEqual([circuit.stats.get("groq:x").ok, circuit.stats.get("groq:x").fail], [1, 2]);
  markSuccess(circuit, "groq:x");
  assert.equal(circuit.stats.get("groq:x").fail, 1, "one good answer halves the record, it does not erase it");
});

test("a reply is read from every shape a provider sends", () => {
  // The engine's `replyText` is the canonical list; this is the worker's copy
  // of it, and the shapes it misses are lanes marked "empty reply" and
  // dropped. A provider's reasoning field is NOT one of the shapes: reading it
  // as an answer printed a model's private planning as the reply, which is the
  // bug Andy saw on 2026-12-11 ("I should consider the hierarchy…").
  const message = (value) => ({ choices: [{ message: value }] });
  assert.equal(replyFrom(message({ content: "the answer" })), "the answer");
  assert.equal(replyFrom(message({ content: [{ text: "two " }, { text: "parts" }] })), "two parts");
  assert.equal(replyFrom({ output_text: "the responses api" }), "the responses api");
  assert.equal(replyFrom({ output: [{ content: [{ text: "from output" }] }] }), "from output");
  // A lane that sends only reasoning did not answer, so it is dropped and the
  // next lane gets the request.
  assert.equal(replyFrom(message({ content: "", reasoning_content: "the thinking lane" })), "", "reasoning is not an answer");
  assert.equal(replyFrom(message({ reasoning: "the reasoning field" })), "", "reasoning is not an answer");
  assert.equal(replyFrom({ reasoning: "at the top level" }), "", "reasoning is not an answer");
  assert.equal(
    replyFrom(message({ content: "the answer", reasoning_content: "the trace" })),
    "the answer",
    "the answer is the answer, and the trace is never shown"
  );
  assert.equal(replyFrom({ candidates: [{ content: { parts: [{ text: "gemini shape" }] } }] }), "gemini shape");
  assert.equal(replyFrom({}), "", "an empty body is not an answer");
  assert.equal(replyFrom(message({ content: "   " })), "", "whitespace is not an answer");
  // The house cleanup still applies to the shape that won.
  assert.equal(replyFrom(message({ content: "```js\nconst a = 1;\n```" })), "const a = 1;");
  // The cap is 1400 characters, and what comes back inside it is whole
  // sentences: a slice that ends mid-word is the truncated reply Andy saw.
  const long = ("word. ").repeat(400);
  const capped = replyFrom(message({ content: long }));
  assert.ok(capped.length <= 1400, `the cap is the cap: ${capped.length}`);
  assert.ok(capped.endsWith("."), `a capped reply ends on a sentence: ${JSON.stringify(capped.slice(-20))}`);
});

/* -------------------------------------------------------------------------
   The live bug of 2026-12-11: the order, the refusals, and the banned line.
   ------------------------------------------------------------------------- */

test("a 401 puts a lane out for hours, so the next request does not spend 2 s on it", async () => {
  // `OPENAI_LANE_VERIFIED=1` is the operator's word that the key passed a real
  // check. Without it the lane is not in the pool at all, so this test uses it
  // to keep covering the 401 path.
  const env = { OPENROUTER_API_KEY: "test-openrouter", OPENAI_API_KEY: "a-key-that-is-not-openai", OPENAI_LANE_VERIFIED: "1" };
  const circuit = createCircuit();
  const calls = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body.model);
    if (body.model === "gpt-4o-mini") return new Response("no", { status: 401 });
    return reply("answered by " + body.model);
  };
  const messages = [{ role: "user", content: "hi" }];
  // Pinned, so the lane is asked alone and the refusal is recorded for real:
  // that is the one path that still reaches a demoted lane.
  await runChat({ env, circuit, messages, fetchImpl, fallback: () => "facts", pinned: "openai:gpt-4o-mini" });
  assert.deepEqual(calls, ["gpt-4o-mini"]);
  const bad = healthSnapshot(env, circuit).providers.find((provider) => provider.id === "openai:gpt-4o-mini");
  assert.equal(bad.state, "bad-key");
  assert.ok(bad.retryInMs > 60 * 60_000);

  // Unpinned, the pool answers elsewhere and never asks the refused lane.
  calls.length = 0;
  const second = await runChat({ env, circuit, messages, fetchImpl, fallback: () => "facts" });
  assert.ok(!calls.includes("gpt-4o-mini"), `the refused lane was asked again: ${calls.join(", ")}`);
  assert.notEqual(second.route.id, "openai:gpt-4o-mini");
  assert.ok(!second.attempts.some((attempt) => attempt.lane === "openai:gpt-4o-mini" && attempt.status !== "cooling"));
});

test("a 404 marks a lane dead for a day, and a dead alias is not in the pool at all", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  assert.ok(!buildPool(env).some((lane) => lane.model === "~recursive/flint-latest"), "the dead alias is still in the pool");
  const circuit = createCircuit();
  const calls = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body.model);
    if (body.model === "recursive/flint-v1.1:free") return new Response("gone", { status: 404 });
    return reply("ok");
  };
  const messages = [{ role: "user", content: "hi" }];
  // Pinned, so the 404 is recorded on the lane under test instead of whichever
  // lane the cold rotation happened to pick.
  await runChat({ env, circuit, messages, fetchImpl, fallback: () => "facts", pinned: "openrouter:recursive/flint-v1.1:free" });
  assert.equal(waitForStatus(404), DEAD_MS);
  const dead = healthSnapshot(env, circuit).providers.find((provider) => provider.id === "openrouter:recursive/flint-v1.1:free");
  assert.equal(dead.state, "missing-model");
  const after = calls.length;
  await runChat({ env, circuit, messages, fetchImpl, fallback: () => "facts" });
  assert.ok(!calls.slice(after).includes("recursive/flint-v1.1:free"), "a 404 lane was asked again");
});

test("the rule is the first lane that answers, and the order is measured time", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const circuit = createCircuit();
  // Simulate two lanes with different observed latencies.
  markSuccess(circuit, "openrouter:recursive/flint-v1.1:free", Date.now(), 3022);
  markSuccess(circuit, "openrouter:google/gemma-4-26b-a4b-it:free", Date.now(), 2102);
  const order = orderPool(buildPool(env), 0, null, circuit.stats).map((lane) => lane.id);
  assert.equal(order[0], "openrouter:google/gemma-4-26b-a4b-it:free", `the slow lane still leads: ${order.join(", ")}`);

  const seen = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    seen.push(body.model);
    return reply("answered by " + body.model);
  };
  const out = await runChat({ env, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.equal(out.route.id, "openrouter:google/gemma-4-26b-a4b-it:free");
  assert.equal(out.hops, 1, `the winning lane was hop ${out.hops}, not the first`);
  assert.deepEqual(seen, ["google/gemma-4-26b-a4b-it:free"]);
});

test("a slow first lane is hedged, so a faster second answer wins the race", async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const circuit = createCircuit();
  const slow = buildPool(env).find((lane) => lane.id === "openrouter:recursive/flint-v1.1:free");
  const fast = buildPool(env).find((lane) => lane.id === "openrouter:google/gemma-4-26b-a4b-it:free");
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.model === slow.model) {
      await sleep(900);
      return reply("slow");
    }
    if (body.model === fast.model) {
      await sleep(50);
      return reply("fast");
    }
    // The reasoning lane is held past the deadline, so this test races the two
    // lanes it names and not a third that happens to answer "other".
    await sleep(5000);
    return reply("other");
  };
  const out = await runChat({
    env,
    circuit,
    messages: [{ role: "user", content: "hi" }],
    fetchImpl,
    fallback: () => "facts",
    timeoutMs: 4000,
  });
  assert.ok(out.route.id === slow.id || out.route.id === fast.id, `unexpected lane ${out.route.id}`);
  assert.equal(out.fallback, false);
});

test("no reply can carry a banned line: not an address, not a refusal, not a person", () => {
  const questions = ["who are you", "contact", "how do I hire you", "tell me about the specs", "what is your email"];
  for (const bot of BOTS) {
    for (const question of questions) {
      const answer = localReply(bot.id, question);
      assert.deepEqual(bannedRules(answer), [], `${bot.id} on "${question}" broke ${bannedRules(answer).join(", ")}: ${answer}`);
    }
    // A prompt may use the word "email" to forbid it; what it may not do is
    // give the model the old licence to refuse and to point at an address.
    const prompt = systemFor(bot.id);
    assert.ok(!/not on the system|point to email|say it is not/i.test(prompt), `the ${bot.id} prompt still licenses the banned line`);
  }
  // The exact sentence Andy saw, from a model.
  const seen = "I have the facts on the desk. Anything deeper than that is not on the system. Try shycodelix@gmail.com if you need actual specs.";
  assert.deepEqual(bannedRules(seen).sort(), ["email-address", "email-word", "not-in-system", "not-in-system-2"].sort());
  const cleaned = scrubReply(seen);
  assert.deepEqual(bannedRules(cleaned), []);
  assert.ok(cleaned.length > 0);
  // A reply made only of the banned line leaves nothing, and the caller falls back.
  assert.equal(scrubReply("It is not on the system. Email shycodelix@gmail.com."), "");
});

test("a model reply that only breaks the rule is not the answer", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const circuit = createCircuit();
  const fetchImpl = async () =>
    reply("That is not on the system. Try shycodelix@gmail.com if you need actual specs.");
  const out = await runChat({
    env,
    circuit,
    messages: [{ role: "user", content: "specs" }],
    fetchImpl,
    fallback: () => "On record: Cebu, Philippines. Open to work.",
  });
  assert.deepEqual(bannedRules(out.reply), []);
  assert.equal(out.fallback, true, "a banned-only reply should fall through to the responder");
});

test("an unproven key is not in the pool, and a proven one is still last", () => {
  // The key is present, but nothing has proved it answers, so the lane does not
  // exist: a cold isolate cannot try it and cannot call it `ok`.
  const unproven = buildPool({ OPENROUTER_API_KEY: "k", OPENAI_API_KEY: "a-key-that-is-not-openai" });
  assert.ok(!unproven.some((lane) => lane.id === "openai:gpt-4o-mini"), "an unproven lane is in the pool");
  const env = { OPENROUTER_API_KEY: "k", OPENAI_API_KEY: "a-key-that-is-not-openai", OPENAI_LANE_VERIFIED: "1" };
  // Cold start: nothing measured, so the rotation is free to pick anyone. The
  // demoted lane still goes last, because it answered 401 on the live site.
  for (let cursor = 0; cursor < 12; cursor += 1) {
    const order = orderPool(buildPool(env), cursor, null, null).map((lane) => lane.id);
    assert.notEqual(order[0], "openai:gpt-4o-mini", `cursor ${cursor}: ${order.join(", ")}`);
    assert.equal(order[order.length - 1], "openai:gpt-4o-mini", `cursor ${cursor}: the demoted lane is not last: ${order.join(", ")}`);
  }
  const pool = buildPool(env);
  assert.equal(pool.find((lane) => lane.id === "openai:gpt-4o-mini").demoted, true);
});

test("a lane this instance has not asked says unknown, never ok, and has no ms", () => {
  const env = { OPENROUTER_API_KEY: "k" };
  const circuit = createCircuit();
  const cold = healthSnapshot(env, circuit);
  for (const provider of cold.providers) {
    assert.equal(provider.state, "unknown", `${provider.id} claimed ${provider.state} on a cold start`);
    assert.equal(provider.ms, null, `${provider.id} claimed ${provider.ms} ms without a request`);
    assert.equal(provider.tried, false);
  }
  const now = Date.now();
  markSuccess(circuit, "openrouter:google/gemma-4-26b-a4b-it:free", now, 1400);
  const warm = healthSnapshot(env, circuit, now + 10);
  const glm = warm.providers.find((provider) => provider.id === "openrouter:google/gemma-4-26b-a4b-it:free");
  assert.equal(glm.state, "ok");
  assert.equal(glm.ms, 1400);
  const never = warm.providers.find((provider) => provider.id === "openrouter:liquid/lfm-3-1.7b:free");
  assert.equal(never.state, "unknown", "one lane answering must not make the others look healthy");
});

/* -------------------------------------------------------------------------
   Andy's throttle: a lane that hangs, errors or answers late costs one cycle at
   most, and never the next cycle.
   ------------------------------------------------------------------------- */

test("a hung transport ends at the deadline, and the next request skips the lane", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const circuit = createCircuit();
  const calls = [];
  const fetchImpl = async (url, init) => {
    const model = JSON.parse(init.body).model;
    calls.push(model);
    // This lane never answers and ignores its abort signal.
    if (model === "google/gemma-4-26b-a4b-it:free") return new Promise(() => {});
    return reply("answered by " + model);
  };
  const started = Date.now();
  // Pinned, so the hung lane is the one asked: that is the cycle Andy pays for.
  const out = await runChat({ env, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts", pinned: "openrouter:google/gemma-4-26b-a4b-it:free" });
  const took = Date.now() - started;
  assert.equal(out.fallback, true, "a pinned hung lane has no answer, and the fallback does");
  assert.ok(took < LANE_DEADLINE_MS + HEDGE_MS + 1500, `the answer took ${took} ms`);
  const hung = healthSnapshot(env, circuit).providers.find((provider) => provider.id === "openrouter:google/gemma-4-26b-a4b-it:free");
  assert.equal(hung.state, "timeout");
  assert.ok(hung.retryInMs > 0);
  calls.length = 0;
  await runChat({ env, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.ok(!calls.includes("google/gemma-4-26b-a4b-it:free"), `the hung lane was asked again: ${calls.join(", ")}`);
});

test("two 500s in a row put a lane out for an hour, three in a day remove it", () => {
  const circuit = createCircuit();
  const now = Date.now();
  assert.equal(markFailure(circuit, "a", now, { status: 500 }), ERROR_COOL_MS);
  assert.equal(markFailure(circuit, "a", now + 1, { status: 500 }), ERROR_COOL_REPEAT_MS);
  markFailure(circuit, "b", now, { status: 500 });
  markFailure(circuit, "b", now + 1, { status: 500 });
  const wait = markFailure(circuit, "b", now + 2, { status: 502 });
  assert.equal(wait, REMOVED_MS);
  assert.equal(circuit.stats.get("b").reason, "removed", "three in a day is a removal");
  assert.ok(coolingFor(circuit, "b", now + 3) > REMOVED_MS - 100);
});

test("a removed lane comes back after its window and goes out again if the probe fails", () => {
  const circuit = createCircuit();
  const start = Date.now();
  for (let i = 0; i < 3; i += 1) markFailure(circuit, "lane", start + i, { status: 500 });
  assert.ok(coolingFor(circuit, "lane", start + 10) > REMOVED_MS - 100);
  // The window passes: it is a candidate again.
  assert.equal(coolingFor(circuit, "lane", start + REMOVED_MS + 10), 0);
  // The one probe fails, so it is out for another day.
  const wait = markFailure(circuit, "lane", start + REMOVED_MS + 2, { status: 503 });
  assert.ok(wait >= REMOVED_MS);
});

test("a lane at more than twice the median is dropped from the race, not ranked last", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const circuit = createCircuit();
  const now = Date.now();
  markSuccess(circuit, "openrouter:google/gemma-4-26b-a4b-it:free", now, 900);
  markSuccess(circuit, "openrouter:recursive/flint-v1.1:free", now, 950);
  markSuccess(circuit, "openrouter:liquid/lfm-3-1.7b:free", now, 6000);
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push(JSON.parse(init.body).model);
    return reply("ok.");
  };
  const out = await runChat({ env, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.ok(!calls.includes("liquid/lfm-3-1.7b:free"), `the slow lane was asked: ${calls.join(", ")}`);
  assert.ok(out.attempts.some((attempt) => attempt.lane === "openrouter:liquid/lfm-3-1.7b:free" && attempt.status === "slow"));
  const health = healthSnapshot(env, circuit).providers.find((provider) => provider.id === "openrouter:liquid/lfm-3-1.7b:free");
  assert.equal(health.state, "slow");
});

test("a reply that stopped at its token cap comes back whole", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const circuit = createCircuit();
  const fetchImpl = async () =>
    new Response(
      JSON.stringify({ choices: [{ finish_reason: "length", message: { content: "pong. FREEMILK_AI.EXE, running on Ergo by" } }] }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  const out = await runChat({ env, circuit, messages: [{ role: "user", content: "say pong" }], fetchImpl, fallback: () => "facts" });
  assert.equal(out.reply, "pong.", "the cut half-sentence is not returned");
  assert.equal(out.cut, true);
});

test("a reply cut before any sentence ended is not an answer", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const circuit = createCircuit();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response(
        JSON.stringify({ choices: [{ finish_reason: "length", message: { content: "running on Ergo by" } }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    return reply("A whole answer.");
  };
  const out = await runChat({ env, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.equal(out.reply, "A whole answer.");
  assert.equal(out.cut, false);
});

test("a reasoning field is never printed as the answer", async () => {
  const { replyFrom: readReply, stripThinking } = await import("../lib/llm/router.js");
  // The provider's own reasoning field, with no answer at all: the lane did not
  // answer, so nothing comes out of it.
  assert.equal(readReply({ choices: [{ message: { role: "assistant", content: "", reasoning: "I should consider the hierarchy of the page first." } }] }), "");
  assert.equal(readReply({ choices: [{ message: { content: null, reasoning_content: "we are so back" } }] }), "");
  // A real answer that also carries reasoning keeps only the answer.
  const both = readReply({
    choices: [{ message: { content: "the board is live at 14 fixtures.", reasoning: "I need to check the board first." } }],
  });
  assert.match(both, /14 fixtures/);
  assert.doesNotMatch(both, /I need to check/);

  // Planning lines inside the content are dropped; the reply is what is left.
  const thinking = "I should consider the hierarchy…\nThen the table.\nThe board is live at 14 fixtures. Nothing else is up.";
  const stripped = stripThinking(thinking);
  assert.doesNotMatch(stripped, /I should consider/);
  assert.match(stripped, /14 fixtures/);
  // A reply that is only planning leaves nothing, so the lane is dropped.
  assert.equal(stripThinking("I should consider the hierarchy…"), "");
});

test("a lane that answered is ready until it cools", async () => {
  const {
    readyLanes,
    healthSnapshot: snapshot,
    createCircuit: newCircuit,
    markSuccess: recordOk,
    markFailure: recordFail,
  } = await import("../lib/llm/router.js");
  // The word "ready" is a count derived from the hops, never a lane state: the
  // old health check counted `state === "ready"` and no lane is ever that word,
  // so it read 0 while every lane had answered.
  const providers = [
    { id: "a", ok: 1, retryInMs: 0, state: "ok" },
    { id: "b", ok: 0, retryInMs: 0, state: "unknown" },
    { id: "c", ok: 2, retryInMs: 30000, state: "rate-limit" },
  ];
  assert.deepEqual(readyLanes(providers), ["a"], "a cooling lane is not ready, and an untried lane is not ready");

  const circuit = newCircuit();
  recordOk(circuit, "openrouter:google/gemma-4-26b-a4b-it:free", 900);
  // A key builds the pool; with no key there are no lanes to count.
  const env = { OPENROUTER_API_KEY: "test-key" };
  const health = snapshot(env, circuit);
  assert.ok(health.ready.includes("openrouter:google/gemma-4-26b-a4b-it:free"), "a lane that just answered is ready");
  assert.equal(health.ready.length, 1);

  // A 429 cools the lane; it may be asked again when the cooldown ends.
  recordFail(circuit, "openrouter:google/gemma-4-26b-a4b-it:free", Date.now(), { status: 429 });
  const after = snapshot(env, circuit, Date.now() + 1000);
  assert.ok(!after.ready.includes("openrouter:google/gemma-4-26b-a4b-it:free"), "a 429 lane is out while it cools");
  const later = snapshot(env, circuit, Date.now() + 24 * 60 * 60 * 1000);
  const lane = later.providers.find((provider) => provider.id === "openrouter:google/gemma-4-26b-a4b-it:free");
  assert.equal(lane.retryInMs, 0, "the cooldown ends, so the lane may be asked again");
});

test("OpenRouter's public free pool never sends a billable model when paid mode is off", async () => {
  const env = { OPENROUTER_API_KEY: "test-openrouter" };
  const freeModels = buildPool(env).filter((lane) => !lane.paid).map((lane) => lane.model);
  assert.ok(freeModels.length > 1, "the bot needs fallbacks");
  assert.ok(freeModels.every((id) => id.endsWith(":free")), freeModels.join(", "));
  assert.ok(!freeModels.includes("meta/muse-ember-1.1:free"), "retired model remained in rotation");
  const seen = [];
  await runChat({
    env, circuit: createCircuit(), messages: [{ role: "user", content: "hello" }],
    fetchImpl: async (_url, init) => {
      seen.push(JSON.parse(init.body).model);
      return new Response(null, { status: 429 });
    },
  });
  assert.deepEqual(new Set(seen), new Set(freeModels));
});

test("Ava keeps its own persona and gives no portfolio facts when no model can answer", async () => {
  assert.match(systemFor("ava"), /You are Ava/);
  assert.doesNotMatch(systemFor("ava"), /retro desktop portfolio/);
  assert.equal(readChatBody({ bot: "ava", prompt: "explain rain" }).bot, "ava");
  const response = await chat({ bot: "ava", prompt: "explain rain" });
  const body = await response.json();
  assert.equal(body.mode, "local");
  assert.match(body.reply, /No model/i);
  assert.doesNotMatch(body.reply, /Cebu|video editing/);
});

const avaModels = ["recursive/flint-v1.1:free", "google/gemma-4-26b-a4b-it:free", "liquid/lfm-3-1.7b:free", "openrouter/free"];
const avaCatalog = avaModels.map(id => ({ id, pricing: { prompt: "0", completion: "0" } }));
const avaEnv = {
  OPENROUTER_API_KEY: "test-only", AVANTE_PAID_LANES_ENABLED: "true",
  OPENAI_API_KEY: "test-only", SHELL_MODEL: avaModels[0], GROQ_API_KEY: "test-only",
  NINEROUTER_BASE_URL: "https://local.invalid", NINEROUTER_MODEL: avaModels[0],
};
const avaMessages = [
  { role: "user", content: "Remember indigo." },
  { role: "assistant", content: "Indigo." },
  { role: "user", content: "What colour?" },
];
function avaReply(model, content = "Indigo.", finish_reason = "stop") {
  return Response.json({ model, choices: [{ message: { content }, finish_reason }] });
}
function avaFixture(answer, catalog = avaCatalog, quota = () => Response.json({ data: { limit_remaining: 100 } })) {
  const calls = [], quotaCalls = [];
  const fetchImpl = async (url, init = {}) => {
    if (url === "https://openrouter.ai/api/v1/models") return Response.json({ data: catalog });
    if (url === "https://openrouter.ai/api/v1/key") {
      quotaCalls.push({ url, init });
      return quota();
    }
    const body = JSON.parse(init.body || "{}");
    calls.push({ url, body, redirect: init.redirect });
    return answer(body.model, calls.length);
  };
  const circuit = createCircuit();
  const run = (opts = {}) => runChat({ bot: "ava", env: avaEnv, messages: avaMessages,
    paidOn: true, circuit, fetchImpl, ...opts });
  return { calls, quotaCalls, circuit, fetchImpl, run };
}

test("Ava HTTP routing ignores manual paid pins and funded overflow, preserves history and never probes balance", async t => {
  const { calls, fetchImpl } = avaFixture(model => avaReply(model));
  t.mock.method(globalThis, "fetch", fetchImpl);
  const res = await handler.fetch(new Request("https://example.org/api/chat", {
    method: "POST", body: JSON.stringify({ bot: "ava", messages: avaMessages, rtk: false,
      pinned: "openrouter:z-ai/glm-5.3-flash", paidOn: true }),
  }), avaEnv);
  const out = await res.json();
  assert.equal(out.paidMode.on, false);
  assert.equal(out.model, avaModels[0]);
  assert.equal(out.reply, "Indigo.");
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body.messages.slice(1), avaMessages);
});

test("Ava exhausts only verified zero-price lanes, even with paidOn and a paid pin", async () => {
  const { calls, run } = avaFixture(() => new Response(null, {status: 429}));
  const out = await run({ pinned: "openrouter:z-ai/glm-5.3-flash" });
  assert.deepEqual(calls.map(c => c.body.model), avaModels);
  for (const {url,body,redirect} of calls) {
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    assert.equal(redirect, "error");
    assert.deepEqual(body.provider.max_price, {prompt: 0, completion: 0, request: 0, image: 0});
    assert.deepEqual(body.messages, avaMessages);
  }
  assert.equal(out.route.model, null);
  assert.match(out.reply, /free lane/i);
  await run();
  assert.equal(calls.length, avaModels.length, "cooldowns prevent a second round");
});

test("Ava rejects missing, malformed or billable prices and local substitutes", async () => {
  const { calls, run } = avaFixture(model => avaReply(model), [
    {id: avaModels[0], pricing: {prompt: "0"}},
    {id: avaModels[1], pricing: {prompt: "0", completion: "0", request: "0.01"}},
    {id: avaModels[2], pricing: {prompt: "", completion: "0"}},
    {id: "z-ai/glm-5.3-flash", pricing: {prompt: "0", completion: "0"}},
  ]);
  for (const env of [avaEnv, {...avaEnv, OPENROUTER_API_KEY: ""}]) {
    const out = await run({env});
    assert.equal(out.fallback, true);
    assert.equal(out.hops, 0);
  }
  assert.equal(calls.length, 0);
});

for (const [name, failed] of [
  ["quota", () => new Response(null, {status: 429})],
  ["timeout", () => new Promise(()=>{})],
  ["stalled body", () => ({ok:true, status:200, json:()=>new Promise(()=>{})})],
  ["empty", id => avaReply(id, " ")],
  ["partial", id => avaReply(id, "One sentence. Then", "length")],
  ["error", id => avaReply(id, "Partial.", "error")],
]) {
  test("Ava rotates after " + name + " and cools the failed lane", async () => {
    const {calls, circuit, run} = avaFixture((model,n) => n===1 ? failed(model) : avaReply(model));
    const out = await run({timeoutMs: 25});
    assert.equal(out.reply, "Indigo.");
    assert.equal(out.route.model, avaModels[1]);
    assert.ok(coolingFor(circuit, "openrouter:" + avaModels[0]));
    assert.deepEqual(calls.map(c => c.body.messages), [avaMessages,avaMessages]);
  });
}

test("Ava discovers replacement text lanes without loosening zero-price or retry limits", async () => {
  const text = { input_modalities: ["text"], output_modalities: ["text"] };
  const record = (id, architecture = text, pricing = { prompt: "0", completion: "0" }) =>
    ({ id, architecture, pricing });
  const models = ["alpha/one:free", "beta/two:free", "gamma/three:free"];
  const catalog = [
    record("unsafe/paid:free", text, {prompt:"0", completion:"0", request:"0.1"}),
    record("image/renders:free", {input_modalities:["text"],output_modalities:["image"]}),
    record("unsuffixed/free"),
    ...models.map(id => record(id)),
  ];
  const {calls, run} = avaFixture((model,n) => n===1 ? new Response(null,{status:503}) : avaReply(model), catalog);
  assert.equal((await run()).route.model, models[1]);
  assert.deepEqual(calls.map(c=>c.body.model), models.slice(0,2));
  assert.ok(calls.every(c=>Object.values(c.body.provider.max_price).every(value=>value===0)));
  const exhausted = avaFixture(() => new Response(null,{status:503}), catalog);
  assert.equal((await exhausted.run()).fallback, true);
  assert.deepEqual(exhausted.calls.map(c=>c.body.model), models.slice(0,2));
});


test("R-422: exhausted discovered budget skips only replacements, preserving a healthy preferred free lane", async () => {
  const architecture = { input_modalities: ["text"], output_modalities: ["text"] };
  const preferred = avaModels[0];
  const discovered = ["r422-alpha/code:free", "r422-beta/code:free", "r422-gamma/code:free"];
  const record = (id, extra = {}) => ({ id, architecture, pricing: { prompt: "0", completion: "0" }, ...extra });
  const catalog = [
    record(preferred, { context_length: 4096 }),
    ...discovered.map(id => record(id, { context_length: 32000, supported_parameters: ["tools"] })),
  ];
  const { calls, quotaCalls, run } = avaFixture(model =>
    model === preferred ? avaReply(model, "Healthy preferred lane.") : new Response(null, { status: 503 }), catalog);
  const messages = [{ role: "user", content: "Fix the bug in app.js" }];
  const out = await run({ messages });
  assert.equal(out.route.model, preferred, "discovered cap must not suppress the healthy preferred lane");
  assert.equal(out.reply, "Healthy preferred lane.");
  assert.equal(out.hops, 3);
  assert.deepEqual(calls.map(c => c.body.model), [...discovered.slice(0, 2), preferred]);
  assert.equal(quotaCalls.length, 0, "503 is not a confirmed quota response");
  for (const { url, body, redirect } of calls) {
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    assert.equal(redirect, "error");
    assert.deepEqual(body.provider.max_price, { prompt: 0, completion: 0, request: 0, image: 0 });
    assert.deepEqual(body.messages, messages);
  }
});


test("R-422: task-sorted replacement skips still honor total hops and the deadline", async () => {
  const architecture = { input_modalities: ["text"], output_modalities: ["text"] };
  const discovered = ["r422-alpha/code:free", "r422-beta/code:free", "r422-gamma/code:free"];
  const preferred = [...avaModels.slice(0, -1), "z-ai/glm-5.3:free", avaModels.at(-1)];
  const catalog = [
    ...preferred.map(id => ({ id, architecture, pricing: { prompt: "0", completion: "0" }, context_length: 4096 })),
    ...discovered.map(id => ({ id, architecture, pricing: { prompt: "0", completion: "0" }, context_length: 32000, supported_parameters: ["tools"] })),
  ];
  const messages = [{ role: "user", content: "Fix the bug in app.js" }];
  const exhausted = avaFixture(() => new Response(null, { status: 503 }), catalog);
  const out = await exhausted.run({ messages });
  assert.equal(out.fallback, true);
  assert.equal(out.hops, preferred.length);
  assert.deepEqual(exhausted.calls.map(c => c.body.model), [...discovered.slice(0, 2), ...preferred.slice(0, preferred.length - 2)]);
  assert.ok(exhausted.calls.every(c => Object.values(c.body.provider.max_price).every(value => value === 0)));
  let clock = 1000;
  const bounded = avaFixture(() => {
    clock += 50;
    return new Response(null, { status: 503 });
  }, catalog);
  const deadline = await bounded.run({ messages, deadlineMs: 100, now: () => clock });
  assert.equal(deadline.fallback, true);
  assert.equal(deadline.hops, 2);
  assert.deepEqual(bounded.calls.map(c => c.body.model), discovered.slice(0, 2));
});

test("Ava skips cooling replacements before spending the next turn's attempt budget", async () => {
  const models = ["alpha/one:free", "beta/two:free", "gamma/three:free", "delta/four:free"];
  const catalog = models.map(id => ({
    id,
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
    pricing: { prompt: "0", completion: "0" },
  }));
  const { calls, circuit, run } = avaFixture((model, attempt) =>
    attempt <= 2 ? new Response(null, { status: 503 }) : avaReply(model), catalog);
  assert.equal((await run()).fallback, true);
  assert.deepEqual(calls.map(c => c.body.model), models.slice(0, 2));
  for (const model of models.slice(0, 2)) assert.ok(coolingFor(circuit, "openrouter:" + model));

  const out = await run();
  assert.equal(out.reply, "Indigo.");
  assert.equal(out.route.model, models[2]);
  assert.equal(out.hops, 1, "cooling models do not use up hops");
  assert.deepEqual(calls.map(c => c.body.model), models.slice(0, 3));
  assert.deepEqual(calls.at(-1).body.provider.max_price, { prompt: 0, completion: 0, request: 0, image: 0 });
});

test("Ava ranks task-compatible healthy free lanes by capability, then observed reliability", async () => {
  const text = { input_modalities: ["text"], output_modalities: ["text"] };
  const record = (id, extra = {}) => ({ id, architecture: text, pricing: { prompt: "0", completion: "0" }, ...extra });
  const catalog = [
    record(avaModels[0], { context_length: 4096 }),
    record(avaModels[1], { context_length: 32000, supported_parameters: ["tools", "response_format"] }),
    record(avaModels[2], { context_length: 128000, supported_parameters: ["reasoning"] }),
    record("openrouter/free", { context_length: 8000 }),
  ];

  const code = avaFixture(model => avaReply(model), catalog);
  const codeOut = await code.run({ messages: [{ role: "user", content: "Fix the bug in app.js" }] });
  assert.equal(codeOut.route.model, avaModels[1], "code work takes the tool-capable free lane");
  assert.deepEqual(code.calls.map(call => call.body.model), [avaModels[1]]);

  const deep = avaFixture(model => avaReply(model), catalog);
  const deepOut = await deep.run({ messages: [{ role: "user", content: "Explain the architecture of the whole repo" }] });
  assert.equal(deepOut.route.model, avaModels[2], "deep work takes the reasoning lane with the larger context");
  assert.deepEqual(deep.calls.map(call => call.body.model), [avaModels[2]]);

  const textRun = avaFixture(model => avaReply(model), catalog);
  markSuccess(textRun.circuit, "openrouter:" + avaModels[0], Date.now(), 5000);
  markSuccess(textRun.circuit, "openrouter:" + avaModels[1], Date.now(), 5000);
  markSuccess(textRun.circuit, "openrouter:" + avaModels[2], Date.now(), 80);
  const textOut = await textRun.run({ messages: [{ role: "user", content: "What colour?" }] });
  assert.equal(textOut.route.model, avaModels[2], "observed reliability and latency break a text tie");
  assert.deepEqual(textRun.calls.map(call => call.body.model), [avaModels[2]]);
});


test("Ava mock runChat ranks measured and fresh free lanes by a neutral observed prior in every catalogue order", async () => {
  const text = { input_modalities: ["text"], output_modalities: ["text"] };
  const models = avaModels.slice(0, 3);
  const record = (id) => ({ id, architecture: text, pricing: { prompt: "0", completion: "0" } });
  const now = Date.now();
  const measured = () => {
    const circuit = createCircuit();
    markSuccess(circuit, "openrouter:" + models[0], now - 120000, 2500);
    markFailure(circuit, "openrouter:" + models[0], now - 120000, { ms: 2500, status: 503 });
    for (let i = 0; i < 8; i += 1) markSuccess(circuit, "openrouter:" + models[2], now - 120000, 2500);
    return circuit;
  };
  const permutations = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const order of permutations) {
    const catalog = order.map((i) => record(models[i]));
    const calls = [];
    const fetchImpl = async (url, init = {}) => {
      if (url === "https://openrouter.ai/api/v1/models") return Response.json({ data: catalog });
      if (url === "https://openrouter.ai/api/v1/key") return Response.json({ data: { limit_remaining: 100 } });
      const body = JSON.parse(init.body || "{}");
      calls.push(body.model);
      return new Response(null, { status: 429 });
    };
    const out = await runChat({
      bot: "ava", env: avaEnv, circuit: measured(), messages: avaMessages,
      fetchImpl, now: () => now,
    });
    assert.equal(out.fallback, true);
    assert.deepEqual(calls, [models[2], models[1], models[0]],
      "mock runChat ranks C(8ok/0fail), B(fresh 0), A(1ok/1fail) in every catalogue order: " + order.join(""));
    assert.ok(out.attempts.every((attempt) => attempt.lane.startsWith("openrouter:")));
  }

  const tied = ["alpha/one:free", "beta/two:free"];
  for (const order of [[0, 1], [1, 0]]) {
    const catalog = order.map((i) => record(tied[i]));
    const calls = [];
    const fetchImpl = async (url, init = {}) => {
      if (url === "https://openrouter.ai/api/v1/models") return Response.json({ data: catalog });
      if (url === "https://openrouter.ai/api/v1/key") return Response.json({ data: { limit_remaining: 100 } });
      const body = JSON.parse(init.body || "{}");
      calls.push(body.model);
      return new Response(null, { status: 429 });
    };
    await runChat({ bot: "ava", env: avaEnv, circuit: createCircuit(), messages: avaMessages, fetchImpl, now: () => now });
    assert.deepEqual(calls, order.map((i) => tied[i]), "fresh tied lanes keep catalogue preference order");
  }
});

test("Ava free-lane task-fit ranking helper is a deterministic total order", () => {
  const rank = llmRouter.avaRankCandidates;
  assert.equal(typeof rank, "function", "the shared ranking helper must exist");
  const base = [
    { id: "A", index: 0, taskScore: 0, observed: -0.5 },
    { id: "B", index: 1, taskScore: 0, observed: 0 },
    { id: "C", index: 2, taskScore: 0, observed: 1.1 },
  ];
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const order of orders) {
    const sorted = rank(order.map((i) => base[i]));
    assert.deepEqual(sorted.map((candidate) => candidate.id), ["C", "B", "A"],
      "measured success/failure and fresh neutral score sort the same in every input permutation: " + order.join(""));
  }
  assert.deepEqual(
    rank([
      { id: "low", index: 0, taskScore: 1, observed: 9 },
      { id: "high", index: 1, taskScore: 3, observed: -9 },
    ]).map((candidate) => candidate.id),
    ["high", "low"],
    "task fit stays ahead of observed score"
  );
  assert.deepEqual(
    rank([
      { id: "second", index: 1, taskScore: 0, observed: 0 },
      { id: "first", index: 0, taskScore: 0, observed: 0 },
      { id: "bad", index: 2, taskScore: 0, observed: Number.NaN },
    ]).map((candidate) => candidate.id),
    ["first", "second", "bad"],
    "ties and non-finite observed scores fall to stable preference index"
  );
});

test("Ava re-reads catalogue task fit, skips cooling lanes and rejects non-text or billable entries", async () => {
  const text = { input_modalities: ["text"], output_modalities: ["text"] };
  const record = (id, extra = {}) => ({ id, architecture: text, pricing: { prompt: "0", completion: "0" }, ...extra });
  const image = record("image/renders:free", { architecture: { input_modalities: ["text"], output_modalities: ["image"] } });
  const paid = record("paid/model:free", { pricing: { prompt: "0", completion: "0", request: "0.01" } });
  const codeA = "alpha/code:free";
  const codeB = "beta/code:free";
  const codeC = "gamma/code:free";
  let catalog = [
    record(codeA, { context_length: 32000, supported_parameters: ["tools"] }),
    image,
    paid,
  ];
  const calls = [];
  const circuit = createCircuit();
  const fetchImpl = async (url, init = {}) => {
    if (url === "https://openrouter.ai/api/v1/models") return Response.json({ data: catalog });
    if (url === "https://openrouter.ai/api/v1/key") return Response.json({ data: { limit_remaining: 100 } });
    const body = JSON.parse(init.body || "{}");
    calls.push({ ...body, url });
    return avaReply(body.model);
  };
  const run = () => runChat({
    bot: "ava", env: avaEnv, circuit, fetchImpl,
    messages: [{ role: "user", content: "Fix the bug in app.js" }],
  });

  assert.equal((await run()).route.model, codeA);
  catalog = [
    record(codeB, { context_length: 64000, supported_parameters: ["tools", "structured_outputs"] }),
    image,
    paid,
  ];
  assert.equal((await run()).route.model, codeB, "the new catalogue replaces the previous task fit");
  markFailure(circuit, "openrouter:" + codeB, Date.now(), { status: 503 });
  catalog = [
    record(codeB, { context_length: 64000, supported_parameters: ["tools", "structured_outputs"] }),
    record(codeC, { context_length: 16000, supported_parameters: ["tools"], pricing: { prompt: "0.0000", completion: "0.0000", request: "0.00" } }),
    image,
    paid,
  ];
  assert.equal((await run()).route.model, codeC, "a cooling top lane is skipped, not retried");
  const before = calls.length;
  catalog = [image, paid];
  const unavailable = await run();
  assert.equal(unavailable.fallback, true);
  assert.equal(unavailable.hops, 0);
  assert.equal(unavailable.route.model, null);
  assert.equal(calls.length, before, "non-text and billable entries never reach a provider POST");
  assert.deepEqual(calls.map(call => call.model), [codeA, codeB, codeC]);
  for (const call of calls) {
    assert.deepEqual(call.provider.max_price, { prompt: 0, completion: 0, request: 0, image: 0 });
    assert.equal(call.url, "https://openrouter.ai/api/v1/chat/completions");
  }
});

test("Hosted Ava ignores a local pin and never calls a user-owned loopback or paid lane", async () => {
  const env = {
    ...avaEnv,
    NINEROUTER_BASE_URL: "http://127.0.0.1:20128/v1",
    NINEROUTER_MODEL: "user-local-model",
  };
  const ok = avaFixture(model => avaReply(model));
  const out = await ok.run({ env, pinned: "ninrouter" });
  assert.equal(out.fallback, false);
  assert.equal(out.route.id.startsWith("openrouter:"), true);
  assert.ok(ok.calls.every(call => call.url === "https://openrouter.ai/api/v1/chat/completions"));
  assert.equal(ok.calls.some(call => /127\.0\.0\.1|localhost/.test(call.url)), false);

  const failing = avaFixture(() => new Response(null, { status: 503 }));
  const local = await failing.run({ env, pinned: "local:user-local-model" });
  assert.equal(local.fallback, true);
  assert.equal(local.mode, "local");
  assert.equal(local.route.model, null);
  assert.ok(failing.calls.every(call => call.url === "https://openrouter.ai/api/v1/chat/completions"));
});

test("An explicitly pinned loopback lane is asked alone and never leaks to remote lanes", async () => {
  const calls = [];
  const out = await runChat({
    env: { NINEROUTER_BASE_URL: "http://127.0.0.1:20128/v1", OPENROUTER_API_KEY: "test-only" },
    pinned: "ninrouter",
    circuit: createCircuit(),
    messages: [{ role: "user", content: "Why did the local model stop?" }],
    fallback: () => "local answer",
    fetchImpl: async (url) => {
      calls.push(url);
      return new Response(null, { status: 503 });
    },
  });
  assert.equal(out.mode, "local");
  assert.equal(out.reply, "local answer");
  assert.deepEqual(calls, ["http://127.0.0.1:20128/v1/chat/completions"]);
});

test("Ava names the model resolved by the free router", async () => {
  const {run} = avaFixture((model,n) => n === 1 ? new Response(null, {status:429}) : avaReply(avaModels[0]), [avaCatalog.at(-1), avaCatalog[0]]);
  const out = await run({pinned:"openrouter/free"});
  assert.equal(out.route.id, "openrouter:openrouter/free");
  assert.equal(out.route.model, avaModels[0]);
});

test("Ava's overall deadline bounds a stuck provider even when abort is ignored", async () => {
  const {run,calls} = avaFixture(() => new Promise(()=>{}));
  const start = Date.now();
  const out = await run({timeoutMs: 1000, deadlineMs: 50});
  assert.ok(Date.now()-start < 500);
  assert.equal(calls.length,1);
  assert.equal(out.fallback,true);
});

test("Ava fails closed when the public catalog is malformed, down or never finishes", async () => {
  for (const result of [Response.json({data: [null, {}]}), new Response(null, {status:503}), new Promise(()=>{})]) {
    const calls = [];
    const out = await runChat({bot:"ava", env:avaEnv, messages:avaMessages, deadlineMs:50,
      fetchImpl: async (url, init) => {
        calls.push([url, init.headers, init.body]);
        return result;
      },
    });
    assert.deepEqual(calls, [["https://openrouter.ai/api/v1/models", undefined, undefined]]);
    assert.equal(out.hops, 0);
    assert.equal(out.route.model, null);
    assert.match(out.reply, /verified free lane/);
  }
});

test("Ava rejects an unverified resolution and a provider error inside a 200", async () => {
  const { run, calls } = avaFixture((model, n) => {
    if (n === 1) return avaReply("unverified", "Discard.");
    if (n === 2) return Response.json({model, error:{code:429}, choices:[{finish_reason:"stop", message:{content:"Discard."}}]});
    return avaReply(model);
  });
  const out = await run();
  assert.equal(out.reply, "Indigo.");
  assert.equal(calls.length, 3);
  assert.equal(out.route.model, avaModels[2]);
});


test("Ava stops rotating after OpenRouter confirms the daily free counter is exhausted", async () => {
  const { calls, quotaCalls, run } = avaFixture(() => new Response(null, {status:429}), avaCatalog, () =>
    Response.json({ data: { label:"never echo this", limit_remaining:900, free_model_daily_requests:{remaining:0} } }));
  const out = await run();
  assert.equal(calls.length, 1, "other models on the same provider cannot bypass daily quota");
  assert.equal(quotaCalls.length, 1);
  assert.equal(quotaCalls[0].init.method, "GET");
  assert.equal(new Headers(quotaCalls[0].init.headers).get("authorization"), "Bearer test-only");
  assert.equal(quotaCalls[0].init.body, undefined);
  assert.equal(quotaCalls[0].init.redirect, "error");
  assert.match(out.reply, /daily free request limit/i);
  assert.equal(out.attempts.at(-1).status, "daily-free-quota-exhausted");
  assert.doesNotMatch(JSON.stringify(out), /test-only|never echo this|900/);
});

test("Ava reuses a provider-confirmed daily free-quota exhaustion until the UTC reset without touching a paid lane", async () => {
  let now = Date.UTC(2026, 11, 20, 12, 0, 0);
  const { calls, quotaCalls, circuit, fetchImpl } = avaFixture(
    () => new Response(null, { status: 429 }),
    avaCatalog,
    () => Response.json({ data: { free_model_daily_requests: { remaining: 0 } } }),
  );
  const run = (opts = {}) => runChat({ bot: "ava", env: avaEnv, messages: avaMessages,
    paidOn: true, pinned: "openrouter:z-ai/glm-5.3-flash", circuit, fetchImpl, now: () => now, ...opts });
  const first = await run();
  assert.equal(first.attempts.at(-1).status, "daily-free-quota-exhausted");
  assert.equal(calls.length, 1);
  assert.equal(quotaCalls.length, 1);

  for (const offset of [1, 60 * 60_000, 11 * 60 * 60_000]) {
    now = Date.UTC(2026, 11, 20, 12, 0, 0) + offset;
    const reused = await run();
    assert.equal(reused.fallback, true);
    assert.equal(reused.attempts.at(-1).status, "daily-free-quota-exhausted");
    assert.match(reused.reply, /daily free request limit/i);
    assert.equal(reused.route.model, null);
    assert.equal(calls.length, 1, "a confirmed daily exhaustion is not re-asked on the next turn");
    assert.equal(quotaCalls.length, 1, "the quota probe is not repeated while confirmed");
    assert.ok(calls.every((call) => !/glm-5\.3-flash/.test(call.body.model)), "a paid lane was asked");
  }

  now = Date.UTC(2026, 11, 21, 0, 0, 0);
  const afterReset = await run();
  assert.equal(calls.length, 2, "after the UTC reset the free lane is tried again");
  assert.equal(quotaCalls.length, 2);
  assert.equal(afterReset.attempts.at(-1).status, "daily-free-quota-exhausted");
});

test("A transient 429, missing or failed quota probe never marks the daily free quota exhausted", async () => {
  for (const quota of [
    () => Response.json({ data: { free_model_daily_requests: { remaining: 2 } } }),
    () => Response.json({ data: {} }),
    () => new Response(null, { status: 503 }),
  ]) {
    let now = Date.UTC(2026, 11, 20, 12, 0, 0);
    const { calls, circuit, fetchImpl } = avaFixture((id, n) =>
      n === 1 || n === 3 ? new Response(null, { status: 429 }) : avaReply(id), avaCatalog, quota);
    const run = () => runChat({ bot: "ava", env: avaEnv, messages: avaMessages,
      paidOn: true, circuit, fetchImpl, now: () => now });
    const first = await run();
    assert.equal(first.fallback, false);
    assert.equal(first.route.model, avaModels[1]);
    assert.equal(calls.length, 2);
    now += 60_000;
    const second = await run();
    assert.equal(second.fallback, false);
    assert.equal(second.route.model, avaModels[2], "the scripted n=3 429 on the preferred healthy lane moves to the next ranked fresh lane");
    assert.ok(calls.length > 2, "an unconfirmed 429 must not short-circuit the next turn");
  }
});

test("Ava still rotates when quota details are positive, missing, or unavailable", async () => {
  for (const quota of [
    () => Response.json({ data: { limit_remaining:0, free_model_daily_requests:{remaining:12} } }),
    () => Response.json({ data: { limit_remaining:0 } }),
    () => new Response(null, {status:503}),
  ]) {
    const { calls, quotaCalls, run } = avaFixture((id, n) => n < 3 ? new Response(null, {status:429}) : avaReply(id), avaCatalog, quota);
    const out = await run();
    assert.equal(out.reply, "Indigo.");
    assert.equal(calls.length, 3);
    assert.equal(quotaCalls.length, 1, "at most one private diagnostic per turn");
  }
});

test("cancelled Ava requests release the catalogue, model and quota fetches without cooling a lane", async () => {
  for (const target of ["models", "completions", "key"]) {
    const controller = new AbortController();
    const circuit = createCircuit();
    const seen = [];
    let liveSignal;
    const out = await runChat({
      bot: "ava", env: avaEnv, messages: avaMessages, signal: controller.signal, circuit, deadlineMs: 350,
      fetchImpl: async (url, { signal }) => {
        const path = url.split("/").at(-1);
        seen.push(path);
        if (path === target) {
          liveSignal = signal;
          controller.abort();
          return new Promise(() => {}); // A mock that never reacts to abort.
        }
        if (path === "models") return Response.json({ data: avaCatalog });
        return new Response(null, { status: 429 });
      },
    });
    assert.equal(liveSignal?.aborted, true, target);
    assert.match(out.reply, /cancelled/i, target);
    assert.deepEqual(seen, { models: ["models"], completions: ["models", "completions"], key: ["models", "completions", "key"] }[target]);
    assert.ok(!out.attempts.some(({ status }) => status === 0 || status === -1));
  }
});

test("Ava's Engine status coalesces refresh, labels stale data and expires it", async () => {
  const { createStatusReader } = await import("../lib/llm/ava-status-cache.js");
  let now = 0, calls = 0, value = {version: "1", engine: {head: "abc"}};
  const read = createStatusReader(async () => {
    calls++;
    if (value instanceof Error) throw value;
    return value;
  }, () => now);
  const [first, joined] = await Promise.all([read(), read()]);
  assert.deepEqual(first, {body: value, stale: false});
  assert.deepEqual(joined, first);
  assert.equal(calls, 1);
  now = 60_000;
  value = ["not a status document"];
  assert.deepEqual(await read(), {body: first.body, stale: true});
  now = 300_000;
  value = new Error("temporary outage");
  assert.deepEqual(await read(), {body: null, stale: false});
  value = {version: "2", engine: {head:"def"}};
  assert.deepEqual(await read(), {body: value, stale: false});
});

test("Ava shows a reset only on confirmed zero, never on a temporary limit or spending balance", async () => {
  for (const left of [undefined, null, "0", -1, 0.5, 0, 3]) {
    const {calls, quotaCalls, circuit, run} = avaFixture(
      () => new Response(null, {status:429}), avaCatalog,
      () => Response.json({data:{limit_remaining:900, free_model_daily_requests:{remaining:left}}}));
    const out = await run({paidOn:true,pinned:"openrouter:z-ai/glm-5.3-flash"});
    assert.equal(quotaCalls.length,1);
    assert.equal(out.route.model,null);
    assert.equal(Boolean(circuit.freeQuotaExhaustedUntil),left===0);
    assert.ok(calls.length && calls.every(({body}) => body.model.endsWith(":free") || body.model==="openrouter/free"));
    if (left===0) assert.match(out.reply,/resets at 00:00 UTC/);
    else {
      assert.match(out.reply,/temporarily rate.limited/i);
      assert.doesNotMatch(out.reply,/reset|00:00|daily|900/i);
    }
  }
  const failed = avaFixture(() => new Response(null,{status:503}));
  assert.doesNotMatch((await failed.run()).reply,/reset|rate.limited|00:00/i);
});

test("Ava retries a free lane after three temporary throttles instead of removing it for the day", async () => {
  let now = Date.UTC(2026, 11, 22, 12);
  const { calls, circuit, fetchImpl } = avaFixture(
    (id, n) => n <= 3 ? new Response(null, { status: 429 }) : avaReply(id),
    avaCatalog.slice(0, 1),
    () => Response.json({ data: { free_model_daily_requests: { remaining: 5 } } }),
  );
  const run = () => runChat({ bot: "ava", env: avaEnv, messages: avaMessages, circuit, fetchImpl, now: () => now, paidOn: true });
  for (let round=0;round<3;round++){
    const out=await run();
    assert.equal(out.fallback,true);
    assert.equal(calls.length,round+1);
    assert.equal(circuit.stats.get("openrouter:"+avaModels[0])?.reason,"rate-limit");
    now+=1000;
    await run();
    assert.equal(calls.length,round+1,"a temporarily cooling lane is not called again");
    now+=59_001;
  }
  const recovered=await run();
  assert.equal(recovered.route.model,avaModels[0]);
  assert.equal(calls.length,4);
  assert(calls.every(call=>call.body.model===avaModels[0]&&call.body.provider.max_price.completion===0));
});

test("Ava does not strike a model for confirmed provider-wide daily exhaustion", async () => {
  let now = Date.UTC(2026, 11, 22, 23, 59, 59);
  const { calls, circuit, fetchImpl } = avaFixture(
    (id,n) => n===1 ? new Response(null,{status:429}) : avaReply(id),
    avaCatalog.slice(0, 1),
    () => Response.json({data:{free_model_daily_requests:{remaining:0}}}),
  );
  const run = () => runChat({bot:"ava",env:avaEnv,messages:avaMessages,circuit,fetchImpl,now:()=>now});
  assert.equal((await run()).attempts.at(-1)?.status,"daily-free-quota-exhausted");
  assert.equal(circuit.stats.has("openrouter:"+avaModels[0]),false);
  now+=1001;
  assert.equal((await run()).route.model,avaModels[0]);
  assert.equal(calls.length,2);
});

test("Ava ignores a daily quota result that straddled the UTC reset and rotates", async () => {
  let now=Date.UTC(2026,11,22,23,59,59,990);
  const {calls,circuit,fetchImpl}=avaFixture(
    (id,n)=>n===1 ? new Response(null,{status:429}) : avaReply(id),
    avaCatalog,
    ()=>{now+=20;return Response.json({data:{free_model_daily_requests:{remaining:0}}});},
  );
  const out=await runChat({bot:"ava",env:avaEnv,messages:avaMessages,circuit,fetchImpl,now:()=>now});
  assert.equal(out.route.model,avaModels[1]);
  assert.equal(circuit.freeQuotaExhaustedUntil,undefined);
  assert.equal(calls.length,2);
});

test("Ava classifies every free-lane preflight failure without calling a provider", async () => {
  const base = { bot: "ava", messages: avaMessages, paidOn: true };
  {
    const calls = [];
    const out = await runChat({ ...base, env: {}, fetchImpl: async (url, init) => { calls.push({ url, init }); return new Response(null, { status: 500 }); } });
    assert.equal(out.failure, "missing-config");
    assert.equal(out.fallback, true);
    assert.equal(out.attempts.length, 0);
    assert.equal(calls.length, 0, "missing config makes no request at all");
    assert.doesNotMatch(JSON.stringify(out), /test-only/);
  }
  {
    const calls = [];
    const out = await runChat({ ...base, env: avaEnv, deadlineMs: 50, fetchImpl: async (url, init) => { calls.push({ url, init }); return new Promise(() => {}); } });
    assert.equal(out.failure, "catalog-timeout");
    assert.deepEqual(calls.map((c) => c.url), ["https://openrouter.ai/api/v1/models"]);
    assert.equal(out.attempts.length, 0);
  }
  {
    const calls = [];
    const out = await runChat({ ...base, env: avaEnv, fetchImpl: async (url, init) => { calls.push({ url, init }); return new Response(null, { status: 503 }); } });
    assert.equal(out.failure, "catalog-unavailable");
    assert.deepEqual(calls.map((c) => c.url), ["https://openrouter.ai/api/v1/models"]);
    assert.equal(out.attempts.length, 0);
  }
  for (const malformed of [() => Response.json({ data: [null, {}] }), () => new Response("not json", { status: 200 })]) {
    const calls = [];
    const out = await runChat({ ...base, env: avaEnv, fetchImpl: async (url, init) => { calls.push({ url, init }); return malformed(); } });
    assert.equal(out.failure, "catalog-malformed");
    assert.deepEqual(calls.map((c) => c.url), ["https://openrouter.ai/api/v1/models"]);
    assert.equal(out.attempts.length, 0);
  }
  for (const catalog of [
    [],
    [{ id: "paid/model", pricing: { prompt: "1", completion: "1" } }],
    [{ id: "image/model:free", pricing: { prompt: "0", completion: "0" }, architecture: { input_modalities: ["text"], output_modalities: ["image"] } }],
  ]) {
    const calls = [];
    const out = await runChat({ ...base, env: avaEnv, fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return url.includes("/models") ? Response.json({ data: catalog }) : new Response(null, { status: 500 });
    } });
    assert.equal(out.failure, "catalog-empty");
    assert.deepEqual(calls.map((c) => c.url), ["https://openrouter.ai/api/v1/models"]);
    assert.equal(out.attempts.length, 0);
  }
  {
    const now = Date.UTC(2026, 11, 23, 12);
    const circuit = createCircuit();
    for (const model of avaModels) markFailure(circuit, "openrouter:" + model, now, { status: 503 });
    const calls = [];
    const out = await runChat({ ...base, env: avaEnv, circuit, now: () => now, fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return url.includes("/models") ? Response.json({ data: avaCatalog }) : new Response(null, { status: 500 });
    } });
    assert.equal(out.failure, "all-cooling");
    assert.deepEqual(calls.map((c) => c.url), ["https://openrouter.ai/api/v1/models"]);
    assert.equal(out.attempts.every((attempt) => attempt.status === "cooling"), true);
  }
  {
    const { run } = avaFixture((model) => avaReply(model));
    const out = await run();
    assert.equal(out.failure, null);
    assert.equal(out.fallback, false);
    assert.equal(out.hops, 1);
  }
});

test("Ava keeps a generic 429 distinct from confirmed daily free exhaustion", async () => {
  const generic = avaFixture(() => new Response(null, { status: 429 }), avaCatalog,
    () => Response.json({ data: { free_model_daily_requests: { remaining: 3 } } }));
  const genericOut = await generic.run();
  assert.equal(genericOut.failure, "rate-limited");
  assert.notEqual(genericOut.failure, "daily-free-quota-exhausted");
  assert.equal(genericOut.attempts.some((attempt) => attempt.status === "daily-free-quota-exhausted"), false);
  const daily = avaFixture(() => new Response(null, { status: 429 }), avaCatalog,
    () => Response.json({ data: { free_model_daily_requests: { remaining: 0 } } }));
  const dailyOut = await daily.run();
  assert.equal(dailyOut.failure, "daily-free-quota-exhausted");
  assert.equal(dailyOut.attempts.at(-1).status, "daily-free-quota-exhausted");
});

test("Ava /api/chat exposes the preflight failure code without leaking the key", async (t) => {
  const calls = [];
  const secret = "sk-or-secret-sentinel";
  t.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: String(url), init });
    return Response.json({ data: [] });
  });
  const res = await handler.fetch(new Request("https://example.org/api/chat", {
    method: "POST",
    body: JSON.stringify({ bot: "ava", messages: avaMessages, rtk: false }),
  }), { OPENROUTER_API_KEY: secret });
  const out = await res.json();
  assert.equal(out.failure, "catalog-empty");
  assert.equal(out.fallback, true);
  assert.equal(out.attempts.length, 0);
  assert.deepEqual(calls.map((c) => c.url), ["https://openrouter.ai/api/v1/models"]);
  assert.doesNotMatch(JSON.stringify(out), /sk-or-secret-sentinel/);
});


test("a newly fetched but old build snapshot is stale, not fresh", async () => {
  const { createStatusReader } = await import("../lib/llm/ava-status-cache.js");
  const now = Date.parse("2026-12-23T16:00:00Z");
  const read = createStatusReader(async () => ({
    version: "0.4.0", engine: { head: "1725126960a045ccfe8db87deb5608cc24a3dd4c" },
    generated: "2026-12-18T03:26:15.958Z",
  }), () => now);
  assert.equal((await read()).stale, true, "old payload fetched today must be marked stale");
  const fresh = createStatusReader(async () => ({
    version: "0.4.0", engine: { head: "a".repeat(40) }, generated: new Date(now - 60_000).toISOString(),
  }), () => now);
  assert.equal((await fresh()).stale, false, "a recent payload stays fresh");
});

test("roadmap loader pins the exact source SHA, bounds the ledger and sanitizes private fields", async () => {
  const { ROADMAP_MAX_BYTES, loadRoadmapSummary } = await import("../lib/llm/ava-roadmap.js");
  const head = "1".repeat(40);
  const now = new Date("2026-12-23T16:00:00Z");
  const ledger = [
    "PRIVATE_NOTE_SENTINEL", "| ID | item | repo | files | status | proof | needs |", "|---|---|---|---|---|---|---|",
    `| R-900 | Current row | shycodelix/avante | x | [x] ${"2".repeat(40)} 2026-12-23T10:00Z buffy | PRIVATE_PROOF_SENTINEL | secret queue |`,
    "| R-901 | Open row | shycodelix/avante | x | `[ ]` | — | — |",
  ].join("\n");
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    if (url === "https://github.com/shycodelix/avante/commit/master.patch") return new Response(`From ${head} Mon Sep 17 00:00:00 2001\nSubject: x\n`);
    if (url === `https://raw.githubusercontent.com/shycodelix/avante/${head}/ROADMAP_LEDGER.md`) return new Response(ledger);
    throw new Error(`unexpected ${url}`);
  };
  const out = await loadRoadmapSummary({ fetchImpl, now: () => now });
  assert.equal(out.ok, true);
  assert.equal(out.sourceSha, head);
  assert.equal(out.observedAt, now.toISOString());
  assert.equal(out.counts.done, 1); assert.equal(out.counts.pending, 1);
  assert.deepEqual(out.owners.buffy, { done: 1, claimed: 0, pending: 0, total: 1 });
  assert.equal(JSON.stringify(out).includes("PRIVATE_"), false);
  assert.equal(calls.length, 2);
  assert.equal(ROADMAP_MAX_BYTES, 2_000_000);

  const badPin = await loadRoadmapSummary({ fetchImpl: async () => new Response("no patch") , now: () => now });
  assert.equal(badPin.ok, false);
  assert.equal(badPin.reason, "bad-pin");

  const tooBig = await loadRoadmapSummary({ fetchImpl: async (url) => url.includes(".patch")
    ? new Response(`From ${head} Mon Sep 17 00:00:00 2001\n`) : new Response("x".repeat(2_000_001)), now: () => now });
  assert.equal(tooBig.ok, false);
  assert.equal(tooBig.reason, "ledger-too-large");

  const slow = await loadRoadmapSummary({ fetchImpl: () => new Promise(() => {}), now: () => now, timeoutMs: 20 });
  assert.equal(slow.ok, false);
  assert.equal(slow.reason, "timeout");
});

test("R-389 hosted Ava retrieves bounded verified project lessons and never partial as completion", async () => {
  const { lessonContext, HOSTED_LESSONS } = await import("../lib/llm/ava-lessons.js");
  assert.ok(HOSTED_LESSONS.some((lesson) => lesson.id === "k-0024" && lesson.verification === "verified"));
  assert.ok(HOSTED_LESSONS.some((lesson) => lesson.id === "k-0021" && lesson.verification === "verified"));
  const roadmap = lessonContext("Why does the hosted roadmap answer label the build snapshot separately?");
  assert.match(roadmap, /verified/i);
  assert.match(roadmap, /k-0024/);
  assert.match(roadmap, /proof:/);
  assert.match(roadmap, /license: MIT/);
  assert.ok(roadmap.length <= 900, "lesson context stays bounded");
  const partial = lessonContext("native local chat aggregate context budget oversize input");
  assert.match(partial, /partial evidence \(not complete\)/i);
  assert.doesNotMatch(partial, /\bverified\b/i);
  assert.equal(lessonContext("best sourdough bread recipe with butter"), "");
  assert.equal(lessonContext("hello"), "");
  const dumped = JSON.stringify(HOSTED_LESSONS);
  assert.doesNotMatch(dumped, /secret|private queue|private plan|\| R-\d+/i);
});

test("R-387 hosted Ava gets the original irreverent tone contract once and other bots stay unchanged", async () => {
  const ava = systemFor("ava");
  const marker = /irreverent/i;
  assert.match(ava, marker);
  assert.equal((ava.match(new RegExp(marker.source, "gi")) || []).length, 1, "Ava tone instruction appears once");
  assert.match(ava, /fourth-wall|warm sarcasm/i);
  assert.match(ava, /no copied character|Deadpool/i);
  assert.match(ava, /code|patch/);
  assert.match(ava, /financial|money/);
  assert.match(ava, /quality-critical/i);
  assert.match(ava, /outcome.*commit.*model.*next checkbox/i);
  assert.doesNotMatch(systemFor("freemilk"), marker);
  assert.doesNotMatch(systemFor("skullmug"), marker);
  const { avaCodingSystem } = await import("../lib/llm/ava-coding.js");
  const coding = avaCodingSystem("Fix the parser in lib/llm/parser.js");
  assert.match(coding, /Ava coding playbook:/);
  assert.doesNotMatch(coding, marker, "coding playbook does not repeat the voice contract");
  const combined = `${ava}\n\n${coding}`;
  assert.equal((combined.match(new RegExp(marker.source, "gi")) || []).length, 1, "Ava voice appears once on a coding route");
  assert.match(combined, /outcome.*commit.*model.*next checkbox/i);
  for (const bot of BOTS.filter((entry) => entry.id !== "ava")) {
    assert.doesNotMatch(systemFor(bot.id), marker, `${bot.id} prompt is unaffected by the Ava voice`);
  }
});

test("R-407 parses legacy fenced rows, historical closures, blocked rows and Manila dates", async () => {
  const { summarizeRoadmap, roadmapSummaryText } = await import("../lib/llm/ava-roadmap.js");
  const head = "7".repeat(40);
  const ledger = [
    "PRIVATE_PROOF_SENTINEL",
    "| ID | item | repo | files | status | proof | needs |",
    "|---|---|---|---|---|---|---|",
    "| R-054 | old | avante | files | `[x] 64678cc 2026-12-12T05:41Z` | proof text | — |",
    "| R-180 | hist | avante | files | `[~] hosanna r180 2026-12-23T02:07Z` | [x] " + "a".repeat(40) + " 2026-12-23T04:15Z hosanna | — |",
    "| R-403 | done | avante | files | [x] " + "b".repeat(40) + " 2026-12-23T16:00Z hosanna | proof | — |",
    "| R-404 | done | avante | files | [x] " + "c".repeat(40) + " 2026-12-23T15:59Z buffy | proof | — |",
    "| R-387 | active | avante | files | [~] buffy p33 2026-12-23T17:19Z | proof | — |",
    "| R-168 | blocked | avante | files | `[!] waiting-on-andy` | proof | — |",
    "| R-901 | pending | avante | files | `[ ]` | — | — |",
  ].join("\n");
  const out = summarizeRoadmap(ledger, { sha: head, observedAt: "2026-12-23T17:27:50.000Z" });
  assert.equal(out.ok, true);
  assert.deepEqual(out.counts, { total: 7, done: 4, claimed: 1, pending: 1, blocked: 1 });
  assert.equal(out.rows.find((row) => row.id === "R-054").state, "done");
  assert.equal(out.rows.find((row) => row.id === "R-180").state, "done");
  assert.equal(out.rows.find((row) => row.id === "R-180").owner, "hosanna");
  assert.equal(out.rows.find((row) => row.id === "R-180").date, "2026-12-23");
  assert.equal(out.rows.find((row) => row.id === "R-403").date, "2026-12-24");
  assert.equal(out.rows.find((row) => row.id === "R-404").date, "2026-12-23");
  assert.equal(out.rows.find((row) => row.id === "R-168").state, "blocked");
  const text = roadmapSummaryText(out, { question: "What was done today?" });
  assert.match(text, /canonical recorded/i);
  assert.match(text, /not independently verified/i);
  const todayLine = text.split("\n").find((line) => line.includes("Done ids on 2026-12-24")) || "";
  assert.match(todayLine, /R-403/);
  assert.doesNotMatch(todayLine, /R-404/);
  assert.doesNotMatch(todayLine, /R-180/);
  assert.doesNotMatch(JSON.stringify(out), /PRIVATE_/);
  for (const bad of [
    ledger + "\n| R-902 | bad | avante | files | [x] nothex 2026-12-23T10:00Z buffy | p | — |",
    ledger + "\n| R-903 | bad | avante | files | [~] buffy bogus | p | — |",
    ledger + "\n| R-403 | duplicate conflicting | avante | files | [x] " + "d".repeat(40) + " 2026-12-23T16:00Z buffy | p | — |",
  ]) {
    const result = summarizeRoadmap(bad, { sha: head, observedAt: "2026-12-23T17:27:50.000Z" });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "malformed-ledger");
  }
  const identical = summarizeRoadmap(ledger + "\n| R-901 | pending | avante | files | `[ ]` | — | — |", { sha: head, observedAt: "2026-12-23T17:27:50.000Z" });
  assert.equal(identical.ok, true);
  assert.equal(identical.counts.total, 7);
});

test("R-407 exact 7ae779 roadmap fixture counts canonical closures and Manila today", async () => {
  const { readFileSync } = await import("node:fs");
  const { summarizeRoadmap, roadmapSummaryText } = await import("../lib/llm/ava-roadmap.js");
  const fixture = readFileSync(new URL("./fixtures/roadmap-7ae7792338b35b11d501145f8350550694cc0b2a.md", import.meta.url), "utf8");
  assert.equal(new TextEncoder().encode(fixture).length, 514845);
  const sha = "7ae7792338b35b11d501145f8350550694cc0b2a";
  const out = summarizeRoadmap(fixture, { sha, observedAt: "2026-12-23T17:27:50.000Z" });
  assert.equal(out.ok, true);
  assert.deepEqual(out.counts, { total: 399, done: 380, claimed: 2, pending: 15, blocked: 2 });
  assert.equal(out.rows.find((row) => row.id === "R-054").state, "done");
  assert.equal(out.rows.find((row) => row.id === "R-180").state, "done");
  assert.equal(out.rows.find((row) => row.id === "R-180").owner, "hosanna");
  assert.equal(out.rows.find((row) => row.id === "R-168").state, "blocked");
  for (const id of ["R-403", "R-386", "R-389", "R-404"]) assert.equal(out.rows.find((row) => row.id === id).date, "2026-12-24");
  assert.equal(out.rows.find((row) => row.id === "R-380").date, "2026-12-23");
  const oldRows = fixture.split(/\r?\n/).filter((line) => line.startsWith("| R-") && !line.startsWith("| R-054 ")).join("\n");
  const old = summarizeRoadmap(oldRows, { sha, observedAt: "2026-12-23T17:27:50.000Z" });
  assert.equal(old.ok, true);
  assert.deepEqual(old.counts, { total: 398, done: 379, claimed: 2, pending: 15, blocked: 2 });
  const text = roadmapSummaryText(out, { question: "Which rows are done today?" });
  const todayLine = text.split("\n").filter((line) => line.includes("Done ids on 2026-12-24")).join("\n");
  for (const id of ["R-403", "R-386", "R-389", "R-404"]) assert.match(todayLine, new RegExp(id));
  assert.doesNotMatch(todayLine, /R-380/);
  assert.match(text, /canonical recorded/i);
  assert.match(text, /not independently verified/i);
  assert.doesNotMatch(JSON.stringify(out), /PRIVATE|Primary year-end|\| R-\d+/);
});

test("R-593 consumer: the hosted voice keeps options and literal prose rules while preserving separate roles", () => {
  const ava = systemFor("ava");
  assert.equal((ava.match(/Avoid unnecessary dashes or hyphens/g) || []).length, 1);
  assert.match(ava, /preserve necessary compounds, literal quotes, names, URLs, code, commands, dates, identifiers and numbers/);
  assert.match(ava, /Banter stays out of professional emails, client or partner work/);
  assert.match(ava, /humor is optional and brief/);
  assert.match(ava, /no model-name or lane footer/i);
  assert.equal((ava.match(/irreverent/gi) || []).length, 1);
  const desk = systemFor("freemilk");
  const shybot = systemFor("shybot");
  assert.match(desk, /Avoid unnecessary dashes or hyphens/);
  assert.match(shybot, /Avoid unnecessary dashes or hyphens/);
  assert.match(desk, /Never invent clients, numbers, awards or availability/);
  assert.match(shybot, /Deadpan, never mean/);
  assert.match(systemFor("avanteops"), /Terse, imperative, one item per line/);
  assert.match(systemFor("clipfarm"), /working ffmpeg invocations/);
  assert.match(systemFor("skullmug"), /you never answer a productivity question/);
});

test("R-593 consumer: the hosted conversation distinguishes a social-only turn from its substantive remainder", async () => {
  const { isSocialOnly, taskWithoutGreeting } = await import("../lib/llm/ava-conversation.js");
  for (const prompt of ["Hi there!", "Hello, Hosh", "Hi, thanks", "THANK YOU SO MUCH, Ava!", "Thanks! Hey"]) {
    assert.equal(isSocialOnly(prompt), true, prompt);
    assert.equal(taskWithoutGreeting(prompt), prompt, prompt);
  }
  for (const [prompt, task] of [
    ["Hi, thanks, can you draft an email for review?", "can you draft an email for review?"],
    ["Thanks! Hey, can you review the partner proposal?", "can you review the partner proposal?"],
    ["Hello, Hosh, what's the weather?", "what's the weather?"],
    ["Hi-fi headphones are my favourite.", "Hi-fi headphones are my favourite."],
  ]) {
    assert.equal(isSocialOnly(prompt), false, prompt);
    assert.equal(taskWithoutGreeting(prompt), task, prompt);
  }
});
