"use client";
/* ---------------------------------------------------------------------------
   CornerBars — the four corner labels: shy* top left, work top right, about
   bottom left, lab bottom right (the Desktop OS). Bare text, no bar, no
   background, on every route, the desk and the reader included. The list is
   lib/corners.js, so the test reads the same four labels the page draws.
   --------------------------------------------------------------------------- */
import { usePathname } from "next/navigation";
import Link from "next/link";
import { CORNERS, isCurrent } from "../lib/corners.js";

export default function CornerBars() {
  const pathname = usePathname() || "/";
  // The mark turns on the reading routes only. On the desk the corner labels sit
  // over a blurred glass shell, and an animation on fixed chrome there forces a
  // re-blur every frame: measured 50 fps -> 11 fps at 1440 on /os/desktop.
  const spin = pathname.startsWith("/os/") ? "" : "amb-spin";
  return (
    <>
      {CORNERS.map((c) => (
        <Link
          key={c.corner}
          href={c.href}
          className={`cb ${c.corner}`}
          aria-label={c.name}
          aria-current={isCurrent(c, pathname) ? "page" : undefined}
          data-corner={c.corner}
        >
          {c.corner === "cb-tl" ? <>shy<span className={spin} aria-hidden="true">*</span></> : c.label}
        </Link>
      ))}
    </>
  );
}
