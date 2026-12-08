/**
 * The crowd and the clone pool, on their own.
 *
 * `npm test` covers these inside the full suite; this gate exists so a review
 * of the draw cost can answer the two questions that matter without booting a
 * browser: what is the crowd made of right now, and does a ring swap build new
 * prefab clones instead of reusing the validated ones it already had.
 *
 * Usage:  node scripts/check-crowd.mjs   (or `npm run check:crowd`)
 */
import assert from "node:assert/strict";
import { createDataModel } from "../packages/avante-engine/src/datamodel.js";
import { describeCrowd } from "../packages/avante-engine/src/crowd.js";

const SEED = "bayshore";
const SECTOR = 16;

const model = createDataModel({ seed: SEED, sectorCapacity: 25 });
model.workspace.streamTo(8, 5, { radius: 2, force: true });

const buffers = model.workspace.buffers();
const crowd = describeCrowd(buffers);
assert.ok(crowd.walkers > 0, "the first ring must seat a crowd");
const seated = model.workspace.children().filter((entity) => entity.kind === "character").length;
assert.equal(crowd.walkers, seated, "the buffers report the same crowd the workspace holds");

const seen = describeCrowd(buffers, { eye: { x: 8, z: 5 } });
assert.ok(Number.isFinite(seen.nearest), "a viewer in the ring has a nearest walker");
assert.ok(seen.at && Number.isFinite(seen.at.x) && Number.isFinite(seen.at.z), "the nearest walker has a position");
assert.ok(seen.nearest >= 0, "distance is a magnitude");

// The dirty counter is the reason a still frame can skip a redraw.
const before = model.workspace.buffers().dirty();
const walker = model.workspace.children().find((entity) => entity.kind === "character");
assert.ok(walker, "the ring seats at least one rigid body");
model.workspace.moveTo(walker, walker.x + 0.5, walker.z, walker.yaw);
assert.ok(model.workspace.buffers().dirty() > before, "a transform write bumps the dirty counter");

// Pool retention is capped, so a long drive cannot keep a clone per pedestrian.
const pool = createDataModel({ seed: SEED, recycleLimit: 32 });
for (let index = 0; index < 200; index += 1) {
  const entity = pool.workspace.spawn("pedestrian", { x: index % 12, z: 3 });
  assert.ok(entity, `spawn ${index} was refused`);
  assert.equal(pool.workspace.despawn(entity), true);
}
const retained = pool.workspace.stats().retained;
assert.ok(retained > 0, "despawned clones are retained for reuse");
assert.ok(retained <= 32, `the bucket grew past its cap (${retained})`);
pool.dispose();

// A real ring swap reuses the clones the last ring validated.
const swaps = createDataModel({ seed: SEED, sectorCapacity: 25 });
swaps.workspace.streamTo(8, 5, { radius: 2, force: true });
const reusedBefore = swaps.workspace.stats().reused;
const moved = swaps.workspace.streamTo(8 + SECTOR * 4, 5, { radius: 2 });
assert.ok(moved.unloaded.length > 0, "moving four sectors unloads the ring behind the visitor");
const reusedAfter = swaps.workspace.stats().reused;
assert.ok(reusedAfter > reusedBefore, `the ring swap rebuilt every clone instead of reusing (${reusedBefore} → ${reusedAfter})`);
const afterSwap = describeCrowd(swaps.workspace.buffers());
assert.ok(afterSwap.walkers > 0, "the new ring seats a crowd too");

console.log(
  `check:crowd ok: ${crowd.walkers} walkers in ${model.workspace.stats().sectors} sectors, `
  + `nearest ${seen.nearest.toFixed(1)} units, pool retained ${retained} of 32, `
  + `${reusedAfter - reusedBefore} clones reused across a ring swap, dirty counter live`,
);
model.dispose();
swaps.dispose();
