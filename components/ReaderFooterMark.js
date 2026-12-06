"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function ReaderFooterMark() {
  const ref = useRef(null);

  useEffect(() => {
    const mark = ref.current;
    if (!mark) return;
    gsap.registerPlugin(ScrollTrigger);
    const oldMark = mark.querySelector(".rd-foot-mark-old");
    const newMark = mark.querySelector(".rd-foot-mark-next");
    // A scroll-scrubbed fade is motion. With it reduced, the sign-off simply is
    // the current mark: no timeline, no transition, same end state.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(oldMark, { opacity: 0 });
      gsap.set(newMark, { opacity: 1 });
      return;
    }
    // The footer is the last thing on the page, so its bottom is the furthest
    // the document scrolls. Ending on the mark's own "bottom 48%" asked for
    // scroll the page does not have, and the swap froze part-way: the name sat
    // there with its year half sliced off and the sign-off never arrived.
    const foot = mark.closest(".rd-foot") || mark;
    const ctx = gsap.context(() => {
      const swap = gsap.timeline({
        scrollTrigger: {
          trigger: foot,
          start: "top 85%",
          end: "bottom bottom",
          scrub: 0.8,
        },
      });
      // A staggered fade, not a clip wipe: both marks share one grid cell, so a
      // wipe left two different wordmarks superimposed in the same band and the
      // sign-off read as garbled type. The old mark leaves before the new one
      // starts, so the two are never legible at once.
      swap.to(oldMark, { opacity: 0, duration: 0.42, ease: "power1.in" }, 0);
      swap.to(newMark, { opacity: 1, duration: 0.42, ease: "power1.out" }, 0.58);
    }, mark);
    return () => ctx.revert();
  }, []);

  return (
    <p ref={ref} className="rd-foot-mark" aria-hidden="true">
      <span className="rd-foot-mark-old">shycodelix<span>/26</span></span>
      <span className="rd-foot-mark-next">shy*</span>
    </p>
  );
}
