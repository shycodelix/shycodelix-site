#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   smoke-avante — the raw module and the JavaScript mirror, actually run.

   The deployed artifact is now the raw ABI module only (R-123); the typed
   bindings pair is opt-in upstream and is not served. This drives a world
   through the raw exports, checks the exact export surface, then runs the
   mirror and the deterministic generators/gates the site ships.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { createEngine } from "../packages/avante-engine/src/engine.js";
import { generateChunk, generateNear } from "../packages/avante-engine/src/procgen.js";
import { GATES, gateAt, gatesCleared } from "../packages/avante-engine/src/gates.js";

const WASM = "public/avante/avante_engine.wasm";
const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};

const module = new WebAssembly.Module(readFileSync(WASM));
const exported = WebAssembly.Module.exports(module).map((entry) => entry.name).sort();
const ABI = [
  "memory",
  "av_advance", "av_biome", "av_height", "av_init", "av_json", "av_json_len",
  "av_last_hit", "av_last_hit_target", "av_move_target", "av_query", "av_ray",
  "av_respawn_target", "av_sector", "av_sector_at", "av_sector_digest",
  "av_sector_len", "av_set_driving", "av_shift", "av_spawn_box",
  "av_spawn_target", "av_state", "av_state_len", "av_stats", "av_stats_len",
];
const expected = [...ABI].sort();
for (const name of expected) check(exported.includes(name), `raw ABI lost ${name}`);
for (const name of exported) check(expected.includes(name), `raw ABI gained ${name}`);

const instance = await WebAssembly.instantiate(module, {});
const ex = instance.exports;
const state = () => new Float32Array(ex.memory.buffer, ex.av_state(), ex.av_state_len());
ex.av_init(0x4a17);
const target = ex.av_spawn_target(0, 1.5, -8, 0.45);
check(Number.isInteger(target), "spawn_target did not return an entity index");
ex.av_spawn_box(-14, 0, -22, 14, 0.4, -21.4);
const s0 = state();
const travelled = ex.av_ray(s0[0], s0[1], s0[2], 0, 0, -1, 40);
check(travelled > 0 && travelled < 40, `ray returned ${travelled}`);
check(ex.av_last_hit() === target, "ray did not hit the spawned target");
check(ex.av_last_hit_target() === 1, "sphere hit was not reported as a target");
check(ex.av_ray(s0[0], s0[1], s0[2], 0, 0, -1, 40) === -1, "a spent target was still hittable");
check(ex.av_respawn_target() >= 0, "respawn returned no target");
ex.av_set_driving(1);
const advance = ex.av_advance(1 / 60, 0, 0, 1, 0, 0, 4);
check(Number.isFinite(advance), "advance did not return a step count");
const driving = state();
check(driving[16] === 1, "state does not report driving");
const cartridge = JSON.parse(new TextDecoder().decode(new Uint8Array(ex.memory.buffer, ex.av_json(), ex.av_json_len())));
check(cartridge.format === "avante.cartridge", `cartridge format is ${cartridge.format}`);
check(cartridge.roots.length === 6, `cartridge lists ${cartridge.roots?.length} roots`);

// Node cannot load browser WASM URLs, so this exercises the JavaScript mirror.
const mirror = await createEngine({ seed: 5 });
check(mirror.backend === "js", `Node fallback selected ${mirror.backend}`);
for (let step = 0; step < 600; step += 1) mirror.advance(1 / 120, { jump: true });
mirror.setDriving(true);
for (let step = 0; step < 120; step += 1) mirror.advance(1 / 60, { throttle: 1 });
const rolling = mirror.cartridge();
check(rolling.car.speed > 5, `the rolling car reached ${rolling.car.speed.toFixed(2)} m/s`);
mirror.setDriving(false);
mirror.dispose();

const seed = 0x8a17c0de;
const chunkA = generateChunk({ seed, cx: 0, cz: 0 });
const chunkB = generateChunk({ seed, cx: 0, cz: 0 });
check(JSON.stringify(chunkA) === JSON.stringify(chunkB), "generateChunk is not deterministic");
check(chunkA.blocks.length > 0, "generateChunk returned no blocks");
const near = generateNear({ seed, x: 0, z: 0, radius: 8 });
check(near.some((entry) => entry.cx === chunkA.cx && entry.cz === chunkA.cz), "ring omits its centre chunk");
check(GATES.length === 3, `expected three hoops, found ${GATES.length}`);
for (const gate of GATES) check(gateAt(gate.x, gate.z, []) === gate, `gate_at misses ${gate.id}`);
for (let mask = 0; mask < 8; mask += 1) {
  const cleared = GATES.filter((_, index) => mask & (1 << index)).map((gate) => gate.id);
  check(
    JSON.stringify(gatesCleared(cleared)) === JSON.stringify(gatesCleared([...cleared].reverse())),
    `gates_cleared(${mask}) depends on order`,
  );
}

if (problems.length) {
  console.error(`smoke-avante — ${problems.length} failure${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log("smoke-avante ok: raw world, ABI, mirror, district and hoops agree (bindings pair not deployed)");
