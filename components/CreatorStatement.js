"use client";
/* ---------------------------------------------------------------------------
   CreatorStatement — the kinetic word rows.

   The reference sets its name and role as rows of words with no spaces between
   them, the last row short, closing the sentence. This does the same with
   Andy's words: one row per line, word spans carrying only `transform` and
   `opacity`, staggered by their index. A word may carry an inline mark — a
   colon, a parenthetical, an asterisk — as its own span with its own smaller
   offset and a delay one step behind its word, which is how the reference
   floats `(` and `)` beside a word. A word set in `alt` takes the italic
   alternate cut.

   The rows play in on load and again when they scroll back into view: a
   statement the reader left and returned to is read again. Under reduced
   motion every word is at its final state on the first paint, and the
   observer is never mounted.

   The words are real text in one heading, so a reader, a crawler and a screen
   reader get the sentence in order; the spans are for motion only.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";

const STEP_MS = 55;

function wordOf(word) {
  if (typeof word === "string") return { text: word };
  return { text: String(word?.text ?? ""), mark: word?.mark, alt: Boolean(word?.alt) };
}

export default function CreatorStatement({ rows, label, note, className = "" }) {
  const host = useRef(null);
  const [shown, setShown] = useState(false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) {
      setShown(true);
      return undefined;
    }
    setArmed(true);
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          // Replay on re-entry: clear, then play again on the next frame, so
          // the stagger reads the same way it did on load.
          window.clearTimeout(timer);
          setShown(false);
          timer = window.setTimeout(() => setShown(true), 60);
        } else {
          window.clearTimeout(timer);
          setShown(false);
        }
      },
      { rootMargin: "-12% 0px -12% 0px", threshold: 0.1 }
    );
    io.observe(node);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, []);

  let index = 0;

  return (
    <div className={`stmt ${className}`} ref={host} data-shown={shown ? "yes" : "no"} data-armed={armed ? "yes" : "no"}>
      <h1 className="stmt-rows" aria-label={rows.map((row) => row.map((w) => wordOf(w).text).join(" ")).join(" ")}>
        {rows.map((row, r) => (
          <span className="stmt-row" key={r}>
            {row.map((word, w) => {
              const at = index;
              index += 1;
              const { text, mark, alt } = wordOf(word);
              const wordDelay = Math.min(at, 8) * STEP_MS;
              const markDelay = wordDelay + Math.round(STEP_MS * 0.5);
              return (
                <span
                  className={`stmt-word${alt ? " stmt-alt" : ""}`}
                  key={`${text}-${at}`}
                  style={{ "--i": at, "--word-delay": `${wordDelay}ms`, "--mark-delay": `${markDelay}ms` }}
                  aria-hidden="true"
                >
                  {text}
                  {mark ? (
                    <span className="stmt-mark" style={{ "--mark-delay": `${markDelay}ms` }} aria-hidden="true">
                      {mark}
                    </span>
                  ) : null}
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
