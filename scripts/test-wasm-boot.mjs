import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createEngine as standalone } from "../packages/avante-engine/src/engine.js";
import { createEngine as embedded } from "../packages/avante-embedded/src/engine.js";

const raw = readFileSync(new URL("../public/avante/avante_engine.wasm", import.meta.url));
const responseFor = (bytes, ok = true, status = 200) => ({
  ok, status,
  arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
});

async function withFetch(fetchImpl, run) {
  const original = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try { return await run(); }
  finally { globalThis.fetch = original; }
}

for (const [name, createEngine] of [["standalone", standalone], ["embedded", embedded]]) {
  test(`${name}: genuine raw bytes boot, advance and expose a cartridge`, async () => {
    const requests = [];
    await withFetch(async (url) => {
      requests.push(String(url));
      return responseFor(raw);
    }, async () => {
      const engine = await createEngine({ tier: "high", seed: 0x4a17 });
      try {
        assert.equal(engine.backend, "wasm");
        assert.deepEqual(requests, ["/avante/avante_engine.wasm"]);
        assert.equal(engine.telemetry().bindings, false);
        const start = engine.state();
        assert.equal(start.ticks, 0);
        assert.ok([start.px, start.py, start.pz].every(Number.isFinite));
        engine.spawnBox({ x: 10, y: 0, z: -12 }, { x: 11, y: 1, z: -11 });
        for (let i = 0; i < 30; i++) engine.advance(1 / 60, { forward: 1 });
        const finish = engine.state();
        assert.ok(finish.ticks > 0);
        assert.ok([finish.px, finish.py, finish.pz].every(Number.isFinite));
        assert.notEqual(finish.pz, start.pz);
        assert.equal(engine.telemetry().ticks, finish.ticks);
        const scene = engine.cartridge();
        assert.equal(scene.format, "avante.cartridge");
        assert.ok(Array.isArray(scene.roots));
        assert.ok(Array.isArray(scene.boxes) && scene.boxes.length > 0);
      } finally { engine.dispose(); }
    });
  });

  test(`${name}: missing, invalid and offline bytes preserve the mirror`, async () => {
    for (const fetchImpl of [
      async () => responseFor(raw, false, 404),
      async () => responseFor(Buffer.from("not wasm")),
      async () => { throw new Error("offline"); },
    ]) {
      await withFetch(fetchImpl, async () => {
        const engine = await createEngine({ tier: "high", seed: 0x4a17 });
        try {
          assert.equal(engine.backend, "js");
          engine.advance(1 / 60, { forward: 1 });
          assert.ok(engine.state().ticks > 0);
        } finally { engine.dispose(); }
      });
    }
  });
}
