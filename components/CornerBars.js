"use client";
/* ---------------------------------------------------------------------------
   CornerBars — four bare corner labels, one per corner, no bar, no background.
   Top left `shy*` goes home; top right `work` is the work index; bottom left
   `about` is the about page; bottom right `play` opens the Desktop OS at
   /play. The bottom pair sits the reference's way round (about left,
   play right) and never says `lab`.

   Every route carries all four. `lib/site/corners.js` holds the four as data,
   and this component only places them, so a test can prove there are four on
   every path. On an OS route the wrapper takes `data-os="yes"` and editorial.css
   steps the labels inside the bar heights the desk publishes. On the home,
   HomeTone adds `data-invert` when a corner is over the orange/black bands.
   --------------------------------------------------------------------------- */
import { usePathname } from "next/navigation";
import Link from "next/link";
import { cornersFor } from "../lib/site/corners.js";

export default function CornerBars() {
  const pathname = usePathname() || "/";
  const corners = cornersFor(pathname);
  const onDesk = pathname.startsWith("/os") || pathname.startsWith("/play");
  // The mark turns on the reading routes only. On the desk the corner labels sit
  // over a blurred glass shell, and an animation on fixed chrome there forces a
  // re-blur every frame: measured 50 fps -> 11 fps at 1440 on /os/desktop. The
  // desk gets its own ambient from the wallpaper instead, which measured free.
  const spin = onDesk ? "" : "amb-spin";
  return (
    <nav className="cb-set" data-os={onDesk ? "yes" : "no"} aria-label="Site">
      {corners.map((corner) => (
        <Link
          key={corner.id}
          href={corner.href}
          className={`cb cb-${corner.corner}`}
          data-corner={corner.id}
          aria-label={corner.label}
          aria-current={corner.current ? "page" : undefined}
        >
          {corner.id === "home" ? (
            <>shy<span className={spin} aria-hidden="true">*</span></>
          ) : (
            corner.word
          )}
        </Link>
      ))}
    </nav>
  );
}
