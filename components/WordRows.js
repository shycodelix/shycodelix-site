"use client";
/* WordRows — the broken word-row hero treatment, measured.
   Per-word stagger on load and again in view; a trailing colon or
   parenthetical mark gets its own offset and delay. Transform/opacity
   only, through the one reduced-motion guard in packages/motion. */

import { useEffect, useRef } from "react";
import { guarded, prefersReducedMotion } from "../../packages/motion/index.js";
import { heroRow } from "../../packages/editorial/index.js";

export default function WordRows({ rows, className = "word-rows" }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const words = root.querySelectorAll("[data-word]");
    const spec = guarded("high", prefersReducedMotion(), "word");
    if (!words.length || spec.duration <= 1) {
      words.forEach((w) => w.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        words.forEach((w) => w.classList.add("in"));
      },
      { threshold: 0.15 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className={className}>
      {rows.map((row, ri) => {
        const parsed = heroRow(row.split(" "));
        return (
          <span key={ri} className="word-row">
            {parsed.map((w, wi) => (
              <span
                key={wi}
                className="word"
                data-word
                style={{ "--wd": `${w.delay}ms`, "--md": `${w.markDelay}ms` }}
              >
                {w.text}
                {w.mark && <span className="word-mark">{w.mark}</span>}
                {wi < parsed.length - 1 ? " " : null}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
}
