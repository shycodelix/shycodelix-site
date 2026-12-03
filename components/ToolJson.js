"use client";
import { useEffect, useMemo, useState } from "react";
import { jsonCheck } from "../lib/nerd";

/* ---------------------------------------------------------------------------
   TOOLS/ — JSON.TXT

   One text box in, one text box out, and a diff of two blocks. Everything is
   local: no request, no key, and nothing is pasted into a server. A file that
   cannot be parsed says which line and column instead of failing silently.
   --------------------------------------------------------------------------- */

const CAP = 300;

function diffLines(leftText, rightText) {
  const left = leftText.split("\n").slice(0, CAP);
  const right = rightText.split("\n").slice(0, CAP);
  const m = left.length;
  const n = right.length;
  // LCS from the back, so the walk below can run forwards.
  const table = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      table[i][j] = left[i] === right[j]
        ? table[i + 1][j + 1] + 1
        : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const rows = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (left[i] === right[j]) {
      rows.push({ sign: " ", text: left[i] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      rows.push({ sign: "-", text: left[i] });
      i += 1;
    } else {
      rows.push({ sign: "+", text: right[j] });
      j += 1;
    }
  }
  while (i < m) { rows.push({ sign: "-", text: left[i] }); i += 1; }
  while (j < n) { rows.push({ sign: "+", text: right[j] }); j += 1; }
  return rows;
}

export default function ToolJson({ say, handoff }) {
  const [text, setText] = useState(handoff?.text || "");
  const [other, setOther] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [compare, setCompare] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (!handoff?.token) return;
    setText(handoff.text || "");
    setOutput("");
    setError("");
    setOther("");
  }, [handoff?.token]);

  const diff = useMemo(() => (compare ? diffLines(text, other) : []), [compare, text, other]);
  const added = diff.filter((row) => row.sign === "+").length;
  const removed = diff.filter((row) => row.sign === "-").length;

  // Validity is read as the block is written, not when a button is pressed: a
  // brace that closes the wrong object is worth knowing about before formatting.
  const live = useMemo(() => jsonCheck(text), [text]);
  const otherLive = useMemo(() => (compare ? jsonCheck(other) : null), [compare, other]);

  const run = (mode) => {
    setError("");
    setCopied("");
    if (!text.trim()) {
      setOutput("");
      setError("Paste something first. Anything at all.");
      return;
    }
    try {
      const parsed = JSON.parse(text);
      setOutput(mode === "min" ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2));
      say?.(mode === "min" ? "Minified. Smaller is not always better." : "Formatted. Two spaces, no arguments.");
    } catch (err) {
      setOutput("");
      setError(String(err && err.message ? err.message : err));
      say?.("That is not JSON. It is text with opinions.");
    }
  };

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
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
        <b>JSON.TXT</b>
        <span>local only</span>
      </div>

      <label className="tool-label" htmlFor="tool-json-in">Paste JSON or text</label>
      <textarea
        id="tool-json-in"
        className="tool-area"
        value={text}
        onChange={(event) => { setText(event.target.value); setCopied(""); }}
        spellCheck="false"
        rows={8}
      />
      <p className="tool-meta">
        {text.length} characters · {text ? text.split("\n").length : 0} lines
      </p>

      {live.state !== "empty" && (
        <p className={live.state === "ok" ? "tool-ok" : "tool-error"} role="status">
          {live.state === "ok"
            ? "Valid JSON, read as you type."
            : `${live.message}${live.line ? ` · line ${live.line}, column ${live.column}` : ""}`}
        </p>
      )}

      <div className="tool-row">
        <button type="button" className="px-btn primary" onClick={() => run("format")}>Format</button>
        <button type="button" className="px-btn" onClick={() => run("min")}>Minify</button>
        <button type="button" className="px-btn" onClick={() => { setText(""); setOutput(""); setError(""); setCopied(""); }}>Clear</button>
        <button type="button" className="px-btn" aria-pressed={compare} onClick={() => setCompare((v) => !v)}>Compare</button>
      </div>

      {error && <p className="tool-error" role="status">{error}</p>}

      {output && (
        <>
          <label className="tool-label" htmlFor="tool-json-out">Result</label>
          <textarea id="tool-json-out" className="tool-area" value={output} readOnly rows={8} spellCheck="false" />
          <button type="button" className="px-btn" onClick={() => copy(output, "out")}>
            {copied === "out" ? "Copied" : "Copy result"}
          </button>
        </>
      )}

      {compare && (
        <div className="tool-diff">
          <label className="tool-label" htmlFor="tool-json-b">Second block</label>
          <textarea
            id="tool-json-b"
            className="tool-area"
            value={other}
            onChange={(event) => setOther(event.target.value)}
            spellCheck="false"
            rows={6}
          />
          <p className="tool-meta">
            {added} added · {removed} removed
            {otherLive && otherLive.state === "bad" ? " · the second block is not JSON" : ""}
          </p>
          <ol className="tool-diff-list">
            {diff.map((row, i) => (
              <li key={i} data-sign={row.sign}>
                <span aria-hidden="true">{row.sign === " " ? "·" : row.sign}</span>
                <code>{row.text || " "}</code>
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="tool-note">
        It never leaves this window: there is no request and no key. The first
        line of a failure names the character it choked on.
      </p>
    </div>
  );
}
