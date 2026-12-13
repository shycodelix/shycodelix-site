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

/* ---------- the window manager's second half: kinds, resizes, snapping ---------- */

/* A minimum per window kind, not one number for every app: a terminal at 380px
   is usable, a Files window at 380px is not, and a photo at 300px is a thumbnail.
   Every entry is at least the desk's own floor (CHROME.minW/minH). */
export const MIN_BY_KIND = Object.freeze({
  finder: Object.freeze({ w: 420, h: 280 }),
  textedit: Object.freeze({ w: 360, h: 260 }),
  terminal: Object.freeze({ w: 380, h: 220 }),
  code: Object.freeze({ w: 420, h: 280 }),
  browser: Object.freeze({ w: 380, h: 280 }),
  preview: Object.freeze({ w: 320, h: 240 }),
  settings: Object.freeze({ w: 420, h: 320 }),
  default: Object.freeze({ w: CHROME.minW, h: CHROME.minH }),
});

export function minFor(kind) {
  return MIN_BY_KIND[kind] || MIN_BY_KIND.default;
}

/* Resize one edge. The opposite edge never moves — that was the bug: dragging
   the west handle changed x and w independently, so a window at its minimum
   still walked its right edge across the screen. */
export function resizeRect(rect, edge, dx, dy, min = MIN_BY_KIND.default) {
  const right = rect.x + rect.w;
  const bottom = rect.y + rect.h;
  let w = rect.w;
  let h = rect.h;
  if (edge.includes("e")) w = rect.w + dx;
  if (edge.includes("s")) h = rect.h + dy;
  if (edge.includes("w")) w = rect.w - dx;
  if (edge.includes("n")) h = rect.h - dy;
  w = Math.max(min.w, Math.round(w));
  h = Math.max(min.h, Math.round(h));
  const x = edge.includes("w") ? right - w : rect.x;
  const y = edge.includes("n") ? bottom - h : rect.y;
  return { x: Math.round(x), y: Math.round(y), w, h };
}

/* Snap a moving window to a neighbour's edge or the view's edge within
   `threshold` px, and say which line it snapped to so the desk can draw a guide
   for exactly as long as the snap holds. `guide` is null when nothing snapped. */
export function snapToPeers(rect, peers, area, threshold = 8) {
  const xs = [];
  const ys = [];
  for (const peer of peers || []) {
    if (!peer || peer.min) continue;
    // Each candidate is measured against the edge it moves: a left edge to a
    // left edge, a right edge to a right edge. Measuring both against `x` made a
    // right-edge snap look far closer than it was, so the window jumped and then
    // snapped again on the next frame (592 -> 108 -> 100).
    xs.push({ line: peer.x, to: peer.x, d: Math.abs(rect.x - peer.x) });
    xs.push({ line: peer.x + peer.w, to: peer.x + peer.w - rect.w, d: Math.abs(rect.x + rect.w - (peer.x + peer.w)) });
    ys.push({ line: peer.y, to: peer.y, d: Math.abs(rect.y - peer.y) });
    ys.push({ line: peer.y + peer.h, to: peer.y + peer.h - rect.h, d: Math.abs(rect.y + rect.h - (peer.y + peer.h)) });
  }
  if (area) {
    xs.push({ line: area.x, to: area.x, d: Math.abs(rect.x - area.x) });
    xs.push({ line: area.x + area.w, to: area.x + area.w - rect.w, d: Math.abs(rect.x + rect.w - (area.x + area.w)) });
    ys.push({ line: area.y, to: area.y, d: Math.abs(rect.y - area.y) });
    ys.push({ line: area.y + area.h, to: area.y + area.h - rect.h, d: Math.abs(rect.y + rect.h - (area.y + area.h)) });
  }
  const pick = (list, value) => {
    let best = null;
    for (const item of list) {
      const d = item.d ?? Math.abs(value - item.line);
      if (d <= threshold && (!best || d < best.d)) best = { d, ...item };
    }
    return best;
  };
  const sx = pick(xs, rect.x);
  const sy = pick(ys, rect.y);
  return {
    x: sx ? Math.round(sx.to) : Math.round(rect.x),
    y: sy ? Math.round(sy.to) : Math.round(rect.y),
    guide: sx || sy ? { x: sx ? sx.line : null, y: sy ? sy.line : null } : null,
  };
}

/* Where Tab goes inside an open window, as arithmetic: the index after `i`,
   wrapping at both ends. -1 means "leave it to the browser". */
export function nextTrapIndex(index, count, shift = false) {
  if (!count) return -1;
  if (index < 0) return 0;
  const step = shift ? -1 : 1;
  return (index + step + count) % count;
}
