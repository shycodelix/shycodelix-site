/**
 * The worker's tests, the only code in this repository with real routing logic.
 *
 * `sites-static/serve.js` is not a page and no browser ever reaches it: the
 * URL-to-file mapping the export needs, the facts answer that keeps `ask` honest
 * when every network lane fails, the throttle that stops a shared address
 * asking forever, and the two routes a static export cannot carry (`/profile`,
 * and the method check on `/api/shell`). None of it had a test, and all of it
 * is plain JS.
 *
 * Usage:  npm test
 */
import { banned } from "../lib/llm/policy.js";
import test from "node:test";
import assert from "node:assert/strict";
import handler, { assetPathFor, cachedAnswer, clearAnswerCache, limit, offlineAnswer, rememberAnswer, resetThrottle } from "../sites-static/serve.js";
import {
  RECEIPT_KEY,
  clearReceipt,
  formatElapsed,
  readReceipt,
  stopDetail,
  storeOrNull,
  writeReceipt,
} from "../lib/engine-log.js";

// What the export actually wrote, path for path: `trailingSlash` means a route
// is a folder with an index.html, and everything else is a file. The fake
// answers those paths and nothing else, the way the mirror would.
const PAGES = new Map([
  ["/index.html", "<h1>home</h1>"],
  ["/os/index.html", "<h1>lab</h1>"],
  ["/os/desktop/index.html", "<h1>desktop</h1>"],
  ["/sitemap.xml", "<urlset></urlset>"],
  ["/content.json", '{"site":"shycodelix"}'],
]);

const env = {
  ASSETS: {
    fetch: async (request) => {
      const html = PAGES.get(new URL(request.url).pathname);
      return html
        ? new Response(html, { status: 200, headers: { "content-type": "text/html" } })
        : new Response("Not found", { status: 404 });
    },
  },
};

const call = (path, init = {}, envOverride = env) =>
  handler.fetch(new Request(`https://shycodelix.vercel.app${path}`, init), envOverride);

test("a URL becomes the file the export wrote", () => {
  assert.equal(assetPathFor("/"), "/index.html");
  assert.equal(assetPathFor("/os/"), "/os/index.html");
  assert.equal(assetPathFor("/os"), "/os/index.html");
  assert.equal(assetPathFor("/work/ti11"), "/work/ti11/index.html");
  assert.equal(assetPathFor("/_next/static/chunks/app/page-8069983d214d66fd.js"), "/_next/static/chunks/app/page-8069983d214d66fd.js");
  assert.equal(assetPathFor("/favicon.ico"), "/favicon.ico");
  assert.equal(assetPathFor("/og/avante.png"), "/og/avante.png");
});

test("the old résumé link redirects to the reader", async () => {
  const res = await call("/profile");
  assert.equal(res.status, 308);
  assert.equal(new URL(res.headers.get("location")).pathname, "/");
});

test("the shell endpoint answers only a POST", async () => {
  const res = await call("/api/shell");
  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "POST");
});

test("health answers from the files it can actually serve", async () => {
  const res = await call("/api/health");
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, "ok");
  assert.deepEqual(body.checks, { home: 200, sitemap: 200 });
  assert.equal(body.snapshot, "present");
  // A monitor must never read a cached verdict.
  assert.match(res.headers.get("cache-control"), /no-store/);
});

test("health is degraded when the export cannot answer for itself", async () => {
  const broken = { ASSETS: { fetch: async (request) => {
    const path = new URL(request.url).pathname;
    return path === "/index.html"
      ? new Response("<h1>home</h1>", { status: 200 })
      : new Response("Not found", { status: 404 });
  } } };
  const res = await handler.fetch(new Request("https://shycodelix.vercel.app/api/health"), broken);
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.status, "degraded");
  assert.equal(body.checks.sitemap, 404);
  assert.equal(body.snapshot, "missing");
});

test("health answers HEAD and refuses anything else", async () => {
  const head = await call("/api/health", { method: "HEAD" });
  assert.equal(head.status, 200);
  const post = await call("/api/health", { method: "POST" });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET, HEAD");
});

test("a route is served whether or not it ends in a slash", async () => {
  for (const path of ["/", "/os", "/os/"]) {
    const res = await call(path);
    assert.equal(res.status, 200, `${path} should be served`);
    assert.match(await res.text(), /<h1>/);
  }
});

test("a page the export does not have is a 404", async () => {
  const res = await call("/nothing-here/");
  assert.equal(res.status, 404);
});

test("the facts answer covers availability and skills", () => {
  // It asserted the address, and Andy banned the bot from giving one, so the
  // claim it makes now is the one that is still true: an answer, and no banned
  // line in it.
  const availability = offlineAnswer("are you available for hire?");
  assert.match(availability, /work/i);
  assert.equal(banned(availability), null);
  assert.match(offlineAnswer("what are your skills"), /video editing/i);
  assert.match(offlineAnswer("where are you based?"), /Cebu/i);
});

test("the facts answer never leaves a question unanswered", () => {
  // No keyword at all: the point is the last branch, which has to answer
  // something rather than nothing. A question that names a place would take the
  // location branch first, which is the branch above.
  const answer = offlineAnswer("how fast is the fastest car in the world");
  assert.match(answer, /offline/i);
  assert.ok(answer.length > 40);
});

test("one address is throttled after eight asks in ten minutes", () => {
  resetThrottle();
  const address = "203.0.113.7";
  for (let i = 0; i < 8; i += 1) assert.equal(limit(address), true, `ask ${i + 1} should pass`);
  assert.equal(limit(address), false, "the ninth should be throttled");
  assert.equal(limit("203.0.113.8"), true, "another address is not throttled");
});

test("shell requests reject invalid content types, JSON, shapes and oversized input", async () => {
  const badType = await call("/api/shell", { method: "POST", body: "{}" });
  assert.equal(badType.status, 415);

  const post = (body, contentType = "application/json") => call("/api/shell", {
    method: "POST",
    headers: { "content-type": contentType, "cf-connecting-ip": "198.51.100.40" },
    body,
  });
  assert.equal((await post("{")).status, 400);
  assert.equal((await post("[]")).status, 400);
  assert.equal((await post(JSON.stringify({ question: 4 }))).status, 400);
  assert.equal((await post(JSON.stringify({ question: "  " }))).status, 400);
  assert.equal((await post(JSON.stringify({ question: "x".repeat(401) }))).status, 413);
  assert.equal((await post("x".repeat(8193))).status, 413);
});

test("upstream answers are shape-checked and returned with source timestamps", async () => {
  clearAnswerCache();
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ choices: [{ message: { content: "  model reply  " } }] }), {
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  };
  try {
    // There is no keyless lane to answer any more, so this test carries the key
    // its own keyed lane needs. The shape check is what is under test here.
    const keyed = { ...env, OPENAI_API_KEY: "test-key" };
    const res = await call("/api/shell", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.41" },
      body: JSON.stringify({ question: "a fresh question" }),
    }, keyed);
    const answer = await res.json();
    assert.equal(res.status, 200);
    assert.equal(answer.reply, "model reply");
    assert.equal(answer.source, "model");
    assert.ok(Number.isFinite(answer.cachedAt));

    const cached = await call("/api/shell", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.42" },
      body: JSON.stringify({ question: "  A   fresh QUESTION " }),
    }, keyed);
    const cachedAnswerBody = await cached.json();
    assert.equal(cachedAnswerBody.source, "cache");
    assert.equal(cachedAnswerBody.cachedAt, answer.cachedAt);
    assert.equal(calls, 1, "the isolate cache avoids a second provider request");
  } finally {
    globalThis.fetch = originalFetch;
    clearAnswerCache();
  }
});

test("invalid and oversized provider responses fall back to known facts", async () => {
  const originalFetch = globalThis.fetch;
  try {
    const cases = [
      ["{\"choices\":[]}", "application/json", null],
      ["{\"choices\":[{\"message\":{\"content\":\"bad\"}}]}", "text/html", null],
      ["{}", "application/json", "70000"],
    ];
    for (const [index, [reply, contentType, length]] of cases.entries()) {
      clearAnswerCache();
      globalThis.fetch = async () => new Response(reply, {
        headers: { "content-type": contentType, ...(length ? { "content-length": length } : {}) },
      });
      const res = await call("/api/shell", {
        method: "POST",
        headers: { "content-type": "application/json", "cf-connecting-ip": `198.51.100.${50 + index}` },
        body: JSON.stringify({ question: `invalid-response-${index}` }),
      });
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.source, "facts");
      assert.ok(body.reply);
    }
  } finally {
    globalThis.fetch = originalFetch;
    clearAnswerCache();
  }
});

test("the isolate cache normalizes, expires and stays bounded", () => {
  clearAnswerCache();
  rememberAnswer("  Same   question ", "answer", 1000);
  assert.deepEqual(cachedAnswer("same question", 1000), { reply: "answer", cachedAt: 1000 });
  assert.equal(cachedAnswer("same question", 1000 + 15 * 60 * 1000 + 1), null);

  for (let i = 0; i < 55; i += 1) rememberAnswer(`q${i}`, `a${i}`, 2000 + i);
  assert.equal(cachedAnswer("q0", 3000), null, "the oldest entry is evicted past the cache limit");
  assert.equal(cachedAnswer("q54", 3000).reply, "a54");
  clearAnswerCache();
});

test("health answers for the model pool as well as the files", async () => {
  const res = await call("/api/health");
  const body = await res.json();
  assert.ok(body.llm, "the health check carries the pool's own state");
  // No key in this environment and no keyless lane any more: the pool is empty,
  // and the health check says so rather than inventing a provider.
  assert.equal(body.llm.lanes, 0, "no key, no lane");
  assert.ok(Array.isArray(body.llm.cooling) && Array.isArray(body.llm.hops));
});

test("a chat request hands its circuit write to the runtime once, and only with a cache", async () => {
  const saved = [];
  const cache = { match: async () => undefined, put: async (_url, res) => { saved.push(await res.text()); } };
  const original = globalThis.caches;
  const post = (ctx, ip) => handler.fetch(new Request("https://shycodelix.vercel.app/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: JSON.stringify({ bot: "freemilk", prompt: "hello there", pinned: "no-such-lane" }),
  }), env, ctx);

  try {
    globalThis.caches = { default: cache };
    const waits = [];
    const res = await post({ waitUntil: (promise) => waits.push(promise) }, "198.51.100.70");
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.mode, "local", "a pinned lane that does not exist falls back to the built-in responder");
    assert.equal(waits.length, 1, "one waitUntil covers both writes");
    await Promise.all(waits);
    assert.equal(saved.length, 2, "the circuit and the hop trace are both kept");
    assert.ok(saved.some((entry) => entry.includes('"lastOk"')), "one is the rotation");
    assert.ok(saved.some((entry) => entry.includes('"hops"')), "one is the trace");

    // No cache on the host: the request still answers, and nothing is scheduled.
    delete globalThis.caches;
    const quiet = [];
    const res2 = await post({ waitUntil: (promise) => quiet.push(promise) }, "198.51.100.71");
    assert.equal(res2.status, 200);
    assert.equal(quiet.length, 0);
    assert.equal(saved.length, 2, "a cache that is not there is not written to");
  } finally {
    if (original === undefined) delete globalThis.caches;
    else globalThis.caches = original;
  }
});

test("the shell retries a 5xx once and never retries a refusal", async () => {
  const keyed = { ...env, OPENAI_API_KEY: "test-key" };
  const originalFetch = globalThis.fetch;
  const ask = (status, ip) => {
    globalThis.fetch = async (url) => {
      calls.push(String(url));
      return new Response("no", { status });
    };
    return handler.fetch(new Request("https://shycodelix.vercel.app/api/shell", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify({ question: `retry-${status}` }),
    }), keyed);
  };
  let calls = [];
  try {
    clearAnswerCache();
    const server = await ask(503, "198.51.100.80");
    assert.equal(server.status, 200);
    assert.equal(
      calls.filter((url) => url.includes("api.openai.com")).length,
      2,
      "a 5xx from the keyed lane is worth one more try",
    );

    calls = [];
    clearAnswerCache();
    const refused = await ask(400, "198.51.100.81");
    assert.equal(refused.status, 200);
    assert.equal((await refused.json()).source, "facts");
    assert.equal(
      calls.filter((url) => url.includes("api.openai.com")).length,
      1,
      "a 400 will refuse again, so it is asked once",
    );
  } finally {
    globalThis.fetch = originalFetch;
    clearAnswerCache();
  }
});

test("a throttled chat still answers with the chip row's fields", async () => {
  resetThrottle();
  const post = () => handler.fetch(new Request("https://shycodelix.vercel.app/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.99" },
    body: JSON.stringify({ bot: "freemilk", prompt: "hi", pinned: "no-such-lane" }),
  }), env);
  let last = null;
  for (let i = 0; i < 21; i += 1) last = await post();
  assert.equal(last.status, 429);
  const body = await last.json();
  assert.ok(body.error);
  // No network, no chip: the row is empty until AVANTE_ADS_LIVE is true.
  assert.equal(body.sponsor, null, "a chip with no network behind it");
  const live = await handler.fetch(new Request("https://shycodelix.vercel.app/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.98" },
    body: JSON.stringify({ bot: "freemilk", prompt: "hi", pinned: "no-such-lane" }),
  }), { ...env, AVANTE_ADS_LIVE: "true" });
  const liveBody = await live.json();
  assert.ok(liveBody.sponsor?.label, "a wired network shows a chip");
  assert.ok(body.checkedAt, "and a timestamp for the badge");
});

test("the hop trace survives an isolate that was recycled", async () => {
  const store = new Map();
  const cache = {
    put: async (url, response) => { store.set(String(url), await response.text()); },
    match: async (url) => (store.has(String(url)) ? new Response(store.get(String(url))) : undefined),
  };
  const originalCaches = globalThis.caches;
  const originalFetch = globalThis.fetch;
  globalThis.caches = { default: cache };
  globalThis.fetch = async () => new Response("nope", { status: 503 });
  try {
    // A second import is a second module instance: a new isolate with the same
    // cache, which is the only way to test what a recycle actually keeps.
    // No keyless lane any more, so this test gives the pool one keyed lane. The
    // hop it records is the point: a recycled isolate must still report it.
    const keyedEnv = { ...env, OPENAI_API_KEY: "test-key", OPENAI_LANE_VERIFIED: "1" };
    const first = await import("../sites-static/serve.js?isolate=1");
    const waits = [];
    await first.default.fetch(new Request("https://shycodelix.vercel.app/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.90" },
      body: JSON.stringify({ bot: "freemilk", prompt: "hello", pinned: "openai:gpt-4o-mini" }),
    }), keyedEnv, { waitUntil: (promise) => waits.push(promise) });
    await Promise.all(waits);
    assert.ok(store.size >= 2, "the circuit and the trace are both written");

    const second = await import("../sites-static/serve.js?isolate=2");
    const res = await second.default.fetch(
      new Request("https://shycodelix.vercel.app/api/llm/health"),
      keyedEnv
    );
    const body = await res.json();
    assert.ok(body.recent.length >= 1, "a recycled isolate still reports what happened");
    assert.equal(body.recent[0].lane, "openai:gpt-4o-mini");
    assert.equal(body.recent[0].status, 503);
  } finally {
    globalThis.caches = originalCaches;
    globalThis.fetch = originalFetch;
  }
});

test("a degraded deployment still reports the model pool", async () => {
  const broken = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
  const res = await handler.fetch(new Request("https://shycodelix.vercel.app/api/health"), broken);
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.status, "degraded");
  assert.equal(body.snapshot, "missing");
  assert.ok(body.llm && body.llm.lanes === 0, "a broken mirror still says whether a lane could answer");
});


/* ---------- the engine's receipts: what ran, and how far a stop got ---------- */

// A session store, which is what `sessionStorage` is to the engine client: one
// tab's memory that a reload finds again and a new tab does not.
function memoryStore(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    get size() { return map.size; },
  };
}

test("the engine's last task survives the reload it used to lose to", () => {
  const tab = memoryStore();
  assert.equal(readReceipt(tab), null, "an empty tab has no receipt");
  const written = writeReceipt(tab, { op: "image.pipeline", ms: 41, engine: "wasm" });
  assert.deepEqual(written, { op: "image.pipeline", ms: 41, engine: "wasm" });
  // A reload is the same store read again by a fresh module: the panel's line
  // must be the one the closed page wrote.
  assert.deepEqual(readReceipt(tab), { op: "image.pipeline", ms: 41, engine: "wasm" });
  assert.ok(tab.getItem(RECEIPT_KEY), "the receipt is in the tab, not only in memory");
});

test("a receipt the page cannot trust is not printed", () => {
  const tab = memoryStore();
  for (const bad of ["{not json", "null", '"image.pipeline"', '{"op":"","ms":3,"engine":"wasm"}', '{"op":"text.diff","ms":"slow","engine":"worker"}', '{"op":"text.diff","ms":3}']) {
    tab.setItem(RECEIPT_KEY, bad);
    assert.equal(readReceipt(tab), null, `rejected: ${bad}`);
  }
  assert.equal(writeReceipt(tab, { op: "", ms: 1, engine: "wasm" }), null);
  assert.equal(tab.size, 1, "a bad shape writes nothing over the last good one");
});

test("a store that refuses every write is not a crash", () => {
  const blocked = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("quota"); }, removeItem: () => { throw new Error("quota"); } };
  assert.doesNotThrow(() => writeReceipt(blocked, { op: "audio.wav", ms: 2, engine: "main" }));
  assert.equal(readReceipt(blocked), null);
  assert.doesNotThrow(() => clearReceipt(blocked));
  assert.equal(storeOrNull("noSuchStoreAnywhere"), null, "a store this environment does not have is a null store");
});

test("clearing the receipt is what reset and a new tab do", () => {
  const tab = memoryStore();
  writeReceipt(tab, { op: "text.diff", ms: 9, engine: "worker" });
  assert.equal(clearReceipt(tab), null);
  assert.equal(readReceipt(tab), null);
  assert.equal(tab.getItem(RECEIPT_KEY), null, "the key is gone, not blank");
});

test("a stopped run says how far it got", () => {
  assert.deepEqual(stopDetail("image.pipeline", 1000, 1320), { op: "image.pipeline", ms: 320 });
  // A clock that went backwards is not a negative duration to print.
  assert.equal(stopDetail("text.diff", 1000, 900).ms, 0);
  assert.equal(stopDetail("text.diff", null, 900).ms, 0);
  assert.equal(stopDetail(null, 1, 2).op, null);
  assert.equal(formatElapsed(320), "320 ms");
  assert.equal(formatElapsed(6420), "6.4 s");
  assert.equal(formatElapsed(0), null, "nothing ran, so there is no number to print");
});

test("the public chat endpoint never uses Ava's paid Haiku key", async () => {
  const real = globalThis.fetch;
  const auth = [];
  globalThis.fetch = async (url, init = {}) => {
    auth.push(new Headers(init.headers).get("authorization") || "");
    return new Response("{}", { status: 500 });
  };
  try {
    await handler.fetch(new Request("https://site.test/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "203.0.113.77" },
      body: JSON.stringify({ bot: "ava", prompt: "hello there" }),
    }), { AVA_HAIKU_ENABLED: "true", AVA_HAIKU_OPENROUTER_API_KEY: "paid-key", OPENROUTER_API_KEY: "free-key" }, {});
  } finally {
    globalThis.fetch = real;
  }
  assert.ok(auth.length > 0);
  assert.ok(auth.every((value) => !value.includes("paid-key")));
});
