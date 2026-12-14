/* The four corner labels, as data, so "which label goes where" is a test and
 * not a screenshot.
 *
 * The words are the reference's own four (yanxinzhang.com, read 2026-12-14):
 * `yx` home, `work`, `about`, `lab`. Ours keeps `shy*` for the mark, and the
 * fourth label is `about`, which is the reference's fourth label — not a guess.
 *
 * No bar behind them: the labels are type on the page.
 */

export const CORNERS = [
  { id: "home", word: "shy*", href: "/", corner: "tl", label: "shy* — home" },
  { id: "work", word: "work", href: "/work", corner: "tr", label: "work" },
  { id: "lab", word: "lab", href: "/os", corner: "bl", label: "lab — the Desktop OS" },
  { id: "about", word: "about", href: "/about", corner: "br", label: "about" },
];

/* 44 px is the floor for a tap target, at every width. */
export const TAP_PX = 44;

function isCurrent(href, pathname) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* Every route shows all four, in the same corners. A route is never special:
 * the desk used to hide them because its own chrome covered them, and the fix
 * is clearance (the desk publishes its bar heights), not a missing label. */
export function cornersFor(pathname = "/") {
  const at = typeof pathname === "string" && pathname ? pathname : "/";
  return CORNERS.map((corner) => ({ ...corner, current: isCurrent(corner.href, at) }));
}

/* The desk draws a menu bar top and a dock bottom; the labels step inside them
 * rather than sitting under them. Both heights are CSS variables the desk
 * already publishes, with the values in desktop.css as the fallback. */
export const DESK_CLEARANCE = { top: "var(--menubar-h, 28px)", bottom: "var(--dock-h, 74px)" };
