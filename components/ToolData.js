"use client";
import { useState } from "react";

/* ---------------------------------------------------------------------------
   TOOLS/ — DATA.TXT

   Five conversions that keep a payload on the machine: Base64, URL, JWT, CSV to
   JSON, JSON to CSV, and a SHA-256 of the text. Base64 is UTF-8 rather than the
   string's bytes, so an em dash survives the round trip, and a JWT is decoded
   rather than verified: this window never asks for the key.
   --------------------------------------------------------------------------- */

const MODES = [
  ["base64", "Base64 encode"],
  ["unbase64", "Base64 decode"],
  ["url", "URL encode"],
  ["unurl", "URL decode"],
  ["jwt", "Decode a JWT"],
  ["csv", "CSV to JSON"],
  ["json-csv", "JSON to CSV"],
];

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function splitCsvLine(line) {
  const cells = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      cells.push(cell);
      cell = "";
    } else {
      cell += ch;
    }
  }
  cells.push(cell);
  return cells;
}

function csvToJson(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length);
  if (lines.length < 2) throw new Error("CSV needs a header and at least one row.");
  const head = splitCsvLine(lines[0]).map((cell) => cell.trim());
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    return Object.fromEntries(head.map((key, i) => [key, (cells[i] || "").trim()]));
  });
}

function jsonToCsv(text) {
  const parsed = JSON.parse(text);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  if (!rows.length) throw new Error("That JSON has no rows.");
  const head = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const escape = (value) => {
    const cell = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
    return /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
  };
  return [head.join(","), ...rows.map((row) => head.map((key) => escape(row[key])).join(","))].join("\n");
}

export default function ToolData({ say }) {
  const [mode, setMode] = useState("base64");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [hash, setHash] = useState("");
  const [copied, setCopied] = useState("");

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(""), 1400);
    } catch {
      setCopied("no-clipboard");
    }
  };

  const run = () => {
    setError("");
    setCopied("");
    if (!input.trim()) {
      setOutput("");
      setError("Paste something first.");
      return;
    }
    try {
      if (mode === "base64") setOutput(bytesToBase64(new TextEncoder().encode(input)));
      else if (mode === "unbase64") setOutput(new TextDecoder().decode(Uint8Array.from(atob(input.trim()), (ch) => ch.charCodeAt(0))));
      else if (mode === "url") setOutput(encodeURIComponent(input));
      else if (mode === "unurl") setOutput(decodeURIComponent(input));
      else if (mode === "jwt") {
        const [head, body] = input.trim().split(".");
        if (!head || !body) throw new Error("A JWT is three parts. This one is not.");
        const decode = (part) => JSON.parse(new TextDecoder().decode(Uint8Array.from(
          atob(part.replace(/-/g, "+").replace(/_/g, "/")),
          (ch) => ch.charCodeAt(0)
        )));
        setOutput(JSON.stringify({ header: decode(head), payload: decode(body) }, null, 2));
      } else if (mode === "csv") setOutput(JSON.stringify(csvToJson(input), null, 2));
      else setOutput(jsonToCsv(input));
      say?.("Converted locally. Nothing left the tab.");
    } catch (err) {
      setOutput("");
      setError(String(err && err.message ? err.message : err));
    }
  };

  const digest = async () => {
    if (!input.trim()) {
      setError("Paste something to hash.");
      return;
    }
    try {
      const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
      setHash([...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join(""));
      setError("");
    } catch {
      setError("This browser will not hash outside a secure page.");
    }
  };

  return (
    <div className="px-game tool">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>DATA.TXT</b>
        <span>base64, url, jwt, csv, hash</span>
      </div>

      <label className="tool-label" htmlFor="tool-data-mode">Conversion</label>
      <select id="tool-data-mode" className="tool-input" value={mode} onChange={(event) => { setMode(event.target.value); setOutput(""); setError(""); }}>
        {MODES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>

      <label className="tool-label" htmlFor="tool-data-in">Input</label>
      <textarea
        id="tool-data-in"
        className="tool-area"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        rows={7}
        spellCheck="false"
      />

      <div className="tool-row">
        <button type="button" className="px-btn primary" onClick={run}>Convert</button>
        <button type="button" className="px-btn" onClick={digest}>SHA-256</button>
        <button type="button" className="px-btn" onClick={() => { setInput(""); setOutput(""); setHash(""); setError(""); }}>Clear</button>
      </div>

      {error && <p className="tool-error" role="status">{error}</p>}

      {hash && (
        <button type="button" className="px-btn" onClick={() => copy(hash, "hash")}>
          {copied === "hash" ? "Copied" : hash}
        </button>
      )}

      {output && (
        <>
          <label className="tool-label" htmlFor="tool-data-out">Result</label>
          <textarea id="tool-data-out" className="tool-area" value={output} readOnly rows={8} spellCheck="false" />
          <button type="button" className="px-btn" onClick={() => copy(output, "out")}>
            {copied === "out" ? "Copied" : "Copy result"}
          </button>
        </>
      )}

      <p className="tool-note">
        A JWT is decoded, never verified: the signature needs the key, and this
        window does not want it. Every conversion happens in the tab.
      </p>
    </div>
  );
}
