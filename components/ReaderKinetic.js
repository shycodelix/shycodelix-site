"use client";
import { useEffect } from "react";
import { READER_MOTION } from "./readerMotion";

/* ---------------------------------------------------------------------------
   The reader's kinetic beat.

   A tab is a state, not a scroll position: when the destination changes, the
   headings and the index lines are re-masked and re-drawn in on a stagger, the
   way an editorial site changes page. The work is the same CSS animation
   restarted by one class, so nothing here is a render loop.

   The beat's timing is a motion token, not a number kept by hand in two files:
   duration, ease and wipe are written onto the page root as custom properties
   and the stylesheet reads them. The throttle below is the same record, so a
   fast scroll cannot start a second beat inside the first one's tail.

   Reader Mode does not honour reduced motion (see ReaderMotionConfig), and this
   file keeps that promise: there is no prefers-reduced-motion escape here.

   What the beat must not do is animate `transform`. GSAP owns transform on the
   scrubbed headings and the oversized marquee titles; a CSS animation with a
   fill mode outranks an inline style, so a keyframe that moved them left the
   marquee pinned at its start position and the section heading snapping back
   from its scroll offset. The keyframes now animate clip-path only.
   --------------------------------------------------------------------------- */

const KINETIC = READER_MOTION.kinetic;

export default function ReaderKinetic() {
  useEffect(() => {
    const root = document.querySelector(".page.rd");
    if (!root) return undefined;

    root.style.setProperty("--rd-beat-duration", `${KINETIC.durationMs}ms`);
    root.style.setProperty("--rd-beat-ease", KINETIC.ease);
    root.style.setProperty("--rd-beat-wipe", `${KINETIC.wipeMs}ms`);

    let last = 0;
    let frame = 0;
    // The beat is for a turn of destination. The same value written to the
    // attribute again is the observer's echo, not a chapter change: without
    // this guard, any writer that sets what is already set starts a beat,
    // and the page re-masked itself every 420 ms while a scroll never left
    // one chapter. The first paint still beats — `seen` starts empty.
    let seen = null;

    const run = () => {
      const now = performance.now();
      // One beat at a time: a fast scroll through two sections should not read
      // as a flicker, so a second beat inside one beat's length is dropped.
      if (now - last < KINETIC.beatMs) return;
      const tab = root.getAttribute("data-rd-tab") || "";
      if (tab === seen) return;
      seen = tab;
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
      root.style.removeProperty("--rd-beat-duration");
      root.style.removeProperty("--rd-beat-ease");
      root.style.removeProperty("--rd-beat-wipe");
    };
  }, []);

  return null;
}
