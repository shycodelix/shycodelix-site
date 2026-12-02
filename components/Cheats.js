"use client";
import { useEffect, useRef } from "react";

/* ---------------------------------------------------------------------------
   GOD_MODE.SYS

   The cheat that turns the shell rainbow explains itself here: the code, the
   keys and the two gestures that are not obvious. It is the one window that is
   opened by a cheat, so a code found by accident can still be learned, and a
   window that lists F9 does not become a window that only knows F9.
   --------------------------------------------------------------------------- */

const CHEATS = [
  ["↑ ↑ ↓ ↓ ← → ← → B A", "GOD MODE. The shell goes rainbow, ShyBot obeys, and the pixel badge appears."],
  ["F9", "LOOK_BUSY.XLS. The desk becomes a forecast nobody asked for. F9 or Esc comes back."],
  ["F1", "Clippy.exe, the helper that will not take the hint."],
  ["Ctrl + Shift + Esc", "Task Manager. Windows Update cannot be ended, and never could."],
  ["Ctrl + Alt + Del", "Stops the machine, still. Esc or Enter reboots it."],
  ["Press the clock", "The time becomes the date, the way 2001 did it."],
  ["Drag to an edge", "Half of the desk; to the top, all of it. The dashed zone says where."],
  ["Alt + Tab, Alt + 1–9", "Cycle the stack, or jump straight to the nth window."],
];

export default function Cheats({ close }) {
  // An overlay takes the keyboard with it and gives it back.
  const root = useRef(null);
  useEffect(() => {
    const from = document.activeElement;
    const el = root.current;
    if (el) el.focus({ preventScroll: true });
    return () => {
      if (from && from.isConnected) from.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="px-game tools" ref={root} tabIndex={-1}>
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>GOD_MODE.SYS</b>
        <span>found, not documented</span>
      </div>

      <p className="tools-copy">
        You found the code, so here is the rest of it. Every one of these is in
        the shell already; none of them is a feature anybody promised.
      </p>

      <dl className="tool-grid">
        {CHEATS.map(([key, note]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{note}</dd>
          </div>
        ))}
      </dl>

      <button type="button" className="px-btn primary" onClick={() => close("godmode")}>
        Fine. Turn the rainbow off
      </button>

      <p className="tools-note">
        A cheat that only turns the shell rainbow is a cheat used once; a cheat
        that tells you the others is a cheat you come back to.
      </p>
    </div>
  );
}
