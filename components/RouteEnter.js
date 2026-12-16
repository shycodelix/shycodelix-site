"use client";
/* ---------------------------------------------------------------------------
   RouteEnter — a short fade and rise on navigation.

   The routeTransition primitive: 400ms, the reference's measured
   `transition: opacity 0.4s ease-out`, plus an 8px rise on transform. It
   plays once per mount — a navigation, not a scroll — for every visitor.
   The desk's detail scale stamps `data-motion-scale` (Low/Balanced/High/
   Ultra, defaulting to Full); nothing here lowers itself from the device.

   Shared element: the work rows name their case's title with a
   `view-transition-name` (`case-<slug>`, set in `WorkIndex`/`creator.js`), and
   the case page names its `h1` the same — so where the browser supports View
   Transitions the title travels from the row into the case instead of
   dissolving. It is progressive enhancement only: no support and the route
   is the plain fade-and-rise above. The names ride on the existing tokens;
   the transition runs on transform and opacity.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";
import { MOTION_SCALES, MOTION_SCALE_KEY } from "../lib/deskSettings";

/* Full (ultra) is the default factor 1; stored choices trim the offset via
   --motion-factor in editorial.css, never the duration or the play itself. */
const FACTORS = { low: 0.5, balanced: 0.75, high: 0.9, ultra: 1 };

export default function RouteEnter({ children, className = "", as: Tag = "div", ...rest }) {
  const host = useRef(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return undefined;
    // A stored explicit choice wins; anything else is Full. The desk stamps
    // the same attribute, so an editorial page outside it still moves at the
    // scale the visitor chose.
    try {
      const stored = window.localStorage.getItem(MOTION_SCALE_KEY);
      if (MOTION_SCALES.includes(stored) && !document.documentElement.hasAttribute("data-motion-scale")) {
        document.documentElement.setAttribute("data-motion-scale", stored);
      }
    } catch {}
    const scale = document.documentElement.getAttribute("data-motion-scale") || "ultra";
    node.style.setProperty("--motion-factor", String(FACTORS[scale] ?? 1));
    setOn(true);
    return undefined;
  }, []);

  return (
    <Tag ref={host} className={`route-enter ${on ? "route-on" : ""} ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}
