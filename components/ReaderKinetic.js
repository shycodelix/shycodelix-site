"use client";
import { useEffect } from "react";

/* ---------------------------------------------------------------------------
   The reader's kinetic beat.

   A tab is a state, not a scroll position: when the destination changes, the
   headings and the index lines are re-masked and re-drawn in on a stagger, the
   way an editorial site changes page. The work is the same CSS animation
   restarted by one class, so nothing here is a render loop.

   Reader Mode does not honour reduced motion (see ReaderMotionConfig), and this
   file keeps that promise: there is no prefers-reduced-motion escape here.
   --------------------------------------------------------------------------- */

export default function ReaderKinetic() {
  useEffect(() => {
    const root = document.querySelector(".page.rd");
    if (!root) return undefined;

    let last = 0;
    let frame = 0;

    const run = () => {
      const now = performance.now();
      // One beat at a time: a fast scroll through two sections should not read
      // as a flicker, so a second beat inside 420ms is dropped.
      if (now - last < 420) return;
      last = now;
      root.classList.remove("rd-beating");
      // Force the style to flush so the same animation can start again.
      void root.offsetWidth;
      root.classList.add("rd-beating");
      root.setAttribute("data-rd-beat", String(Math.round(now)));
    };

    const watch = new MutationObserver((records) => {
      if (records.some((record) => record.attributeName === "data-rd-tab")) run();
    });
    watch.observe(root, { attributes: true, attributeFilter: ["data-rd-tab"] });

    // The first paint is a beat too, so the headline arrives rather than waits.
    frame = requestAnimationFrame(run);

    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      root.classList.remove("rd-beating");
      root.removeAttribute("data-rd-beat");
    };
  }, []);

  return null;
}
