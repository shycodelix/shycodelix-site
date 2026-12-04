"use client";
import { useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   MEMES/ — SKULLMUG_TV.EXE

   Seven seconds of deadpan, in low-poly. A faceted skull with a mug for a head
   reads one line at a time in a survival-horror dialogue box, and every line is
   the joke at its own expense: nothing here claims to be useful, and nothing in
   `TOOLS/` claims to be a joke.

   Nothing is uploaded and nothing is fetched. The only thing kept is which
   stickers this browser has already seen, and it is kept here, not sent.
   --------------------------------------------------------------------------- */

const LINES = [
  ["xx_skull_mug_xx", "You opened me. I respect that. I would not have."],
  ["xx_skull_mug_xx", "This mug holds one (1) emotion, and it is lukewarm."],
  ["MUG.exe", "PRESS X TO PONDER. You pressed something. I felt it."],
  ["xx_skull_mug_xx", "My polygon count is 41. My self-esteem is 3."],
  ["MEMORY CARD", "Save failed. The card is corrupted, emotionally."],
  ["xx_skull_mug_xx", "I was rendered at 320 by 240 and I am still the main character."],
  ["MUG.exe", "That is the whole skit. There is no second disc."],
];

const STICKERS = [
  ["ponder", "PRESS X TO PONDER", 2],
  ["lukewarm", "LUKEWARM (1 EMOTION)", 1],
  ["corrupt", "MEMORY CARD CORRUPTED (EMOTIONALLY)", 4],
];

const KEY = "shycodelix.skullmug.v1";

export default function SkullMug({ onBack }) {
  const [at, setAt] = useState(0);
  const [typed, setTyped] = useState(0);
  const [seen, setSeen] = useState(0);
  const [found, setFound] = useState([]);
  const timer = useRef(null);

  // The count is this browser's own; it never leaves the tab.
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) || "null");
      setSeen(Number(stored?.seen) || 0);
      setFound(Array.isArray(stored?.found) ? stored.found.filter((id) => STICKERS.some(([known]) => known === id)) : []);
    } catch {}
  }, []);

  const keep = (nextSeen, nextFound) => {
    try { localStorage.setItem(KEY, JSON.stringify({ seen: nextSeen, found: nextFound })); } catch {}
  };

  const line = LINES[at];

  // One glyph at a time, the way a low-bit voice would read it out: a line that
  // appeared whole is a line that arrived without being said.
  useEffect(() => {
    clearInterval(timer.current);
    setTyped(0);
    const text = line ? line[1] : "";
    if (!text) return undefined;
    timer.current = setInterval(() => {
      setTyped((value) => {
        if (value >= text.length) {
          clearInterval(timer.current);
          return value;
        }
        return value + 1;
      });
    }, 26);
    return () => clearInterval(timer.current);
  }, [at]);

  // X, Enter and Space ponder; the button does the same thing for a pointer.
  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "");
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== "x" && event.key !== "X" && event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      ponder();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function ponder() {
    if (at >= LINES.length - 1) {
      setAt(0);
      return;
    }
    setAt((value) => value + 1);
  }

  function keepSticker(id) {
    if (found.includes(id)) return;
    const next = [...found, id];
    const nextSeen = seen + 1;
    setFound(next);
    setSeen(nextSeen);
    keep(nextSeen, next);
  }

  const full = typed >= (line ? line[1].length : 0);

  return (
    <div className="wb sm">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← MEMES</button>
        <b>SKULLMUG_TV.EXE</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="sm-stage" aria-label="A low-poly skull with a mug for a head, in a small room">
        <div className="sm-angle">
          <div className="sm-tv" aria-hidden="true">
            <i className="sm-skull" />
            <i className="sm-mug" />
            <i className="sm-room" />
          </div>
        </div>
      </div>

      <div className="sm-box" role="status" aria-live="polite">
        <b>{line ? line[0] : ""}</b>
        <p>{line ? line[1].slice(0, typed) : ""}<span className="sm-caret" aria-hidden="true">{full ? "" : "▌"}</span></p>
      </div>

      <div className="wb-row">
        <button type="button" className="px-btn" onClick={ponder}>
          {at >= LINES.length - 1 ? "Start it again" : "Press X to ponder"}
        </button>
        <button type="button" className="px-btn" onClick={() => setAt(0)}>Rewind the disc</button>
      </div>

      <p className="wb-note">Memory card · {seen} scene{seen === 1 ? "" : "s"} pondered · nothing stored anywhere else.</p>
      <div className="sm-stickers">
        {STICKERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="px-btn"
            aria-pressed={found.includes(id)}
            onClick={() => keepSticker(id)}
          >
            {found.includes(id) ? label : "Locked sticker"}
          </button>
        ))}
      </div>
      <p className="wb-note">
        Seven lines, quarantined in `MEMES/`. Nothing in this window can reach
        `TOOLS/`, and nothing in `TOOLS/` can open this one.
      </p>
    </div>
  );
}
