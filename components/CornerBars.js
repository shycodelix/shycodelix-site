"use client";
/* --------------------------------------------------------------------------- 
   CornerBars — four bare corner labels, one per corner, no bar, no background.
   Top left `shy*` goes home; top right `work` is the work experience page;
   bottom left `lab` opens the Desktop OS at /os/desktop; bottom right `mail`
   is the contact line. Fixed on every route, over the page, never on the h1.
   --------------------------------------------------------------------------- */
import { usePathname } from "next/navigation";
import Link from "next/link";

export default function CornerBars() {
  const pathname = usePathname() || "/";
  const onDesk = pathname.startsWith("/os/desktop");
  // The mark turns on the reading routes only. On the desk the corner labels sit
  // over a blurred glass shell, and an animation on fixed chrome there forces a
  // re-blur every frame: measured 50 fps -> 11 fps at 1440 on /os/desktop. The
  // desk gets its own ambient from the wallpaper instead, which measured free.
  const spin = onDesk ? "" : "amb-spin";
  // The OS owns its edges. Its menu bar and dock are the navigation there, so
  // the four corner labels are not drawn on an OS route: a label on top of the
  // bar was cut off, and a label on the dock covered it. One rule, both pages.
  if (pathname.startsWith("/os/")) return null;
  // The home is the reader, and the reader carries its own rail — the
  // wordmark, `01 work / 02 about / 03 lab` and `selected work`. A second set
  // of corner labels over that rail is two navigations for one page.
  const onReader = pathname.startsWith("/reader-mode") || pathname === "/";
  if (onReader) return null;
  return (
    <>
      <Link href="/" className="cb cb-tl" aria-label="shy* — home" aria-current={pathname === "/" ? "page" : undefined}>shy<span className={spin} aria-hidden="true">*</span></Link>
      <Link href="/work" className="cb cb-tr" aria-current={pathname.startsWith("/work") ? "page" : undefined}>work</Link>
      <Link href="/os/desktop" className="cb cb-bl" aria-current={pathname.startsWith("/os") ? "page" : undefined}>lab</Link>
      <a href="mailto:shycodelix@gmail.com" className="cb cb-br" aria-label="mail — contact">mail</a>
    </>
  );
}
