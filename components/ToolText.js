"use client";
import { useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   TOOLS/ — TEXT.TXT

   Cases, counts and a timestamp. A pasted paragraph is counted, a duration is
   stamped, and both are one copy away. Nothing is sent anywhere: the clipboard
   is the whole export.
   --------------------------------------------------------------------------- */

const CASES = [
  ["upper", "UPPER"],
  ["lower", "lower"],
  ["title", "Title Case"],
  ["sentence", "Sentence case"],
];

function toCase(text, mode) {
  if (mode === "upper") return text.toUpperCase();
  if (mode === "lower") return text.toLowerCase();
  if (mode === "title") {
    return text.replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
  }
  return text
    .toLowerCase()
    .replace(/(^\s*\w|[.!?]\s+\w)/g, (hit) => hit.toUpperCase());
}

// "83", "1:23", "01:02:03" all mean seconds.
function secondsOf(raw) {
  const parts = String(raw).trim().split(":").filter((part) => part.length);
  if (!parts.length || parts.length > 3) return NaN;
  const numbers = parts.map((part) => Number(part));
  if (numbers.some((value) => !Number.isFinite(value) || value < 0)) return NaN;
  return numbers.reduce((total, value) => total * 60 + value, 0);
}

function clockOf(seconds) {
  const whole = Math.max(0, Math.round(seconds));
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const pad = (value) => String(value).padStart(2, "0");
  return {
    short: `${pad(m)}:${pad(s)}`,
    long: `${pad(h)}:${pad(m)}:${pad(s)}`,
    clip: `${pad(h)}:${pad(m)}:${pad(s)},000`,
  };
}

export default function ToolText({ say }) {
  const [text, setText] = useState("");
  const [stamp, setStamp] = useState("");
  const [copied, setCopied] = useState("");

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines = text ? text.split("\n").length : 0;
  const seconds = secondsOf(stamp);
  const time = Number.isFinite(seconds) ? clockOf(seconds) : null;

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(""), 1400);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
    } catch {
      setCopied("no-clipboard");
    }
  };

  return (
    <div className="px-game tool">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>TEXT.TXT</b>
        <span>case, counts, timestamps</span>
      </div>

      <label className="tool-label" htmlFor="tool-text-in">Text</label>
      <textarea
        id="tool-text-in"
        className="tool-area"
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={6}
        spellCheck="false"
      />

      <p className="tool-meta">
        {words} words · {text.length} characters · {text.replace(/\s/g, "").length} without spaces · {lines} lines
        {words > 0 && ` · ~${Math.max(1, Math.ceil(words / 240))} min read`}
      </p>

      <div className="tool-row">
        {CASES.map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            className="px-btn"
            onClick={() => { setText((current) => toCase(current, mode)); say?.(`${label}. Bold choice.`); }}
          >
            {label}
          </button>
        ))}
        <button type="button" className="px-btn" disabled={!text} onClick={() => copy(text, "text")}>
          {copied === "text" ? "Copied" : "Copy text"}
        </button>
      </div>

      <div className="tool-stamp">
        <label className="tool-label" htmlFor="tool-stamp">Duration: 83, 1:23 or 01:02:03</label>
        <input
          id="tool-stamp"
          className="tool-input"
          value={stamp}
          onChange={(event) => setStamp(event.target.value)}
          inputMode="text"
          spellCheck="false"
          placeholder="01:23"
        />
        {time ? (
          <div className="tool-row">
            {[["short", time.short], ["long", time.long], ["clip", time.clip]].map(([key, value]) => (
              <button key={key} type="button" className="px-btn" onClick={() => copy(value, key)}>
                {copied === key ? "Copied" : value}
              </button>
            ))}
          </div>
        ) : (
          <p className="tool-error" role="status">
            {stamp.trim() ? "That is not a duration. Seconds, or mm:ss, or hh:mm:ss." : "A clip stamp is hh:mm:ss,mmm."}
          </p>
        )}
      </div>

      <p className="tool-note">
        Every count is a count of what is in the box: nothing is uploaded, and
        nothing is saved after the window closes.
      </p>
    </div>
  );
}
