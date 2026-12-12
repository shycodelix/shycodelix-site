"use client";
import { useEffect, useRef } from "react";

/* The one reveal on the site: an element at rest, marked `in` when it is on
   screen, unmarked when it has fully left, and marked again if it returns —
   each section plays once on entry and again on re-entry, never on scroll
   jitter (the rootMargin keeps a dead band around the viewport). The final
   state is the layout; motion only gets there, so text is never blocked.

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
      el.classList.toggle("in", e.isIntersecting);
    }, { threshold: 0.15, rootMargin: "-12% 0px -12% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`.trim()} style={{ "--d": `${delay}ms`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}
