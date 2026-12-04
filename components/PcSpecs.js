"use client";
import { useEffect, useState } from "react";
import { gear, profile } from "../app/data";
import { engineLabel, engineState } from "../lib/wasm/client";

/* ---------------------------------------------------------------------------
   PC_SPECS.SYS

   The rig the stream actually runs on, read from the same gear record the reader
   prints. It is the honest answer to "what do you stream with", in a window that
   looks like a hardware monitor.

   The Engine row is the same discipline as the RAM count in the tray: it reads
   the machine that is answering (the Rust module, the JS fallback in a worker,
   or this thread), not a number chosen to look good.
   --------------------------------------------------------------------------- */

export default function PcSpecs() {
  const pc = gear.PC || [];
  const peripherals = gear.Peripherals || [];
  const [engine, setEngine] = useState(() => engineState());

  useEffect(() => {
    const update = () => setEngine(engineState());
    window.addEventListener("shy:engine", update);
    update();
    return () => window.removeEventListener("shy:engine", update);
  }, []);

  return (
    <div className="px-game specs">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>@shycodelix · stream rig</b>
        <span>all systems nominal</span>
      </div>

      <div className="specs-meter" aria-hidden="true">
        <i style={{ width: "78%" }} />
        <span>GPU 78% · one scene, five sources</span>
      </div>

      <div className="specs-cols">
        <div>
          <p className="px-label">The machine</p>
          <dl className="specs-rows">
            {pc.map(([key, value]) => (
              <div key={key}><dt>{key}</dt><dd>{value}</dd></div>
            ))}
            <div>
              <dt>Engine</dt>
              <dd>
                {engineLabel(engine.engine)}
                {engine.last ? ` · ${engine.last.ms}ms` : ""}
              </dd>
            </div>
          </dl>
        </div>
        <div>
          <p className="px-label">Peripherals</p>
          <dl className="specs-rows">
            {peripherals.map(([key, value]) => (
              <div key={key}><dt>{key}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </div>
      </div>

      <p className="px-help">
        Same record the reader prints in Setup, and the same rig behind every clip in{" "}
        <b>{profile.name}</b>&rsquo;s archive. Dota 2 on the side, at a resolution the 2060 can still
        survive.
      </p>
    </div>
  );
}
