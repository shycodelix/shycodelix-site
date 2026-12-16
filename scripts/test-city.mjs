/* ---------------------------------------------------------------------------
   The city as a road: collision from the same chunks the renderer draws.

   These tests do not ask a GPU for anything. They assert the property the
   driving depends on — a wheel is stopped exactly where a building stands, a
   district has a first open cell, and two machines agree on both.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";

import { CHUNK_SIZE, WORLD_PRESETS, generateChunk, worldSeed, zoneAt } from "../packages/avante-engine/src/procgen.js";
import {
  CITY_LIMIT_CHUNKS,
  blockedAt,
  chunkAt,
  clearCityCache,
  districtAt,
  districtSpawn,
  freeNear,
} from "../packages/avante-engine/src/city.js";

const SEED = WORLD_PRESETS.bayshore.seed;

test("a world point floors into the chunk that contains it, including negatives", () => {
  assert.deepEqual(chunkAt(0, 0), { cx: 0, cz: 0 });
  assert.deepEqual(chunkAt(CHUNK_SIZE - 0.01, CHUNK_SIZE - 0.01), { cx: 0, cz: 0 });
  assert.deepEqual(chunkAt(CHUNK_SIZE, 0), { cx: 1, cz: 0 });
  assert.deepEqual(chunkAt(-0.01, -0.01), { cx: -1, cz: -1 });
  assert.deepEqual(chunkAt(-CHUNK_SIZE, CHUNK_SIZE * 2), { cx: -1, cz: 2 });
});

test("a building's footprint blocks a wheel, and the street beside it does not", () => {
  const chunk = generateChunk({ seed: SEED, cx: 2, cz: 1 });
  assert.ok(chunk.blocks.length > 0, "the chunk has something built in it");
  for (const block of chunk.blocks) {
    assert.equal(blockedAt(SEED, block.x + block.w / 2, block.z + block.d / 2), true, `${block.kind} blocks`);
  }
  // Every chunk keeps a margin, so the cell just inside it is road rather than
  // a wall that a driver would hit on the seam between two chunks.
  const free = freeNear(SEED, chunk.originX + CHUNK_SIZE / 2, chunk.originZ + CHUNK_SIZE / 2, 8);
  assert.ok(free, "the middle of a chunk has open road within reach");
  assert.equal(blockedAt(SEED, free.x, free.z), false, "the open cell is open");
});

test("collision is a pure function of seed and point", () => {
  const samples = [
    [SEED, 3.5, 7.25],
    [SEED, -12.5, 40.75],
    [SEED, 88.125, -33.5],
    [WORLD_PRESETS.neon.seed, 3.5, 7.25],
  ];
  for (const [seed, x, z] of samples) {
    const first = blockedAt(seed, x, z);
    clearCityCache();
    assert.equal(blockedAt(seed, x, z), first, `(${x}, ${z}) does not change after a cache drop`);
  }
});

test("a position that is not a position is not a road", () => {
  assert.equal(blockedAt(SEED, Number.NaN, 0), true);
  assert.equal(blockedAt(SEED, 0, Number.POSITIVE_INFINITY), true);
  assert.equal(blockedAt(SEED, undefined, 0), true);
});

test("the built city has an edge, and past it the answer is a wall", () => {
  const edge = (CITY_LIMIT_CHUNKS + 1) * CHUNK_SIZE;
  assert.equal(blockedAt(SEED, edge, 0), true, "past the last chunk is blocked");
  assert.equal(blockedAt(SEED, 0, -edge), true);
});

test("every district has a first open road, the same one on every machine", () => {
  for (const preset of Object.values(WORLD_PRESETS)) {
    for (const district of ["beach", "downtown", "port", "keys", "hills"]) {
      const spawn = districtSpawn(preset.seed, district);
      assert.ok(spawn, `${district} has a spawn in ${preset.label}`);
      assert.equal(spawn.district, district);
      assert.equal(zoneAt(preset.seed, spawn.cx, spawn.cz), district, "the spawn is inside its own district");
      assert.equal(blockedAt(preset.seed, spawn.x, spawn.z), false, "the spawn is on open road");
      assert.deepEqual(districtSpawn(preset.seed, district), spawn, "same seed, same spawn");
    }
  }
});

test("a district spawn refuses what it cannot honour", () => {
  assert.equal(districtSpawn(SEED, "atlantis"), null, "an unknown district is not invented");
  assert.equal(districtSpawn(SEED, "hills", { reach: 0 }), null, "a search finds only what it looks at");
  // A label is a seed: a visitor's own city has its own districts.
  const mine = districtSpawn("my-city", "hills");
  assert.ok(mine, "a named world has hills too");
  assert.equal(mine.district, "hills");
});

test("the district readout agrees with the generator the renderer reads", () => {
  const seed = worldSeed("neon");
  for (let cz = -3; cz <= 3; cz += 1) {
    for (let cx = -3; cx <= 3; cx += 1) {
      const at = districtAt(seed, cx * CHUNK_SIZE + 4, cz * CHUNK_SIZE + 4);
      assert.equal(at.cx, cx);
      assert.equal(at.cz, cz);
      assert.equal(at.zone, zoneAt(seed, cx, cz));
    }
  }
});
