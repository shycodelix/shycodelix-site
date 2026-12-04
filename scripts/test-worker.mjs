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
import test from "node:test";
import assert from "node:assert/strict";
import handler, { assetPathFor, cachedAnswer, clearAnswerCache, limit, offlineAnswer, rememberAnswer } from "../sites-static/serve.js";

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

const call = (path, init = {}) =>
  handler.fetch(new Request(`https://shy-jble.freemilk.app${path}`, init), env);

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
  const res = await handler.fetch(new Request("https://shy-jble.freemilk.app/api/health"), broken);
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
  assert.match(offlineAnswer("are you available for hire?"), /@/);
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
    const res = await call("/api/shell", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.41" },
      body: JSON.stringify({ question: "a fresh question" }),
    });
    const answer = await res.json();
    assert.equal(res.status, 200);
    assert.equal(answer.reply, "model reply");
    assert.equal(answer.source, "model");
    assert.ok(Number.isFinite(answer.cachedAt));

    const cached = await call("/api/shell", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.42" },
      body: JSON.stringify({ question: "  A   fresh QUESTION " }),
    });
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
  assert.ok(body.llm.lanes >= 1, "the keyless lane always exists");
  assert.ok(Array.isArray(body.llm.cooling) && Array.isArray(body.llm.hops));
});

test("a chat request hands its circuit write to the runtime once, and only with a cache", async () => {
  const saved = [];
  const cache = { match: async () => undefined, put: async (_url, res) => { saved.push(await res.text()); } };
  const original = globalThis.caches;
  const post = (ctx, ip) => handler.fetch(new Request("https://shy-jble.freemilk.app/api/chat", {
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
    assert.equal(waits.length, 1, "one write is scheduled per answered chat");
    await Promise.all(waits);
    assert.equal(saved.length, 1);
    assert.match(saved[0], /"lastOk"/);

    // No cache on the host: the request still answers, and nothing is scheduled.
    delete globalThis.caches;
    const quiet = [];
    const res2 = await post({ waitUntil: (promise) => quiet.push(promise) }, "198.51.100.71");
    assert.equal(res2.status, 200);
    assert.equal(quiet.length, 0);
    assert.equal(saved.length, 1, "a cache that is not there is not written to");
  } finally {
    if (original === undefined) delete globalThis.caches;
    else globalThis.caches = original;
  }
});
