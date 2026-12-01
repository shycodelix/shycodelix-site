"use client";
import { useEffect, useRef } from "react";

/* ---------------------------------------------------------------------------
   The pixel cursor.

   A small arrow drawn block by block, so the OS has a pointer of its own rather
   than the browser's. It appears on the first move on a fine pointer, and the
   native cursor is only hidden once this one has been painted — a failure here
   leaves the normal pointer in place.

   On a page where the site's own cursor is already drawing (html.has-cursor),
   this one stays out of the way: the stylesheet hides it, so there are never two.
   --------------------------------------------------------------------------- */

export default function PixelCursor() {
  const ref = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return undefined;
    const el = ref.current;
    const root = el?.closest(".desk");
    if (!el || !root) return undefined;

    let x = -100;
    let y = -100;
    let frame = 0;
    let painted = false;

    const paint = () => {
      frame = 0;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!painted) {
        painted = true;
        el.setAttribute("data-ready", "true");
        root.setAttribute("data-px-cursor", "on");
      }
    };

    const move = (event) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
      const target = event.target instanceof Element
        ? event.target.closest("button, a, .ico, summary, [role='button']")
        : null;
      el.setAttribute("data-state", target ? "hot" : "idle");
    };

    const down = () => el.setAttribute("data-state", "down");
    const up = () => el.setAttribute("data-state", "idle");

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      root.removeAttribute("data-px-cursor");
    };
  }, []);

  return (
    <div ref={ref} className="px-cursor" aria-hidden="true">
      <svg viewBox="0 0 9 12" width="18" height="24" shapeRendering="crispEdges">
        <path d="M0 0 L0 9 L2 7 L4 11 L6 10 L4 6 L7 6 Z" fill="#f4f2ec" stroke="#120b1e" strokeWidth="1" />
      </svg>
    </div>
  );
}
