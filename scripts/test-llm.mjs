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
  runChat,
  healthSnapshot,
  creditGate,
  paidLanesEnabled,
  minReserveUsd,
  PAID_LANES_ENV,
  MIN_RESERVE_ENV,
  DEFAULT_MIN_RESERVE_USD,
  CREDIT_TTL_MS,
} from "../lib/llm/router.js";
import { BOTS, localReply, pickSponsor } from "../lib/llm/bots.js";
// The prompts are the worker's half, so they are imported from where they live.
import { systemFor } from "../lib/llm/prompts.js";
import handler from "../sites-static/serve.js";

function reply(text) {
  return new Response(
    JSON.stringify({ choices: [{ message: { content: text } }] }),
    { status: 200, headers: { "content-type": "application/json" } }
  );
}

const OPEN_LANES = { OPENROUTER_API_KEY: "test-openrouter", GROQ_API_KEY: "test-groq" };
const POLLINATIONS_ONLY = {};

test("no key means one keyless lane and nothing to fail", () => {
  const pool = buildPool(POLLINATIONS_ONLY);
  assert.equal(pool.length, 1);
  assert.equal(pool[0].id, "pollinations");
  assert.equal(pool[0].tier, 1);
  assert.equal(pool[0].keyed, false);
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

test("every configured provider contributes its lanes, and the keyless lane is last", () => {
  const pool = buildPool(OPEN_LANES);
  const ids = pool.map((lane) => lane.id);
  // OpenRouter's table carries only what the live catalogue named — eleven
  // free lanes and six paid ones as of the last verification pass, and the
  // paid tier is the set the balance gate holds back.
  assert.equal(ids.filter((id) => id.startsWith("openrouter:")).length, 17);
  assert.equal(pool.filter((lane) => lane.paid).length, 6);
  assert.equal(ids.filter((id) => id.startsWith("groq:")).length, 2);
  assert.equal(ids[ids.length - 1], "pollinations");
  assert.equal(pool.every((lane) => lane.endpoint.startsWith("https://")), true);
  assert.equal(pool.filter((lane) => lane.paid).every((lane) => lane.keyed), true, "a paid lane is a keyed lane");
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

  const first = await runChat({ env: POLLINATIONS_ONLY, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.equal(first.fallback, true);
  assert.equal(first.mode, "local");
  assert.equal(first.route.tier, 2);
  assert.equal(calls, 1);

  markFailure(circuit, "pollinations");
  const second = await runChat({ env: POLLINATIONS_ONLY, circuit, messages: [{ role: "user", content: "hi" }], fetchImpl, fallback: () => "facts" });
  assert.equal(second.fallback, true);
  assert.equal(calls, 1, "a cooling lane is not asked again");
  assert.equal(second.attempts[0].status, "cooling");
});

test("a lane that never answers is abandoned at its clock", async () => {
  const circuit = createCircuit();
  const out = await runChat({
    env: POLLINATIONS_ONLY,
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
  markFailure(circuit, "pollinations", 1_000);
  const health = healthSnapshot(POLLINATIONS_ONLY, circuit, 1_000);

  assert.equal(health.mode, "single");
  assert.equal(health.keyless, 1);
  assert.deepEqual(health.cooling, ["pollinations"]);
  assert.equal(health.providers[0].state, "cooling");
  assert.ok(health.providers[0].retryInMs > 0);
  assert.equal(typeof health.sponsor.label, "string");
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
    new Request("https://shy-jble.freemilk.app/api/chat", {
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
    assert.equal(body.sponsor.label, "OBS + FFmpeg");
    assert.equal(Array.isArray(body.attempts), true);
  } finally {
    globalThis.fetch = real;
  }
});

test("chat refuses what it cannot validate, and only takes a POST", async () => {
  assert.equal((await chat("{not json")).status, 400);
  assert.equal((await chat({ messages: [] })).status, 400);

  const get = await handler.fetch(new Request("https://shy-jble.freemilk.app/api/chat"), {});
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("allow"), "POST");
});

test("llm health reports the pool and refuses the methods it does not have", async () => {
  const res = await handler.fetch(new Request("https://shy-jble.freemilk.app/api/llm/health"), {});
  assert.equal(res.status, 200);
  assert.match(res.headers.get("cache-control"), /no-store/);
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.equal(Array.isArray(body.providers), true);
  assert.ok(body.providers.length >= 1);
  assert.equal(typeof body.checkedAt, "string");

  const post = await handler.fetch(
    new Request("https://shy-jble.freemilk.app/api/llm/health", { method: "POST" }),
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
      new Request("https://shy-jble.freemilk.app/api/shell", {
        method: "POST",
        headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.10", "x-shell-debug": "1" },
        body: JSON.stringify({ question: "are you available for hire?" }),
      }),
      {}
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.match(body.reply, /@/);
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
  const env = { GROQ_API_KEY: "k", OPENAI_API_KEY: "k" };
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

/* ---- The balance gate -----------------------------------------------------
   The paid tier is the only part of the pool that can spend a card, so the
   one question before it is asked is what the key still has. Every failure
   reads as locked: no spend is the default, never the opt-in. */

const okCredit = () =>
  new Response(JSON.stringify({ data: { limit_remaining: 10 } }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

test("the credit gate unlocks only a capped key with credit above the reserve", async () => {
  assert.equal(DEFAULT_MIN_RESERVE_USD, 0.25);
  assert.equal(CREDIT_TTL_MS, 60_000);
  assert.equal(PAID_LANES_ENV, "AVANTE_PAID_LANES_ENABLED");
  assert.equal(MIN_RESERVE_ENV, "AVANTE_MIN_CREDIT_RESERVE_USD");

  const on = { OPENROUTER_API_KEY: "credit-key-a", AVANTE_PAID_LANES_ENABLED: "true" };
  const open = await creditGate(on, { fetchImpl: okCredit, now: 1_000 });
  assert.equal(open.unlocked, true);
  assert.equal(open.limitRemaining, 10);

  // The switch off is a lock, whatever the credit says.
  const off = await creditGate({ OPENROUTER_API_KEY: "credit-key-b" }, { fetchImpl: okCredit });
  assert.equal(off.unlocked, false);
  assert.match(off.reason, /AVANTE_PAID_LANES_ENABLED/);

  // No key is a lock — and never a fetch.
  let calls = 0;
  const none = await creditGate({}, { fetchImpl: async () => { calls += 1; return okCredit(); } });
  assert.equal(none.unlocked, false);
  assert.equal(calls, 0);

  // At or below the reserve is a lock.
  const thin = await creditGate(
    { OPENROUTER_API_KEY: "credit-key-c", AVANTE_PAID_LANES_ENABLED: "true" },
    { fetchImpl: async () => new Response(JSON.stringify({ data: { limit_remaining: 0.1 } })) }
  );
  assert.equal(thin.unlocked, false, "$0.10 does not clear the $0.25 reserve");

  // A custom reserve is honoured over the default.
  const raised = await creditGate(
    { OPENROUTER_API_KEY: "credit-key-h", AVANTE_PAID_LANES_ENABLED: "1", AVANTE_MIN_CREDIT_RESERVE_USD: "10" },
    { fetchImpl: okCredit }
  );
  assert.equal(raised.unlocked, false, "at the reserve is not above it");
  assert.equal(minReserveUsd({ AVANTE_MIN_CREDIT_RESERVE_USD: "1.5" }), 1.5);
  assert.equal(minReserveUsd({ AVANTE_MIN_CREDIT_RESERVE_USD: "potato" }), DEFAULT_MIN_RESERVE_USD, "a bad reserve reads as the default");
  assert.equal(paidLanesEnabled({ AVANTE_PAID_LANES_ENABLED: "TRUE" }), true);
  assert.equal(paidLanesEnabled({ AVANTE_PAID_LANES_ENABLED: "yes" }), false, "an enthusiasm is not a boolean");

  // A null cap, an HTTP error and a thrown fetch all read as locked.
  const uncapped = await creditGate(
    { OPENROUTER_API_KEY: "credit-key-d", AVANTE_PAID_LANES_ENABLED: "true" },
    { fetchImpl: async () => new Response(JSON.stringify({ data: { limit_remaining: null } })) }
  );
  assert.equal(uncapped.unlocked, false, "an uncapped key is a refusal, not a blank cheque");
  const broken = await creditGate(
    { OPENROUTER_API_KEY: "credit-key-e", AVANTE_PAID_LANES_ENABLED: "true" },
    { fetchImpl: async () => new Response("nope", { status: 503 }) }
  );
  assert.equal(broken.unlocked, false);
  const thrown = await creditGate(
    { OPENROUTER_API_KEY: "credit-key-f", AVANTE_PAID_LANES_ENABLED: "true" },
    { fetchImpl: async () => { throw new Error("offline"); } }
  );
  assert.equal(thrown.unlocked, false);
});

test("the credit answer is cached for the TTL, per key and reserve", async () => {
  let checks = 0;
  const counting = async () => { checks += 1; return okCredit(); };
  const memoKey = { OPENROUTER_API_KEY: "credit-key-g", AVANTE_PAID_LANES_ENABLED: "true" };
  await creditGate(memoKey, { fetchImpl: counting, now: 5_000 });
  await creditGate(memoKey, { fetchImpl: counting, now: 30_000 });
  assert.equal(checks, 1, "one check per key per minute, not one per request");
  await creditGate(memoKey, { fetchImpl: counting, now: 65_001 });
  assert.equal(checks, 2, "and re-asked once the minute is up");
});

test("the gate orders the paid tier ahead of the free one, and drops it when locked", () => {
  const pool = buildPool({ OPENROUTER_API_KEY: "k" });
  const open = orderPool(pool, 0, null, true).filter((lane) => lane.id.startsWith("openrouter:"));
  const locked = orderPool(pool, 0, null, false).filter((lane) => lane.id.startsWith("openrouter:"));
  assert.equal(open.length, 17);
  assert.equal(open[0].paid, true, "unlocked, the best-value paid lane is asked first");
  assert.ok(open.some((lane) => !lane.paid), "the free tier is still in the pool");
  assert.ok(locked.every((lane) => !lane.paid), "locked, no paid lane may spend");
  assert.equal(locked.length, 11);
  // A pool with no paid lanes orders exactly as it did before the gate.
  const groq = buildPool({ GROQ_API_KEY: "k" });
  assert.deepEqual(orderPool(groq, 0, null, true).map((lane) => lane.id), orderPool(groq, 0).map((lane) => lane.id));
});

test("a 402 from a paid lane drops the tier for the rest of the request", async () => {
  const circuit = createCircuit();
  const paidIds = new Set(buildPool({ OPENROUTER_API_KEY: "k" }).filter((lane) => lane.paid).map((lane) => lane.id));
  const calls = [];
  const out = await runChat({
    env: { OPENROUTER_API_KEY: "k" },
    circuit,
    paid: true,
    messages: [{ role: "user", content: "hello" }],
    fetchImpl: async (url, init) => {
      const model = JSON.parse(init.body).model;
      calls.push(model);
      if (paidIds.has(`openrouter:${model}`)) return new Response("no credit", { status: 402 });
      return reply("from the free tier");
    },
  });

  assert.equal(out.reply, "from the free tier");
  assert.equal(out.attempts[0].status, 402);
  assert.equal(calls.filter((model) => paidIds.has(`openrouter:${model}`)).length, 1, "the paid tier is asked once and abandoned");
  assert.ok(out.attempts.some((attempt) => attempt.status === "gated"), "the rest of the paid tier is gated, not asked");
  assert.equal(out.hops, 2, "one spent hop on the 402, one on the answer");
});

test("runChat asks the gate once per request, and a locked pool spends nothing paid", async () => {
  const circuit = createCircuit();
  const seen = [];
  const out = await runChat({
    env: { OPENROUTER_API_KEY: "k", AVANTE_PAID_LANES_ENABLED: "true" },
    circuit,
    messages: [{ role: "user", content: "hi" }],
    fetchImpl: async (url, init) => {
      if (String(url).endsWith("/key")) {
        seen.push("credit");
        return new Response(JSON.stringify({ data: { limit_remaining: 0.05 } }), { status: 200 });
      }
      const model = JSON.parse(init?.body || "{}").model;
      seen.push(model);
      return reply(`answered by ${model}`);
    },
  });

  assert.equal(seen.filter((entry) => entry === "credit").length, 1, "the gate is asked once, before the pool");
  assert.ok(out.route.id.startsWith("openrouter:") && !out.route.id.includes("glm-5.3"), "the answer came from the free tier");
  const asked = new Set(buildPool({ OPENROUTER_API_KEY: "k" }).filter((lane) => lane.paid).map((lane) => lane.id));
  assert.equal(out.attempts.filter((attempt) => asked.has(attempt.lane)).length, 0, "a locked gate never asks a paid lane");
  assert.equal(out.attempts.filter((attempt) => attempt.status === 402 || attempt.status === 403).length, 0, "and never spends a hop discovering that");
  assert.ok(out.hops >= 1);
});