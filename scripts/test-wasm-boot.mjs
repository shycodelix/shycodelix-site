#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-wasm-boot — R-176: the site's vendored raw wasm module must really boot.

   WebAssembly.instantiate(bytes, {}) returns { module, instance }. The vendored
   engine used to read `.exports` on that result, throw, and silently run the
   JavaScript mirror. This test fails on the old line and passes when the
   instance is taken from the result.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const RAW = "public/avante/avante_engine.wasm";
const raw = readFileSync(RAW);

const responseFor = (bytes, ok = true, status = 200) => ({
  ok,
  status,
  headers: { get: () => "application/wasm" },
  arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
});

async function withFetch(fetchImpl, run) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    return await run();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("the wasm backend boots and av_init runs", async () => {
  const requests = [];
  let instantiateCalls = 0;
  let initCalls = 0;
  let instantiatedBytes = null;
  const realInstantiate = WebAssembly.instantiate;

  WebAssembly.instantiate = async (...args) => {
    instantiateCalls += 1;
    instantiatedBytes = args[0];
    const result = await realInstantiate.apply(WebAssembly, args);
    const instance = result instanceof WebAssembly.Instance ? result : result.instance;
    // Copy the read-only wasm exports so av_init can be counted.
    const exports = {};
    for (const name of Object.getOwnPropertyNames(instance.exports)) {
      const value = instance.exports[name];
      exports[name] =
        name === "av_init"
          ? (...initArgs) => {
              initCalls += 1;
              return value.apply(instance.exports, initArgs);
            }
          : typeof value === "function"
            ? (...callArgs) => value.apply(instance.exports, callArgs)
            : value;
    }
    return { module: result.module, instance: { exports } };
  };

  try {
    const { createEngine } = await import("../packages/avante-engine/src/engine.js");
    await withFetch(async (url) => {
      requests.push(String(url));
      return responseFor(raw);
    }, async () => {
      const engine = await createEngine({ tier: "high", seed: 0x4a17 });
      assert.equal(engine.backend, "wasm", "createEngine fell back to the mirror instead of booting wasm");
      assert.deepEqual(requests, ["/avante/avante_engine.wasm"], "the raw module was not fetched once");
      assert.equal(instantiateCalls, 1, "WebAssembly.instantiate was not called once");
      assert.equal(initCalls, 1, "av_init was not called exactly once");
      assert.equal(instantiatedBytes?.byteLength, raw.length, "the fetched wasm bytes were not the ones instantiated");
      assert.ok(Buffer.from(instantiatedBytes).equals(raw), "the fetched bytes do not match the committed module");
      engine.spawnTarget(0, 1.5, -8, 0.45);
      engine.advance(1 / 60, { forward: 1 });
      assert.ok(engine.state().ticks > 0, "the wasm world did not advance");
      engine.dispose();
    });
  } finally {
    WebAssembly.instantiate = realInstantiate;
  }
});

test("the mirror fallback still works when the module cannot load or is invalid", async () => {
  const { createEngine } = await import("../packages/avante-engine/src/engine.js");
  const badResponses = [
    ["HTTP 404", async () => responseFor(raw, false, 404)],
    ["invalid bytes", async () => responseFor(Buffer.from("not wasm"), true, 200)],
    ["network error", async () => { throw new Error("offline"); }],
  ];
  for (const [label, fetchImpl] of badResponses) {
    await withFetch(fetchImpl, async () => {
      const engine = await createEngine({ tier: "high", seed: 0x4a17 });
      assert.equal(engine.backend, "js", `${label}: mirror fallback did not boot`);
      engine.spawnTarget(0, 1.5, -8, 0.45);
      engine.advance(1 / 60, { forward: 1 });
      assert.ok(engine.state().ticks > 0, `${label}: mirror world did not advance`);
      engine.dispose();
    });
  }
});
