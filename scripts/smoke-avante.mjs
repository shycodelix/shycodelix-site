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

/* ---------- the district generator, Rust against its JavaScript mirror ---------- */
// The boundary now carries the procedural district, so parity is a smoke test and
// not a promise: same seed, same chunk, same blocks, same ring.
const ZONES = ["beach", "downtown", "port", "keys"];
const seed = 0x8a17c0de;
const packed = glue.chunk_data(seed, 0, 0);
const chunkMirror = generateChunk({ seed, cx: 0, cz: 0 });
check(packed[0] === chunkMirror.cx && packed[1] === chunkMirror.cz, "chunk_data coordinates drifted");
check(packed[2] === ZONES.indexOf(chunkMirror.zone), `zone ${chunkMirror.zone} came back as ${packed[2]}`);
check(packed[3] === chunkMirror.blocks.length, `block count ${chunkMirror.blocks.length} came back as ${packed[3]}`);
check(packed[4] === chunkMirror.palms.length, `palm count ${chunkMirror.palms.length} came back as ${packed[4]}`);
chunkMirror.blocks.forEach((block, index) => {
  const at = 7 + index * 5;
  check(
    packed[at] === block.x && packed[at + 1] === block.z && packed[at + 2] === block.w
      && packed[at + 3] === block.d && packed[at + 4] === block.height,
    `block ${index} differs from the JavaScript mirror`,
  );
});

const near = glue.chunks_near(seed, 0, 0, 8);
const nearMirror = generateNear({ seed, x: 0, z: 0, radius: 8 });
check(near[0] === nearMirror.length, `chunks_near count ${near[0]} !== ${nearMirror.length}`);

/* ---------- the boulevard hoops, Rust against gates.js ---------- */
// The time trial is checked by the simulator, so the rule crosses the boundary
// too. This compares geometry first, then every hoop against every cleared mask
// over the whole lane: a drift here is a run that counts differently in Rust.
const gateGeometry = glue.gate_data();
check(gateGeometry.length === GATES.length * 3, `gate_data returned ${gateGeometry.length} floats, expected ${GATES.length * 3}`);
GATES.forEach((gate, index) => {
  const at = index * 3;
  check(
    Math.abs(gateGeometry[at] - gate.x) < 1e-4
      && Math.abs(gateGeometry[at + 1] - gate.z) < 1e-4
      && Math.abs(gateGeometry[at + 2] - gate.r) < 1e-4,
    `gate ${gate.id} geometry drifted from gates.js`,
  );
});
let gateMismatch = null;
for (let mask = 0; mask < 8 && !gateMismatch; mask += 1) {
  const cleared = GATES.filter((_, index) => mask & (1 << index)).map((gate) => gate.id);
  check(glue.gates_cleared(mask) === gatesCleared(cleared), `gates_cleared(${mask}) disagrees with gates.js`);
  for (let x = 0; x <= 18 && !gateMismatch; x += 0.37) {
    for (let z = 8; z <= 11 && !gateMismatch; z += 0.29) {
      const expected = gateAt(x, z, cleared);
      const rust = glue.gate_at(x, z, mask);
      if (rust !== (expected ? GATES.indexOf(expected) : -1)) {
        gateMismatch = `gate_at(${x.toFixed(2)}, ${z.toFixed(2)}, mask ${mask}) is ${rust}, gates.js says ${expected ? expected.id : "none"}`;
      }
    }
  }
}
check(!gateMismatch, gateMismatch || "gate parity");

console.log(problems.length ? `smoke-avante — ${problems.length} problem(s)` : "smoke-avante ok: world, glue, district and hoops agree");
if (problems.length) {
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
