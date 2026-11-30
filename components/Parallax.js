"use client";
import { useEffect, useRef } from "react";
import { onScrollTick } from "./scrollTick";
import { dampOf, readerRoot } from "./readerDamp";

export default function Parallax({ speed = 0.1, max = 0, className = "", children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Cached once: the switch is read per frame, the document is not searched.
    const root = readerRoot();
    return onScrollTick(() => {
      const r = el.getBoundingClientRect();
      const raw = (r.top + r.height / 2 - innerHeight / 2) * -speed;
      // `max` keeps the layer inside its own bleed, so a clip box never shows an edge.
      const off = max ? Math.max(-max, Math.min(max, raw)) : raw;
      el.style.transform = `translate3d(0,${off * dampOf(root)}px,0)`;
    });
  }, [speed, max]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
