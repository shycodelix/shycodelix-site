"use client";
import { useEffect, useRef } from "react";

/* The one reveal on the site: an element at rest, marked `in` the first time it
   is on screen, then it stays. Nothing here reads the motion setting — the sheet
   does, in `app/globals.css`, so a reader who asked for stillness gets the
   content at rest and a reader with no JavaScript at all still gets it.

   `...rest` is what lets a page reveal the element it already had: a `<section
   id>` keeps its id and its skip target instead of gaining a wrapper div. */

export default function Reveal({ as: Tag = "div", delay = 0, className = "", style, children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`.trim()} style={{ "--d": `${delay}ms`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}
