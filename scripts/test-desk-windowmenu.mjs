/* ---------------------------------------------------------------------------
   R-013 #20 — the window menu, held still by tests.

   Snapping and zoom already answered a drag and a double click. This is the
   third gesture: the menu a right click opens, the words on it, where it may
   sit, and what the arrow keys do.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";

import { firstEnabled, menuPlacement, menuStep, MENU_H, MENU_W, windowMenu } from "../lib/desktop/windowmenu.js";

const AREA = { x: 0, y: 28, w: 1440, h: 872 };
const win = (over = {}) => ({ id: "finder-1", appId: "finder", title: "Finder", x: 132, y: 88, w: 820, h: 540, z: 10, min: false, zoomed: false, ...over });

test("a window offers Close, Minimise and Zoom, with the chord that does each", () => {
  const items = windowMenu(win(), { area: AREA });
  console.log(`[#20] menu: ${items.map((item) => `${item.label} ${item.shortcut}${item.disabled ? " (off)" : ""}`).join(" | ")}`);
  assert.deepEqual(items.map((item) => item.id), ["close", "minimise", "zoom"]);
  assert.deepEqual(items.map((item) => item.shortcut), ["⌘W", "⌘M", "⌘⌃F"]);
  assert.ok(items.every((item) => item.label && !item.disabled));
  assert.equal(new Set(items.map((item) => item.id)).size, items.length, "one id per item");
});

test("a zoomed window says Restore, and the word follows the state both ways", () => {
  const zoomed = windowMenu(win({ zoomed: true }), { area: AREA });
  assert.equal(zoomed.find((item) => item.id === "zoom").label, "Restore");
  assert.equal(windowMenu(win(), { area: AREA }).find((item) => item.id === "zoom").label, "Zoom");
});

test("a minimised window cannot be minimised again", () => {
  const item = windowMenu(win({ min: true }), { area: AREA }).find((entry) => entry.id === "minimise");
  assert.equal(item.disabled, true);
  assert.equal(firstEnabled(windowMenu(win({ min: true }), { area: AREA })), 0, "Close is still the first thing focus can reach");
});

test("with no measured desk, Zoom is off and nothing else is", () => {
  const items = windowMenu(win(), {});
  assert.equal(items.find((entry) => entry.id === "zoom").disabled, true);
  assert.equal(items.filter((entry) => entry.disabled).length, 1);
});

test("the menu never hangs off the desk, on any corner or on a phone", () => {
  const corners = [
    { area: AREA, point: { x: 1439, y: 899 } },
    { area: AREA, point: { x: 0, y: 28 } },
    { area: { x: 0, y: 28, w: 390, h: 756 }, point: { x: 380, y: 770 } },
  ];
  for (const { area, point } of corners) {
    const at = menuPlacement(area, point);
    console.log(`[#20] ${area.w}x${area.h} at ${point.x},${point.y} -> menu ${at.x},${at.y}`);
    assert.ok(at.x >= area.x && at.x + MENU_W <= area.x + area.w, `inside horizontally: ${JSON.stringify(at)}`);
    assert.ok(at.y >= area.y && at.y + MENU_H <= area.y + area.h, `inside vertically: ${JSON.stringify(at)}`);
  }
});

test("the arrow keys wrap, and Escape closes", () => {
  assert.equal(menuStep(0, 3, "ArrowDown"), 1);
  assert.equal(menuStep(2, 3, "ArrowDown"), 0, "Down on the last row goes to the top");
  assert.equal(menuStep(0, 3, "ArrowUp"), 2, "Up on the first row goes to the bottom");
  assert.equal(menuStep(1, 3, "Escape"), -1);
  assert.equal(menuStep(1, 3, "End"), 2);
  assert.equal(menuStep(2, 3, "Home"), 0);
  assert.equal(menuStep(1, 3, "a"), 1, "a letter does not move the highlight");
});

test("nothing is offered for nothing", () => {
  assert.deepEqual(windowMenu(null), []);
  assert.deepEqual(windowMenu(undefined, {}), []);
  assert.equal(menuStep(0, 0, "ArrowDown"), -1);
  assert.equal(firstEnabled([]), 0);
});
