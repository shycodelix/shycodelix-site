"use client";
import { useEffect, useRef } from "react";
import { onScrollTick } from "./scrollTick";

/* The case page's ghost title: the display title repeated huge behind the
   real one, drifting at 0.4x scroll speed. Scroll-linked motion rides the
   one shared scroll listener (scrollTick) with rAF; the offset is cached
   per frame, never read from layout inside the loop. */

export default function GhostParallax({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    return onScrollTick(() => {
      const r = el.getBoundingClientRect();
      const off = (r.top + r.height / 2 - window.innerHeight / 2) * -0.4;
      el.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
    });
  }, []);

  return (
    <span ref={ref} className={className} aria-hidden="true">
      {children}
    </span>
  );
}
