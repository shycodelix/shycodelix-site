"use client";
import { useEffect, useRef } from "react";
import { REVEAL_IN } from "../lib/site/revealState";

/* The one reveal on the site: the section enters once and settles at opacity 1
   for good. It is not unmarked when it leaves the viewport (that was the bug:
   scrolled-past sections went back to 0 or froze mid-transition), and it is
   restored explicitly on pageshow/popstate for back navigation and the
   back-forward cache. The CSS transition still plays on entry; the final state
   is the layout, and motion is never reduced.

   `...rest` lets a page reveal an element it already had: a `<section id>`
   keeps its id and skip target instead of gaining a wrapper div. */

export default function Reveal({ as: Tag = "div", delay = 0, className = "", style, children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => el.classList.add(REVEAL_IN);
    // One paint at 0 gives the transition something to move from; if the frame
    // is missed the section is still at 1 by the next paint, never stuck.
    show();
    window.addEventListener("pageshow", show);
    window.addEventListener("popstate", show);
    return () => {
      window.removeEventListener("pageshow", show);
      window.removeEventListener("popstate", show);
    };
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`.trim()} style={{ "--d": `${delay}ms`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}
