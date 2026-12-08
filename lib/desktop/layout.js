/* ---------------------------------------------------------------------------
   lib/desktop/layout.js — the desk's geometry, in one place.

   A window may never sit under the menu bar, under the dock, or outside the
   viewport, and a phone's safe area is part of the desk, not a browser quirk.
   Everything here is a pure function of numbers, so `check:desktop` can prove
   the rule at 320, 390, 430 and 1440 without a renderer.
   --------------------------------------------------------------------------- */

export const CHROME = {
  menubar: 30,
  dock: 74,
  gap: 8,
  minW: 300,
  minH: 190,
};

/* The rectangle a window is allowed to occupy. `safeTop` and `safeBottom` are
   `env(safe-area-inset-*)` from CSS: a notch and a home indicator are space. */
export function workArea({ vw, vh, menubar = CHROME.menubar, dock = CHROME.dock, safeTop = 0, safeBottom = 0, gap = CHROME.gap }) {
  const x = gap;
  const y = menubar + safeTop + gap;
  const w = Math.max(0, vw - gap * 2);
  const h = Math.max(0, vh - safeBottom - dock - gap * 2 - menubar - safeTop);
  return { x, y, w, h };
}

/* Put a window fully inside the area, shrinking it only if it cannot fit. */
export function clampWindow(rect, area, min = { w: CHROME.minW, h: CHROME.minH }) {
  const w = Math.max(Math.min(min.w, area.w), Math.min(rect.w ?? area.w, area.w));
  const h = Math.max(Math.min(min.h, area.h), Math.min(rect.h ?? area.h, area.h));
  const x = Math.min(Math.max(rect.x ?? area.x, area.x), area.x + area.w - w);
  const y = Math.min(Math.max(rect.y ?? area.y, area.y), area.y + area.h - h);
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}

/* A new window's spot, stepped so two windows never land on each other. */
export function spotFor(area, seq = 1) {
  const step = Math.min(26, Math.max(12, Math.round(area.w * 0.025)));
  const offset = ((seq - 1) % 6) * step;
  const w = Math.min(area.w, area.w > 900 ? 720 : area.w - step);
  const h = Math.min(area.h, area.h > 620 ? 460 : area.h);
  return clampWindow({ x: area.x + step + offset, y: area.y + step + offset, w, h }, area);
}

export function inside(rect, area) {
  return (
    rect.x >= area.x - 0.5 &&
    rect.y >= area.y - 0.5 &&
    rect.x + rect.w <= area.x + area.w + 0.5 &&
    rect.y + rect.h <= area.y + area.h + 0.5
  );
}

/* Room around a window for the resize handles and the drag bar. */
export function hitTest(rect, x, y, border = 6) {
  const edges = [];
  if (Math.abs(y - rect.y) <= border) edges.push("n");
  if (Math.abs(y - (rect.y + rect.h)) <= border) edges.push("s");
  if (Math.abs(x - rect.x) <= border) edges.push("w");
  if (Math.abs(x - (rect.x + rect.w)) <= border) edges.push("e");
  return edges.join("");
}
