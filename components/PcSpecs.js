"use client";
import { gear, profile } from "../app/data";

/* ---------------------------------------------------------------------------
   PC_SPECS.SYS

   The rig the stream actually runs on, read from the same gear record the reader
   prints. It is the honest answer to "what do you stream with", in a window that
   looks like a hardware monitor.
   --------------------------------------------------------------------------- */

export default function PcSpecs() {
  const pc = gear.PC || [];
  const peripherals = gear.Peripherals || [];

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
