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
  const [pair, setPair] = useState(null);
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

  async function measurePair() {
    setPair({ busy: true });
    const pixels = (size) => {
      const values = new Uint8ClampedArray(size * size * 4);
      for (let i = 0; i < values.length; i += 4) {
        values[i] = (i * 3) % 256;
        values[i + 1] = (i * 7) % 256;
        values[i + 2] = (i * 11) % 256;
        values[i + 3] = 255;
      }
      return values;
    };
    // Slot one's worker is born on its first task, and a birth inside the
    // measured pair would look like a serial run. A throwaway pair stands both
    // slots up first; the measured pair is then slot against slot.
    const warm = { width: 8, height: 8, block: 2, blind: 1, dither: 0 };
    try {
      await Promise.all([
        run("image.pipeline", { ...warm, rgba: pixels(8) }),
        run("image.pipeline", { ...warm, rgba: pixels(8) }),
      ]);
    } catch {
      // A slot that refuses the warm-up still gets a measured answer below.
    }
    // The heaviest settings a photograph faces, at a size where the work is
    // long beside the dispatch that starts it. 256 was too small: on a fast
    // runner each pipeline finished in 12–14 ms, so the wall (23 ms) was mostly
    // dispatch and the panel could not show that the two slots overlapped. 512
    // makes each run about four times the work, which is what the check reads.
    const shape = { width: 512, height: 512, block: 3, blind: 2, dither: 2 };
    const wallStart = performance.now();
    const [a, b] = await Promise.all([
      run("image.pipeline", { ...shape, rgba: pixels(512) }),
      run("image.pipeline", { ...shape, rgba: pixels(512) }),
    ]).catch(() => [null, null]);
    const wall = Math.round(performance.now() - wallStart);
    if (!a || !b) {
      setPair({ error: true });
      return;
    }
    setPair({ wall, a: a.ms, b: b.ms });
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
      <p className="tools-engine-pair" role="status">
        {pair
          ? pair.busy
            ? "Running two 256 × 256 pipelines at once…"
            : pair.error
              ? "The pair could not run — the worker answered nothing."
              : `Two at once: ${pair.wall}ms wall for ${pair.a}ms + ${pair.b}ms of work${pair.wall * 4 <= (pair.a + pair.b) * 3 ? " — the slots ran side by side" : " — they ran one after the other"}.`
          : "Two slots are meant to run at once. Measure a pair to see whether they did."}
      </p>
      <p className="tools-engine-actions">
        <button type="button" className="px-btn" onClick={measure} disabled={sample?.busy || pair?.busy}>Run a sample</button>
        <button type="button" className="px-btn" onClick={measurePair} disabled={sample?.busy || pair?.busy}>Run two at once</button>
        <button type="button" className="px-btn" onClick={onClose}>Close</button>
      </p>
    </section>
  );
}
