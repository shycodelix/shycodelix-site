"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { READER_MOTION } from "./readerMotion";
import { dampOf, readerRoot } from "./readerDamp";

/* ---------------------------------------------------------------------------
   ReaderScrollChoreo — GSAP ScrollTrigger scroll-scrubbed choreography for
   one reader section. What it does (Gap 4 + Gap 5):

   - The section H2 skews and translates slightly with scroll progress through
     the section, so the header breathes with the scroll instead of only popping
     in once on intersect.

   It is opt-in per section (not every section gets it — keep it sparse and bold,
   yanxinzhang-style), so the page stays editorial rather than uniformly busy.
   --------------------------------------------------------------------------- */

let _pluginRegistered = false;
export default function ReaderScrollChoreo({
  children,
  className = "",
  headerRef,
  // Selector for the element the scrub drives. Sections have an <h2>; the hero
  // does not (it is a div.rh), so it passes ".rh" and used to get a null target
  // and no choreography at all.
  target = "h2",
  scrub = READER_MOTION.sectionHeader.scrub,
  headerSkew = READER_MOTION.sectionHeader.skew,
  headerY = READER_MOTION.sectionHeader.y,
  ...rest
}) {
  const wrapper = useRef(null);

  useEffect(() => {
    const w = wrapper.current;
    if (!w) return;

    if (!_pluginRegistered) {
      _pluginRegistered = true;
      gsap.registerPlugin(ScrollTrigger);
    }

    const h = headerRef?.current || (target ? w.querySelector(target) : null);
    // Read per update, not per mount: the heading breathes less the moment the
    // reader quiets the field, without rebuilding the trigger.
    const root = readerRoot();

    // Pin the section's choreography scroll range to the section itself.
    const trigger = ScrollTrigger.create({
      trigger: w,
      start: READER_MOTION.sectionHeader.start,
      end: READER_MOTION.sectionHeader.end,
      scrub: scrub,
      onUpdate: (self) => {
        const p = self.progress; // 0..1 through the section
        const damp = dampOf(root);
        if (h) {
          gsap.set(h, {
            skewX: headerSkew * (p - 0.5) * 2 * damp,
            y: headerY * (p - 0.5) * 2 * damp,
            overwrite: "auto",
          });
        }
      },
    });

    // Kill only this section's trigger: a global kill would tear down every
    // other section and component's ScrollTrigger on unmount.
    return () => trigger.kill();
  }, [scrub, headerSkew, headerY, target]);

  return (
    <div ref={wrapper} className={className} {...rest}>
      {children}
    </div>
  );
}
