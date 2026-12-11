import test from "node:test";
import assert from "node:assert/strict";
import { nextTip, placeTip, readInsets } from "../components/openworld/tooltips.js";

test("tooltips: one at a time", () => {
  assert.equal(nextTip(null, "sound"), "sound");
  assert.equal(nextTip("sound", "bob"), "bob", "a second tip replaced the first");
  assert.equal(nextTip("bob", null), null, "leaving did not close the tip");
  assert.equal(nextTip("bob", "bob"), "bob", "re-entering the same button closed it");
});

test("tooltips: a tip above its button, centred", () => {
  const anchor = { x: 400, y: 300, width: 80, height: 30 };
  const tip = { width: 160, height: 30 };
  const at = placeTip(anchor, tip, { width: 1000, height: 700 });
  assert.equal(at.x, 360);
  assert.equal(at.y, 262);
  assert.equal(at.placement, "above");
});

test("tooltips: a tip near the left edge slides in, it does not overflow", () => {
  const anchor = { x: 2, y: 300, width: 40, height: 30 };
  const at = placeTip(anchor, { width: 200, height: 30 }, { width: 1000, height: 700 }, { left: 20 });
  assert.ok(at.x >= 28, `tip started at ${at.x}, inside a 20 px inset`);
});

test("tooltips: a button against the top drops the tip below", () => {
  const at = placeTip({ x: 400, y: 10, width: 80, height: 30 }, { width: 120, height: 24 }, { width: 1000, height: 700 }, { top: 44 });
  assert.equal(at.placement, "below");
  assert.ok(at.y >= 44, "tip sat under the notch");
});

test("tooltips: insets come out as pixels", () => {
  assert.deepEqual(readInsets({ paddingTop: "44px", paddingBottom: "34px" }), { top: 44, right: 0, bottom: 34, left: 0 });
  assert.deepEqual(readInsets(undefined), { top: 0, right: 0, bottom: 0, left: 0 });
});
