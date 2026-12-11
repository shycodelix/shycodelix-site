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

// The phone path: 390 x 844 with a notch and a home bar. A tip near the top or
// the bottom edge must land inside the insets, and the two rules must hold with
// the touch layout's smaller chips.
test("tooltips: the phone keeps a tip inside the notch and the home bar", () => {
  const phone = { width: 390, height: 844 };
  const safe = { top: 44, right: 0, bottom: 34, left: 0 };
  const nearTop = placeTip({ x: 320, y: 60, width: 44, height: 44 }, { width: 200, height: 34 }, phone, safe);
  assert.equal(nearTop.placement, "below", "a chip under the notch kept its tip above the notch");
  assert.ok(nearTop.y >= 44, "tip sat under the notch");
  const nearBottom = placeTip({ x: 300, y: 780, width: 44, height: 44 }, { width: 200, height: 34 }, phone, safe);
  assert.ok(nearBottom.y + 34 <= 844 - 34, `tip ran past the home bar at ${nearBottom.y}`);
  const rightEdge = placeTip({ x: 380, y: 400, width: 44, height: 44 }, { width: 220, height: 34 }, phone, safe);
  assert.ok(rightEdge.x + 220 <= 390, "tip ran off the right edge");
  assert.equal(nextTip(null, "Jump"), "Jump");
  assert.equal(nextTip("Jump", "Crouch"), "Crouch", "two touch tips were open at once");
});
