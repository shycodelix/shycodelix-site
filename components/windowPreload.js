/**
 * Warm a window's chunk when a hand arrives, not when it clicks.
 *
 * Every window on the desk is a `dynamic()` import, which is the right default:
 * a phone that opens the desktop should not download the tool suite. The cost is
 * that the first click on an icon pays for the chunk. This asks for the same
 * module one gesture earlier — pointer over the icon, or keyboard focus on it —
 * so the click opens a window instead of a spinner.
 *
 * It adds no bytes to the page: the import is the one the component already
 * makes, and the browser's module map hands the second caller a resolved
 * promise. A failed warm is forgotten, so a flaky connection can try again.
 */

// One cabinet, renamed: `wmmtd` was the expressway's window id before it became
// `wangan`. A saved desktop, a link from last year and an old taskbar tab all
// still say the old name, so the name resolves to the new window rather than
// opening nothing.
const RENAMED = { wmmtd: "wangan" };

/** The window a saved layout or an address actually names. */
export function modernWindowId(id) {
  return RENAMED[id] || id;
}

const LOADERS = {
  freemilk: () => import("./Freemilk"),
  tools: () => import("./Tools"),
  games: () => import("./Games"),
  memes: () => import("./Memes"),
  kit: () => import("./StreamKit"),
  photos: () => import("./Photos"),
  term: () => import("./Terminal"),
  player: () => import("./Player"),
  notepad: () => import("./Notepad"),
  specs: () => import("./PcSpecs"),
  pc: () => import("./PcSpecs"),
  snake: () => import("./Snake"),
  breakout: () => import("./Breakout"),
  tetris: () => import("./Tetris"),
  mines: () => import("./Minesweeper"),
  wangan: () => import("./Wangan"),
  arena: () => import("./AvanteArena"),
  clash: () => import("./LaneClash"),
  studio: () => import("./AvanteStudio"),
  winamp: () => import("./Winamp8"),
  avante: () => import("./AvanteStudy"),
  achievements: () => import("./Achievements"),
  saver: () => import("./Screensaver"),
  grass: () => import("./TouchGrass"),
  notavirus: () => import("./NotAVirus"),
};

// Not a window, but the module every written window renders from: the desk asks
// for it when a window opens, and the welcome note opens by itself on a first
// visit. Warming it with the folders is what keeps that first note from being a
// spinner on a slow link.
const LOADERS_BY_MODULE = {
  "desk:bodies": () => import("./desk/Bodies"),
};

const warmed = new Set();

/** Ask for one window's chunk. Safe to call on every pointer event. */
export function preloadWindow(name) {
  const id = modernWindowId(name);
  if (!id || warmed.has(id)) return;
  const load = LOADERS[id] || LOADERS_BY_MODULE[id];
  if (!load) return;
  warmed.add(id);
  load().catch(() => warmed.delete(id));
}

/** The props for an icon or a taskbar tab that should warm on approach. */
export function preloadHandlers(id) {
  return {
    onPointerEnter: () => preloadWindow(id),
    onFocus: () => preloadWindow(id),
  };
}

/**
 * Warm a few windows when the browser has nothing better to do.
 *
 * Pointer-enter only helps the visitor who points at an icon. This covers the
 * one who scrolls once and clicks a folder without ever hovering: the three
 * folders are the windows a desk visit is most likely to open, so they are
 * fetched at idle and not a moment earlier. Where `requestIdleCallback` is
 * missing (Safari) the same work waits out a short timer instead.
 *
 * Returns a cancel function, so a desk that unmounts mid-wait does not fetch
 * for a page the visitor has left.
 */
export function preloadIdle(ids = [], { timeout = 4000, delay = 1200 } = {}) {
  if (typeof window === "undefined" || !ids.length) return () => {};
  const run = () => ids.forEach(preloadWindow);
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout });
    return () => window.cancelIdleCallback?.(id);
  }
  const id = setTimeout(run, delay);
  return () => clearTimeout(id);
}
