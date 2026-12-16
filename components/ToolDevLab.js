"use client";
import { useState } from "react";
import {
  caesar,
  describeCron,
  jwtParts,
  metaTags,
  nextRuns,
  rot13,
  stamp,
  statusText,
  vigenere,
  zoneTimes,
} from "../lib/nerd";

/* ---------------------------------------------------------------------------
   TOOLS/ — NERD.EXE

   Six small utilities that a front-end keeps needing and keeps re-Googling: a
   token decoded, a cipher run, a schedule worked out, the same instant in other
   zones, the tags a page shares with, and what a status code means.

   None of them asks for the key, and none of them sends the input anywhere. The
   arithmetic lives in `lib/nerd.js` so the tests can read it.
   --------------------------------------------------------------------------- */

const TABS = ["JWT", "Cipher", "Cron", "Zones", "Meta", "Status"];

const CIPHERS = [
  ["caesar", "Caesar"],
  ["vigenere", "Vigenère"],
  ["rot13", "ROT13"],
];

export default function ToolDevLab({ onBack }) {
  const [tab, setTab] = useState("JWT");
  const [note, setNote] = useState("");
  const [token, setToken] = useState("");
  const [cipher, setCipher] = useState({ mode: "caesar", shift: "3", key: "shy", text: "", decode: false });
  const [cron, setCron] = useState("*/15 * * * *");
  const [clock, setClock] = useState(() => Date.now());
  const [meta, setMeta] = useState({ title: "shy* — operations, production, content", description: "Esports operations, production and content.", url: "https://shycodelix.vercel.app", image: "", site: "" });
  const [code, setCode] = useState("404");

  const copy = async (value, said) => {
    try {
      await navigator.clipboard.writeText(value);
      setNote(said);
    } catch {
      setNote("This browser will not copy without a click on the field itself.");
    }
  };

  // A JWT is decoded, not verified: the signature needs the key the window is
  // deliberately not asking for.
  const decoded = (() => {
    if (!token.trim()) return null;
    try {
      return { parts: jwtParts(token) };
    } catch (error) {
      return { error: String(error?.message || error) };
    }
  })();

  const cipherOut = cipher.mode === "vigenere"
    ? vigenere(cipher.text, cipher.key, cipher.decode)
    : cipher.mode === "rot13"
      ? rot13(cipher.text)
      : caesar(cipher.text, Number(cipher.shift) || 0, cipher.decode);

  const schedule = (() => {
    try {
      return { text: describeCron(cron), runs: nextRuns(cron, new Date(), 3) };
    } catch (error) {
      return { error: String(error?.message || error) };
    }
  })();

  const zones = zoneTimes(new Date(clock));
  const tags = metaTags(meta);
  const status = statusText(code);

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>NERD.EXE</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row" role="group" aria-label="Nerd tabs">
        {TABS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      {tab === "JWT" && (
        <>
          <label className="tool-label" htmlFor="nd-token">Token</label>
          <textarea
            id="nd-token"
            className="tool-area"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            rows={4}
            spellCheck="false"
            placeholder="eyJhbGciOi…"
          />
          {decoded?.error && <p className="tool-error" role="status">{decoded.error}</p>}
          {decoded?.parts && (
            <>
              <div className="wb-grid2">
                <div>
                  <label className="tool-label" htmlFor="nd-head">Header</label>
                  <textarea id="nd-head" className="tool-area" readOnly rows={7} value={JSON.stringify(decoded.parts.header, null, 2)} spellCheck="false" />
                </div>
                <div>
                  <label className="tool-label" htmlFor="nd-body">Payload</label>
                  <textarea id="nd-body" className="tool-area" readOnly rows={7} value={JSON.stringify(decoded.parts.payload, null, 2)} spellCheck="false" />
                </div>
              </div>
              <dl className="wb-kv">
                <div><dt>Signature</dt><dd>{decoded.parts.signature ? `${decoded.parts.signature.slice(0, 24)}…` : "none"}</dd></div>
                <div><dt>Expires</dt><dd>{decoded.parts.exp ? stamp(decoded.parts.exp) : "no exp claim"}</dd></div>
              </dl>
              <button type="button" className="px-btn" onClick={() => copy(JSON.stringify(decoded.parts.payload, null, 2), "Payload copied.")}>Copy the payload</button>
            </>
          )}
          <p className="wb-note">
            Decoded, never verified. A signature that has not been checked is a claim, not a
            credential — say so before anyone pastes your token into a request.
          </p>
        </>
      )}

      {tab === "Cipher" && (
        <>
          <div className="wb-row">
            {CIPHERS.map(([value, label]) => (
              <button key={value} type="button" className="px-btn" aria-pressed={cipher.mode === value} onClick={() => setCipher((current) => ({ ...current, mode: value }))}>
                {label}
              </button>
            ))}
            <label className="tool-label" htmlFor="nd-decode" style={{ flex: "0 0 auto" }}>
              <input
                id="nd-decode"
                type="checkbox"
                checked={cipher.decode}
                onChange={(event) => setCipher((current) => ({ ...current, decode: event.target.checked }))}
              />{" "}
              Decode
            </label>
          </div>

          <div className="wb-grid3">
            {cipher.mode === "caesar" && (
              <div>
                <label className="tool-label" htmlFor="nd-shift">Shift</label>
                <input id="nd-shift" className="tool-input" value={cipher.shift} onChange={(event) => setCipher((current) => ({ ...current, shift: event.target.value }))} inputMode="numeric" />
              </div>
            )}
            {cipher.mode === "vigenere" && (
              <div>
                <label className="tool-label" htmlFor="nd-key">Key</label>
                <input id="nd-key" className="tool-input" value={cipher.key} onChange={(event) => setCipher((current) => ({ ...current, key: event.target.value }))} spellCheck="false" />
              </div>
            )}
          </div>

          <label className="tool-label" htmlFor="nd-cipher-in">Text</label>
          <textarea
            id="nd-cipher-in"
            className="tool-area"
            value={cipher.text}
            onChange={(event) => setCipher((current) => ({ ...current, text: event.target.value }))}
            rows={4}
            spellCheck="false"
            placeholder="Meet me at the venue"
          />
          <label className="tool-label" htmlFor="nd-cipher-out">Result</label>
          <textarea id="nd-cipher-out" className="tool-area" readOnly rows={4} value={cipherOut} spellCheck="false" />
          <div className="wb-row">
            <button type="button" className="px-btn" onClick={() => copy(cipherOut, "Cipher text copied.")}>Copy</button>
            <button type="button" className="px-btn" onClick={() => setNote("Only the letters move; everything else stays where it is, so a cipher text keeps its shape.")}>
              What moves?
            </button>
          </div>
        </>
      )}

      {tab === "Cron" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="nd-cron" style={{ flex: "0 0 auto" }}>Expression</label>
            <input id="nd-cron" className="tool-input" value={cron} onChange={(event) => setCron(event.target.value)} spellCheck="false" placeholder="*/15 * * * *" />
          </div>
          {schedule.error ? (
            <p className="tool-error" role="status">{schedule.error}</p>
          ) : (
            <>
              <p className="wb-band" style={{ fontSize: "0.9rem" }}>{schedule.text}</p>
              <table className="wb-table">
                <thead><tr><th>Next run</th><th>When</th></tr></thead>
                <tbody>
                  {schedule.runs.map((when, index) => (
                    <tr key={when.toISOString()}>
                      <th>#{index + 1}</th>
                      <td>{stamp(when)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <div className="wb-row">
            {["*/15 * * * *", "0 * * * *", "30 9 * * 1", "0 0 1 * *"].map((example) => (
              <button key={example} type="button" className="px-btn" onClick={() => setCron(example)}>{example}</button>
            ))}
          </div>
          <p className="wb-note">
            Five fields: minute, hour, day of the month, month, weekday. This one requires both a
            day and a weekday when both are given, where classic cron accepts either — a schedule
            that fires on the wrong day is worse than one that refuses to guess.
          </p>
        </>
      )}

      {tab === "Zones" && (
        <>
          <div className="wb-row">
            <button type="button" className="px-btn" onClick={() => setClock(Date.now())}>Read the clock</button>
            <span className="wb-note">{stamp(new Date(clock))} where you are</span>
          </div>
          <table className="wb-table">
            <thead><tr><th>Zone</th><th>Time</th><th>Offset</th></tr></thead>
            <tbody>
              {zones.map((zone) => (
                <tr key={zone.zone}>
                  <th>{zone.zone}</th>
                  <td>{zone.time}</td>
                  <td>{zone.offset}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="wb-note">The offsets are the browser's own, so a zone that changed its rules this year shows the rule it is under now.</p>
        </>
      )}

      {tab === "Meta" && (
        <>
          <div className="wb-grid2">
            <div>
              <label className="tool-label" htmlFor="nd-title">Title</label>
              <input id="nd-title" className="tool-input" value={meta.title} onChange={(event) => setMeta((current) => ({ ...current, title: event.target.value }))} />
            </div>
            <div>
              <label className="tool-label" htmlFor="nd-url">URL</label>
              <input id="nd-url" className="tool-input" value={meta.url} onChange={(event) => setMeta((current) => ({ ...current, url: event.target.value }))} spellCheck="false" />
            </div>
          </div>
          <label className="tool-label" htmlFor="nd-desc">Description</label>
          <input id="nd-desc" className="tool-input" value={meta.description} onChange={(event) => setMeta((current) => ({ ...current, description: event.target.value }))} />
          <div className="wb-grid2">
            <div>
              <label className="tool-label" htmlFor="nd-image">Image</label>
              <input id="nd-image" className="tool-input" value={meta.image} onChange={(event) => setMeta((current) => ({ ...current, image: event.target.value }))} spellCheck="false" placeholder="https://…/og.png" />
            </div>
            <div>
              <label className="tool-label" htmlFor="nd-site">Twitter site</label>
              <input id="nd-site" className="tool-input" value={meta.site} onChange={(event) => setMeta((current) => ({ ...current, site: event.target.value }))} spellCheck="false" placeholder="@handle" />
            </div>
          </div>
          <label className="tool-label" htmlFor="nd-tags">Tags</label>
          <textarea id="nd-tags" className="tool-area" readOnly rows={10} value={tags} spellCheck="false" />
          <button type="button" className="px-btn" onClick={() => copy(tags, "Tags copied. They belong in the head.")}>Copy the tags</button>
        </>
      )}

      {tab === "Status" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="nd-code" style={{ flex: "0 0 auto" }}>Code</label>
            <input id="nd-code" className="tool-input tool-input-short" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" />
          </div>
          {status ? (
            <dl className="wb-kv">
              <div><dt>Family</dt><dd>{status.family}</dd></div>
              <div><dt>Meaning</dt><dd>{status.text}</dd></div>
            </dl>
          ) : (
            <p className="wb-note" role="status">That code is not one this table knows. It may be a vendor's own, or a typo.</p>
          )}
          <div className="wb-row">
            {[200, 301, 404, 418, 429, 503].map((value) => (
              <button key={value} type="button" className="px-btn" onClick={() => setCode(String(value))}>{value}</button>
            ))}
          </div>
        </>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
