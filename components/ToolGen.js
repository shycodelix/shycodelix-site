"use client";
import { useEffect, useRef, useState } from "react";
import { passwordStrength } from "../lib/nerd";

/* ---------------------------------------------------------------------------
   TOOLS/ — GENERATE.EXE

   Four generators, all from `crypto`: a UUID, a password, a slug, and a focus
   timer that is one interval rather than a countdown of chained timeouts.

   A password is drawn from `crypto.getRandomValues`, not from `Math.random`:
   one of those is a password and the other is a suggestion.
   --------------------------------------------------------------------------- */

const POOLS = {
  abc: "abcdefghijkmnopqrstuvwxyz",
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  digits: "23456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?",
};

function draw(pool, length) {
  if (!pool) return "";
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return [...bytes].map((value) => pool[value % pool.length]).join("");
}

function uuid() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

function slug(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function clock(seconds) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

// Four bars, and the reasons underneath: a score on its own is a mood, so the
// line under it says which bits or which habit earned it.
function Meter({ result }) {
  return (
    <div className="tool-meter" data-score={result.score}>
      <div className="tool-meter-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => <span key={index} data-on={index < result.score} />)}
      </div>
      <p className="tool-meta">{result.label} · {result.bits} bits · {result.classes} kinds of character</p>
      <p className="tool-note">{result.notes[0]}</p>
      <p className="tool-note">{result.quip}</p>
    </div>
  );
}

export default function ToolGen({ say, beep }) {
  const [uuidValue, setUuidValue] = useState("");
  const [password, setPassword] = useState("");
  const [length, setLength] = useState("20");
  const [use, setUse] = useState({ upper: true, digits: true, symbols: true });
  const [text, setText] = useState("");
  const [minutes, setMinutes] = useState("25");
  const [left, setLeft] = useState(0);
  const [phase, setPhase] = useState("idle");
  const [copied, setCopied] = useState("");
  const [check, setCheck] = useState("");
  const bar = useRef(null);

  const total = Math.max(1, Math.round((Number(minutes) || 25) * 60));

  useEffect(() => {
    if (phase !== "live") return undefined;
    const tick = setInterval(() => {
      // A focus timer should not spend the focus of a tab that is hidden.
      if (document.hidden) return;
      setLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(tick);
  }, [phase]);

  useEffect(() => {
    if (phase !== "live" || left > 0) return;
    setPhase("done");
    beep?.(880);
    say?.("Time. Go outside. The timer is not a queue.");
  }, [left, phase, beep, say]);

  useEffect(() => {
    if (bar.current) bar.current.style.transform = `scaleX(${phase === "idle" ? 0 : left / total})`;
  }, [left, total, phase]);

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

  const pool = [
    POOLS.abc,
    use.upper ? POOLS.upper : "",
    use.digits ? POOLS.digits : "",
    use.symbols ? POOLS.symbols : "",
  ].join("");

  const strength = passwordStrength(password);
  const checked = passwordStrength(check);

  return (
    <div className="px-game tool">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>GENERATE.EXE</b>
        <span>crypto, not Math.random</span>
      </div>

      <div className="tool-row">
        <button type="button" className="px-btn primary" onClick={() => { setUuidValue(uuid()); say?.("A UUID, from the browser's own crypto."); }}>
          Generate a UUID
        </button>
        {uuidValue && (
          <button type="button" className="px-btn" onClick={() => copy(uuidValue, "uuid")}>
            {copied === "uuid" ? "Copied" : uuidValue}
          </button>
        )}
      </div>

      <div className="tool-block">
        <label className="tool-label" htmlFor="tool-gen-length">Password ({length} characters)</label>
        <input
          id="tool-gen-length"
          className="tool-input"
          type="range"
          min="8"
          max="64"
          value={length}
          onChange={(event) => setLength(event.target.value)}
        />
        <div className="tool-row">
          {[["upper", "A-Z"], ["digits", "0-9"], ["symbols", "symbols"]].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="px-btn"
              aria-pressed={use[key]}
              onClick={() => setUse((current) => ({ ...current, [key]: !current[key] }))}
            >
              {label}
            </button>
          ))}
          <button type="button" className="px-btn primary" onClick={() => setPassword(draw(pool, Math.max(8, Math.min(64, Number(length) || 20))))}>
            Generate
          </button>
        </div>
        {password && (
          <button type="button" className="px-btn" onClick={() => copy(password, "password")}>
            {copied === "password" ? "Copied" : password}
          </button>
        )}
        {password && <Meter result={strength} />}
      </div>

      <div className="tool-block">
        <label className="tool-label" htmlFor="tool-gen-check">Check a password you already have</label>
        <input
          id="tool-gen-check"
          className="tool-input"
          value={check}
          onChange={(event) => setCheck(event.target.value)}
          placeholder="Type one you were about to reuse"
          spellCheck="false"
          autoComplete="off"
        />
        {check && <Meter result={checked} />}
      </div>

      <div className="tool-block">
        <label className="tool-label" htmlFor="tool-gen-slug">Slug</label>
        <input
          id="tool-gen-slug"
          className="tool-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="A title becomes a slug"
        />
        {text && (
          <button type="button" className="px-btn" onClick={() => copy(slug(text), "slug")}>
            {copied === "slug" ? "Copied" : slug(text) || "nothing left of that"}
          </button>
        )}
      </div>

      <div className="tool-block">
        <label className="tool-label" htmlFor="tool-gen-minutes">Focus timer (minutes)</label>
        <input
          id="tool-gen-minutes"
          className="tool-input"
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
          inputMode="numeric"
        />
        <p className="tool-clock" role="timer" aria-live="off">{clock(left)}</p>
        <div className="tool-bar" aria-hidden="true"><i ref={bar} /></div>
        <div className="tool-row">
          <button
            type="button"
            className="px-btn primary"
            onClick={() => {
              if (phase === "live") {
                setPhase("paused");
                return;
              }
              if (phase !== "paused") setLeft(total);
              setPhase("live");
            }}
          >
            {phase === "live" ? "Pause" : phase === "paused" ? "Resume" : "Start"}
          </button>
          <button
            type="button"
            className="px-btn"
            onClick={() => { setPhase("idle"); setLeft(0); }}
          >
            Reset
          </button>
          <span className="tool-meta">{phase === "done" ? "Done. It is not a queue." : `${total / 60} minutes`}</span>
        </div>
      </div>

      <p className="tool-note">
        Every value comes from `crypto`: a UUID, a password and a slug never leave
        this window, and the timer keeps its word.
      </p>
    </div>
  );
}
