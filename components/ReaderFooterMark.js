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
      swap.to(oldMark, { clipPath: "inset(0 0 100% 0)", ease: "none" }, 0);
      swap.to(newMark, { clipPath: "inset(0 0 0% 0)", ease: "none" }, 0);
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
