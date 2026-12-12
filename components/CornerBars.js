"use client";
/* ---------------------------------------------------------------------------
   CornerBars — the four-corner quick nav, copied from the reference measured
   on 2026-12-11: two fixed 64 px bars, one pinned to the top edge and one to
   the bottom, `left: 0; right: 0`, `z-index: 3`, both `mix-blend-mode:
   difference` so they flip from black on white to white over media. Each bar
   carries the same four items in the same order: `shy*`, `work`, `about`,
   `lab`. No hamburger, no menu, on every route.

   `lab` is not a page here. The reference's lab is a gallery, so ours opens the
   Liquid Glass Desktop OS at once — the overlay mounts the desk on the same
   frame as the click, with no confirmation and no intermediate route. Esc or
   Close hands the page back with the scroll position intact, and the frame
   stays mounted so the desk's session (open windows, terminal history) comes
   back with it. It is skipped inside the desk's own route, so the overlay never
   draws a second bar around itself.
   --------------------------------------------------------------------------- */
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const ITEMS = [
  { id: "work", label: "work", href: "/work" },
  { id: "about", label: "about", href: "/about" },
];

function Bar({ where, onLab, pathname }) {
  return (
    <nav className={`cb cb-${where}`} aria-label={where === "top" ? "Quick nav" : "Quick nav, foot"}>
      <a
        className="cb-mark"
        href="/"
        aria-label="shy* — home"
        aria-current={pathname === "/" ? "page" : undefined}
      >
        shy<span aria-hidden="true">*</span>
      </a>
      <span className="cb-items">
        {ITEMS.map((item) => (
          <a
            key={item.id}
            className="cb-item"
            href={item.href}
            aria-current={pathname === item.href || pathname.startsWith(`${item.href}/`) ? "page" : undefined}
          >
            {item.label}
          </a>
        ))}
        <button type="button" className="cb-item cb-lab" onClick={onLab}>lab</button>
      </span>
    </nav>
  );
}

export default function CornerBars() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // The desk is the `lab` page. A bar drawn around the desk would be a bar
  // inside the bar, so this route carries none.
  const onDesk = pathname.startsWith("/os/desktop");
  // The reader carries its own rail, which already names work, about, lab and
  // the mark. A second pair of bars over it duplicates them and sits on top of
  // the rail at 390, so the reader gets none.
  const onReader = pathname.startsWith("/reader-mode");

  const pullUp = () => {
    setMounted(true);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (onDesk || onReader) return null;

  return (
    <>
      <Bar where="top" onLab={pullUp} pathname={pathname} />
      <Bar where="bottom" onLab={pullUp} pathname={pathname} />
      {mounted ? (
        <div className="cb-desk" role="dialog" aria-modal="true" aria-label="Desktop OS" hidden={!open}>
          <div className="cb-desk-bar">
            <span className="cb-desk-note">Desktop OS — Terminal.app with Ava, System Settings, SESSIONS/BOTS, games/ and TOOLS/. Esc or Close returns to the page.</span>
            <button type="button" className="cb-desk-close" onClick={() => setOpen(false)}>Close</button>
          </div>
          <iframe className="cb-desk-frame" src="/os/desktop/" title="shycodelix Desktop OS" allow="fullscreen" />
        </div>
      ) : null}
    </>
  );
}
