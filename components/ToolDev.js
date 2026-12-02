"use client";
import { useState } from "react";

/* ---------------------------------------------------------------------------
   TOOLS/ — DEV.TXT

   A regular expression tester and a unit converter. The pattern is compiled by
   the window, never by the server, and a bad pattern is an error on the line
   below the box rather than a page that stops answering.

   A unit converts to its base: a pixel is a pixel, a rem is sixteen of them, and
   Celsius is the one family that is not a factor but an offset.
   --------------------------------------------------------------------------- */

const UNITS = {
  Length: { px: 1, rem: 16, em: 16, pt: 1.3333, cm: 37.7953 },
  Distance: { m: 1, km: 1000, mi: 1609.34, nmi: 1852, ft: 0.3048 },
  Mass: { kg: 1, g: 0.001, lb: 0.453592, oz: 0.0283495, st: 6.35029 },
};

const FLAGS = ["g", "i", "m", "s", "u", "y"];

function convert(category, from, to, value) {
  if (category === "Temperature") {
    const celsius = from === "C" ? value : from === "F" ? (value - 32) / 1.8 : value - 273.15;
    if (to === "C") return celsius;
    if (to === "F") return celsius * 1.8 + 32;
    return celsius + 273.15;
  }
  const table = UNITS[category];
  return (value * table[from]) / table[to];
}

export default function ToolDev({ say }) {
  const [pattern, setPattern] = useState("");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState("");
  const [category, setCategory] = useState("Length");
  const [value, setValue] = useState("16");
  const [from, setFrom] = useState("rem");
  const [to, setTo] = useState("px");
  const [copied, setCopied] = useState("");

  let matches = [];
  let error = "";
  if (pattern && text) {
    try {
      const all = new RegExp(pattern, flags.includes("g") ? flags : `g${flags}`);
      matches = [...text.matchAll(all)].slice(0, 200).map((hit) => hit[0]);
    } catch (err) {
      error = String(err && err.message ? err.message : err);
    }
  }

  const units = category === "Temperature" ? ["C", "F", "K"] : Object.keys(UNITS[category]);
  const result = Number.isFinite(Number(value))
    ? convert(category, units.includes(from) ? from : units[0], units.includes(to) ? to : units[units.length - 1], Number(value))
    : null;

  const copy = async (content, which) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(which);
      setTimeout(() => setCopied(""), 1400);
    } catch {
      setCopied("no-clipboard");
    }
  };

  return (
    <div className="px-game tool">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>DEV.TXT</b>
        <span>regex and units</span>
      </div>

      <div className="tool-block">
        <label className="tool-label" htmlFor="tool-dev-pattern">Regex</label>
        <div className="tool-row">
          <input
            id="tool-dev-pattern"
            className="tool-input"
            value={pattern}
            onChange={(event) => setPattern(event.target.value)}
            placeholder="\\b(queue|grass)\\b"
            spellCheck="false"
          />
          <span className="tool-flags" role="group" aria-label="Regex flags">
            {FLAGS.map((flag) => (
              <button
                key={flag}
                type="button"
                className="px-btn"
                aria-pressed={flags.includes(flag)}
                onClick={() => {
                  setFlags((current) => (current.includes(flag) ? current.replace(flag, "") : current + flag));
                  say?.(`${flag} ${flags.includes(flag) ? "off" : "on"}.`);
                }}
              >
                {flag}
              </button>
            ))}
          </span>
        </div>
        <label className="tool-label" htmlFor="tool-dev-text">Test text</label>
        <textarea
          id="tool-dev-text"
          className="tool-area"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={5}
          spellCheck="false"
          placeholder="One more queue. Touch grass."
        />
        {error ? (
          <p className="tool-error" role="status">{error}</p>
        ) : (
          <p className="tool-meta">
            {matches.length} match{matches.length === 1 ? "" : "es"}
            {matches.length ? `: ${matches.slice(0, 12).join(" · ")}${matches.length > 12 ? " …" : ""}` : ""}
          </p>
        )}
      </div>

      <div className="tool-block">
        <label className="tool-label" htmlFor="tool-dev-value">Unit</label>
        <div className="tool-row">
          <select className="tool-input" value={category} onChange={(event) => {
            const next = event.target.value;
            setCategory(next);
            const keys = next === "Temperature" ? ["C", "F", "K"] : Object.keys(UNITS[next]);
            setFrom(keys[0]);
            setTo(keys[keys.length - 1]);
          }}>
            {["Length", "Distance", "Mass", "Temperature"].map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <input
            id="tool-dev-value"
            className="tool-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            inputMode="decimal"
          />
          <select className="tool-input" value={from} onChange={(event) => setFrom(event.target.value)} aria-label="From">
            {units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
          </select>
          <select className="tool-input" value={to} onChange={(event) => setTo(event.target.value)} aria-label="To">
            {units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
          </select>
        </div>
        {result === null ? (
          <p className="tool-error" role="status">A value is a number.</p>
        ) : (
          <div className="tool-row">
            <span className="tool-badge">{Number(result.toFixed(4))} {to}</span>
            <button type="button" className="px-btn" onClick={() => copy(String(Number(result.toFixed(4))), "unit")}>
              {copied === "unit" ? "Copied" : "Copy"}
            </button>
          </div>
        )}
        <p className="tool-note">
          A length here is a CSS length: 16 pixels to the rem, 96 to the inch.
          Nothing past the decimal is rounded more than four places.
        </p>
      </div>
    </div>
  );
}
