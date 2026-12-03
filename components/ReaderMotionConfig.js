"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { READER_MOTION } from "./readerMotion";

/* ---------------------------------------------------------------------------
   Reader motion is never reduced.

   This project does not use Framer Motion, so there is no <MotionConfig> to set
   reducedMotion="never" on. The equivalent is here: the reader's root is
   stamped data-rd-motion="full" for as long as it is mounted, and the reader's
   own CSS re-asserts the marquee, the drawn mark and the reveal transitions
   under that flag, so an inherited prefers-reduced-motion rule cannot flatten
   the page. Other surfaces — the desktop and the creator room — keep their
   own behaviour untouched.

   The field switch (data-rd-field, set by ReaderTheme) is the one motion choice
   the reader makes. Scrubbed timelines read their travel values through
   readerDamp when they are built, so flipping the switch is applied by one
   refresh here — for the whole page, batched into a frame — instead of one
   observer and one refresh per component.
   --------------------------------------------------------------------------- */

export default function ReaderMotionConfig() {
  useEffect(() => {
    const root = document.querySelector(".page.rd");
    if (!root) return;
    // The policy is a token, not a hard-coded attribute: `never` here is what
    // "Reader Mode does not honour reduced motion" means in practice.
    const flag = READER_MOTION.reducedMotion === "never" ? "full" : "auto";
    root.setAttribute("data-rd-motion", flag);

    // The mode curtain lives in the root layout, outside .page.rd, and the
    // reader shares case-study.css with the standalone work index. The document
    // root carries the same flag so both can keep their reduced-motion
    // fallbacks off the reader without losing them on every other surface.
    const html = document.documentElement;
    html.setAttribute("data-rd-motion", flag);

    gsap.registerPlugin(ScrollTrigger);
    let frame = 0;
    const field = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    field.observe(root, { attributes: true, attributeFilter: ["data-rd-field"] });

    return () => {
      cancelAnimationFrame(frame);
      field.disconnect();
      root.removeAttribute("data-rd-motion");
      html.removeAttribute("data-rd-motion");
    };
  }, []);

  return null;
}
