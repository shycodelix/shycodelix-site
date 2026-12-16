#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:trial — the time-trial save, exercised the way a visitor exercises it.

   Twenty seeds, each finished once, through the real `writeWorldSave` and
   `readWorldSave`. That proves the things a unit test of the reducer cannot:
   the zod schema accepts what the engine produces, the six-seed cap survives a
   write, the newest seed is the one kept, and a v1 save still opens.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { DEFAULT_SAVE, SaveSchema, readWorldSave, sanitizeSave, writeWorldSave } from "../lib/openworld/save.js";
import { GATES, TRIAL_SEEDS, TRIAL_TIMES, createTrial, finishTrial, sanitizeTrial, trialFor, withTrial } from "../packages/avante-engine/src/gates.js";

function memoryStore() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    dump: () => Object.fromEntries(map),
  };
}

const store = memoryStore();
const seeds = Array.from({ length: 20 }, (_, index) => `seed-${index}`);
let save = { ...DEFAULT_SAVE, trials: {} };

for (const [index, seed] of seeds.entries()) {
  const run = finishTrial({ ...createTrial(seed), gates: GATES.map((gate) => gate.id), elapsed: 40 + index });
  save = { ...save, seed, trials: withTrial(save.trials, run) };
  writeWorldSave(save, store);

  const loaded = readWorldSave(store);
  assert.equal(SaveSchema.safeParse(loaded).success, true, `${seed} writes a save the schema accepts`);
  const back = trialFor(loaded.trials, seed);
  assert.equal(back.best, 40 + index, `${seed} keeps its best through the store`);
  assert.equal(back.runs, 1);
  assert.deepEqual(back.gates, [], "a finished run leaves the lane clean");
  assert.ok(Object.keys(loaded.trials).length <= TRIAL_SEEDS, "the store never grows past the cap");
}

const final = readWorldSave(store);
assert.equal(Object.keys(final.trials).length, TRIAL_SEEDS, "the cap is exactly the kept seeds");
assert.equal(Object.hasOwn(final.trials, seeds[0]), false, "the oldest seed was evicted");
assert.equal(Object.hasOwn(final.trials, seeds.at(-1)), true, "the newest seed is kept");

// The board is the fastest times on the seed, fastest first, and a slower lap
// never displaces a faster one.
const board = finishTrial({
  ...createTrial("neon"),
  elapsed: 31,
  best: 30,
  times: [72, 68, 55, 41, 33, 32],
});
assert.deepEqual(board.times.filter((time) => time !== 31).slice(0, 4), [32, 33, 41, 55], "a new lap slots into the board in order");
assert.equal(board.times.length, TRIAL_TIMES, "the board keeps exactly its cap");
assert.equal(board.times[0], 31, "the fastest lap leads the board");
assert.deepEqual(sanitizeTrial({ times: [50, 50, 40, 61] }).times, [40, 50, 61], "duplicate and slow laps are trimmed");
assert.equal(sanitizeTrial({ times: [10, 20, 30, 40, 50, 60, 70] }).times.length, TRIAL_TIMES, "a hand-edited board is capped");

// A hand-written v1 save opens as v2 and keeps the hoops it had.
const legacy = sanitizeSave({ version: 1, cash: 900, seed: "neon", gates: [GATES[0].id] });
assert.equal(legacy.version, 2);
assert.equal(legacy.cash, 900);
assert.deepEqual(legacy.trials.neon.gates, [GATES[0].id]);

// A garbage run costs that run only, and the object still validates.
const junk = sanitizeSave({ trials: { neon: { gates: ["nope"], elapsed: -4, best: "fast", runs: -2, times: ["x", 3] }, "!!": { gates: [] } } });
assert.deepEqual(junk.trials.neon.gates, []);
assert.equal(junk.trials.neon.elapsed, 0);
assert.equal(junk.trials.neon.best, null);
assert.equal(junk.trials.neon.runs, 0);
assert.deepEqual(junk.trials.neon.times, [3]);
assert.equal(Object.hasOwn(junk.trials, "!!"), false);
assert.equal(SaveSchema.safeParse(junk).success, true);

console.log(`check:trial ok: ${seeds.length} seeds round-tripped, ${TRIAL_SEEDS} kept, v1 migrated, junk quarantined`);
