"use client";
import { useEffect, useState } from "react";
import { engineLabel, engineName, preload } from "../lib/wasm/client";

/* ---------------------------------------------------------------------------
   Which engine the workbench is on.

   Two things can be true and they are worth telling apart: the Rust module is in
   the build and answering, or the same operations are running from the JS file
   inside the same worker. A visitor who drags a 12 MP photograph into RASTER
   gets the timing in the tool window either way; this is the badge that says
   what did the work, so a slow first run is a fact rather than a mystery.

   It also starts the worker on mount. The first file then arrives at a thread
   that has already decided what it is.
   --------------------------------------------------------------------------- */

export default function EngineBadge() {
  const [engine, setEngine] = useState(() => engineName());

  useEffect(() => {
    const update = () => setEngine(engineName());
    window.addEventListener("shy:engine", update);
    preload();
    update();
    return () => window.removeEventListener("shy:engine", update);
  }, []);

  return (
    <span
      className="tools-engine"
      data-engine={engine}
      title="Where the tool work runs. Nothing leaves this tab either way."
    >
      {engineLabel(engine)}
    </span>
  );
}
