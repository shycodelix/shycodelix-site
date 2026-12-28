/* The window manager's rules, as property tests. Each one fails on the code
   before this commit:
   - a resize held a single global minimum, so a Files window could be dragged
     to the terminal's floor and the west/north handles moved the far edge;
   - a saved session was hydrated unread, so duplicate z values made "the
     focused window" ambiguous and a window with a dead app id stayed on the
     desk as an orphan;
   - closing a window left its z hole behind, so the stack was no longer
     contiguous;
   - Tab walked out of the open window into the desk;
   - a drag snapped to nothing but the view edge and drew no guide.
   Invariants: one focused window; z is a strict total order; a window never
   goes below its kind's minimum; a resize never moves the opposite edge; a
   guide exists exactly while a snap holds. */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { MIN_BY_KIND, clampWindow, minFor, nextTrapIndex, resizeRect, snapToPeers, workArea } from "../lib/desktop/layout.js";
import { createState, closeWindow, focusWindow, openWindow, sanitizeWindows, topWindow, windowsReducer } from "../lib/desktop/windows.js";
import { appById } from "../lib/desktop/apps.js";

const AREA = workArea({ vw: 1440, vh: 900 });
const EDGES = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];
const rect = fc.record({
  x: fc.integer({ min: -400, max: 1600 }),
  y: fc.integer({ min: -400, max: 1000 }),
  w: fc.integer({ min: 200, max: 1600 }),
  h: fc.integer({ min: 120, max: 1000 }),
});

test("changing a Preview file keeps its window identity, geometry and stack order", () => {
  const opened = openWindow(createState(), appById("preview"), {
    path: "/media/world-spawn-dpr2.png", title: "world-spawn-dpr2.png",
  });
  const state = openWindow(opened, appById("finder"));
  const [preview, finder] = state.windows;
  const target = { type: "previewFile", id: preview.id, path: "/media/studio.jpg", title: "studio.jpg" };
  const next = windowsReducer(state, target);
  assert.deepEqual(next, { ...state, windows: [{ ...preview, path: target.path, title: target.title }, finder] });
  assert.equal(topWindow(next), finder, "switching a file never raises an inactive Preview");
  assert.equal(windowsReducer(next, target), next, "re-selecting the same file does not touch the stack");
  assert.equal(windowsReducer(next, { ...target, id: finder.id }), next, "the action cannot change Finder");

  const openedFromTile = openWindow(next, appById("preview"), { path: "/media/idle.webp", title: "idle.webp" });
  const reopened = topWindow(openedFromTile);
  assert.equal(reopened.id, preview.id, "a new tile reuses the existing Preview window");
  assert.equal(reopened.openRevision, 1, "external retargeting resets the view controls");
  const stepped = windowsReducer(openedFromTile, target);
  assert.equal(topWindow(stepped).openRevision, 1, "in-app stepping does not remount and lose arrow focus");
});

test("a resize never goes below the window kind's minimum", () => {
  fc.assert(
    fc.property(rect, fc.constantFrom(...EDGES), fc.integer({ min: -2000, max: 2000 }), fc.integer({ min: -2000, max: 2000 }), (r, edge, dx, dy) => {
      for (const kind of ["finder", "terminal", "preview", "default"]) {
        const min = minFor(kind);
        const out = resizeRect(r, edge, dx, dy, min);
        assert.ok(out.w >= min.w, `${kind} ${edge} w ${out.w} < ${min.w}`);
        assert.ok(out.h >= min.h, `${kind} ${edge} h ${out.h} < ${min.h}`);
      }
    }),
  );
});

test("resizing the west or north edge never moves the opposite edge", () => {
  fc.assert(
    fc.property(rect, fc.constantFrom("w", "n", "nw", "sw", "ne"), fc.integer({ min: -900, max: 900 }), fc.integer({ min: -900, max: 900 }), (r, edge, dx, dy) => {
      const min = minFor("finder");
      const out = resizeRect(r, edge, dx, dy, min);
      if (edge.includes("w")) assert.equal(out.x + out.w, r.x + r.w, "right edge held");
      if (edge.includes("n")) assert.equal(out.y + out.h, r.y + r.h, "bottom edge held");
      if (edge.includes("e")) assert.equal(out.x, r.x, "left edge held");
      if (edge.includes("s")) assert.equal(out.y, r.y, "top edge held");
    }),
  );
});

test("z is a strict total order after opening, focusing and closing", () => {
  const apps = ["finder", "terminal", "textedit", "browser", "preview", "code"];
  fc.assert(
    fc.property(fc.array(fc.tuple(fc.constantFrom(...apps), fc.integer({ min: 0, max: 5 })), { minLength: 1, maxLength: 24 }), (steps) => {
      let state = createState();
      for (const [id, op] of steps) {
        const app = appById(id);
        if (op === 0) state = windowsReducer(state, { type: "open", app });
        if (op === 1) state = focusWindow(state, state.windows[0]?.id);
        if (op === 2) state = closeWindow(state, state.windows[state.windows.length - 1]?.id);
        if (op === 3) state = windowsReducer(state, { type: "minimise", id: state.windows[0]?.id });
        if (op === 4) state = windowsReducer(state, { type: "restore", id: state.windows[0]?.id });
        if (op === 5) state = windowsReducer(state, { type: "cycle", direction: 1 });
        const zs = state.windows.map((w) => w.z);
        assert.equal(new Set(zs).size, zs.length, "no two windows share a z");
        const live = state.windows.filter((w) => !w.min);
        if (!live.length) continue;
        const top = topWindow(state);
        assert.equal(live.filter((w) => w.z === Math.max(...live.map((x) => x.z))).length, 1, "exactly one window on top");
        assert.equal(top.z, Math.max(...live.map((w) => w.z)), "topWindow is the highest live z");
      }
    }),
  );
});

test("a hydrated session is cleaned: no duplicate id, no duplicate z, no orphan by shape", () => {
  const junk = fc.array(
    fc.record({
      id: fc.option(fc.string(), { nil: undefined }),
      appId: fc.constantFrom("finder", "terminal", "", undefined),
      x: fc.oneof(fc.integer(), fc.constant("nonsense"), fc.constant(null)),
      y: fc.oneof(fc.integer(), fc.constant(undefined)),
      w: fc.oneof(fc.integer(), fc.constant("wide")),
      h: fc.oneof(fc.integer(), fc.constant(NaN)),
      z: fc.integer({ min: -5, max: 5 }),
    }),
    { maxLength: 12 },
  );
  fc.assert(
    fc.property(junk, (list) => {
      const clean = sanitizeWindows(list);
      const ids = clean.map((w) => w.id);
      assert.equal(new Set(ids).size, ids.length, "ids are unique");
      const zs = clean.map((w) => w.z);
      assert.equal(new Set(zs).size, zs.length, "z is unique");
      for (const win of clean) {
        assert.ok(Number.isFinite(win.x) && Number.isFinite(win.y) && Number.isFinite(win.w) && Number.isFinite(win.h), "geometry is numeric");
        assert.ok(win.appId, "a window without an app is an orphan and is dropped");
      }
      const state = windowsReducer(createState(), { type: "hydrate", windows: list });
      assert.equal(state.windows.length, clean.length);
    }),
  );
});

test("snapping returns a guide only inside the threshold and lands on the line", () => {
  const peers = [
    { x: 100, y: 100, w: 500, h: 400, min: false },
    { x: 700, y: 120, w: 420, h: 380, min: false },
  ];
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 1300 }), fc.integer({ min: 0, max: 800 }), fc.integer({ min: 300, max: 800 }), fc.integer({ min: 190, max: 600 }), (x, y, w, h) => {
      const out = snapToPeers({ x, y, w, h }, peers, AREA, 8);
      // A guide is drawn for an alignment, not for a movement: a window that is
      // already flush with an edge keeps its guide while the drag holds it there.
      // The guide names a line, and one of the window's two parallel edges sits
      // on it: a left edge aligned to a neighbour's left, or a right edge aligned
      // to its right. Both are the same promise seen from two sides.
      if (out.guide?.x != null) {
        assert.ok(out.x === out.guide.x || out.x + w === out.guide.x, `an x edge on ${out.guide.x}`);
        assert.ok(Math.abs(x - out.guide.x) <= 8 || Math.abs(x + w - out.guide.x) <= 8, "line within reach");
      }
      if (out.guide?.y != null) {
        assert.ok(out.y === out.guide.y || out.y + h === out.guide.y, `a y edge on ${out.guide.y}`);
        assert.ok(Math.abs(y - out.guide.y) <= 8 || Math.abs(y + h - out.guide.y) <= 8, "line within reach");
      }
      assert.ok(Number.isFinite(out.x) && Number.isFinite(out.y));
      const again = snapToPeers({ x: out.x, y: out.y, w, h }, peers, AREA, 8);
      assert.equal(again.x, out.x, "snap is idempotent in x");
      assert.equal(again.y, out.y, "snap is idempotent in y");
    }),
  );
});

test("a snapped window is inside the work area", () => {
  fc.assert(
    fc.property(fc.integer({ min: -200, max: 1600 }), fc.integer({ min: -200, max: 1000 }), fc.integer({ min: 200, max: 900 }), fc.integer({ min: 120, max: 700 }), (x, y, w, h) => {
      const snapped = snapToPeers({ x, y, w, h }, [], AREA, 8);
      const out = clampWindow({ ...snapped, w, h }, AREA);
      assert.ok(out.x >= AREA.x && out.y >= AREA.y, "inside top-left");
      assert.ok(out.x + out.w <= AREA.x + AREA.w + 0.5, "inside right");
      assert.ok(out.y + out.h <= AREA.y + AREA.h + 0.5, "inside bottom");
    }),
  );
});

test("Tab wraps inside the window and never leaves it", () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 40 }), fc.integer({ min: -3, max: 45 }), fc.boolean(), (count, index, shift) => {
      const next = nextTrapIndex(index, count, shift);
      assert.ok(next >= 0 && next < count, "always a real index");
      if (index < 0) assert.equal(next, 0, "nothing focused: first control");
      if (index === count - 1 && !shift) assert.equal(next, 0, "last wraps to first");
      if (index === 0 && shift) assert.equal(next, count - 1, "first wraps to last");
    }),
  );
});

test("every kind's minimum is at least the desk floor", () => {
  for (const [kind, min] of Object.entries(MIN_BY_KIND)) {
    assert.ok(min.w >= 300 && min.h >= 190, `${kind} below the floor`);
  }
});

test("opening the same single-instance app twice brings one window forward", () => {
  const finder = appById("finder");
  let state = openWindow(createState(), finder);
  state = openWindow(state, finder);
  assert.equal(state.windows.length, 1);
  assert.equal(state.windows[0].z, state.top);
});
