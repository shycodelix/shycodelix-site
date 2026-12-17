"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { offsetFor } from "../lib/ambientMath";

// Scroll-linked transforms use a single queued frame per scroll or resize;
// stationary pages should not keep an otherwise empty frame loop alive.
export default function Ambient() {
  const path = usePathname();
  useEffect(() => {
    const items = [...document.querySelectorAll("[data-ambient]")].map((el) => ({
      el,
      strength: Number(el.dataset.ambient) || 12,
      top: 0,
      height: 0,
    }));
    if (!items.length) return;
    let frame = 0;
    let viewport = window.innerHeight;
    function update() {
      frame = 0;
      const y = window.scrollY;
      for (const { el, strength, top, height } of items) {
        const visible = top - height <= y + viewport && top + height * 2 >= y;
        el.classList.toggle("is-amb", visible);
        if (visible) el.style.transform = `translate3d(0, ${(offsetFor(y, top, height, viewport) * strength).toFixed(1)}px, 0)`;
      }
    }
    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(update);
    }
    function measure() {
      viewport = window.innerHeight;
      const y = window.scrollY;
      for (const item of items) {
        const { el } = item;
        const transform = el.style.transform;
        el.style.transform = "";
        const rect = el.getBoundingClientRect();
        item.top = rect.top + y;
        item.height = rect.height;
        el.style.transform = transform;
      }
      schedule();
    }
    function onVisibility() {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else schedule();
    }
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(document.body);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(frame);
      for (const { el } of items) {
        el.style.transform = "";
        el.classList.remove("is-amb");
      }
    };
  }, [path]);
  return null;
}
