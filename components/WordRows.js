"use client";
/* WordRows — the broken word-row hero treatment, measured.
   Per-word stagger on load and again when it scrolls back into view; a
   trailing colon or parenthetical mark gets its own offset and delay.
   Transform/opacity only, through the one motion system in packages/motion. */

import { useEffect, useRef } from "react";
import { guarded } from "../../packages/motion/index.js";
import { heroRow } from "../../packages/editorial/index.js";

export default function WordRows({ rows, className = "word-rows" }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const words = root.querySelectorAll("[data-word]");
    const spec = guarded("ultra", "word");
    if (!words.length || spec.duration <= 1) {
      words.forEach((w) => w.classList.add("in"));
      return;
    }
    // Plays on entry and again on re-entry after fully leaving; the wide
    // rootMargin is the hysteresis that keeps scroll jitter from retriggering.
    const io = new IntersectionObserver(
      ([entry]) => {
        words.forEach((w) => w.classList.toggle("in", entry.isIntersecting));
      },
      { threshold: 0.15, rootMargin: "-12% 0px -12% 0px" },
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
