"use client";
import { useEffect } from "react";

/* ---------------------------------------------------------------------------
   Reader motion is never reduced.

   This project does not use Framer Motion, so there is no <MotionConfig> to set
   reducedMotion="never" on. The equivalent is here: the reader's root is
   stamped data-rd-motion="full" for as long as it is mounted, and the reader's
   own CSS re-asserts the marquee, the drawn mark and the reveal transitions
   under that flag, so an inherited prefers-reduced-motion rule cannot flatten
   the page. Other surfaces — the desktop, the racer, the creator room — keep
   their own behaviour untouched.
   --------------------------------------------------------------------------- */

export default function ReaderMotionConfig() {
  useEffect(() => {
    const root = document.querySelector(".page.rd");
    if (!root) return;
    root.setAttribute("data-rd-motion", "full");
    return () => root.removeAttribute("data-rd-motion");
  }, []);

  return null;
}
