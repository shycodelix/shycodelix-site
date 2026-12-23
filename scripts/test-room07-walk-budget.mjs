import test from "node:test";
import assert from "node:assert/strict";
import { createPenthouse, movePenthouse, nearestTarget } from "../lib/penthouse/runtime.js";
import { ROOM_STEP } from "../packages/avante-engine/src/room.js";
import { ROOM07_WALK_TIMEOUT_MS, ROOM07_WALK_TIMEOUT_REASON } from "./lib/open-world.mjs";

// R-252: the studio walk uses the same clamped simulation loop as Penthouse:
// dt is at most 0.09 s per rendered frame, so the number of frames needed is
// fixed by simulation distance, not wall time. At 0.33 fps the 14-frame walk
// takes 42.4 s; a 30 s browser ceiling fails even though the app is moving.
const LOW_FPS = 0.33;

function walkStudio(fps) {
  const world = createPenthouse("studio");
  let previous = 0, acc = 0, frames = 0, steps = 0;
  while (frames < 1000) {
    frames += 1;
    const now = (frames * 1000) / fps;
    const dt = previous ? Math.min(0.09, (now - previous) / 1000) : ROOM_STEP;
    previous = now;
    acc += dt;
    while (acc >= ROOM_STEP) {
      movePenthouse(world, { forward: 1, right: 0, turn: 0, look: 0, run: false });
      steps += 1;
      acc -= ROOM_STEP;
    }
    const target = nearestTarget(world);
    if (target?.label === "Enter Room 07") {
      return { frames, steps, wallMs: (frames * 1000) / fps, target: target.label };
    }
  }
  return { frames, steps, wallMs: (frames * 1000) / fps, target: null };
}

test("studio walk reaches Enter Room 07 state at low fps and the helper ceiling covers it", () => {
  const walk = walkStudio(LOW_FPS);
  assert.equal(walk.target, "Enter Room 07", "holding W reaches the studio shelf state");
  assert.ok(walk.steps >= 68, `the walk advances the fixed-step simulation (${walk.steps} steps)`);
  assert.ok(walk.wallMs > 30000, `the low-fps walk exceeds the old 30 s ceiling (${walk.wallMs.toFixed(1)} ms)`);
  assert.ok(ROOM07_WALK_TIMEOUT_MS >= Math.ceil(walk.wallMs) + 15000,
    `walk ceiling ${ROOM07_WALK_TIMEOUT_MS} ms must cover ${walk.frames} frames at ${LOW_FPS} fps (${walk.wallMs.toFixed(1)} ms) with margin`);
  assert.match(ROOM07_WALK_TIMEOUT_REASON || "", /software|fps|frame/i,
    "the raised ceiling has a named frame-budget reason");
});
