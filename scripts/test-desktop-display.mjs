/* The desk's three display modes: windowed, borderless, true fullscreen.
   Run: node --test scripts/test-desktop-display.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { readFileSync } from "node:fs";
import {
  DISPLAY_MODES, normalizeDisplay, chromeFor, nextDisplay, frameFor, displayFromFullscreen,
} from "../lib/desktop/display.js";
import { SHORTCUTS } from "../lib/desktop/windows.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("three modes, and a saved value that is not one of them is windowed", () => {
  assert.deepEqual(DISPLAY_MODES, ["windowed", "borderless", "fullscreen"]);
  fc.assert(
    fc.property(fc.string(), (junk) => {
      const mode = normalizeDisplay(junk);
      assert.ok(DISPLAY_MODES.includes(mode), `${JSON.stringify(junk)} normalises to a real mode`);
    }),
    { numRuns: 200 },
  );
  assert.equal(normalizeDisplay(undefined), "windowed");
  assert.equal(normalizeDisplay(null), "windowed");
});

test("only windowed keeps the bar, the lights and the resizers", () => {
  const windowed = chromeFor("windowed");
  assert.deepEqual([windowed.bar, windowed.lights, windowed.handles, windowed.fills], [true, true, true, false]);
  for (const mode of ["borderless", "fullscreen"]) {
    const chrome = chromeFor(mode);
    assert.equal(chrome.bar, false, `${mode} has no title bar`);
    assert.equal(chrome.lights, false, `${mode} has no close lights`);
    assert.equal(chrome.handles, false, `${mode} cannot be dragged by a handle`);
  }
  assert.equal(chromeFor("fullscreen").fills, true, "fullscreen fills the desk");
  assert.equal(chromeFor("borderless").fills, false, "borderless keeps its own rect");
});

test("the cycle visits all three modes and returns", () => {
  fc.assert(
    fc.property(fc.constantFrom(...DISPLAY_MODES), (mode) => {
      const seen = new Set();
      let at = mode;
      for (let step = 0; step < DISPLAY_MODES.length; step += 1) {
        seen.add(at);
        at = nextDisplay(at);
      }
      assert.equal(seen.size, DISPLAY_MODES.length, `from ${mode} the cycle reaches every mode`);
      assert.equal(at, mode, "and comes back to where it started");
    }),
    { numRuns: DISPLAY_MODES.length },
  );
});

test("fullscreen takes the whole work area and the other modes keep their rect", () => {
  const area = { x: 0, y: 30, w: 1440, h: 780 };
  assert.deepEqual(frameFor("fullscreen", area), area);
  assert.equal(frameFor("windowed", area), null, "a windowed desk never rewrites a rect");
  assert.equal(frameFor("borderless", area), null);
  // a phone that has not measured its area yet still gets a rect, not NaN
  const unmeasured = frameFor("fullscreen", null);
  assert.ok(Object.values(unmeasured).every(Number.isFinite));
});

test("leaving the browser's fullscreen puts the desk back to windowed", () => {
  assert.equal(displayFromFullscreen(true, "windowed"), "fullscreen", "entering reports fullscreen");
  assert.equal(displayFromFullscreen(false, "fullscreen"), "windowed", "Esc is followed, not ignored");
  assert.equal(displayFromFullscreen(false, "borderless"), "borderless", "and the other modes are kept");
});

test("⌘⇧F is the display key and plain ⌘F is left to the browser", () => {
  assert.equal(SHORTCUTS.display({ metaKey: true, ctrlKey: false, shiftKey: true, altKey: false, key: "F" }), true);
  assert.equal(SHORTCUTS.display({ metaKey: false, ctrlKey: true, shiftKey: true, altKey: false, key: "f" }), true);
  assert.equal(SHORTCUTS.display({ metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, key: "f" }), false);
});

// The three modes are one setting in the store the desk already keeps, so a
// reload restores the mode with the window geometry beside it.
test("the desk reads the mode from its one store and asks for real fullscreen", () => {
  const shell = read("components/desktop/DesktopShell.js");
  assert.match(shell, /data-display=\{settings\.worldMode\}/);
  assert.match(shell, /requestFullscreen/);
  assert.match(shell, /fullscreenchange/);
  assert.match(shell, /set\("worldMode"/);
  const store = read("packages/desktop/index.js");
  assert.match(store, /worldMode/, "the store carries the mode");
  assert.match(store, /DESK_STORE_KEY/, "in the one localStorage entry");
});
