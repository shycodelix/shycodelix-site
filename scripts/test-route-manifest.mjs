/**
 * The client-reference manifest a traced route handler expects.
 *
 * The Vercel failure this guards against is not a style problem: a build whose
 * trace names a file that does not exist is copied by every host differently, and
 * Vercel's collector makes it fatal. These tests hold the two halves that make
 * the repair safe — the exact content Next would have written, and the page name
 * the repair derives from a trace path.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_MANIFEST, manifestSource, pageFromTrace } from "./lib/route-manifest.mjs";

test("the manifest is the empty one Next writes for a client-less route", () => {
  // The shape is the contract: Next's own emitter writes `moduleLoading` plus
  // empty maps, and a runtime that reads a manifest expects those keys.
  assert.deepEqual(Object.keys(EMPTY_MANIFEST).sort(), [
    "clientModules",
    "edgeRscModuleMapping",
    "edgeSSRModuleMapping",
    "entryCSSFiles",
    "entryJSFiles",
    "moduleLoading",
    "rscModuleMapping",
    "ssrModuleMapping",
  ]);
  assert.deepEqual(EMPTY_MANIFEST.moduleLoading, { prefix: "/_next/" });
  for (const key of Object.keys(EMPTY_MANIFEST)) {
    if (key === "moduleLoading") continue;
    assert.deepEqual(EMPTY_MANIFEST[key], {}, `${key} starts empty`);
  }
});

test("the source registers the page in the shape the runtime reads", () => {
  const source = manifestSource("app/api/[...path]/route");
  assert.match(source, /^globalThis\.__RSC_MANIFEST=\(globalThis\.__RSC_MANIFEST\|\|\{\}\);/);
  assert.match(source, /__RSC_MANIFEST\["app\/api\/\[\.\.\.path\]\/route"\]=/);
  assert.ok(source.endsWith(";"), "terminated");
  // Two statements: the namespace guard, then the assignment. A page name is
  // data and never source, so a quote in it must not add a third.
  assert.equal((source.match(/;/g) || []).length, 2, "the namespace guard and the assignment");
  const quoted = manifestSource('app/"weird"/route');
  assert.match(quoted, /__RSC_MANIFEST\["app\/\\"weird\\"\/route"\]/);
  assert.equal((quoted.match(/;/g) || []).length, 2, "quoting cannot add a statement");
});

test("a trace path names the page its manifest is keyed by", () => {
  assert.equal(pageFromTrace("api/[...path]/route.js.nft.json"), "api/[...path]/route");
  assert.equal(pageFromTrace("os/opengraph-image/route.js.nft.json"), "os/opengraph-image/route");
  // Nothing else is touched: a page trace keeps its own name.
  assert.equal(pageFromTrace("os/page.js.nft.json"), "os/page");
});
