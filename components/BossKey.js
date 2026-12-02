"use client";
import { useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   LOOK_BUSY.XLS — the boss key

   F9 covers the desktop with a spreadsheet that is not real, because the thing
   that is loading in the other window is not work either. F9 or Esc goes back;
   any other key is swallowed, so a stray key never gives it away down here and
   never fires a desktop shortcut underneath it.

   Pretending to be busy is the whole joke: the numbers are invented, and the one
   honest line is at the bottom.
   --------------------------------------------------------------------------- */

const SHEET = [
  ["Quarterly forecast", "FY26", "Edits", "Streams", "Delta"],
  ["Q1", "31,400", "42", "18", "+4.2%"],
  ["Q2", "38,900", "51", "21", "+8.1%"],
  ["Q3", "41,050", "39", "24", "+2.4%"],
  ["Q4 (budget)", "46,700", "60", "26", "+11.8%"],
  ["Total", "158,050", "192", "89", "+6.7%"],
  ["Contingency", "12,000", "—", "—", "—"],
  ["Actually spent", "4,100", "12", "6", "not yet"],
];

export default function BossKey({ onClose }) {
  const root = useRef(null);
  // A forecast that is already finished looks like a file. One that is being
  // typed looks like work, which is the whole point of it.
  const [revealed, setRevealed] = useState(1);

  // An overlay takes the keyboard with it and gives it back: the thing that was
  // focused before the desk was covered is what gets focus when it is uncovered.
  useEffect(() => {
    const from = document.activeElement;
    const el = root.current;
    if (el) el.focus({ preventScroll: true });
    return () => {
      if (from && from.isConnected) from.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setRevealed((rows) => Math.min(SHEET.length, rows + 1)), 420);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "F9" || event.key === "Escape" || event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      // Everything else is swallowed: a keyboard in a spreadsheet that does not
      // exist is safer than one firing the shell's shortcuts behind it.
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="px-boss" ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Quarterly forecast spreadsheet">
      <div className="px-boss-bar">
        <span>LOOK_BUSY.XLS</span>
        <span>read-only · not real</span>
      </div>
      <table className="px-boss-sheet">
        <thead>
          <tr>{SHEET[0].map((cell) => <th key={cell}>{cell}</th>)}</tr>
        </thead>
        <tbody>
          {SHEET.slice(1, revealed).map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) => (i === 0 ? <th key={i}>{cell}</th> : <td key={i}>{cell}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
      {revealed < SHEET.length && (
        <p className="px-boss-note" role="status">Still typing&hellip; nobody asked for this either.</p>
      )}
      <p className="px-boss-note">F9 or Esc returns you to the thing that actually matters.</p>
    </div>
  );
}
