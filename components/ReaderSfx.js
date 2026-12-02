"use client";
import { useEffect, useRef } from "react";
import { createEngine } from "./Chiptune";

/* ---------------------------------------------------------------------------
   Reader interface sound.

   Bencho-style tactile feedback, at a volume that cannot startle: a tick when a
   control is crossed, a lower one when it is pressed. It is off by default, it
   is remembered with the rest of the display choices, and it only ever answers
   a real gesture — a pointer entering a link or button inside the reader.

   The engine is created on the first sound that is actually allowed to play, so
   a reader who never turns it on never opens an AudioContext at all.
   --------------------------------------------------------------------------- */

export default function ReaderSfx() {
  const engine = useRef(null);

  useEffect(() => {
    const root = document.querySelector(".page.rd");
    if (!root) return undefined;

    const on = () => root.getAttribute("data-rd-sound") === "on";
    const ensure = () => {
      if (!engine.current) engine.current = createEngine(0.16);
      return engine.current;
    };
    const targetOf = (event) =>
      event.target instanceof Element ? event.target.closest("a, button, summary") : null;

    const over = (event) => {
      if (!on() || event.pointerType !== "mouse") return;
      if (!targetOf(event)) return;
      ensure()?.tone({ freq: 1240, dur: 0.018, gain: 0.01, type: "square" });
    };

    const down = (event) => {
      if (!on() || !targetOf(event)) return;
      ensure()?.tone({ freq: 620, to: 880, dur: 0.05, gain: 0.02 });
    };

    root.addEventListener("pointerover", over);
    root.addEventListener("pointerdown", down);

    return () => {
      root.removeEventListener("pointerover", over);
      root.removeEventListener("pointerdown", down);
      engine.current?.close();
      engine.current = null;
    };
  }, []);

  return null;
}
