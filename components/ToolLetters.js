"use client";
import { useRef, useState } from "react";
import { braille, fromMorse, morse, nato } from "../lib/nerd";

/* ---------------------------------------------------------------------------
   TOOLS/ — LETTERS.TXT

   The alphabet, four ways: the cases a string is written in, the glyphs a
   keyboard hides, Morse (with the beep it is supposed to have) and the two
   alphabets that spell things out — NATO and Braille.

   The beep is a square wave on the visitor's own audio context, made by a click
   and closed when the line ends. Nothing is recorded and nothing is played on
   arrival.
   --------------------------------------------------------------------------- */

const TABS = ["Case", "Glyphs", "Morse", "Spell"];

const GLYPHS = [
  ["Arrows", "← ↑ → ↓ ↔ ↕ ⇐ ⇒ ⇔ ↗ ↘ ↖ ↙ ⤴ ⤵ ⟶ ⟵ ⇧ ⇩"],
  ["Punctuation", "— – … · • ‽ ¡ ¿ « » “ ” ‘ ’ † ‡ § ¶"],
  ["Maths", "± × ÷ ≈ ≠ ≤ ≥ ∞ √ ∑ ∏ ∫ ∂ ∆ π Ω µ ° ‰ ‱"],
  ["Currency", "$ € £ ¥ ₱ ₩ ₹ ₽ ₿ ¢ ¤"],
  ["Shapes", "■ □ ▲ △ ▼ ▽ ◆ ◇ ○ ● ★ ☆ ✓ ✗ ✔ ✘"],
  ["Marks", "© ® ™ ♥ ♦ ♣ ♠ ♪ ♫ ☀ ☁ ☂ ☎ ✂ ✎ ⌘ ⌥ ↵ ⏎"],
  ["Blocks", "█ ▓ ▒ ░ ▄ ▀ ▌ ▐ ▖ ▗ ▘ ▝"],
  ["Fractions", "½ ⅓ ¼ ¾ ⅔ ⅛ ⅜ ⅝ ⅞ ⅙ ⅚ ⅕"],
];

const words = (text) => String(text)
  .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
  .toLowerCase()
  .split(/[^a-z0-9]+/)
  .filter(Boolean);

const CASES = [
  ["lowercase", (text) => text.toLowerCase()],
  ["UPPERCASE", (text) => text.toUpperCase()],
  ["Title Case", (text) => text.replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase())],
  ["Sentence case", (text) => text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (found) => found.toUpperCase())],
  ["camelCase", (text) => words(text).map((word, index) => (index ? word[0].toUpperCase() + word.slice(1) : word)).join("")],
  ["snake_case", (text) => words(text).join("_")],
  ["kebab-case", (text) => words(text).join("-")],
  ["CONSTANT_CASE", (text) => words(text).join("_").toUpperCase()],
  ["slug", (text) => words(text).join("-")],
];

export default function ToolLetters({ onBack }) {
  const [tab, setTab] = useState("Case");
  const [text, setText] = useState("shy* — operations, production, content");
  const [code, setCode] = useState("... .... -.-- / .. ... / ... .... -.--");
  const [decode, setDecode] = useState(false);
  const [filter, setFilter] = useState("");
  const [note, setNote] = useState("");
  const audio = useRef(null);

  const copy = async (value, said) => {
    try {
      await navigator.clipboard.writeText(value);
      setNote(said);
    } catch {
      setNote("This browser will not copy without a click on the field itself.");
    }
  };

  // One square wave, keyed on and off in the pattern's own rhythm: a dot is one
  // unit, a dash is three, and the gaps are the spaces between them.
  function beep(pattern) {
    const value = String(pattern || "").trim();
    if (!value) {
      setNote("There is nothing to sound out yet.");
      return;
    }
    const Audio = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
    if (!Audio) {
      setNote("This browser has no audio context to beep with.");
      return;
    }
    if (!audio.current) audio.current = new Audio();
    const context = audio.current;
    if (context.state === "suspended") context.resume?.();
    const unit = 0.09;
    let time = context.currentTime + 0.05;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = 620;
    gain.gain.value = 0;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(time);
    for (const symbol of value) {
      if (symbol === "." || symbol === "-") {
        const length = symbol === "." ? unit : unit * 3;
        gain.gain.setValueAtTime(0.14, time);
        gain.gain.setValueAtTime(0, time + length);
        time += length + unit;
      } else if (symbol === " ") {
        time += unit * 2;
      } else if (symbol === "/") {
        time += unit * 6;
      }
    }
    oscillator.stop(time + 0.05);
    setNote(`Keyed at ${Math.round(620)} Hz. The browser's own oscillator, not a recording.`);
  }

  const pattern = decode ? code : morse(text);
  const reading = decode ? fromMorse(code) : morse(text);

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>LETTERS.TXT</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row" role="group" aria-label="Letters tabs">
        {TABS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      {tab === "Case" && (
        <>
          <label className="tool-label" htmlFor="lt-text">Text</label>
          <textarea id="lt-text" className="tool-area" value={text} onChange={(event) => setText(event.target.value)} rows={4} spellCheck="false" />
          <table className="wb-table">
            <thead><tr><th>Form</th><th>Result</th><th /></tr></thead>
            <tbody>
              {CASES.map(([label, run]) => {
                const result = run(text);
                return (
                  <tr key={label}>
                    <th>{label}</th>
                    <td><code>{result || " "}</code></td>
                    <td><button type="button" className="px-btn" onClick={() => copy(result, `${label} copied.`)}>Copy</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="wb-note">A slug drops everything that is not a letter or a digit, which is why two headings can become one address.</p>
        </>
      )}

      {tab === "Glyphs" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="lt-filter" style={{ flex: "0 0 auto" }}>Find</label>
            <input id="lt-filter" className="tool-input" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="arrow, money, block…" />
            {filter && <button type="button" className="px-btn" onClick={() => setFilter("")}>Clear</button>}
          </div>
          {GLYPHS
            .filter(([name]) => !filter || name.toLowerCase().includes(filter.toLowerCase()))
            .map(([name, set]) => (
              <div key={name}>
                <h3 className="wb-h3">{name}</h3>
                <div className="wb-pills">
                  {set.split(/\s+/).filter(Boolean).map((glyph) => (
                    <button key={`${name}-${glyph}`} type="button" className="wb-pill" onClick={() => copy(glyph, `${glyph} copied.`)}>
                      {glyph}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          {!GLYPHS.some(([name]) => !filter || name.toLowerCase().includes(filter.toLowerCase())) && (
            <p className="wb-note" role="status">No group matches “{filter}”.</p>
          )}
        </>
      )}

      {tab === "Morse" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="lt-decode" style={{ flex: "0 0 auto" }}>
              <input id="lt-decode" type="checkbox" checked={decode} onChange={(event) => setDecode(event.target.checked)} /> Reading a code
            </label>
            <button type="button" className="px-btn" onClick={() => copy(reading, "Copied.")}>Copy</button>
            <button type="button" className="px-btn" onClick={() => beep(pattern)}>Beep it</button>
          </div>
          <label className="tool-label" htmlFor="lt-out">{decode ? "Code in" : "Text in"}</label>
          <textarea
            id="lt-out"
            className="tool-area"
            value={decode ? code : text}
            onChange={(event) => (decode ? setCode(event.target.value) : setText(event.target.value))}
            rows={4}
            spellCheck="false"
          />
          <label className="tool-label" htmlFor="lt-code">{decode ? "Text" : "Code"}</label>
          <textarea id="lt-code" className="tool-area" readOnly rows={4} value={reading} spellCheck="false" />
          <p className="wb-note">Letters are separated by a space, words by a slash. A symbol the table does not hold is left out rather than guessed.</p>
        </>
      )}

      {tab === "Spell" && (
        <>
          <label className="tool-label" htmlFor="lt-spell">Text</label>
          <input id="lt-spell" className="tool-input" value={text} onChange={(event) => setText(event.target.value)} spellCheck="false" />
          <h3 className="wb-h3">NATO phonetic</h3>
          <p className="wb-band" style={{ fontSize: "0.85rem", background: "#f4f1e4" }}>{nato(text)}</p>
          <button type="button" className="px-btn" onClick={() => copy(nato(text), "Phonetic spelling copied.")}>Copy the spelling</button>
          <h3 className="wb-h3">Braille, grade 1</h3>
          <p className="wb-band" style={{ fontSize: "1.15rem", background: "#f4f1e4" }}>{braille(text)}</p>
          <button type="button" className="px-btn" onClick={() => copy(braille(text), "Braille copied.")}>Copy the cells</button>
          <p className="wb-note">Braille is drawn with Unicode cells rather than dots on a grid, so it copies as text and reads as text.</p>
        </>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
