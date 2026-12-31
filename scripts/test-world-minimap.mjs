/* ---------------------------------------------------------------------------
   test-world-minimap — Phase 3 feature 8: minimap, compass, prompts.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { headingDegrees, cardinal, compass, minimapProject, interactionPrompt } from "../lib/world/minimap.js";

const TAU = Math.PI * 2;

test("INV1 — heading wraps into [0,360) and names the right cardinal", () => {
  assert.equal(cardinal(0), "N");
  assert.equal(cardinal(45), "NE");
  assert.equal(cardinal(90), "E");
  assert.equal(cardinal(135), "SE");
  assert.equal(cardinal(180), "S");
  assert.equal(cardinal(225), "SW");
  assert.equal(cardinal(270), "W");
  assert.equal(cardinal(315), "NW");
  assert.equal(cardinal(360), "N", "wraps");
  assert.equal(cardinal(-90), "W", "negative wraps");
  fc.assert(
    fc.property(fc.double({ min: -10, max: 10, noNaN: true }), (yaw) => {
      const d = headingDegrees(yaw * TAU);
      assert.ok(d >= 0 && d < 360, `${d} in range`);
      assert.ok(DIRS_HAS(compass(yaw * TAU).cardinal), "a real cardinal");
    }),
    { numRuns: 200 },
  );
});
const DIRS_HAS = (c) => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"].includes(c);

test("INV2 — centre maps to the middle; in range scales linearly; past the edge pins to the rim", () => {
  const center = { x: 10, z: -5 };
  const mid = minimapProject(center, center, { scale: 2, radius: 60 });
  assert.ok(Math.abs(mid.x) < 1e-9 && Math.abs(mid.y) < 1e-9 && !mid.onEdge, "player sits at the middle");
  // a point 10 m east at scale 2 is 20 px east, in range
  const near = minimapProject({ x: 20, z: -5 }, center, { scale: 2, radius: 60 });
  assert.ok(Math.abs(near.x - 20) < 1e-9 && Math.abs(near.y) < 1e-9 && !near.onEdge, "linear within range");
  fc.assert(
    fc.property(fc.double({ min: -500, max: 500, noNaN: true }), fc.double({ min: -500, max: 500, noNaN: true }), (px, pz) => {
      const p = minimapProject({ x: px, z: pz }, center, { scale: 1, radius: 60 });
      const dist = Math.hypot(p.x, p.y);
      assert.ok(dist <= 60 + 1e-6, `never drawn past the rim (${dist.toFixed(2)})`);
      if (p.onEdge) assert.ok(Math.abs(dist - 60) < 1e-6, "an edge dot sits exactly on the rim");
    }),
    { numRuns: 300 },
  );
});

test("INV3 — interaction prompts are hidden by default", () => {
  assert.deepEqual(interactionPrompt(null), { visible: false, label: "" });
  assert.equal(interactionPrompt(undefined).visible, false);
  const p = interactionPrompt({ label: "Open book", key: "E" });
  assert.ok(p.visible && p.label === "Open book" && p.key === "E", "shown only with a target");
  assert.equal(interactionPrompt({}).label, "Interact", "a target with no label still reads sensibly");
});

test("INV4 — deterministic", () => {
  assert.deepEqual(compass(1.2), compass(1.2));
  assert.deepEqual(minimapProject({ x: 3, z: 4 }, { x: 0, z: 0 }, { scale: 1, radius: 2 }), minimapProject({ x: 3, z: 4 }, { x: 0, z: 0 }, { scale: 1, radius: 2 }));
});
