/* The four corner labels: the reference's own set, measured on yanxinzhang.com
   at 1280 (yx and work on the top edge, about and lab on the bottom). Ours keeps
   the same four places: shy* home, work, about, and play — the Desktop OS, which
   is what the reference's `lab` is for us.

   `play` points at /os/desktop, not /os: /os exists only to client-side replace
   itself with the desk, so going through it is a redirect hop on a label the
   brief calls instant. */
export const CORNERS = [
  { corner: "cb-tl", label: "shy*", href: "/", name: "shy* — home" },
  { corner: "cb-tr", label: "work", href: "/work", name: "work — the work index" },
  { corner: "cb-bl", label: "about", href: "/about", name: "about" },
  { corner: "cb-br", label: "play", href: "/os/desktop", name: "play — the Desktop OS" },
];

/* A label is current on its own route and the routes under it, and on no other. */
export function isCurrent(corner, pathname) {
  const p = typeof pathname === "string" ? pathname : "/";
  if (corner.href === "/") return p === "/";
  return p === corner.href || p.startsWith(`${corner.href}/`);
}
