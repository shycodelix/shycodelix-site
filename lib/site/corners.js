/* The four corner labels, as data, so "which label goes where" is a test and
 * not a screenshot.
 *
 * The reference's corners are top-left home, top-right work, bottom-left about,
 * bottom-right lab (read 2026-12-14). Ours keeps the same arrangement with
 * our own marks and the play brief: `shy*` top-left goes home, `work`
 * top-right goes to the work index, `about` bottom-left goes to about, and
 * bottom-right is `play` (the reference's fourth door) which opens the Liquid
 * Glass Desktop OS at /play with the lab folder open in one hop.
 *
 * No bar behind them: the labels are type on the page.
 */

export const CORNERS = [
  { id: "home", word: "shy*", href: "/", corner: "tl", label: "shy* — home" },
  { id: "work", word: "work", href: "/work", corner: "tr", label: "work" },
  { id: "about", word: "about", href: "/about", corner: "bl", label: "about" },
  { id: "play", word: "play", href: "/play?app=lab", corner: "br", label: "play — the Desktop OS" },
];

/* 44 px is the floor for a tap target, at every width. */
export const TAP_PX = 44;

function isCurrent(href, pathname) {
  if (href === "/") return pathname === "/";
  const at = href.split("?")[0];
  // The desk's two aliases (/os and the old /lab) are still the play surface.
  if (at === "/play") return pathname === "/play" || pathname === "/os" || pathname === "/lab" || pathname.startsWith("/os/");
  return pathname === at || pathname.startsWith(`${at}/`);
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
