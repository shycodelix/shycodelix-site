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
   the desk's settings); with no stamp the duration is balanced's. The stamp is
   also written here from the stored Auto choice, so an editorial page outside
   the desk still moves at the scale the device earns — `autoMotionScale` in
   `lib/deskSettings.js`, the same answer the Desktop stamps.

   Shared element: the work rows name their case's title with a
   `view-transition-name` (`case-<slug>`, set in `WorkIndex`/`creator.js`), and
   the case page names its `h1` the same — so where the browser supports View
   Transitions the title travels from the row into the case instead of
   dissolving. It is progressive enhancement only: no support, reduced motion
   or scale `none` and the route is the plain fade-and-rise above. The names
   ride on the existing tokens; the transition runs on transform and opacity.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";
import { autoMotionScale, MOTION_SCALES, MOTION_SCALE_KEY } from "../lib/deskSettings";

const FACTORS = { low: 0.7, balanced: 1, high: 1.15, ultra: 1.3, none: 0 };

export default function RouteEnter({ children, className = "", as: Tag = "div", ...rest }) {
  const host = useRef(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return undefined;
    // Stamp the scale the desk would stamp, so editorial pages outside the
    // desk move at the same Low/Balanced/High/Ultra it chose. `auto` reads the
    // device once; a stored explicit choice wins; reduced motion still cuts.
    try {
      const stored = window.localStorage.getItem(MOTION_SCALE_KEY);
      const chosen = MOTION_SCALES.includes(stored) ? stored : "auto";
      if (chosen !== "auto") {
        if (!document.documentElement.hasAttribute("data-motion-scale")) {
          document.documentElement.setAttribute("data-motion-scale", chosen);
        }
      } else if (!document.documentElement.hasAttribute("data-motion-scale")) {
        const nav = window.navigator || {};
        document.documentElement.setAttribute(
          "data-motion-scale",
          autoMotionScale({
            cores: nav.hardwareConcurrency || 4,
            memoryGb: nav.deviceMemory || 4,
            mobile: window.matchMedia("(pointer: coarse)").matches,
            refresh: window.screen?.refreshRate || 60,
          })
        );
      }
    } catch {}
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
