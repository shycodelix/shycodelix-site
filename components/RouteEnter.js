"use client";
/* ---------------------------------------------------------------------------
   RouteEnter — a short fade and rise on navigation.

   The reference has no route transition (full page loads); this is ours, timed
   to the reference's own 400 ms intro duration and its `[.25,.1,.35,1]` curve,
   so a move between the editorial pages feels like the same system as the
   word rows. It plays once per mount — a navigation, not a scroll — and under
   reduced motion, or at motion scale `none`, it is a cut: the sheet removes
   the animation and the content is simply there.

   The scale is read from the document root (`data-motion-scale`, stamped by
   the desk's settings); with no stamp the duration is balanced's.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";

const FACTORS = { low: 0.7, balanced: 1, high: 1.15, ultra: 1.3, none: 0 };

export default function RouteEnter({ children, className = "", as: Tag = "div", ...rest }) {
  const host = useRef(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const scale = document.documentElement.getAttribute("data-motion-scale") || "balanced";
    if (scale === "none") return undefined;
    const factor = FACTORS[scale] ?? 1;
    node.style.setProperty("--motion-factor", String(factor));
    setOn(true);
    return undefined;
  }, []);

  return (
    <Tag ref={host} className={`route-enter ${on ? "route-on" : ""} ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}
