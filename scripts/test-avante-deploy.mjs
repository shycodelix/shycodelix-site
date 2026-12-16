#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-avante-deploy — R-123: no page requests /avante/pkg/.

   The bindings pair is no longer deployed under public/avante/pkg, the exported
   `out/` has no pair, and the default createEngine path does not try to load
   it. The typed source feature and the consumer import shim stay in place.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("no page requests /avante/pkg/", async () => {
  assert.equal(existsSync("public/avante/pkg"), false, "public/avante/pkg is still deployed");
  assert.equal(existsSync("out/avante/pkg"), false, "the export still contains out/avante/pkg");
  assert.equal(existsSync("public/avante/avante_engine.wasm"), true, "raw module is missing");
  const engine = readFileSync("packages/avante-engine/src/engine.js", "utf8");
  assert.match(engine, /class BindingsBackend/, "bindings source feature was deleted");
  assert.match(engine, /async function loadBindings/, "bindings source feature was deleted");
  assert.match(engine, /export async function createEngine\([^)]*bindings = false/, "bindings must be opt-in");
  assert.match(engine, /if \(bindings\) \{\s*try \{\s*backend = await loadBindings\(seed\)/, "default createEngine must not request /avante/pkg/");
  const shim = readFileSync("lib/avante/engine.js", "utf8");
  assert.match(shim, /export \* from "\.\.\/\.\.\/packages\/avante-engine\/src\/engine\.js"/, "consumer import path changed");

  const seen = [];
  const fetchBefore = globalThis.fetch;
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    throw new Error("fixture has no network");
  };
  try {
    const { createEngine } = await import("../packages/avante-engine/src/engine.js");
    const instance = await createEngine({ tier: "high" });
    instance.dispose?.();
  } finally {
    globalThis.fetch = fetchBefore;
  }
  assert.deepEqual(seen.filter((url) => url.includes("/avante/pkg/")), [], "default createEngine requested /avante/pkg/");
});
