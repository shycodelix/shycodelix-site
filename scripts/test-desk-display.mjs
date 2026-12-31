/* The three display modes, as data. What the gate can hold without a browser:
 * the cycle is a cycle of three, a wrong store value is not a crash, and a mode
 * is remembered only when it was saved.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import {
  DISPLAY_KEY,
  DISPLAY_MODES,
  clearDisplay,
  isDisplay,
  isFullscreen,
  loadDisplay,
  nextDisplay,
  readDisplay,
  saveDisplay,
  shownDisplay,
} from "../lib/desktop/display.js";

const memory = (seed = {}) => {
  const map = new Map(Object.entries(seed));
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), map };
};

test("F cycles windowed, borderless, fullscreen, and back", () => {
  assert.deepEqual(DISPLAY_MODES, ["windowed", "borderless", "fullscreen"]);
  assert.equal(nextDisplay("windowed"), "borderless");
  assert.equal(nextDisplay("borderless"), "fullscreen");
  assert.equal(nextDisplay("fullscreen"), "windowed");
  assert.equal(nextDisplay("nonsense"), "windowed", "an unknown mode lands on the first mode, not a fourth one");
  let mode = "windowed";
  for (let i = 0; i < 3; i += 1) mode = nextDisplay(mode);
  assert.equal(mode, "windowed", "three presses is where it started");
});

test("a plain cycle is not written down; a saved one is", () => {
  const store = memory();
  let mode = "windowed";
  mode = nextDisplay(mode); // F
  assert.equal(store.getItem(DISPLAY_KEY), null, "F does not write the store");
  assert.equal(saveDisplay(store, mode), true, "Remember writes it");
  assert.equal(store.getItem(DISPLAY_KEY), "borderless");
  // A reload now starts in the saved mode.
  assert.equal(readDisplay(store), "borderless");
  assert.deepEqual(loadDisplay(store), { mode: "borderless", saved: "borderless", fromStore: true, refused: null });
  clearDisplay(store);
  assert.equal(readDisplay(store), "windowed", "forgotten is windowed");
  assert.equal(loadDisplay(store).fromStore, false);
});

test("a wrong store value is a windowed room, never a crash", () => {
  const broken = ["", "null", "FULL", "full-screen", "3", "{}", " borderless"];
  for (const raw of broken) {
    const store = memory({ [DISPLAY_KEY]: raw });
    assert.equal(readDisplay(store), "windowed", `${JSON.stringify(raw)} reads as windowed`);
  }
  const thrower = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); }, removeItem: () => { throw new Error("denied"); } };
  assert.equal(readDisplay(thrower), "windowed", "a store that throws is windowed");
  assert.equal(saveDisplay(thrower, "borderless"), false, "a store that throws is not written");
  assert.equal(clearDisplay(thrower), false);
  fc.assert(
    fc.property(fc.string({ maxLength: 40 }), (raw) => {
      assert.ok(DISPLAY_MODES.includes(readDisplay(memory({ [DISPLAY_KEY]: raw }))));
    }),
    { numRuns: 200 },
  );
});

test("a saved fullscreen comes back as borderless, because a load has no gesture", () => {
  const store = memory({ [DISPLAY_KEY]: "fullscreen" });
  const load = loadDisplay(store);
  assert.equal(load.mode, "borderless");
  assert.equal(load.fromStore, true);
  assert.match(load.refused, /gesture/);
  assert.equal(shownDisplay({ mode: "fullscreen", fullscreen: false }), "borderless", "a refused request is not shown as full screen");
  assert.equal(shownDisplay({ mode: "fullscreen", fullscreen: true }), "fullscreen");
  assert.equal(shownDisplay({ mode: "borderless", fullscreen: false }), "borderless");
  assert.equal(shownDisplay({ mode: "windowed", fullscreen: false }), "windowed");
  assert.equal(shownDisplay({ mode: "junk", fullscreen: false }), "windowed");
  assert.equal(isDisplay("fullscreen"), true);
  assert.equal(isDisplay("Fullscreen"), false);
});

test("full-screen state is read from the document, not assumed", () => {
  assert.equal(isFullscreen(null), false);
  const element = { ownerDocument: { fullscreenElement: null } };
  assert.equal(isFullscreen(element), false);
  element.ownerDocument.fullscreenElement = element;
  assert.equal(isFullscreen(element), true, "the element the document names is the full-screen one");
  const other = { ownerDocument: { fullscreenElement: element } };
  assert.equal(isFullscreen(other), false, "a different element is not in full screen");
});
