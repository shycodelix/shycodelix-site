"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/* The hover ring eases behind the pointer on its own rAF, and that rAF only
   exists while the ring is catching up. The old version subscribed to GSAP's
   ticker for the life of the page, which kept a main-thread animation loop
   running every frame even when nobody moved the mouse. */
export default function Cursor() {
  const dot = useRef(null);
  const ring = useRef(null);
  const pathname = usePathname();
  useEffect(() => {
    // The desk is a desktop: it keeps the real arrow, because a window you drag
    // needs the pointer you already have, not a ring that eases behind it.
    const desk = pathname.replace(/\/$/, "") === "/os/desktop";
    const ok = !desk && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!ok) return;
    document.documentElement.classList.add("has-cursor");
    window.__pointerX = -100;
    window.__pointerY = -100;
    let x = -100, y = -100, rx = -100, ry = -100;
    let raf = 0;
    const paint = () => {
      raf = 0;
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      ring.current.style.transform = `translate(${rx}px,${ry}px)`;
      if (Math.abs(x - rx) > 0.08 || Math.abs(y - ry) > 0.08) raf = requestAnimationFrame(paint);
      else { rx = x; ry = y; ring.current.style.transform = `translate(${rx}px,${ry}px)`; }
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const move = (e) => {
      x = e.clientX; y = e.clientY;
      window.__pointerX = x;
      window.__pointerY = y;
      dot.current.style.transform = `translate(${x}px,${y}px)`;
      ring.current.classList.toggle("big", !!e.target.closest?.("a,button,summary,[data-cursor]"));
      wake();
    };
    window.addEventListener("mousemove", move, { passive: true });
    return () => {
      window.removeEventListener("mousemove", move);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
      window.__pointerX = -100;
      window.__pointerY = -100;
    };
  }, [pathname]);
  return (
    <>
      <div ref={ring} className="cur-ring" aria-hidden="true" style={{ transform: "translate(-100px, -100px)" }}><i /></div>
      <div ref={dot} className="cur-dot" aria-hidden="true" style={{ transform: "translate(-100px, -100px)" }} />
    </>
  );
}
