"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   The lab's field, fetched late.

   MotionSprites draws a canvas, and a canvas is the one thing on this page that
   is worth nothing until the reader is close enough to see it. It used to ship
   in the reader's first-load JavaScript along with everything else, so a
   visitor who never scrolled to `03 lab` downloaded a paint loop for it.

   The chunk is split (`dynamic`), and the split chunk is only asked for once the
   space it will fill is within a screen and a half of the viewport. Until then
   the placeholder is a canvas with the same class, so the page reserves the
   same box and nothing below it moves when the real one arrives.
   --------------------------------------------------------------------------- */

const MotionSprites = dynamic(() => import("./MotionSprites"), { ssr: false });

export default function ReaderLabField({ section = "lab", className = "" }) {
  const host = useRef(null);
  const [wanted, setWanted] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    if (!("IntersectionObserver" in window)) {
      setWanted(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setWanted(true);
        observer.disconnect();
      },
      { rootMargin: "600px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (wanted) return <MotionSprites section={section} className={className} />;
  return <canvas ref={host} className={className} aria-hidden="true" />;
}
