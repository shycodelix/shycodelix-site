"use client";
/* The desk's apps, part one: Finder, TextEdit, Terminal, Code, Browser.

   All five read and write the same filesystem object the desk holds in
   IndexedDB (lib/desktop/vfs.js + lib/desktop/idb.js). None of them keeps its own
   copy of the files. The Terminal is lib/desktop/shell.js; the Code app is a
   Worker from lib/desktop/runner.js. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ShyIcon from "../ShyIcon";
import { HOME, basename, list, readFile, resolvePath, trash, usage, writeFile, mkdir, move } from "../../lib/desktop/vfs.js";
import { complete, run as shellRun } from "../../lib/desktop/shell.js";
import { browserRunner, runInWorker, RUN_TIMEOUT } from "../../lib/desktop/runner.js";
import { REFERENCE_FILES, labStamp } from "../../packages/desktop/index.js";

const bytes = (text) => new TextEncoder().encode(text || "").length;
const size = (n) => (n > 1024 * 1024 ? `${(n / 1048576).toFixed(1)} MB` : n > 1024 ? `${(n / 1024).toFixed(1)} kB` : `${n} B`);
const isImage = (name) => /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(name);

/* ---------- Finder ---------- */
export function Finder({ ctx }) {
  const { tree, apply, openApp, notify } = ctx;
  const [at, setAt] = useState(HOME);
  const [pick, setPick] = useState(null);
  const [draft, setDraft] = useState(null);
  const [note, setNote] = useState("");
  const upload = useRef(null);

  const rows = useMemo(() => {
    try {
      return list(tree, at);
    } catch {
      return [];
    }
  }, [tree, at]);

  const stats = useMemo(() => usage(tree), [tree]);

  const create = (kind) => {
    const name = (draft?.name || "").trim();
    if (!name) {
      setNote("Give it a name first.");
      return;
    }
    const target = resolvePath(at, name);
    try {
      apply((t) => (kind === "dir" ? mkdir(t, target) : writeFile(t, target, "", Date.now())));
      setDraft(null);
      setPick(target);
      setNote(`Made ${target}`);
    } catch (error) {
      setNote(error.message);
    }
  };

  const rename = () => {
    const name = (draft?.name || "").trim();
    if (!pick || !name) return;
    try {
      apply((t) => move(t, pick, resolvePath(at, name)));
      setPick(resolvePath(at, name));
      setDraft(null);
      setNote("Renamed.");
    } catch (error) {
      setNote(error.message);
    }
  };

  const open = (row) => {
    if (row.kind === "dir") setAt(row.path);
    else if (isImage(row.name)) openApp("preview", { path: row.path });
    else openApp("textedit", { path: row.path });
  };

  const onUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = isImage(file.name)
      ? await new Promise((res) => {
          const reader = new FileReader();
          reader.onload = () => res(String(reader.result));
          reader.readAsDataURL(file);
        })
      : await file.text();
    try {
      apply((t) => writeFile(t, resolvePath(at, file.name), text, Date.now()));
      notify("Finder", `${file.name} added (${size(bytes(text))}).`);
      setNote(`Uploaded ${file.name}`);
    } catch (error) {
      setNote(error.message);
    }
    event.target.value = "";
  };

  const download = () => {
    if (!pick) return;
    const text = readFile(tree, pick);
    const name = basename(pick);
    const href = text.startsWith("data:") ? text : URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = name;
    anchor.click();
    if (!text.startsWith("data:")) setTimeout(() => URL.revokeObjectURL(href), 4000);
    setNote(`Downloaded ${name}`);
  };

  const sidebar = [
    ["Home", HOME],
    ["Documents", `${HOME}/Documents`],
    ["Desktop", `${HOME}/Desktop`],
    ["Downloads", `${HOME}/Downloads`],
    ["lab", "lab"],
    ["Trash", `${HOME}/.Trash`],
    ["Root", "/"],
  ];

  return (
    <div className="app-shell finder">
      <div className="finder-bar">
        <span className="finder-path" title={at}>
          {at}
        </span>
        <div className="finder-actions">
          <button type="button" className="shy-btn" data-size="sm" onClick={() => setDraft({ mode: "dir", name: "untitled folder" })}>
            New folder
          </button>
          <button type="button" className="shy-btn" data-size="sm" onClick={() => setDraft({ mode: "file", name: "untitled.txt" })}>
            New file
          </button>
          <button type="button" className="shy-btn" data-size="sm" onClick={() => upload.current?.click()}>
            Upload
          </button>
          <button type="button" className="shy-btn" data-size="sm" onClick={download} disabled={!pick}>
            Download
          </button>
          <button type="button" className="shy-btn" data-size="sm" onClick={() => setDraft({ mode: "rename", name: pick ? basename(pick) : "" })} disabled={!pick}>
            Rename
          </button>
          <button
            type="button"
            className="shy-btn"
            data-size="sm"
            onClick={() => {
              if (!pick) return;
              apply((t) => trash(t, pick, Date.now()));
              setNote(`Moved ${basename(pick)} to the Trash.`);
              setPick(null);
            }}
            disabled={!pick}
          >
            Move to Trash
          </button>
        </div>
        <input ref={upload} type="file" hidden onChange={onUpload} aria-label="Upload a file into Finder" />
      </div>

      {draft && (
        <div className="finder-draft">
          <label htmlFor="finder-name">{draft.mode === "rename" ? "New name" : "Name"}</label>
          <input
            id="finder-name"
            autoFocus
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Enter") draft.mode === "rename" ? rename() : create(draft.mode);
              if (event.key === "Escape") setDraft(null);
            }}
          />
          <button type="button" className="shy-btn" data-size="sm" onClick={() => (draft.mode === "rename" ? rename() : create(draft.mode))}>
            {draft.mode === "rename" ? "Rename" : "Create"}
          </button>
          <button type="button" className="shy-btn" data-size="sm" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </div>
      )}

      <div className="app-split finder-split">
        <ul className="app-list" aria-label="Places">
          {sidebar.map(([label, path]) => (
            <li key={path}>
              <button type="button" aria-current={at === path} onClick={() => setAt(path)}>
                <ShyIcon name={label === "Trash" ? "trash" : "folder"} size="0.9em" />
                {label}
              </button>
            </li>
          ))}
        </ul>
        <div className="finder-list" role="listbox" aria-label={`Files in ${at}`}>
          {at === "lab" ? (
            <div className="lab-grid" aria-label="lab folder">
              <p className="lab-stamp" aria-hidden="true">{labStamp()}</p>
              {REFERENCE_FILES.map((f) => (
                <span key={f.name} className="lab-file" data-kind="reference" title={`${f.name} — reference entry; bytes to be supplied`}>
                  <span className="lab-thumb" aria-hidden="true"><ShyIcon name={/\.(mp4|gif)$/i.test(f.name) ? "play" : "image"} size="1.4em" /></span>
                  <span className="lab-name">{f.name}</span>
                  <span className="lab-note">reference — bytes awaited</span>
                </span>
              ))}
              <p className="app-muted">Real media in public/media/ opens in Preview at native resolution. These eight are Andrew's lab grid, absorbed as labelled reference entries until he supplies the files — no broken images.</p>
            </div>
          ) : (
          <>
          <div className="finder-head">
            <span>Name</span>
            <span>Size</span>
            <span>Modified</span>
          </div>
          {!rows.length && <p className="app-muted finder-empty">This folder is empty. Make a file or upload one.</p>}
          {rows.map((row) => (
            <button
              type="button"
              key={row.path}
              role="option"
              aria-selected={pick === row.path}
              className="finder-row"
              data-kind={row.kind}
              onClick={() => setPick(row.path)}
              onDoubleClick={() => open(row)}
            >
              <span className="finder-name">
                <ShyIcon name={row.kind === "dir" ? "folder" : isImage(row.name) ? "image" : "file"} size="0.95em" />
                {row.name}
              </span>
              <span>{row.kind === "dir" ? "—" : size(row.bytes)}</span>
              <span>{row.updated ? new Date(row.updated).toLocaleString() : "—"}</span>
            </button>
          ))}
          </>
          )}
        </div>
      </div>

      <p className="app-muted finder-foot">
        {stats.files} files, {stats.dirs} folders, {size(stats.bytes)} — stored in {ctx.mode === "idb" ? "IndexedDB" : ctx.mode === "localStorage" ? "localStorage (IndexedDB was refused)" : "memory only (this session)"}
        {ctx.quota ? ` · browser quota ${size(ctx.quota.quota)}` : ""}
        {note ? ` · ${note}` : ""}
      </p>
    </div>
  );
}

/* ---------- TextEdit ---------- */
export function TextEdit({ ctx, win }) {
  const { tree, apply, notify } = ctx;
  const [path, setPath] = useState(win?.path || `${HOME}/Documents/untitled.txt`);
  const [text, setText] = useState(() => {
    try {
      return readFile(tree, win?.path || "")
    } catch {
      return "";
    }
  });
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!win?.path) return;
    try {
      setText(readFile(tree, win.path));
      setPath(win.path);
    } catch {
      setStatus("");
    }
    // Only when the window is pointed at a different file.
  }, [win?.path]);

  const save = () => {
    try {
      apply((t) => writeFile(t, resolvePath("/", path), text, Date.now()));
      setStatus(`Saved to ${resolvePath("/", path)}`);
      notify("TextEdit", `${basename(path)} saved.`);
    } catch (error) {
      setStatus(error.message);
    }
  };

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>TextEdit</h2>
        <p>writes into the same store Finder shows</p>
      </div>
      <div className="app-field">
        <label htmlFor="te-path">Path</label>
        <input id="te-path" value={path} onChange={(event) => setPath(event.target.value)} spellCheck="false" />
      </div>
      <div className="app-field">
        <label htmlFor="te-body">Text</label>
        <textarea id="te-body" style={{ minHeight: 190 }} value={text} onChange={(event) => setText(event.target.value)} spellCheck="false" />
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button type="button" className="shy-btn" data-size="sm" onClick={save}>
          Save
        </button>
        <button type="button" className="shy-btn" data-size="sm" onClick={() => setText("")}>
          Clear
        </button>
        <span className="app-muted">{bytes(text)} bytes · {status}</span>
      </div>
    </div>
  );
}

/* ---------- Terminal ---------- */
export function Terminal({ ctx }) {
  const { tree, apply, openApp, notify } = ctx;
  const [cwd, setCwd] = useState(HOME);
  const [lines, setLines] = useState([{ kind: "muted", text: "shycodelix desk — a real shell over this desk's files. Type `help`." }]);
  const [cmd, setCmd] = useState("");
  const [history, setHistory] = useState([]);
  const [at, setAt] = useState(-1);
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [lines]);

  const emit = (entry) => setLines((prev) => [...prev, entry]);

  const submit = (raw) => {
    const line = raw.trim();
    emit({ kind: "cmd", text: `${cwd.replace(HOME, "~")} $ ${raw}` });
    setCmd("");
    if (!line) return;
    if (line === "ava") {
      emit({ kind: "out", text: "Ava — model: (fill: model) · effort: (fill: effort). Set SHELL_MODEL / OPENAI_API_KEY to route live; offline answers come from lib/llm/bots.js." });
      return;
    }
    if (line === "model") {
      emit({ kind: "out", text: "model: (fill: model) · effort: (fill: effort)" });
      return;
    }
    setHistory((prev) => [...prev.filter((item) => item !== line), line]);
    setAt(-1);
    const result = apply(() => shellRun(tree, line, { cwd, user: "shy", now: Date.now() }));
    if (result.cwd) setCwd(result.cwd);
    const effect = result.effect;
    if (effect?.type === "clear") {
      setLines([]);
      return;
    }
    if (result.out) emit({ kind: "out", text: result.out.replace(/\n$/, "") });
    if (result.err) emit({ kind: "err", text: result.err.replace(/\n$/, "") });
    if (!result.out && !result.err) emit({ kind: "muted", text: `[exit ${result.code}]` });
    else if (result.code !== 0) emit({ kind: "muted", text: `[exit ${result.code}]` });
    if (effect?.type === "open" || effect?.type === "edit") {
      const target = effect.path;
      const name = basename(target);
      const app = effect.type === "edit" ? "textedit" : isImage(name) ? "preview" : "textedit";
      openApp(app, { path: target });
      notify("Terminal", `${effect.type} ${target}`);
    }
  };

  const onKey = (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      setCmd((value) => complete(tree, value, cwd));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!history.length) return;
      const next = at === -1 ? history.length - 1 : Math.max(0, at - 1);
      setAt(next);
      setCmd(history[next]);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (at === -1) return;
      const next = at + 1;
      if (next >= history.length) {
        setAt(-1);
        setCmd("");
      } else {
        setAt(next);
        setCmd(history[next]);
      }
    }
  };

  return (
    <div className="app-shell desk-term-shell">
      <div className="desk-term" ref={list} onClick={() => input.current?.focus()}>
        {lines.map((line, index) => (
          <div key={index} className={`desk-term-line term-${line.kind}`}>
            {line.text}
          </div>
        ))}
        <form
          className="desk-term-form"
          onSubmit={(event) => {
            event.preventDefault();
            submit(cmd);
          }}
        >
          <span aria-hidden="true">{cwd.replace(HOME, "~")} $</span>
          <input
            ref={input}
            className="desk-term-input"
            value={cmd}
            autoFocus
            spellCheck="false"
            aria-label="Terminal command"
            onChange={(event) => setCmd(event.target.value)}
            onKeyDown={onKey}
          />
        </form>
      </div>
    </div>
  );
}

/* ---------- Code ---------- */
const SAMPLE = `// This runs in a Worker, not on the desk's thread.
const rows = [3, 1, 4, 1, 5, 9, 2, 6];
console.log("sorted", [...rows].sort((a, b) => a - b));
console.log("sum", rows.reduce((a, b) => a + b, 0));
return rows.length;`;

export function Code({ ctx }) {
  const { tree, apply, notify } = ctx;
  const [source, setSource] = useState(SAMPLE);
  const [path, setPath] = useState(`${HOME}/Documents/snippet.js`);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setResult(null);
    const outcome = await runInWorker(source, { timeout: RUN_TIMEOUT, createWorker: browserRunner() });
    setResult(outcome);
    setBusy(false);
    notify("Code", `Run finished: ${outcome.status} in ${outcome.ms} ms.`);
  };

  const load = () => {
    try {
      setSource(readFile(tree, resolvePath("/", path)));
      setResult(null);
    } catch (error) {
      setResult({ status: "error", output: [error.message], ms: 0 });
    }
  };

  const save = () => {
    try {
      apply((t) => writeFile(t, resolvePath("/", path), source, Date.now()));
      setResult({ status: "ok", output: [`Saved to ${resolvePath("/", path)}`], ms: 0 });
    } catch (error) {
      setResult({ status: "error", output: [error.message], ms: 0 });
    }
  };

  return (
    <div className="app-shell code-app">
      <div className="code-bar">
        <input aria-label="File path for this script" value={path} onChange={(event) => setPath(event.target.value)} spellCheck="false" />
        <button type="button" className="shy-btn" data-size="sm" onClick={run} disabled={busy}>
          {busy ? "Running…" : "Run"}
        </button>
        <button type="button" className="shy-btn" data-size="sm" onClick={save}>
          Save
        </button>
        <button type="button" className="shy-btn" data-size="sm" onClick={load}>
          Load
        </button>
      </div>
      <div className="code-split">
        <textarea aria-label="JavaScript source" value={source} spellCheck="false" onChange={(event) => setSource(event.target.value)} />
        <div className="code-out" aria-live="polite">
          <div className="code-out-head">
            <span>{result ? `${result.status} · ${result.ms} ms` : "output"}</span>
            <span>{RUN_TIMEOUT} ms limit</span>
          </div>
          {!result && <p className="app-muted">Press Run. The script goes to a Worker; the desk keeps its thread.</p>}
          {result?.output.map((line, index) => (
            <div key={index} className="desk-term-line">
              {line}
            </div>
          ))}
          {result?.status === "timeout" && <p className="app-error">The Worker was terminated. An endless loop costs one Worker, not this page.</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Browser ---------- */
export function Browser() {
  const [draft, setDraft] = useState("https://example.com");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("idle");
  const frame = useRef(null);

  useEffect(() => {
    if (!url) return undefined;
    setStatus("loading");
    const timer = setTimeout(() => setStatus((current) => (current === "loading" ? "refused" : current)), 4000);
    return () => clearTimeout(timer);
  }, [url]);

  return (
    <div className="app-shell browser-app">
      <form
        className="browser-bar"
        onSubmit={(event) => {
          event.preventDefault();
          const next = draft.startsWith("http") ? draft : `https://${draft}`;
          setUrl(next);
        }}
      >
        <input aria-label="Address" value={draft} onChange={(event) => setDraft(event.target.value)} spellCheck="false" />
        <button type="submit" className="shy-btn" data-size="sm">
          Go
        </button>
      </form>
      {!url && <p className="app-muted">Type an address. Pages load in a sandboxed frame — many sites refuse to be framed, and this window says so instead of showing a blank box.</p>}
      {url && (
        <>
          <iframe
            ref={frame}
            key={url}
            title={`Browser: ${url}`}
            src={url}
            className="browser-frame"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer"
            onLoad={() => setStatus("loaded")}
          />
          <p className="app-muted">
            {status === "loaded" && `${url} answered. Some sites block framing and still count as loaded — if the frame is empty, that is why.`}
            {status === "loading" && `Waiting for ${url}…`}
            {status === "refused" && `${url} did not finish loading inside 4 s. It probably refuses to be framed.`}{" "}
            <a className="desk-term-link" href={url} target="_blank" rel="noreferrer">
              Open in a real tab →
            </a>
          </p>
        </>
      )}
    </div>
  );
}
