/* A desk store is data, and data can be wrong. These are the two properties a
 * reload depends on: a corrupt entry is repaired rather than crashed on, and the
 * session that comes back names the apps it can still run.
 * Run: node --test scripts/test-desk-repair.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { readSession, restoreSession, snapshotSession, SESSION_KEY } from "../lib/desktop/session.js";
import { sanitizeWindows, createState, windowsReducer, SHORTCUTS } from "../lib/desktop/windows.js";

const AREA = { x: 0, y: 28, w: 1440, h: 872 };

/* The read path in DesktopShell is `JSON.parse(localStorage.getItem(key) || "{}")`
   inside a try/catch, and readSession() behind it. This is that pair, as one
   function, so the property can be stated without a browser. */
function readStore(raw, { known = () => true } = {}) {
  let saved = {};
  try {
    saved = JSON.parse(raw || "{}");
  } catch {
    saved = {};
  }
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
  return readSession(saved, { area: AREA, known });
}

test("a corrupt store is repaired, never crashed on", () => {
  const broken = [
    "", "null", "undefined", "{", "[]", "\"desk\"", "42", "{\"session\":42}", "{\"session\":{\"windows\":\"no\"}}",
    "{\"session\":{\"windows\":[null,1,\"x\",{},{ \"appId\": 7 }]}}",
    JSON.stringify({ session: { windows: [{ appId: "terminal", x: "left", y: null, w: {}, h: [] }] } }),
  ];
  for (const raw of broken) {
    const out = readStore(raw);
    assert.ok(Array.isArray(out.windows), `${JSON.stringify(raw)} answers a list`);
    assert.ok(out.windows.every((w) => w && typeof w.appId === "string" && w.appId), "every window names an app");
    assert.ok(out.windows.every((w) => [w.x, w.y, w.w, w.h, w.z].every(Number.isFinite)), `${raw}: every number is a number`);
  }
  // random bytes never throw and never answer a non-list
  fc.assert(
    fc.property(fc.string({ maxLength: 200 }), (raw) => {
      const out = readStore(raw, { known: (id) => id === "terminal" });
      assert.ok(Array.isArray(out.windows));
      assert.ok(out.windows.every((w) => w.appId === "terminal"));
    }),
    { numRuns: 300 },
  );
});

test("a stale entry keeps what still exists and drops the rest, by name", () => {
  const saved = { session: { windows: [
    { appId: "terminal", x: 10, y: 40, w: 500, h: 300, z: 10 },
    { appId: "app-that-was-removed", x: 10, y: 40, w: 500, h: 300, z: 11 },
    { appId: "terminal", x: 900, y: 500, w: 500, h: 300, z: 12 },
  ] } };
  const out = readSession(saved, { area: AREA, known: (id) => id === "terminal" });
  assert.equal(out.windows.length, 1, "one window per app, and only an app that exists");
  assert.deepEqual(out.dropped.sort(), ["app-that-was-removed", "terminal"]);
  assert.equal(out.windows[0].appId, "terminal");
  // and it sits inside the screen it came back on
  assert.ok(out.windows[0].x >= AREA.x && out.windows[0].x + out.windows[0].w <= AREA.x + AREA.w + 1);
});

test("a snapshot round-trips, and restores in the same order with the same window in front", () => {
  let state = createState([]);
  for (const id of ["terminal", "finder", "code"]) {
    state = windowsReducer(state, { type: "open", app: { id, title: id, w: 520, h: 380 }, options: { x: 100, y: 80 } });
  }
  const finder = state.windows.find((w) => w.appId === "finder");
  state = windowsReducer(state, { type: "focus", id: finder.id });
  const snap = snapshotSession(state);
  const back = restoreSession(snap, { area: AREA, known: () => true });
  assert.deepEqual(back.windows.map((w) => w.appId).sort(), ["code", "finder", "terminal"]);
  const frontBefore = snap.focused;
  const frontAfter = back.windows.filter((w) => !w.min).pop();
  assert.equal(frontAfter.appId, frontBefore, "the window that was in front is in front again");
  assert.deepEqual(back.dropped, []);
});

test("sanitizeWindows is total: any list becomes a desk where focus is one window", () => {
  fc.assert(
    fc.property(fc.array(fc.anything(), { maxLength: 12 }), (list) => {
      const clean = sanitizeWindows(list);
      assert.ok(Array.isArray(clean));
      const zs = clean.map((w) => w.z);
      assert.equal(new Set(zs).size, zs.length, "no two windows share a z");
      assert.equal(new Set(clean.map((w) => w.id)).size, clean.length, "no two windows share an id");
      assert.ok(clean.every((w) => typeof w.appId === "string" && w.appId));
    }),
    { numRuns: 200 },
  );
});

test("Spotlight answers Cmd+Shift+K, and the alias still works", () => {
  const key = (opts) => ({ key: "k", code: "KeyK", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...opts });
  assert.equal(SHORTCUTS.spotlight(key({ metaKey: true, shiftKey: true })), true, "Cmd+Shift+K");
  assert.equal(SHORTCUTS.spotlight(key({ ctrlKey: true, shiftKey: true })), true, "Ctrl+Shift+K on Windows and Linux");
  assert.equal(SHORTCUTS.spotlight(key({ metaKey: true })), true, "the older Cmd+K alias");
  assert.equal(SHORTCUTS.spotlight(key({ shiftKey: true })), false, "Shift+K alone is typing");
  assert.equal(SHORTCUTS.spotlight(key({ metaKey: true, altKey: true, shiftKey: true })), false, "Alt is not ours");
  assert.equal(SHORTCUTS.spotlight(key({ metaKey: true, key: "j" })), false, "another letter is another key");
});

test("the desk owns Cmd+K while it is on screen, and the site palette owns it elsewhere", () => {
  const key = (opts) => ({ key: "k", code: "KeyK", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...opts });
  assert.equal(SHORTCUTS.sitePalette(key({ metaKey: true }), { desk: false }), true, "on a page, the site palette takes Cmd+K");
  assert.equal(SHORTCUTS.sitePalette(key({ metaKey: true }), { desk: true }), false, "on the desk, it leaves the key alone");
  assert.equal(SHORTCUTS.sitePalette(key({ ctrlKey: true, shiftKey: true }), { desk: true }), false, "and leaves Cmd+Shift+K alone too");
  assert.equal(SHORTCUTS.spotlight(key({ metaKey: true, shiftKey: true })), true, "the desk answers it instead");
});

test("the store key is one entry", () => {
  assert.equal(SESSION_KEY, "session");
  assert.equal(typeof SESSION_KEY, "string");
});
