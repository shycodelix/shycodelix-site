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
  winamp: () => import("./Winamp8"),
  avante: () => import("./AvanteStudy"),
  achievements: () => import("./Achievements"),
  saver: () => import("./Screensaver"),
  grass: () => import("./TouchGrass"),
  notavirus: () => import("./NotAVirus"),
};

const warmed = new Set();

/** Ask for one window's chunk. Safe to call on every pointer event. */
export function preloadWindow(id) {
  if (!id || warmed.has(id)) return;
  const load = LOADERS[id];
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
