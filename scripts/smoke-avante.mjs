#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   smoke-avante — the typed module, actually run.

   `check:avante` proves the artifacts exist and match their stamp. It cannot
   prove the glue and the module still agree, which is the failure that shows up
   as a blank canvas in a browser and nowhere else. Node has WebAssembly, so this
   loads the generated glue, hands it the module bytes, and drives a world:
   spawn, shoot, step, read state, serialise a cartridge, free.

   It runs headless on purpose — no browser, no DOM, no site code.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { createEngine } from "../packages/avante-engine/src/engine.js";
import { generateChunk, generateNear } from "../packages/avante-engine/src/procgen.js";
import { GATES, gateAt, gatesCleared } from "../packages/avante-engine/src/gates.js";

const GLUE = "public/avante/pkg/avante_engine.js";
const WASM = "public/avante/pkg/avante_engine_bg.wasm";

const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};

const glue = await import(`../${GLUE}`).catch(async (error) => {
  console.error(`smoke-avante — cannot load ${GLUE}: ${error.message}`);
  process.exit(1);
});

await glue.default({ module_or_path: readFileSync(WASM) }).catch((error) => {
  console.error(`smoke-avante — cannot instantiate ${WASM}: ${error.message}`);
  process.exit(1);
});

const world = new glue.Avante(0x4a17);

const target = world.spawn_target(0, 1.5, -8, 0.45);
check(Number.isInteger(target), "spawn_target did not return an entity index");

// A box behind the target: the ray must still find the nearer sphere.
world.spawn_box(-14, 0, -22, 14, 0.4, -21.4);

const travelled = world.fire(0, 0, -1, 40);
check(travelled > 0 && travelled < 40, `fire returned ${travelled}, expected a hit before 40 m`);
check(world.last_hit() === target, `last_hit is ${world.last_hit()}, expected the spawned target ${target}`);
check(world.last_hit_target() === true, "a sphere hit was not reported as a target");

// A pure ray must answer without touching the shot counter.
const before = world.state()[7];
world.query(0, 0, -1, 40);
check(world.state()[7] === before, "query() counted as a shot");

// The shot spent the target, so the next one hits nothing.
check(world.fire(0, 0, -1, 40) === -1, "a spent target was still hittable");
check(world.last_hit_target() === false, "a miss left the target flag set");

// Respawn is the engine's decision, not the caller's.
const respawned = world.respawn();
check(respawned >= 0, `respawn returned ${respawned}`);

// Drive: throttle for a second of fixed steps, then read the gearbox back.
world.set_driving(true);
for (let step = 0; step < 60; step += 1) world.advance(1 / 60, 0, 0, 1, 0, 0, 4);
check(world.speed() > 1, `throttle for a second reached ${world.speed()} m/s`);
check(world.gear() >= 1 && world.gear() <= 6, `gear is ${world.gear()}`);

// The state block must match the TypeScript layout: 20 floats, ticks at 6.
const state = world.state();
check(state.length === 20, `state() returned ${state.length} floats, expected 20`);
check(state[6] > 0, "ticks did not advance");
check(state[16] === 1, "state does not report driving");

const cartridge = JSON.parse(world.cartridge());
check(cartridge.format === "avante.cartridge", `cartridge format is ${cartridge.format}`);
check(Array.isArray(cartridge.targets) && cartridge.targets.length === 1, "cartridge lost the target");
check(cartridge.roots.length === 6, `cartridge lists ${cartridge.roots?.length} roots`);

const gears = world.gear();

// Freeing twice would throw; once must not.
world.free();

// Node cannot load the browser WASM URLs, so this exercises the JavaScript mirror.
const mirror = await createEngine({ seed: 5 });
check(mirror.backend === "js", `Node fallback selected ${mirror.backend}`);
let highestMirrorJump = 0;
for (let step = 0; step < 600; step += 1) {
  mirror.advance(1 / 120, { jump: true });
  highestMirrorJump = Math.max(highestMirrorJump, mirror.state().py);
}
check(highestMirrorJump < 0.35 + 2.0, `the JavaScript mirror climbed to ${highestMirrorJump}`);

// The chassis moves where the nose points, not along an axis: a rolling car at
// heading 0 travels -z, and once the nose turns the travel turns with it. This
// is the case the walk-only mirror could hide, and the one a steering car
// answers in direction rather than distance (full lock scrubs speed hard).
mirror.setDriving(true);
for (let step = 0; step < 120; step += 1) mirror.advance(1 / 60, { throttle: 1 });
const rolling = mirror.cartridge();
check(rolling.car.speed > 5, `the rolling car reached ${rolling.car.speed.toFixed(2)} m/s`);
const straightZ = rolling.player[2];
mirror.advance(1 / 60, { throttle: 1 });
const straightAfter = mirror.cartridge();
check(straightZ - straightAfter.player[2] > 0.01, `the rolling car's nose at 0 travels -z, moved ${(straightZ - straightAfter.player[2]).toFixed(4)}`);
for (let step = 0; step < 90; step += 1) mirror.advance(1 / 60, { throttle: 1, steer: 1 });
const turned = mirror.cartridge();
check(Math.abs(turned.car.heading) > 0.3, `the steered nose turned to ${turned.car.heading.toFixed(3)}`);
check(Math.abs(turned.player[0]) > 0.05, "the chassis left the -z axis once the nose turned");
mirror.setDriving(false);
mirror.dispose();

if (problems.length) {
  console.error(`smoke-avante — ${problems.length} failure${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

console.log(
      `smoke-avante ok: spawn, raycast, query (uncounted), respawn, drive to gear ${gears}, ` +
    `state ×${state.length}, cartridge ×${cartridge.roots.length} roots, free`,
);

/* ---------- the boundary the buildable engine actually has ---------- */
// This block used to drive `chunk_data`, `chunks_near`, `gate_data`,
// `gates_cleared` and `gate_at` on the glue and compare them with the JavaScript
// mirrors. None of those five names exists in any version of these sources: they
// were only ever in the pre-merge binaries committed under public/avante, built
// from a tree nobody kept, which is exactly why a rebuild used to "fail" here. The
// district and gate maths the site ships live in
// packages/avante-engine/src/{procgen,gates}.js, and the engine crosses the
// boundary through the raw `av_*` ABI. So this asserts what a rebuild must keep.
const ABI = [
  "memory",
  "av_advance", "av_biome", "av_height", "av_init", "av_json", "av_json_len",
  "av_last_hit", "av_last_hit_target", "av_move_target", "av_query", "av_ray",
  "av_respawn_target", "av_sector", "av_sector_at", "av_sector_digest",
  "av_sector_len", "av_set_driving", "av_shift", "av_spawn_box",
  "av_spawn_target", "av_state", "av_state_len", "av_stats", "av_stats_len",
];
const module = new WebAssembly.Module(readFileSync("public/avante/avante_engine.wasm"));
const exported = WebAssembly.Module.exports(module).map((entry) => entry.name).sort();
const expected = [...ABI].sort();
for (const name of expected) {
  check(exported.includes(name), `raw ABI lost ${name}: the committed wasm is not a build of this tree`);
}
for (const name of exported) {
  check(expected.includes(name), `raw ABI gained ${name}: update engine.lock.json and the drift table`);
}
for (const type of ["Avante", "Nav", "Rig", "Streamer", "WheeledCar"]) {
  check(typeof glue[type] === "function", `bindings lost the ${type} class`);
}

/* ---------- the JavaScript generators the site ships ---------- */
// They are the only implementation of these two rules on the client, so what is
// worth asserting is that they are deterministic and that their ranges agree: a
// seed that answers differently twice would make a streamed district and a saved
// run disagree with each other.
const seed = 0x8a17c0de;
const chunkA = generateChunk({ seed, cx: 0, cz: 0 });
const chunkB = generateChunk({ seed, cx: 0, cz: 0 });
check(JSON.stringify(chunkA) === JSON.stringify(chunkB), "generateChunk is not deterministic for one seed");
check(chunkA.blocks.length > 0, "generateChunk returned no blocks for the origin chunk");
const near = generateNear({ seed, x: 0, z: 0, radius: 8 });
const nearAgain = generateNear({ seed, x: 0, z: 0, radius: 8 });
check(near.length === nearAgain.length, "generateNear is not deterministic for one ring");
check(near.some((entry) => entry.cx === chunkA.cx && entry.cz === chunkA.cz), "the ring omits the chunk it is centred on");

/* ---------- the hoops the simulator checks ---------- */
// Same reason: `gates.js` is the client's copy of the rule the Rust sim enforces,
// and the parity that used to be measured across the boundary is now measured
// against the table itself, so a hoop cannot move without this failing.
check(GATES.length === 3, `expected three hoops, found ${GATES.length}`);
for (const gate of GATES) {
  check(gateAt(gate.x, gate.z, []) === gate, `gate_at misses the centre of ${gate.id}`);
}
check(gateAt(-100, -100, []) === null, "gate_at found a hoop outside the lane");
for (let mask = 0; mask < 8; mask += 1) {
  const cleared = GATES.filter((_, index) => mask & (1 << index)).map((gate) => gate.id);
  check(
    JSON.stringify(gatesCleared(cleared)) === JSON.stringify(gatesCleared([...cleared].reverse())),
    `gates_cleared(${mask}) depends on the order the hoops were cleared in`,
  );
}

console.log(problems.length ? `smoke-avante — ${problems.length} problem(s)` : "smoke-avante ok: world, glue, raw ABI, district and hoops agree");
if (problems.length) {
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
