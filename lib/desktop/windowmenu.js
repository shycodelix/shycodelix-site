/* ---------------------------------------------------------------------------
   The window menu: the third gesture beside snapping and zoom.

   A title bar already answers a drag (snap) and a double click (zoom). This is
   the menu a right click opens, and it is the same three actions the lights
   carry, with their shortcuts written down — so a person who never clicks a
   light can still close, minimise or zoom a window, and can read the chord that
   does it.

   Everything here is data and arithmetic, so the gate can hold it: the items a
   window offers, which of them are disabled and why, where the menu may sit
   without leaving the desk, and what the arrow keys do inside it.
   --------------------------------------------------------------------------- */

/** The menu's own size, used to keep it inside the desk. */
export const MENU_W = 208;
export const MENU_H = 112;

/**
 * The items one window offers, in the order macOS offers them.
 *
 * `disabled` is not decoration: a minimised window cannot be minimised again,
 * and Zoom needs a measured work area to fill. A menu entry that would do
 * nothing is shown greyed rather than hidden, so the menu's shape does not
 * change under the pointer.
 */
export function windowMenu(win, { area } = {}) {
  if (!win || typeof win !== "object") return [];
  const zoomed = Boolean(win.zoomed);
  return [
    { id: "close", label: "Close", shortcut: "⌘W", disabled: false },
    { id: "minimise", label: "Minimise", shortcut: "⌘M", disabled: Boolean(win.min) },
    {
      id: "zoom",
      // macOS says "Zoom" and then "Move Window to Left Side of Screen"; the
      // honest word for the same toggle here is Restore, because that is what
      // the second press does.
      label: zoomed ? "Restore" : "Zoom",
      shortcut: "⌘⌃F",
      disabled: !area,
    },
  ];
}

/**
 * Where the menu goes, in the desk's own coordinates.
 *
 * A right click near the bottom right corner would otherwise hang half of the
 * menu off the edge, which on a phone means the menu cannot be read at all.
 * Clamped, never moved to another window: the menu belongs to the pointer.
 */
export function menuPlacement(area, point, size = { w: MENU_W, h: MENU_H }) {
  const box = area || { x: 0, y: 0, w: 1024, h: 768 };
  const at = point || { x: box.x, y: box.y };
  const x = Math.min(Math.max(at.x, box.x), box.x + box.w - size.w);
  const y = Math.min(Math.max(at.y, box.y), box.y + box.h - size.h);
  return { x: Math.round(x), y: Math.round(y) };
}

/**
 * The item an arrow key moves to, or -1 for "the menu closes".
 *
 * Wrapping is on purpose: three items and a keyboard is a loop, and stopping at
 * the end makes Down look broken on the last row.
 */
export function menuStep(index, count, key) {
  if (!count) return -1;
  if (key === "Escape" || key === "Tab") return -1;
  if (key === "ArrowDown") return (index + 1) % count;
  if (key === "ArrowUp") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return index;
}

/** The first item that can actually be run, which is where focus starts. */
export function firstEnabled(items) {
  const index = (items || []).findIndex((item) => !item.disabled);
  return index < 0 ? 0 : index;
}
