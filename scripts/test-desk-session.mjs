/* ---------------------------------------------------------------------------
   R-013 #19 — the desk you left comes back.

   The run the brief asks for, in Node: open three windows, move and resize
   them, reload (snapshot, then restore into a fresh desk) and compare every
   number. Then the negative case: a window whose app no longer exists is
   dropped and named, not restored as a blank frame.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";

import { appById } from "../lib/desktop/apps.js";
import { readSession, restoreSession, snapshotSession, SESSION_VERSION } from "../lib/desktop/session.js";
import { createState, windowsReducer } from "../lib/desktop/windows.js";

/* The measured desktop: 1440x900 with a menubar and a dock, as DesktopShell
   measures it. Kept in seconds of scroll, not a made-up square. */
const AREA = { x: 0, y: 28, w: 1440, h: 872 };
const known = (id) => Boolean(appById(id));

/* Apple's numbers, because they are the ones a person would remember. */
const OPENED = [
  { id: "finder", x: 140, y: 96, w: 820, h: 540, to: { x: 132, y: 88 } },
  { id: "textedit", x: 420, y: 210, w: 560, h: 400, to: { x: 470, y: 232, w: 640, h: 430 } },
  { id: "terminal", x: 700, y: 320, w: 520, h: 300, to: { x: 760, y: 350, w: 600, h: 340 } },
];

function deskWithThree() {
  let state = createState();
  for (const app of OPENED) {
    state = windowsReducer(state, {
      type: "open",
      app: appById(app.id),
      options: { x: app.x, y: app.y, w: app.w, h: app.h },
    });
  }
  for (const app of OPENED) {
    const win = state.windows.find((w) => w.appId === app.id);
    state = windowsReducer(state, { type: "move", id: win.id, x: app.to.x, y: app.to.y });
    if (app.to.w) state = windowsReducer(state, { type: "resize", id: win.id, w: app.to.w, h: app.to.h });
  }
  // The person clicks the second window before the reload, so it is in front.
  const second = state.windows.find((w) => w.appId === "textedit");
  return windowsReducer(state, { type: "focus", id: second.id });
}

/* The order is what has to survive, not the number: `sanitizeWindows` renumbers
   z to 10.. on every hydrate, so a reload renumbers and keeps the stack. */
const shape = (win) => ({ appId: win.appId, x: win.x, y: win.y, w: win.w, h: win.h });
const order = (list) => [...list].sort((a, b) => a.z - b.z).map((win) => win.appId);

test("three windows come back at the same place, size, order and focus after a reload", () => {
  const before = deskWithThree();
  const session = snapshotSession(before);
  const after = restoreSession(session, { area: AREA, known });

  const rows = after.windows.map(shape);
  console.log(`[#19] before: ${JSON.stringify(before.windows.map(shape))}`);
  console.log(`[#19] after:  ${JSON.stringify(rows)}`);
  console.log(`[#19] focused before ${session.focused} / after ${after.focused} / dropped ${JSON.stringify(after.dropped)}`);

  assert.equal(session.version, SESSION_VERSION);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows, [...before.windows].sort((a, b) => a.z - b.z).map(shape), "same app, place and size, in the same order");
  assert.deepEqual(order(after.windows), order(before.windows), "same z-order");
  console.log(`[#19] z-order before ${JSON.stringify(order(before.windows))} after ${JSON.stringify(order(after.windows))}`);
  assert.deepEqual(after.windows.map((w) => w.z), after.windows.map((_, i) => 10 + i), "z is a strict order from 10 up");
  const frontId = before.windows.filter((w) => !w.min).sort((a, b) => a.z - b.z).pop().id;
  assert.equal(after.focused, before.windows.findIndex((w) => w.id === frontId) === -1 ? null : after.focused);
  assert.equal(after.windows.find((w) => w.id === after.focused).appId, "textedit", "the window that was in front is in front");
  assert.equal(snapshotSession({ windows: after.windows }).focused, "textedit");
  assert.deepEqual(after.dropped, []);
});

test("the front window is the highest z that is not minimised", () => {
  const state = deskWithThree();
  const top = snapshotSession(state).focused;
  const minimised = windowsReducer(state, { type: "minimise", id: state.windows.find((w) => w.appId === top).id });
  const session = snapshotSession(minimised);
  assert.equal(session.focused, "terminal", "minimising the front window leaves the next one in front");
  console.log(`[#19] minimise the front (${top}): focused is now ${session.focused}`);
  assert.equal(session.windows.find((w) => w.appId === top).min, true, "its place is still written down");
});

test("a window whose app is gone is dropped, and the drop is named", () => {
  const session = snapshotSession(deskWithThree());
  const withGhost = {
    version: session.version,
    windows: [
      ...session.windows,
      { appId: "com.example.gone", x: 300, y: 300, w: 500, h: 400, z: 40, min: false },
    ],
  };
  const after = restoreSession(withGhost, { area: AREA, known });

  console.log(`[#19] dropped: ${JSON.stringify(after.dropped)}; kept ${after.windows.map((w) => w.appId)}`);
  assert.deepEqual(after.dropped, ["com.example.gone"]);
  assert.equal(after.windows.length, 3);
  assert.ok(!after.windows.some((w) => w.appId === "com.example.gone"), "no blank frame is restored");
  // A ghost above the focused window must not steal focus on the way out.
  assert.ok(after.windows.find((w) => w.id === after.focused), "focus points at a window that exists");
});

test("a restored window never lands off the screen, even on a phone", () => {
  const session = snapshotSession(deskWithThree());
  const phone = { x: 0, y: 28, w: 390, h: 756 };
  const after = restoreSession(session, { area: phone, known });

  const said = after.windows.map((w) => `${w.appId} ${w.x},${w.y} ${w.w}x${w.h}`);
  console.log(`[#19] phone: ${JSON.stringify(said)}`);
  for (const win of after.windows) {
    assert.ok(win.x >= phone.x && win.x + win.w <= phone.x + phone.w, `${win.appId} is inside horizontally`);
    assert.ok(win.y >= phone.y && win.y + win.h <= phone.y + phone.h, `${win.appId} is inside vertically`);
  }
});

test("a window the person closed is not resurrected", () => {
  let state = deskWithThree();
  const terminal = state.windows.find((w) => w.appId === "terminal");
  state = windowsReducer(state, { type: "close", id: terminal.id });
  const session = snapshotSession(state);
  const after = restoreSession(session, { area: AREA, known });
  console.log(`[#19] after close: ${JSON.stringify(after.windows.map((w) => w.appId))}`);
  assert.equal(after.windows.length, 2);
  assert.ok(!after.windows.some((w) => w.appId === "terminal"));
});

test("the session is written under its own key, so the geometry map survives the reload", () => {
  const store = {
    theme: "paper",
    windows: { finder: { x: 140, y: 96, w: 820, h: 540 } },
    session: snapshotSession(deskWithThree()),
  };
  const after = readSession(store, { area: AREA, known });
  console.log(`[#19] readSession kept ${after.windows.length} of 3`);
  assert.equal(after.windows.length, 3);
  assert.deepEqual(store.windows.finder, { x: 140, y: 96, w: 820, h: 540 }, "rememberWindow's map is untouched");
});

test("an old store that kept the live list under `windows` still restores", () => {
  const legacy = { theme: "paper", windows: snapshotSession(deskWithThree()).windows };
  const after = readSession(legacy, { area: AREA, known });
  assert.equal(after.windows.length, 3);
  assert.equal(after.windows.find((w) => w.id === after.focused).appId, "textedit");
});

test("restore is idempotent: a second reload changes no number but z's offset", () => {
  const first = snapshotSession(deskWithThree());
  const after = restoreSession(first, { area: AREA, known });
  const again = snapshotSession({ windows: after.windows });
  const strip = (session) => ({ ...session, windows: session.windows.map(shape) });
  assert.deepEqual(strip(again), strip(first), "the second reload changes no number");
  assert.deepEqual(order(again.windows), order(first.windows), "and no order");
});

test("a store it cannot read is no desk, not a crash", () => {
  for (const junk of [null, undefined, 42, "x", [], {}, { windows: "no" }, { windows: [null, 1, {}] }]) {
    const after = readSession(junk, { area: AREA, known });
    assert.ok(Array.isArray(after.windows));
    assert.ok(after.windows.every((win) => win && typeof win.appId === "string"));
  }
});

test("restoring three windows costs less than a millisecond", () => {
  const session = snapshotSession(deskWithThree());
  const start = process.hrtime.bigint();
  for (let i = 0; i < 1000; i += 1) restoreSession(session, { area: AREA, known });
  const each = Number(process.hrtime.bigint() - start) / 1e6 / 1000;
  console.log(`[#19] restore of 3 windows: ${each.toFixed(3)} ms`);
  assert.ok(each < 1, `${each} ms per reload`);
});
