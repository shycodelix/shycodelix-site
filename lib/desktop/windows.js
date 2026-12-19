/* ---------------------------------------------------------------------------
   The window manager, as data.

   Every gesture the desktop offers — open, close, minimise, restore, focus,
   raise, move, resize, zoom, cycle — is one function over one plain object. The
   UI dispatches, this file decides, the frame renders. No DOM in here, so the
   `check:desktop` gate can drive every handler in Node and prove that a window
   can always be closed and minimised, that focus raises without duplicating,
   and that minimising never loses a window's geometry.
   --------------------------------------------------------------------------- */

import { clampWindow, minFor } from "./layout.js";

export const MIN_W = 300;
export const MIN_H = 190;

export function createState(seed = []) {
  return { windows: seed, top: seed.length ? Math.max(...seed.map((w) => w.z)) : 10, seq: seed.length + 1 };
}

/* A saved session is data, and data can be wrong: two windows can share a z,
   an id can repeat, a rect can be a string. The desk starts from a state where
   z is a strict total order, so "the focused window" is always one window. */
export function sanitizeWindows(list) {
  const seen = new Set();
  const clean = [];
  for (const win of Array.isArray(list) ? list : []) {
    if (!win || typeof win !== "object") continue;
    const id = typeof win.id === "string" ? win.id : `${win.appId}-${clean.length + 1}`;
    if (seen.has(id) || !win.appId) continue;
    seen.add(id);
    const num = (value, fallback) => (Number.isFinite(Number(value)) ? Math.round(Number(value)) : fallback);
    clean.push({
      ...win,
      id,
      x: num(win.x, 96),
      y: num(win.y, 84),
      w: num(win.w, 640),
      h: num(win.h, 420),
      z: num(win.z, 10),
      min: Boolean(win.min),
      minW: win.minW ?? minFor(win.appId).w,
      minH: win.minH ?? minFor(win.appId).h,
    });
  }
  // One z per window, ascending in the order they already claimed.
  clean.sort((a, b) => a.z - b.z);
  return clean.map((win, index) => ({ ...win, z: 10 + index }));
}

function renumber(windows) {
  const next = sanitizeWindows(windows);
  return { windows: next, top: next.length ? next[next.length - 1].z : 10 };
}

function raise(state, id) {
  const top = state.top + 1;
  return {
    ...state,
    top,
    windows: state.windows.map((w) => (w.id === id ? { ...w, z: top, min: false } : w)),
  };
}

export function byId(state, id) {
  return state.windows.find((w) => w.id === id) || null;
}

export function topWindow(state) {
  const live = state.windows.filter((w) => !w.min);
  if (!live.length) return null;
  return live.reduce((a, b) => (a.z > b.z ? a : b));
}

export function openWindow(state, app, options = {}) {
  // One window per app instance unless the app says otherwise: a Files window
  // asked for twice is the same window brought forward, not a second copy.
  if (!app.multi) {
    const existing = state.windows.find((w) => w.appId === app.id);
    if (existing) {
      const restored = raise(state, existing.id);
      // Retarget the window without moving it. The revision lets a view reset
      // transient controls on an external open, not on an in-app file step.
      const target = options.path ? { path: options.path, title: options.title || app.title } : {};
      if (options.path && options.path !== existing.path) target.openRevision = (existing.openRevision ?? 0) + 1;
      return {
        ...restored,
        windows: restored.windows.map((w) => w.id === existing.id ? { ...w, min: false, ...target } : w),
      };
    }
  }
  const top = state.top + 1;
  const offset = (state.seq % 6) * 26;
  const win = {
    id: `${app.id}-${state.seq}`,
    appId: app.id,
    title: options.title || app.title,
    x: options.x ?? 96 + offset,
    y: options.y ?? 84 + offset,
    w: options.w ?? app.w ?? 640,
    h: options.h ?? app.h ?? 420,
    minW: minFor(app.id).w,
    minH: minFor(app.id).h,
    z: top,
    min: false,
    zoomed: false,
    prev: null,
    path: options.path || null,
    openedAt: Date.now(),
  };
  return { windows: [...state.windows, win], top, seq: state.seq + 1 };
}

/* Closing renumbers the stack. The last focused window keeps z on top because
   z only ever counts up from 10 in the order the windows first claimed it. */
export function closeWindow(state, id) {
  if (!byId(state, id)) return state;
  return { ...state, ...renumber(state.windows.filter((w) => w.id !== id)) };
}

export function minimiseWindow(state, id) {
  const win = byId(state, id);
  if (!win) return state;
  return { ...state, windows: state.windows.map((w) => (w.id === id ? { ...w, min: true } : w)) };
}

export function restoreWindow(state, id) {
  const win = byId(state, id);
  if (!win) return state;
  return raise(state, id);
}

export function focusWindow(state, id) {
  const win = byId(state, id);
  if (!win) return state;
  if (win.min) return raise(state, id);
  const onTop = state.windows.filter((w) => !w.min && w.z === state.top);
  if (onTop.length === 1 && onTop[0].id === id) return state;
  return raise(state, id);
}

export function moveWindow(state, id, x, y) {
  const win = byId(state, id);
  if (!win || win.zoomed) return state;
  return { ...state, windows: state.windows.map((w) => (w.id === id ? { ...w, x, y } : w)) };
}

export function resizeWindow(state, id, w, h, x, y) {
  const win = byId(state, id);
  if (!win || win.zoomed) return state;
  const next = {
    ...win,
    w: Math.max(win.minW ?? MIN_W, Math.round(w)),
    h: Math.max(win.minH ?? MIN_H, Math.round(h)),
    x: x ?? win.x,
    y: y ?? win.y,
  };
  return { ...state, windows: state.windows.map((item) => (item.id === id ? next : item)) };
}

export function zoomWindow(state, id, bounds) {
  const win = byId(state, id);
  if (!win) return state;
  if (win.zoomed && win.prev) {
    return { ...state, windows: state.windows.map((w) => (w.id === id ? { ...w, ...win.prev, zoomed: false, prev: null } : w)) };
  }
  const prev = { x: win.x, y: win.y, w: win.w, h: win.h };
  const area = bounds || { x: 0, y: 0, w: 1280, h: 800 };
  return {
    ...state,
    windows: state.windows.map((w) =>
      w.id === id ? { ...w, x: area.x, y: area.y, w: area.w, h: area.h, zoomed: true, prev } : w,
    ),
  };
}

export function cycleWindow(state, direction = 1) {
  const live = state.windows.filter((w) => !w.min).sort((a, b) => a.z - b.z);
  if (live.length < 2) return state;
  const current = live[live.length - 1];
  const index = live.findIndex((w) => w.id === current.id);
  const nextIndex = (index + direction + live.length) % live.length;
  return raise(state, live[nextIndex].id);
}

export function minimiseAll(state) {
  return { ...state, windows: state.windows.map((w) => ({ ...w, min: true })) };
}

/* After a rotation or a resize every window has to fit again: a phone that turns
   sideways must not push a window under the dock. */
export function reclampWindows(state, area, clamp) {
  let changed = false;
  const windows = state.windows.map((win) => {
    const next = clamp(win, area);
    if (next.x !== win.x || next.y !== win.y || next.w !== win.w || next.h !== win.h) changed = true;
    return { ...win, ...next, zoomed: win.zoomed && next.w === area.w && next.h === area.h };
  });
  return changed ? { ...state, windows } : state;
}

// In-app file selection changes the caption and persisted path together
// without re-opening the window, changing its stack order, or moving focus.
function selectPreviewFile(state, id, path, title) {
  const win = byId(state, id);
  if (win?.appId !== "preview" || (win.path === path && win.title === title)) return state;
  return { ...state, windows: state.windows.map((item) => item.id === id ? { ...item, path, title } : item) };
}

const ACTIONS = {
  previewFile: (state, action) => selectPreviewFile(state, action.id, action.path, action.title),
  open: (state, action) => openWindow(state, action.app, action.options),
  close: (state, action) => closeWindow(state, action.id),
  minimise: (state, action) => minimiseWindow(state, action.id),
  restore: (state, action) => restoreWindow(state, action.id),
  focus: (state, action) => focusWindow(state, action.id),
  move: (state, action) => moveWindow(state, action.id, action.x, action.y),
  resize: (state, action) => resizeWindow(state, action.id, action.w, action.h, action.x, action.y),
  zoom: (state, action) => zoomWindow(state, action.id, action.bounds),
  cycle: (state, action) => cycleWindow(state, action.direction),
  minimiseAll: (state) => minimiseAll(state),
  reclamp: (state, action) =>
    reclampWindows(state, action.area, (win, area) => clampWindow({ x: win.x, y: win.y, w: win.w, h: win.h }, area)),
  hydrate: (state, action) => createState(sanitizeWindows(Array.isArray(action.windows) ? action.windows : state.windows)),
};

export function windowsReducer(state, action) {
  const handler = ACTIONS[action.type];
  return handler ? handler(state, action) : state;
}

/* The keyboard map the desktop listens on, kept here so the gate can assert it
   covers close, minimise and cycle without reading the component. Spotlight is
   ⌘K — and, off macOS, Ctrl+Shift+K as well: Chrome owns plain Ctrl+K for its
   address bar on Windows/Linux, so that keydown never reaches the page there,
   while Cmd+K passes through on macOS. The browser flows press the chord the
   browser actually delivers; the old desk's Ctrl+Space retired with it. */
export const SHORTCUTS = {
  close: (event) => (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "w",
  minimise: (event) => (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "m",
  quit: (event) => (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "q",
  cycle: (event) => (event.metaKey || event.ctrlKey) && event.key === "Tab",
  /* Cmd+Shift+K is the shortcut the brief names, and Cmd+K stays as the older
     alias. Both are the same action, so a keyboard-only visitor has one key to
     learn and an existing habit keeps working. */
  /* The site's own command palette answers Cmd/Ctrl+K on every page, and the
     desk's Spotlight answers the same key. On the desk the desk wins: two
     palettes on one key is one palette too many. */
  sitePalette: (event, { desk = false } = {}) =>
    !desk && (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k",
  spotlight: (event) =>
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    (event.key.toLowerCase() === "k" || event.key === " " || event.code === "Space"),
  // ⌘⇧F / Ctrl+Shift+F cycles windowed → borderless → fullscreen. Plain ⌘F stays
  // the browser's find, which is why this one needs the shift.
  display: (event) => (event.metaKey || event.ctrlKey) && event.shiftKey && !event.altKey && event.key.toLowerCase() === "f",
  escape: (event) => event.key === "Escape",
};

export function moveFocusedWindow(state, dx, dy) {
  const top = topWindow(state);
  if (!top || top.zoomed) return state;
  return moveWindow(state, top.id, top.x + dx, top.y + dy);
}
