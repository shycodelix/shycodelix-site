/* The desk's display mode: windowed, borderless, or true fullscreen.

   One setting — `settings.worldMode` in packages/desktop — so the mode survives
   a reload through the desk's single localStorage entry. This file decides what
   each mode means; the shell reads it and the stylesheet paints it. No DOM here,
   so the gate can drive every mode in Node.
*/

export const DISPLAY_MODES = ["windowed", "borderless", "fullscreen"];

/* A saved mode is data, and data can be wrong: anything else is windowed. */
export function normalizeDisplay(mode) {
  return DISPLAY_MODES.includes(mode) ? mode : "windowed";
}

/* What the window chrome does in a mode. Borderless keeps the window's place but
   drops the bar, the resizers and the rounding, so the app is the whole pane.
   Fullscreen lets the focused window take the desk. */
export function chromeFor(mode) {
  const m = normalizeDisplay(mode);
  return {
    mode: m,
    bar: m === "windowed",
    lights: m === "windowed",
    handles: m === "windowed",
    radius: m === "windowed",
    fills: m === "fullscreen",
  };
}

/* The next mode on the keyboard's cycle: windowed → borderless → fullscreen →
   windowed. One key, three states, no menu hunting. */
export function nextDisplay(mode) {
  const index = DISPLAY_MODES.indexOf(normalizeDisplay(mode));
  return DISPLAY_MODES[(index + 1) % DISPLAY_MODES.length];
}

/* The rect the focused window takes in fullscreen: the whole work area, which is
   the desk's own inset below the menu bar. Every other mode keeps the window's
   own geometry, so this returns null and the caller leaves the rect alone. */
export function frameFor(mode, area) {
  const a = area && Number.isFinite(area.w) && Number.isFinite(area.h) ? area : { x: 0, y: 0, w: 0, h: 0 };
  return normalizeDisplay(mode) === "fullscreen" ? { x: a.x, y: a.y, w: a.w, h: a.h } : null;
}

/* The browser's own Esc leaves fullscreen without telling the store. If the desk
   still thinks it is fullscreen, it falls back to windowed rather than asking for
   a fullscreen the page is no longer in. */
export function displayFromFullscreen(isFullscreen, mode) {
  const m = normalizeDisplay(mode);
  if (isFullscreen) return "fullscreen";
  return m === "fullscreen" ? "windowed" : m;
}
