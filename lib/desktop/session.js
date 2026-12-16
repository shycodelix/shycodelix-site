/* ---------------------------------------------------------------------------
   The desk you left, as data.

   A reload is not a fresh desk. The windows that were open, where they were,
   what size they had, their order and which one was in front are one plain
   object, written beside the settings and read back on the next load.

   Two things are rules, not opinions, and both are stated here so the gate can
   hold them:

   - a restored window is never off the screen, because the same viewport that
     clamps a new window clamps a remembered one;
   - a window whose app no longer exists is dropped and named, never restored
     as a blank frame. A frame with nothing in it is not state, it is damage.

   The desk store keeps this under `session` and keeps `windows` for the
   per-app geometry map it always was. They were the same key once, and the
   save wrote the live window list over the geometry map, so the map was lost
   on the first reload. The two are separate now, and a test names that.
   --------------------------------------------------------------------------- */

import { clampWindow } from "./layout.js";

/** The field this session is stored under in the desk store. */
export const SESSION_KEY = "session";

/** Bumped only if the shape below changes in a way old data cannot follow. */
export const SESSION_VERSION = 1;

/* What a restored window needs, and nothing else. `openedAt` is not here: a
   reload is not a new window, so it must not pretend one was opened now. */
const KEPT = ["appId", "title", "path", "x", "y", "w", "h", "z", "min", "zoomed"];

function rounds(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

/**
 * The open windows, ready to be written.
 *
 * `focused` is the highest z that is not minimised: focusing a window raises
 * it here, so the one in front is the one that was last used. A desk where
 * every window is minimised has no focused window, and says so with null.
 */
export function snapshotSession(state) {
  const windows = (Array.isArray(state?.windows) ? state.windows : [])
    .filter((win) => win && typeof win.appId === "string" && win.appId)
    .map((win) => {
      const out = {};
      for (const key of KEPT) if (win[key] !== undefined) out[key] = win[key];
      out.x = rounds(win.x, 96);
      out.y = rounds(win.y, 84);
      out.w = rounds(win.w, 640);
      out.h = rounds(win.h, 420);
      out.z = rounds(win.z, 10);
      out.min = Boolean(win.min);
      return out;
    })
    .sort((a, b) => a.z - b.z);
  const front = windows.filter((win) => !win.min).pop();
  return { version: SESSION_VERSION, windows, focused: front ? front.appId : null };
}

/**
 * The windows to put back, given what the desk can still run.
 *
 * `area` is the work area measured on this load, so a window that was at
 * 1200 px on a wide screen lands inside a 390 px phone instead of past its
 * right edge. `known(appId)` answers whether the app still exists.
 */
export function restoreSession(session, { area, known } = {}) {
  const exists = typeof known === "function" ? known : () => true;
  const saved = session && typeof session === "object" ? session : {};
  const seen = new Set();
  const windows = [];
  const dropped = [];

  for (const win of Array.isArray(saved.windows) ? saved.windows : []) {
    if (!win || typeof win !== "object") continue;
    const appId = typeof win.appId === "string" ? win.appId : "";
    // One window per app on this desk, so a repeated app is the same window
    // twice and keeping both would give two frames one identity.
    if (!appId || seen.has(appId) || !exists(appId)) {
      dropped.push(appId || "(no app)");
      continue;
    }
    seen.add(appId);
    const box = { x: rounds(win.x, 96), y: rounds(win.y, 84), w: rounds(win.w, 640), h: rounds(win.h, 420) };
    const placed = area ? clampWindow(box, area) : box;
    windows.push({
      id: `${appId}-${windows.length + 1}`,
      appId,
      title: typeof win.title === "string" ? win.title : appId,
      path: typeof win.path === "string" ? win.path : null,
      ...placed,
      z: 10 + windows.length,
      min: Boolean(win.min),
      zoomed: Boolean(win.zoomed),
    });
  }

  const front = windows.filter((win) => !win.min).pop();
  return { windows, dropped, focused: front ? front.id : null };
}

/**
 * What a load should hand the reducer, from a store that may be old, empty or
 * a previous build's shape. Never throws; a store it cannot read is no desk.
 */
export function readSession(store, { area, known } = {}) {
  const saved = store && typeof store === "object" ? store : {};
  // Before this module the live list was written under `windows` as an array.
  // It is a session, whatever key it arrived under, and it is not a geometry map.
  const session = saved[SESSION_KEY] || (Array.isArray(saved.windows) ? { windows: saved.windows } : null);
  return restoreSession(session, { area, known });
}
