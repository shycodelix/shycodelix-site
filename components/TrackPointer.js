"use client";
/* ---------------------------------------------------------------------------
   TrackPointer — the section labels lean with the pointer.

   The reference's labels are not static: they drift a few pixels toward the
   hand, which is most of what makes the page feel alive before anything
   scrolls. This is that drift, and only that: a pointer listener, one eased
   value, and a transform of at most 6px on any element carrying `data-track`.
   Nothing here is a layout change, so nothing reflows while it plays.

   It is one loop for the whole page rather than a listener per label, and it
   stops itself when the pointer rests — a still page should not keep a frame
   loop awake. There is no reduced-motion branch: motion is the design, and it
   plays for every visitor.
   --------------------------------------------------------------------------- */
import { useEffect } from "react";

const PX = 6;
const PY = 3;
const EASE = 0.09;

export default function TrackPointer({ selector = "[data-track]" }) {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll(selector));
    if (!nodes.length) return undefined;

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    let running = false;

    const paint = () => {
      x += (targetX - x) * EASE;
      y += (targetY - y) * EASE;
      for (const node of nodes) {
        node.style.transform = `translate3d(${(x * PX).toFixed(2)}px, ${(y * PY).toFixed(2)}px, 0)`;
      }
      if (Math.abs(targetX - x) > 0.002 || Math.abs(targetY - y) > 0.002) {
        frame = requestAnimationFrame(paint);
        return;
      }
      // Settled: leave the value where it landed and stop the loop.
      running = false;
    };

    const move = (event) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 2;
      targetY = (event.clientY / window.innerHeight - 0.5) * 2;
      if (running) return;
      running = true;
      frame = requestAnimationFrame(paint);
    };

    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [selector]);

  return null;
}
