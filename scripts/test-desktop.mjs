import test from "node:test";
import assert from "node:assert/strict";
import { appById } from "../lib/desktop/apps.js";
import { SHORTCUTS, createState, moveFocusedWindow, windowsReducer } from "../lib/desktop/windows.js";
import { searchApps } from "../lib/desktop/search.js";
import { DESK_DEFAULTS, normalizeSettings, readDeskSettings, recalledWindow, rememberWindow, snapRect, writeDeskSettings } from "../packages/desktop/index.js";
import { guarded, resolveScale } from "../packages/motion/index.js";
import { heroRow, numberedSection } from "../packages/editorial/index.js";
import { isTopWindow } from "../components/desktopFocus.js";
import * as fc from "fast-check";

function memStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("window manager: drag, resize clamp, z-order, focus and keyboard", () => {
  let s = createState();
  for (const id of ["finder", "terminal", "settings"]) {
    s = windowsReducer(s, { type: "open", app: appById(id) });
  }
  assert.equal(s.windows.length, 3);
  const [a] = s.windows;
  s = windowsReducer(s, { type: "move", id: a.id, x: 120, y: 140 });
  assert.equal(s.windows.find((w) => w.id === a.id).x, 120);
  s = windowsReducer(s, { type: "resize", id: a.id, w: 10, h: 10 });
  assert.ok(s.windows.find((w) => w.id === a.id).w >= 300);
  s = windowsReducer(s, { type: "focus", id: a.id });
  assert.equal(Math.max(...s.windows.map((w) => w.z)), s.windows.find((w) => w.id === a.id).z);
  const moved = moveFocusedWindow(s, 16, 0);
  assert.equal(moved.windows.find((w) => w.id === a.id).x, 136);
  assert.equal(SHORTCUTS.quit({ metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, key: "q" }), true);
  assert.equal(SHORTCUTS.spotlight({ metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, key: " ", code: "Space" }), true);
  assert.equal(SHORTCUTS.spotlight({ metaKey: false, ctrlKey: true, shiftKey: false, altKey: false, key: " ", code: "Space" }), true);
});

test("settings persistence across reload, one shared store", () => {
  const store = memStorage();
  const written = writeDeskSettings(store, { ...DESK_DEFAULTS, motionScale: "ultra", eightBit: true, worldMode: "borderless" });
  const read = readDeskSettings(store);
  assert.deepEqual(read, written);
  assert.equal(read.motionScale, "ultra");
  assert.equal(read.eightBit, true);
  assert.equal(read.worldMode, "borderless");
  const withWin = rememberWindow(read, "finder", { x: 10.4, y: 20, w: 640, h: 420 });
  assert.deepEqual(recalledWindow(withWin, "finder"), { x: 10, y: 20, w: 640, h: 420 });
  assert.equal(normalizeSettings({ motionScale: "nonsense" }).motionScale, "ultra");
  assert.equal(DESK_DEFAULTS.eightBit, false);
});

test("launcher search finds the same game by its new and old names", () => {
  for (const query of ["Kanda Afterlight", "s&box", "ROOM 03", "room03", "ROOM 07", "room07", "Avante Open World"]) {
    assert.equal(searchApps(query)[0].appId, "sbox", query);
  }
  assert.ok(searchApps("Finder").some((h) => h.appId === "finder"));
  assert.ok(searchApps("zzzzqqq").length === 0);
});

test("snap to edges and halves", () => {
  const area = { x: 0, y: 30, w: 1440, h: 742 };
  assert.equal(snapRect({ x: 6, y: 40, w: 400, h: 300 }, area).x, 0);
  const left = snapRect({ x: -40, y: 30, w: 400, h: 300 }, area);
  assert.equal(left.w, 720);
  const right = snapRect({ x: 1100, y: 30, w: 400, h: 300 }, area);
  assert.equal(right.x, 720);
});

test("motion always plays: no scale collapses, Full is the default", () => {
  assert.deepEqual(guarded("ultra", "word"), { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)", offsetY: 18, stagger: 45 });
  assert.ok(guarded("low", "word").duration > 1, "Low is detail intensity, never a switch");
  assert.equal(resolveScale("auto"), "ultra");
  assert.equal(resolveScale("nonsense"), "ultra");
  assert.equal(resolveScale(undefined), "ultra");
  assert.equal(normalizeSettings({ motionScale: "nonsense" }).motionScale, "ultra");
});

test("only the focused desk window owns the keyboard", () => {
  // The old helper looked for `.win`, which the re-shelled desk no longer has:
  // every game window then answered every key at once. The new shell carries
  // its focus on `.desk-win[data-focused]`.
  const previous = globalThis.document;
  globalThis.document = { querySelectorAll: () => [] };
  try {
    const fake = (focused) => {
      const attributes = { "data-window": "game", "data-focused": focused ? "true" : "false" };
      const win = { getAttribute: (name) => attributes[name] ?? null, classList: { contains: () => false } };
      return { closest: (selector) => (selector === ".desk-win" ? win : null) };
    };
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 20 }), fc.integer({ min: 0, max: 20 }), (a, b) => {
        const first = fake(a % 2 === 0);
        const second = fake(b % 2 === 0);
        assert.equal(isTopWindow(first), a % 2 === 0);
        assert.equal(isTopWindow(second), b % 2 === 0);
      }),
      { numRuns: 100 },
    );
    assert.equal(isTopWindow(null), false);
  } finally {
    globalThis.document = previous;
  }
});

test("editorial punctuation builders", () => {
  const rows = heroRow("operations, production, content*".split(" "));
  assert.equal(rows[2].mark, "*");
  assert.ok(rows[2].markDelay > rows[2].delay);
  const section = numberedSection({ code: "01", lead: "Systems that work.", items: ["Brand Identity"], slots: 2 });
  assert.equal(section.lead, "(01 )");
  assert.equal(section.items[0].code, "(01.01 )");
  assert.equal(section.empty.length, 2);
});
