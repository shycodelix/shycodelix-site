"use client";
/* ---------------------------------------------------------------------------
   CreatorStatement — the kinetic word rows.

   The reference sets its name and role as rows of words with no spaces between
   them, the last row short, closing the sentence. This does the same with
   Andy's words: one row per line, word spans carrying only `transform` and
   `opacity`, staggered by their index, and the whole thing settled before the
   first paint when `prefers-reduced-motion: reduce` is set.

   The words are real text in one heading, so a reader, a crawler and a screen
   reader get the sentence in order; the spans are for motion only.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";

export default function CreatorStatement({ rows, label, note, className = "" }) {
  const host = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "-12% 0px -12% 0px", threshold: 0.1 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  let index = 0;

  return (
    <div className={`stmt ${className}`} ref={host} data-shown={shown ? "yes" : "no"}>
      <h1 className="stmt-rows" aria-label={rows.map((row) => row.join(" ")).join(" ")}>
        {rows.map((row, r) => (
          <span className="stmt-row" key={r}>
            {row.map((word) => {
              const at = index;
              index += 1;
              return (
                <span className="stmt-word" key={`${word}-${at}`} style={{ "--i": at }} aria-hidden="true">
                  {word}
                </span>
              );
            })}
            <span className="sr-only"> </span>
          </span>
        ))}
      </h1>
      {label ? <p className="stmt-label">{label}</p> : null}
      {note ? <p className="stmt-note">{note}</p> : null}
    </div>
  );
}
