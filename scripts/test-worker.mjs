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
import handler, { assetPathFor, offlineAnswer, limit } from "../sites-static/serve.js";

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
