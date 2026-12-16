"use client";
import { useEffect, useMemo, useState } from "react";
import { engineLabel, textDiff } from "../lib/wasm/client";

/* ---------------------------------------------------------------------------
   TOOLS/ — STUDIO.TXT

   Three text tools and a clock: a line diff, a distraction-free markdown
   scratchpad, a type scale with its leading and the paper sizes, and a timecode
   across frame rates. Nothing leaves this tab.
   --------------------------------------------------------------------------- */

const TABS = ["Diff", "Markdown", "Type", "Timecode"];
const RATIOS = [1.125, 1.2, 1.25, 1.333, 1.5];
const FPS = [24, 25, 30, 60];
const PAPER = [
  ["A0", 841, 1189], ["A1", 594, 841], ["A2", 420, 594], ["A3", 297, 420],
  ["A4", 210, 297], ["A5", 148, 210], ["A6", 105, 148],
  ["Letter", 216, 279], ["Legal", 216, 356], ["Tabloid", 279, 432],
];
const MMPX = (mm) => Math.round((mm * 96) / 25.4);

function diffLines(left, right) {
  const a = left.split("\n");
  const b = right.split("\n");
  // A longest common subsequence, so a line that moved is one change rather
  // than every line after it.
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const rows = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      rows.push({ kind: "same", text: a[i] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      rows.push({ kind: "del", text: a[i] });
      i += 1;
    } else {
      rows.push({ kind: "add", text: b[j] });
      j += 1;
    }
  }
  while (i < a.length) rows.push({ kind: "del", text: a[i++] });
  while (j < b.length) rows.push({ kind: "add", text: b[j++] });
  return rows;
}

function blocks(text) {
  return text.split(/\n{2,}/).map((block) => {
    const lines = block.split("\n");
    const head = lines[0].match(/^(#{1,3}) (.*)$/);
    if (head) return { kind: "h", level: head[1].length, text: head[2] };
    if (lines.every((line) => /^[-*] /.test(line))) {
      return { kind: "ul", items: lines.map((line) => line.slice(2)) };
    }
    if (lines.every((line) => /^> /.test(line))) {
      return { kind: "quote", text: lines.map((line) => line.slice(2)).join(" ") };
    }
    return { kind: "p", text: lines.join(" ") };
  });
}

function timecodeOf(value, fps) {
  const match = String(value).trim().match(/^(\d{1,2}):(\d{1,2}):(\d{1,2})(?:[:;.](\d{1,2}))?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const frames = Number(match[4] || 0);
  if (minutes > 59 || seconds > 59 || frames >= fps) return null;
  const total = Math.round((hours * 3600 + minutes * 60 + seconds) * fps) + frames;
  return {
    total,
    seconds: total / fps,
    at: FPS.map((rate) => {
      const framesAt = total % rate;
      const whole = (total - framesAt) / rate;
      const hh = Math.floor(whole / 3600);
      const mm = Math.floor((whole % 3600) / 60);
      const ss = whole % 60;
      const pad = (n) => String(n).padStart(2, "0");
      return { rate, text: `${pad(hh)}:${pad(mm)}:${pad(ss)}:${pad(framesAt)}` };
    }),
  };
}

function scaleOf(base, ratio) {
  return [-2, -1, 0, 1, 2, 3, 4, 5, 6].map((step) => {
    const px = base * ratio ** step;
    return {
      step,
      label: step === 0 ? "base" : step > 0 ? `+${step}` : `${step}`,
      px: Math.round(px * 10) / 10,
      rem: Math.round((px / 16) * 1000) / 1000,
    };
  });
}

export default function ToolStudio({ onBack, initialPayload }) {
  const [tab, setTab] = useState("Diff");
  const [left, setLeft] = useState("the first thing\nthe second thing");
  const [right, setRight] = useState("the first thing\nthe second thing, edited\none more thing");
  const [note, setNote] = useState("");
  const [sideBySide, setSideBySide] = useState(false);
  const [copied, setCopied] = useState(null);
  const [draft, setDraft] = useState("# A scratchpad\n\nWrite in **this pane** and the page on the right keeps up.\n\n- no account\n- no upload\n- nothing saved");
  const [base, setBase] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [clock, setClock] = useState("01:32:05:12");
  const [fps, setFps] = useState(30);

  useEffect(() => {
    if (!initialPayload) return;
    let active = true;
    if (initialPayload.kind === "timecode" && initialPayload.text) {
      setClock(initialPayload.text);
      setTab("Timecode");
      setNote("Pasted timecode is ready to inspect.");
    } else if (initialPayload.file) {
      initialPayload.file.text().then((text) => {
        if (!active) return;
        setDraft(text);
        setTab("Markdown");
        setNote(`${initialPayload.file.name} loaded into the scratchpad.`);
      }).catch(() => {
        if (active) setNote("This browser could not read the text file. Choose it again to retry.");
      });
    } else if (initialPayload.text) {
      setDraft(initialPayload.text);
      setTab("Markdown");
      setNote("Pasted text is ready in the scratchpad.");
    }
    return () => { active = false; };
  }, [initialPayload?.token]);

  // A diff is quadratic: the table below is instant for a screenful, and a
  // 20,000-line config would freeze the window. Past a threshold the work goes
  // to the engine, and the local table is not built at all, because building it
  // is the thing that would stall the tab while the worker answers.
  const LARGE = 12000;
  const large = left.length + right.length >= LARGE;
  const localDiff = useMemo(() => (large ? [] : diffLines(left, right)), [large, left, right]);
  const [heavy, setHeavy] = useState(null);

  useEffect(() => {
    if (!large) {
      setHeavy(null);
      return undefined;
    }
    const control = new AbortController();
    setHeavy({ rows: [], ms: 0, engine: "pending" });
    textDiff(left, right, { signal: control.signal })
      .then((out) => setHeavy({ rows: out.rows || [], ms: out.ms, engine: out.engine }))
      .catch((error) => {
        // A cancel is this effect cleaning up, not a failure to report.
        if (error?.message === "Cancelled.") return;
        setHeavy(null);
      });
    return () => control.abort();
  }, [large, left, right]);

  const diff = heavy?.rows?.length ? heavy.rows : localDiff;
  // Side by side: the same rows, paired into a left and a right column, with a
  // gap where the other side has nothing. The engine's rows are unchanged.
  const paired = useMemo(() => {
    const lefts = [];
    const rights = [];
    for (const row of diff) {
      if (row.kind === "same") { lefts.push(row); rights.push(row); }
      else if (row.kind === "del") { lefts.push(row); rights.push(null); }
      else { lefts.push(null); rights.push(row); }
    }
    return lefts.map((l, i) => [l, rights[i]]);
  }, [diff]);

  async function copyDiff() {
    const text = diff
      .map((row) => (row.kind === "add" ? `+ ${row.text}` : row.kind === "del" ? `- ${row.text}` : `  ${row.text}`))
      .join("\n");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const preview = useMemo(() => blocks(draft), [draft]);
  const scale = useMemo(() => scaleOf(Number(base) || 16, Number(ratio)), [base, ratio]);
  const time = useMemo(() => timecodeOf(clock, Number(fps)), [clock, fps]);

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>STUDIO.TXT</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row" role="group" aria-label="Studio tabs">
        {TABS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      {tab === "Diff" && (
        <>
          <div className="wb-grid2">
            <div>
              <label className="tool-label" htmlFor="wb-left">Before</label>
              <textarea id="wb-left" className="tool-input wb-area" value={left} onChange={(event) => setLeft(event.target.value)} />
            </div>
            <div>
              <label className="tool-label" htmlFor="wb-right">After</label>
              <textarea id="wb-right" className="tool-input wb-area" value={right} onChange={(event) => setRight(event.target.value)} />
            </div>
          </div>
          <div className="wb-row" role="group" aria-label="Diff display">
            <button type="button" className="px-btn" aria-pressed={sideBySide} onClick={() => setSideBySide((v) => !v)}>Side by side</button>
            <button type="button" className="px-btn" onClick={copyDiff}>
              {copied === true ? "Copied" : copied === false ? "Copy failed" : "Copy the diff"}
            </button>
            {copied === false && <span className="wb-note" role="status">This browser refused the clipboard.</span>}
          </div>
          {sideBySide ? (
            <div className="wb-diff wb-diff-cols" role="group" aria-label="The line diff, side by side">
              {paired.map(([l, r], i) => (
                <span className="wb-diff-pair" key={i}>
                  <p className={`wb-diff-line wb-${l ? l.kind : "gap"}`}>
                    <span aria-hidden="true">{l && l.kind === "del" ? "−" : " "}</span>
                    {l ? l.text || " " : " "}
                  </p>
                  <p className={`wb-diff-line wb-${r ? r.kind : "gap"}`}>
                    <span aria-hidden="true">{r && r.kind === "add" ? "+" : " "}</span>
                    {r ? r.text || " " : " "}
                  </p>
                </span>
              ))}
            </div>
          ) : (
          <div className="wb-diff" role="group" aria-label="The line diff">
            {diff.map((row, i) => (
              <p key={i} className={`wb-diff-line wb-${row.kind}`}>
                <span aria-hidden="true">{row.kind === "add" ? "+" : row.kind === "del" ? "−" : " "}</span>
                {row.text || " "}
              </p>
            ))}
          </div>
          )}
          <p className="wb-note">
            {diff.filter((row) => row.kind !== "same").length} changed lines of {diff.length}.
            {heavy?.engine === "pending" && " Reading the comparison off the main thread…"}
            {heavy?.ms > 0 && ` Processed in ${heavy.ms}ms · ${engineLabel(heavy.engine)}`}
          </p>
        </>
      )}

      {tab === "Markdown" && (
        <div className="wb-grid2">
          <div>
            <label className="tool-label" htmlFor="wb-draft">The scratchpad</label>
            <textarea id="wb-draft" className="tool-input wb-area wb-tall" value={draft} onChange={(event) => setDraft(event.target.value)} />
          </div>
          <div className="wb-md" aria-label="The rendered page">
            {preview.map((block, i) => {
              if (block.kind === "h") {
                const Tag = `h${block.level + 2}`;
                return <Tag key={i}>{block.text}</Tag>;
              }
              if (block.kind === "ul") {
                return <ul key={i}>{block.items.map((item, j) => <li key={j}>{item}</li>)}</ul>;
              }
              if (block.kind === "quote") return <blockquote key={i}>{block.text}</blockquote>;
              return <p key={i}>{block.text || " "}</p>;
            })}
          </div>
        </div>
      )}

      {tab === "Type" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="wb-base" style={{ flex: "0 0 auto" }}>Base px</label>
            <input id="wb-base" className="tool-input tool-input-short" type="number" min="8" max="40" value={base} onChange={(event) => setBase(event.target.value)} />
            <label className="tool-label" htmlFor="wb-ratio" style={{ flex: "0 0 auto" }}>Ratio</label>
            <select id="wb-ratio" className="tool-input tool-input-short" value={ratio} onChange={(event) => setRatio(event.target.value)}>
              {RATIOS.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>
          <table className="wb-table">
            <thead><tr><th>Step</th><th>px</th><th>rem</th><th>1.4</th><th>1.6</th></tr></thead>
            <tbody>
              {scale.map((row) => (
                <tr key={row.step}>
                  <th>{row.label}</th>
                  <td>{row.px}</td>
                  <td>{row.rem}</td>
                  <td>{(row.px * 1.4).toFixed(1)}</td>
                  <td>{(row.px * 1.6).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 className="wb-h3">Paper, in millimetres and at 96dpi</h3>
          <table className="wb-table">
            <thead><tr><th>Size</th><th>mm</th><th>px</th></tr></thead>
            <tbody>
              {PAPER.map(([name, width, height]) => (
                <tr key={name}>
                  <th>{name}</th>
                  <td>{width} × {height}</td>
                  <td>{MMPX(width)} × {MMPX(height)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {tab === "Timecode" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="wb-clock" style={{ flex: "0 0 auto" }}>Timecode</label>
            <input id="wb-clock" className="tool-input" value={clock} onChange={(event) => setClock(event.target.value)} placeholder="HH:MM:SS:FF" spellCheck="false" autoComplete="off" />
            <label className="tool-label" htmlFor="wb-fps" style={{ flex: "0 0 auto" }}>Source</label>
            <select id="wb-fps" className="tool-input tool-input-short" value={fps} onChange={(event) => setFps(event.target.value)}>
              {FPS.map((value) => <option key={value} value={value}>{value} fps</option>)}
            </select>
          </div>
          {time ? (
            <table className="wb-table">
              <thead><tr><th>Frame rate</th><th>Timecode</th></tr></thead>
              <tbody>
                {time.at.map((row) => (
                  <tr key={row.rate}><th>{row.rate} fps</th><td>{row.text}</td></tr>
                ))}
                <tr><th>Frames</th><td>{time.total}</td></tr>
                <tr><th>Seconds</th><td>{time.seconds.toFixed(3)}</td></tr>
              </tbody>
            </table>
          ) : (
            <p className="wb-note" role="status">A timecode is HH:MM:SS:FF, and the frames have to fit the rate.</p>
          )}
        </>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
