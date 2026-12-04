"use client";
import { useEffect, useRef, useState } from "react";
import { engineLabel, engineState, preload, run, runLocal } from "../lib/wasm/client";
import { pushEscape } from "./escStack";

/* ---------------------------------------------------------------------------
   Which engine the workbench is on, and what it just did.

   Two things can be true and they are worth telling apart: the Rust module is in
   the build and answering, or the same operations are running from the JS file
   inside the same worker. A visitor who drags a 12 MP photograph into RASTER
   gets the timing in the tool window either way; this says what did the work, so
   a slow first run is a fact rather than a mystery.

   The badge is a button and the panel is a block the folder draws below its
   header: a popover would be at the mercy of every ancestor's overflow, and this
   window has a scroller in it.
   --------------------------------------------------------------------------- */

export default function EngineBadge({ open, onToggle }) {
  const [state, setState] = useState(() => engineState());

  useEffect(() => {
    const update = () => setState(engineState());
    window.addEventListener("shy:engine", update);
    preload();
    update();
    return () => window.removeEventListener("shy:engine", update);
  }, []);

  return (
    <button
      type="button"
      className="tools-engine"
      data-engine={state.engine}
      aria-expanded={open}
      aria-controls="tools-engine-panel"
      title="Where the tool work runs. Nothing leaves this tab either way."
      onClick={onToggle}
    >
      {engineLabel(state.engine)}
      {state.busy ? " · working" : ""}
    </button>
  );
}

export function EnginePanel({ onClose }) {
  const [state, setState] = useState(() => engineState());
  const [sample, setSample] = useState(null);
  const box = useRef(null);

  useEffect(() => {
    const update = () => setState(engineState());
    window.addEventListener("shy:engine", update);
    update();
    return () => window.removeEventListener("shy:engine", update);
  }, []);

  // The folder passes a new arrow each render; the Escape stack should hold one
  // handler for as long as the panel is open, not one per keystroke.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => pushEscape(() => closeRef.current()), []);

  // Focus moves into the panel and comes back to the badge, so a keyboard
  // visitor is not left on <body> by a dialog that appeared under their hands.
  useEffect(() => {
    box.current?.querySelector("button")?.focus();
    return () => document.querySelector(".tools-engine")?.focus();
  }, []);

  async function measure() {
    setSample({ busy: true });
    const size = 64;
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      const value = (i * 7) % 256;
      pixels[i] = value;
      pixels[i + 1] = 255 - value;
      pixels[i + 2] = 128;
      pixels[i + 3] = 255;
    }
    const shape = { width: size, height: size, block: 2, blind: 1, dither: 0 };
    const localStart = performance.now();
    const local = runLocal("image.pipeline", { ...shape, rgba: new Uint8ClampedArray(pixels) });
    const js = Math.round(performance.now() - localStart);
    const engineStart = performance.now();
    const threaded = await run("image.pipeline", { ...shape, rgba: new Uint8ClampedArray(pixels) }).catch(() => null);
    const ms = Math.round(performance.now() - engineStart);
    const same = Boolean(threaded) && threaded.rgba.length === local.rgba.length
      && threaded.rgba.every((value, i) => value === local.rgba[i]);
    setSample({ js, ms, engine: threaded?.engine || "none", same });
  }

  const last = state.last;
  return (
    <section className="tools-engine-panel" id="tools-engine-panel" ref={box} role="dialog" aria-label="The workbench engine">
      <p className="tools-engine-title">
        <b>{engineLabel(state.engine)}</b>
        {state.busy ? " · one task in flight" : " · idle"}
      </p>
      <p>
        Pixels, diffs, waveforms and PDF inspection run in a worker, so the desktop keeps its
        frames while a large file is processed. The Rust module answers when this build has one;
        otherwise the same operations run from JavaScript in the same worker, and a browser
        without workers runs them on this thread.
      </p>
      <p>
        {last
          ? `Last task: ${last.op} in ${last.ms}ms, ${engineLabel(last.engine)}.`
          : "No task has run in this window yet."}
      </p>
      <p className="tools-engine-note">
        Nothing leaves the tab: the engine works on the buffers the page already has.
      </p>
      <p role="status">
        {sample
          ? sample.busy
            ? "Running a 64 × 64 sample both ways…"
            : `One sample: ${sample.js}ms here${sample.engine === "main" ? " (the same path)" : `, ${sample.ms}ms in the worker (${engineLabel(sample.engine)})`}${sample.same ? ", byte for byte" : sample.engine === "main" ? "" : ", and they differ — that is a bug worth reporting"}.`
          : "Two paths run the same operations. Measure one sample to see what each costs on this machine."}
      </p>
      <p className="tools-engine-actions">
        <button type="button" className="px-btn" onClick={measure} disabled={sample?.busy}>Run a sample</button>
        <button type="button" className="px-btn" onClick={onClose}>Close</button>
      </p>
    </section>
  );
}
