"use client";
/* ---------------------------------------------------------------------------
   ShyProof — the hero's proof strip.

   Four numbers this repo can be held to (all read off the engine build and the
   asset manifest, none invented), counting up once when the strip comes into
   view, and a real screenshot of the thing they describe. The motion is the
   content: it draws attention to the numbers, then gets out of the way.

   Pausable on demand, and it never animates when the visitor asks for less
   motion: with `prefers-reduced-motion` the numbers are simply there.
   --------------------------------------------------------------------------- */

import { useEffect, useRef, useState } from "react";
import ShyIcon from "./ShyIcon";

const STATS = [
  { value: 25, suffix: "", label: "wasm exports", note: "the raw av_* ABI the engine ships" },
  { value: 87, suffix: " kB", label: "engine", note: "of a 96 kB budget, rebuilt from source" },
  { value: 38, suffix: "", label: "3D assets", note: "every manifest GLB parses and mounts" },
  { value: 4, suffix: "", label: "districts", note: "seeded, streamed, saved with the run" },
];

export default function ShyProof() {
  const host = useRef(null);
  const [paused, setPaused] = useState(false);
  const [shown, setShown] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(STATS.length);
      setStarted(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { rootMargin: "-10% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return undefined;
    if (paused) return undefined;
    if (shown >= STATS.length) return undefined;
    // 90 ms per number: a reveal you notice and can read, not a slot machine.
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 0 : 90);
    return () => clearTimeout(id);
  }, [started, paused, shown]);

  return (
    <section className="rd-proof" ref={host} aria-labelledby="proof-heading">
      <div className="rd-proof-head">
        <h2 id="proof-heading" className="rd-mono">
          Proof
        </h2>
        <p className="rd-proof-lede">
          Everything below is shipped, measured and gated in this repository — the engine build, the asset manifest and
          the world it draws.
        </p>
        <button
          type="button"
          className="rd-proof-pause"
          aria-pressed={paused}
          onClick={() => {
            if (shown >= STATS.length) setShown(0);
            setPaused((value) => !value);
          }}
        >
          <ShyIcon name={paused ? "play" : "pause"} size="0.9em" />
          {paused ? "Play" : "Pause"} motion
        </button>
      </div>

      <ol className="rd-proof-stats">
        {STATS.map((stat, index) => (
          <li key={stat.label} className="rd-proof-stat" data-visible={index < shown ? "true" : "false"}>
            <p className="rd-proof-value" style={{ "--i": index }}>
              {index < shown ? stat.value : 0}
              {stat.suffix}
            </p>
            <p className="rd-proof-label">{stat.label}</p>
            <p className="rd-proof-note">{stat.note}</p>
          </li>
        ))}
      </ol>

      <figure className="rd-proof-figure">
        <img
          src="/og/os.png"
          alt="Avante Open World at night: the penthouse studio drawn in WebGL by the Avante Engine"
          width={1200}
          height={630}
          loading="lazy"
          decoding="async"
        />
        <figcaption className="rd-mono">
          Avante Open World · first person · WebGL · the same build the numbers come from
        </figcaption>
      </figure>
    </section>
  );
}
