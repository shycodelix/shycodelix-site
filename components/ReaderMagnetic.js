"use client";
import { useEffect, useRef } from "react";

/* ---------------------------------------------------------------------------
   A magnetic control.

   The wrapper leans towards the hand and hands the same point to its child as
   --rd-magnet-x/y, so the child's own light follows the pointer without a
   second listener. Mouse only: a thumb on glass has no hover to lean into.
   --------------------------------------------------------------------------- */

export default function ReaderMagnetic({ children, pull = 14, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let frame = 0;

    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const nx = (event.clientX - (box.left + box.width / 2)) / (box.width / 2);
      const ny = (event.clientY - (box.top + box.height / 2)) / (box.height / 2);
      const x = Math.max(-1, Math.min(1, nx));
      const y = Math.max(-1, Math.min(1, ny));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--rd-pull-x", `${(x * pull).toFixed(2)}px`);
        el.style.setProperty("--rd-pull-y", `${(y * pull * 0.6).toFixed(2)}px`);
        el.style.setProperty("--rd-magnet-x", `${(50 + x * 42).toFixed(1)}%`);
        el.style.setProperty("--rd-magnet-y", `${(50 + y * 42).toFixed(1)}%`);
      });
    };

    const leave = () => {
      cancelAnimationFrame(frame);
      el.style.removeProperty("--rd-pull-x");
      el.style.removeProperty("--rd-pull-y");
      el.style.removeProperty("--rd-magnet-x");
      el.style.removeProperty("--rd-magnet-y");
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [pull]);

  return (
    <span ref={ref} className={`rd-magnet ${className}`.trim()}>
      {children}
    </span>
  );
}
