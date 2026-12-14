"use client";
/* The desk's apps, part one: Finder, TextEdit, Terminal, Code, Browser.

   All five read and write the same filesystem object the desk holds in
   IndexedDB (lib/desktop/vfs.js + lib/desktop/idb.js). None of them keeps its own
   copy of the files. The Terminal is lib/desktop/shell.js; the Code app is a
   Worker from lib/desktop/runner.js. */

import { useEffect, useMemo, useRef, useState } from "react";
import ShyIcon from "../ShyIcon";
import { HOME, basename, dirname, list, readFile, resolvePath, trash, usage, writeFile, mkdir, move } from "../../lib/desktop/vfs.js";
// R-013 #17: what a drop does and what Quick Look shows, as rules the gate
// can run (scripts/test-desk-filework.mjs). The handlers below only call them.
import { DRAG_TYPE, dropTargetPath, quickLook } from "../../lib/desktop/filework.js";
// R-013 #18: the whole store out as one JSON file, and back, plus the reset.
import { exportStore, importStore, replaceRoot } from "../../lib/desktop/store-io.js";
import { complete, run as shellRun } from "../../lib/desktop/shell.js";
import { askShell } from "../../lib/ask";

// The agent layer, vendored from `@avante/ai-cli` (packages/avante-engine/src/agent.js).
import {
  MODEL_POOL,
  EDGE_MODEL,
  pickModel,
  describeModel,
  cyclePermission,
  permissionMode,
  traceStep,
  formatElapsed,
  consolidate,
  renderPlan,
  sponsorFor,
  adsEnabled,
  createAgentSession,
  parseSlash,
  SLASH_COMMANDS,
  laneOf,
  describeLane,
  createAllowance,
  planJobs,
  jobNote,
  railGroups,
  SESSION_VIEWS,
  PROMPT_PROFILES,
  profileById,
  parseStructured,
  SAFETY,
} from "../../packages/avante-engine/src/agent";
import { browserRunner, runInWorker, RUN_TIMEOUT } from "../../lib/desktop/runner.js";
import { REFERENCE_FILES, labStamp } from "../../packages/desktop/index.js";

const bytes = (text) => new TextEncoder().encode(text || "").length;
const size = (n) => (n > 1024 * 1024 ? `${(n / 1048576).toFixed(1)} MB` : n > 1024 ? `${(n / 1024).toFixed(1)} kB` : `${n} B`);
const isImage = (name) => /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(name);

/* ---------- Finder ---------- */
export function Finder({ ctx, win }) {
  const { tree, apply, openApp, notify } = ctx;
  // A Finder opened from Spotlight starts in the folder the hit came from.
  const [at, setAt] = useState(win?.path || HOME);
  useEffect(() => {
    if (win?.path) setAt(win.path);
  }, [win?.path]);
  const [pick, setPick] = useState(null);
  const [draft, setDraft] = useState(null);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState(null);
  const [look, setLook] = useState(null);
  const [resetArmed, setResetArmed] = useState(false);
  const upload = useRef(null);
  const importFile = useRef(null);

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

  /* R-013 #17: a row dragged into another Finder window lands in that window's
     folder. The rules (same folder, into itself, name taken) are in filework.js
     and the test holds them; this only applies the move when they say yes. */
  const onDrop = (event) => {
    event.preventDefault();
    const from = event.dataTransfer.getData(DRAG_TYPE) || event.dataTransfer.getData("text/plain");
    const target = dropTargetPath(tree, { from, at });
    if (!target.ok) {
      setNote(target.reason);
      return;
    }
    try {
      apply((t) => move(t, from, target.path));
      setPick(target.path);
      setNote(`Moved ${basename(from)} into ${at}`);
    } catch (error) {
      setNote(error.message);
    }
  };

  const renameInline = () => {
    if (!editing) return;
    const name = editing.name.trim();
    if (!name || name === basename(editing.path)) {
      setEditing(null);
      return;
    }
    const target = resolvePath(dirname(editing.path), name);
    try {
      apply((t) => move(t, editing.path, target));
      setPick(target);
      setNote(`Renamed to ${name}`);
      setEditing(null);
    } catch (error) {
      setNote(error.message);
    }
  };

  /* R-013 #18: out as one file, in from one file, and a reset that asks twice.
     The validation and the round trip live in lib/desktop/store-io.js, where
     scripts/test-desk-store-io.mjs can run them without a browser. */
  const exportFile = () => {
    const text = exportStore(tree, { exported: new Date().toISOString() });
    const href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "shycodelix-desk-store.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(href), 4000);
    setNote(`Exported the whole store (${text.length} bytes)`);
  };

  const onImport = async (event) => {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    const back = importStore(await chosen.text());
    event.target.value = "";
    if (!back.ok) {
      setNote(`Import refused: ${back.reason}`);
      return;
    }
    apply((t) => replaceRoot(t, back.tree));
    setPick(null);
    setLook(null);
    setNote("Store imported. Every window reads it now.");
  };

  const reset = () => {
    if (!resetArmed) {
      setResetArmed(true);
      setNote("Press Reset once more to wipe every file in the sandbox.");
      return;
    }
    setResetArmed(false);
    ctx.resetFiles();
    setPick(null);
    setLook(null);
    setNote("Sandbox reset to its first state.");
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
          <button type="button" className="shy-btn" data-size="sm" onClick={exportFile}>
            Export store
          </button>
          <button type="button" className="shy-btn" data-size="sm" onClick={() => importFile.current?.click()}>
            Import store
          </button>
          <button type="button" className="shy-btn" data-size="sm" data-armed={resetArmed ? "true" : "false"} onClick={reset}>
            {resetArmed ? "Reset: press again" : "Reset sandbox"}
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
        <input ref={importFile} type="file" accept="application/json,.json" hidden onChange={onImport} aria-label="Import a desk store from a JSON file" />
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
        <div
          className="finder-list"
          role="listbox"
          aria-label={`Files in ${at}`}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
          }}
          onDrop={onDrop}
          onKeyDown={(event) => {
            if (event.key === " " && pick) {
              event.preventDefault();
              setLook(pick);
            }
            if (event.key === "Escape" && look) {
              event.preventDefault();
              setLook(null);
            }
          }}
        >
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
          {!rows.length && <p className="app-muted finder-empty">This folder is empty. Make a file or upload one.</p>}
          {rows.map((row) => (
            <button
              type="button"
              key={row.path}
              role="option"
              aria-selected={pick === row.path}
              className="finder-row"
              data-kind={row.kind}
              title={`${row.name} · ${row.kind === "dir" ? "Folder" : size(row.bytes)}${row.updated ? ` · ${new Date(row.updated).toLocaleString()}` : ""}`}
              onClick={() => setPick(row.path)}
              onDoubleClick={() => open(row)}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData(DRAG_TYPE, row.path);
                event.dataTransfer.setData("text/plain", row.path);
                event.dataTransfer.effectAllowed = "move";
              }}
            >
              <span className="finder-name lab-file">
                <span className="finder-thumb">
                  <ShyIcon name={row.kind === "dir" ? "folder" : isImage(row.name) ? "image" : "file"} size="1.6em" />
                </span>
                {editing?.path === row.path ? (
                  <input
                    className="finder-rename"
                    autoFocus
                    aria-label={`New name for ${row.name}`}
                    value={editing.name}
                    onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                    onClick={(event) => event.stopPropagation()}
                    onDoubleClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") renameInline();
                      if (event.key === "Escape") setEditing(null);
                    }}
                    onBlur={renameInline}
                  />
                ) : (
                  <span
                    className="finder-label"
                    title="Double-click the name to rename it"
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      setEditing({ path: row.path, name: row.name });
                    }}
                  >
                    {row.name}
                  </span>
                )}
              </span>
              <span>{row.kind === "dir" ? "—" : size(row.bytes)}</span>
              <span className="lab-file-time">{row.updated ? new Date(row.updated).toLocaleString() : "—"}</span>
            </button>
          ))}
          </>
          )}
        </div>
      </div>

      {look && (
        <div className="finder-look" role="dialog" aria-label={`Quick Look: ${basename(look)}`}>
          <div className="finder-look-bar">
            <strong>{quickLook(tree, look).name}</strong>
            <button type="button" className="shy-btn" data-size="sm" onClick={() => setLook(null)} aria-label="Close Quick Look">
              Close
            </button>
          </div>
          {(() => {
            const seen = quickLook(tree, look);
            if (seen.kind === "image") return <img className="finder-look-image" src={seen.src} alt={seen.name} />;
            if (seen.kind === "folder") return <p className="app-muted">{seen.count} entries</p>;
            if (seen.kind === "missing") return <p className="app-muted">That file is gone. Press Escape.</p>;
            return <pre className="finder-look-text">{seen.text}</pre>;
          })()}
        </div>
      )}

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
// The desk's shell, with an agent behind it. A line that starts with `/` is a
// slash command, a line whose first word is a shell verb runs in the VFS, and
// anything else is a prompt: the agent prints what it read, answers from the
// site's own model service, and — when the sponsored slot is on — shows one
// card below the turn. The shell itself is untouched; `shellRun` still decides
// what `ls` and `cat` mean.
const SHELL_WORDS = new Set([
  "ls", "dir", "cd", "pwd", "cat", "echo", "touch", "mkdir", "rm", "mv", "cp", "open", "edit",
  "help", "clear", "cls", "whoami", "tree", "date", "find", "grep", "wc", "head", "tail",
  "stat", "du", "write", "append", "run", "true", "false",
]);

// The open work the desk consolidates. Declared, not fetched: a browser tab
// cannot read another repository, so the plan is honest about being the desk's
// own list — and the dedupe and ordering that make it a plan are real.
const OPEN_WORK = [
  { id: "bench", repo: "avante", title: "Re-record queries.baseline.tsv with a real bench run", kind: "performance" },
  { id: "model-golden", repo: "avante", title: "Share a golden fixture between model.rs and the SDK's model.js", kind: "dx", blockedBy: ["bench"] },
  { id: "dispatch-log", repo: "avante", title: "Log the revision each consumer acknowledged", kind: "automation" },
  { id: "caption", repo: "shycodelix-site", title: "First completed caption-contrast run on the square plates", kind: "accessibility" },
  { id: "seo-sitemap", repo: "shycodelix-site", title: "Assert the sitemap lists every route in the live audit", kind: "seo", blockedBy: ["caption"] },
  { id: "clones", repo: "clipfarm", title: "Confirm the dispatched engine pin on a machine with the clone", kind: "sync" },
  { id: "esports-pin", repo: "avanteesports", title: "Confirm the dispatched engine pin on a machine with the clone", kind: "sync" },
];

// The desk's own sessions, as the rail groups them. Declared like OPEN_WORK: a
// browser tab cannot read another repository's history, so the rail is this
// desk's, and the grouping it shows is the real thing.
const DESK_SESSIONS = [
  { id: "desk", title: "This desk", pinned: true, updatedAt: 0 },
  { id: "site", title: "shycodelix-site", project: "shycodelix-site", updatedAt: 0 },
  { id: "live", title: "Agent session", active: true, updatedAt: 0 },
  { id: "reader", title: "Reader contrast audit", updatedAt: 0 },
  // The bot's chats: the session a turn started on the phone is the same session
  // the rail shows, in its own group, wherever it is later answered from.
  { id: "tg", title: "@avanteenginebot", kind: "telegram", updatedAt: 0 },
];

function deskStore() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function Terminal({ ctx }) {
  const { tree, apply, openApp, notify } = ctx;
  const [cwd, setCwd] = useState(HOME);
  const [lines, setLines] = useState([{ kind: "muted", text: "shycodelix desk — a real shell over this desk's files, with an agent attached. `help` for the shell, `/buffy` for the plan." }]);
  const [cmd, setCmd] = useState("");
  const [history, setHistory] = useState([]);
  const [at, setAt] = useState(-1);
  const [busy, setBusy] = useState(false);
  const session = useRef(null);
  if (!session.current) session.current = createAgentSession({ store: deskStore(), key: "shy.agent.v1", limit: 200 });
  const allowance = useRef(null);
  if (!allowance.current) allowance.current = createAllowance({ store: deskStore(), key: "shy.allowance.v1", today: todayKey() });
  const [permission, setPermission] = useState(() => session.current.permission);
  const [model, setModel] = useState(() => session.current.model);
  const [ads, setAds] = useState(() => session.current.ads);
  // The rail's rows are the desk's own sessions, and the one the agent is holding
  // is aged by the turn that just ran: `updatedAt` is a moment, not a distance, so
  // the group a row lands in and the age it prints are the real ones.
  const [rail, setRail] = useState(() => DESK_SESSIONS.map((row) => ({ ...row, updatedAt: Date.now() })));
  // The prompt profile is the composer's own, not the session's: it changes what
  // the answer is asked to be, and the safety boundary above it never moves.
  const [profile, setProfile] = useState(() => PROMPT_PROFILES[0].id);
  const [picker, setPicker] = useState(false);
  const input = useRef(null);
  const terminalList = useRef(null);
  const asking = useRef(false);

  // One pick per model, not one per render: the pill, the turn, the allowance and
  // the picker all read the same answer, so a pill and the turn it labels can
  // never disagree about which lane was spent.
  const activePick = useMemo(() => pickModel({ task: "chat", keyed: false, prefer: model }), [model]);

  const nextProfile = () => {
    const cursor = PROMPT_PROFILES.findIndex((entry) => entry.id === profile);
    setProfile(PROMPT_PROFILES[(cursor + 1) % PROMPT_PROFILES.length].id);
  };

  useEffect(() => {
    if (terminalList.current) terminalList.current.scrollTop = terminalList.current.scrollHeight;
  }, [lines]);

  const emit = (entry) => {
    const row = typeof entry === "string" ? { kind: "out", text: entry } : entry;
    session.current.append(row);
    setLines((prev) => [...prev, row]);
  };

  const setMode = (next) => {
    session.current.setPermission(next).save();
    setPermission(next);
  };

  // One turn: the trace, the answer, the cost line, and the one card.
  async function prompt(question) {
    if (asking.current) {
      emit({ kind: "muted", text: "still thinking about the last one." });
      return;
    }
    asking.current = true;
    setBusy(true);
    const started = Date.now();
    const pick = activePick;
    const shape = profileById(profile);
    emit({ kind: "muted", text: traceStep("Read", "this desk's files").text });
    emit({ kind: "muted", text: traceStep("Search", question.split(/\s+/).slice(0, 4).join(" ")).text });
    try {
      const out = await askShell(question);
      // One answer, three parts: the reasoning the model printed above its fence,
      // the patch it wants applied, and the prose left over. A coding terminal
      // renders the patch as a patch; pasting it into a wall of markdown is what
      // makes people stop reading the answer.
      const parts = parseStructured(out.reply || "");
      const stamp = out.cachedAt ? new Date(out.cachedAt).toLocaleString() : "";
      const label = out.status === "facts"
        ? "On-record fallback (model offline): "
        : out.status === "lastKnownGood"
          ? `Last known answer${stamp ? ` from ${stamp}` : ""} (model offline): `
          : out.status === "cached"
            ? `Cached answer${stamp ? ` from ${stamp}` : ""}: `
            : "";
      emit({
        kind: out.reply && !["facts", "lastKnownGood"].includes(out.status) ? "out" : "err",
        text: out.reply ? label + (parts.prose || parts.patch) : out.message,
      });
      if (parts.reasoning) emit({ kind: "muted", text: `reasoning · ${parts.reasoning.split(/\r?\n/)[0]}` });
      if (parts.patch) {
        const rows = parts.patch.split("\n").length;
        emit({ kind: "muted", text: `patch · ${parts.language || "text"} · ${rows} line${rows === 1 ? "" : "s"}` });
        emit({ kind: "out", text: parts.patch });
      }
      emit({ kind: "muted", text: `${formatElapsed(Date.now() - started)} · ${describeModel(pick.model)} · ${permissionMode(permission).label} · prompt: ${shape.label}` });
      if (adsEnabled({ ads })) {
        emit({ kind: "sponsor", card: sponsorFor(session.current.turn) });
      }
      session.current.endTurn();
      setRail((rows) => rows.map((row) => (row.id === "live" ? { ...row, updatedAt: Date.now(), active: true } : row)));
      allowance.current.spend(laneOf(pick.model).id, todayKey());
    } finally {
      asking.current = false;
      setBusy(false);
    }
  }

  const slash = (parsed) => {
    switch (parsed.command) {
      case "model": {
        if (!parsed.arg) {
          emit({ kind: "out", text: `active: ${describeModel(pickModel({ task: "chat", keyed: false, prefer: model }).model)}` });
          for (const entry of MODEL_POOL) emit({ kind: "muted", text: `  ${entry.id.padEnd(24)} ${entry.tier.padEnd(9)} ${entry.context.toLocaleString()} ctx` });
          emit({ kind: "muted", text: `  ${EDGE_MODEL.id.padEnd(24)} no key needed` });
          return;
        }
        const known = MODEL_POOL.find((entry) => entry.id === parsed.arg) || (parsed.arg === EDGE_MODEL.id ? EDGE_MODEL : null);
        if (!known) {
          emit({ kind: "err", text: `unknown model '${parsed.arg}'. /model lists them.` });
          return;
        }
        session.current.setModel(known.id).save();
        setModel(known.id);
        emit({ kind: "out", text: `pinned ${known.id} · ${known.name}` });
        return;
      }
      case "buffy":
      case "plan": {
        const plan = consolidate(OPEN_WORK);
        emit({ kind: "out", text: `Buffy consolidated ${plan.tasks.length} open rows across ${plan.groups.length} repos.` });
        for (const line of renderPlan(plan).split("\n")) emit({ kind: line.startsWith("###") ? "out" : "muted", text: line });
        emit({ kind: "muted", text: "The desk is a page: the plan is the deliverable, and the runs happen in CI." });
        return;
      }
      case "permissions": {
        const next = cyclePermission(permission);
        setMode(next);
        const mode = permissionMode(next);
        emit({ kind: "out", text: `${mode.label} — ${mode.detail}` });
        return;
      }
      case "ads": {
        const next = !ads;
        session.current.setAds(next).save();
        setAds(next);
        emit({ kind: "out", text: next ? "Sponsored card slot on: one card below a finished turn, disclosed." : "Sponsored card slot off: no card is rendered at all." });
        return;
      }
      case "allowance": {
        const lane = laneOf(activePick.model).id;
        const check = allowance.current.canAfford(lane);
        emit({ kind: "out", text: `${allowance.current.remaining()} of ${allowance.current.plan.turnsPerDay} free turns left today · ${allowance.current.spent} spent` });
        for (const entry of Object.entries(allowance.current.plan.cost)) emit({ kind: "muted", text: `  ${entry[0].padEnd(16)} ${entry[1]} turn${entry[1] === 1 ? "" : "s"}` });
        emit({ kind: check.ok ? "muted" : "err", text: check.ok ? `This turn (${lane}) costs ${check.cost}.` : `This turn (${lane}) costs ${check.cost} and does not fit; /model can pick a cheaper lane.` });
        return;
      }
      case "sessions": {
        // The rail is the desk's own rows, aged from the moments they were last
        // touched — this turn updates the live one — so the grouping is the same
        // grouping the app shell would draw, not a caption about it.
        const groups = railGroups(rail, Date.now());
        emit({ kind: "out", text: `SESSIONS · ${SESSION_VIEWS.map((view) => view.label).join(" · ")}` });
        for (const [key, label] of [["pinned", "PINNED"], ["projects", "PROJECTS"], ["active", "ACTIVE"], ["sessions", "SESSIONS"], ["telegram", "TELEGRAM"]]) {
          if (!groups[key].length) continue;
          emit({ kind: "out", text: label });
          for (const row of groups[key]) emit({ kind: "muted", text: `  ${row.title}${row.project ? ` · ${row.project}` : ""}  ${row.age}` });
        }
        emit({ kind: "muted", text: `Jobs: ${jobNote(planJobs(OPEN_WORK))}` });
        return;
      }
      case "prompt": {
        // The profile is a composer setting with a name, so it is readable from
        // the command line the way the permission mode is.
        const shape = profileById(parsed.arg || profile);
        if (parsed.arg && shape.id !== parsed.arg) {
          emit({ kind: "err", text: `unknown profile '${parsed.arg}'. /prompt lists them.` });
          return;
        }
        if (parsed.arg) setProfile(shape.id);
        emit({ kind: "out", text: `prompt: ${shape.label}` });
        emit({ kind: "muted", text: `  ${shape.system}` });
        emit({ kind: "muted", text: "  safety · " + SAFETY });
        return;
      }
      case "clear":
        setLines([]);
        session.current.clear();
        return;
      default:
        emit({ kind: "err", text: `/${parsed.command} is not a slash command. Try: ${SLASH_COMMANDS.map((entry) => `/${entry.id}`).join(", ")}.` });
    }
  };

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

    const parsed = parseSlash(line);
    if (parsed) {
      slash(parsed);
      return;
    }

    const [head] = line.toLowerCase().split(/\s+/);
    const looksLikeShell = SHELL_WORDS.has(head) || line.startsWith("? ") || line.startsWith("./");
    if (!looksLikeShell) {
      // A sentence is a prompt. That is the point of a coding terminal.
      prompt(line);
      return;
    }
    if (line.startsWith("?")) {
      prompt(line.slice(1));
      return;
    }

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
      <div className="desk-term" ref={terminalList} onClick={() => input.current?.focus()}>
        {lines.map((line, index) =>
          line.card ? (
            <div key={index} className="term-sponsor">
              <p className="term-sponsor-head">
                <span className="term-sponsor-tag">SPONSORED</span>
                <a href={line.card.url} target="_blank" rel="noopener noreferrer">{line.card.label}</a>
              </p>
              <p className="term-sponsor-line">{line.card.line}</p>
              <p className="term-sponsor-foot">
                <span>{line.card.disclosure}</span>
                <button type="button" aria-label={`Useful sponsor: ${line.card.label}`}>▲</button>
                <button type="button" aria-label={`Not useful sponsor: ${line.card.label}`}>▼</button>
              </p>
            </div>
          ) : (
            <div key={index} className={`desk-term-line term-${line.kind}`}>{line.text}</div>
          )
        )}
        {busy && <div className="desk-term-line term-muted">working…</div>}
        <div className="term-bar">
          <button type="button" className="term-pill" onClick={() => setMode(cyclePermission(permission))} title={permissionMode(permission).detail}>
            {permissionMode(permission).label}
          </button>
          {/* The lane pill is the picker's door: it already names the model the
              next turn will use, so the list of the others belongs under the name
              a person is reading rather than behind a slash command alone. */}
          <button
            type="button"
            className="term-pill term-pill-soft"
            onClick={() => setPicker((open) => !open)}
            aria-expanded={picker}
            aria-label={`${describeModel(activePick.model)} · ${describeLane(activePick.model)} — choose another model`}
            title={activePick.reason === "offline" ? "No key in this page: the on-device profile answers." : "Pick an open-weight model"}
          >
            {describeModel(activePick.model)} · {describeLane(activePick.model)}
          </button>
          {/* The profile is a composer setting, so it sits in the composer's own
              row and cycles in place; /prompt names the same four. */}
          <button
            type="button"
            className="term-pill term-pill-soft"
            onClick={nextProfile}
            aria-label={`prompt: ${profileById(profile).label} — switch to the next profile`}
            title={profileById(profile).system}
          >
            prompt: {profileById(profile).label}
          </button>
          {ads && <span className="term-pill term-pill-soft">sponsored slot on</span>}
        </div>
        {picker && (
          <ul className="term-picker" aria-label="Choose a model">
            {[...MODEL_POOL, EDGE_MODEL].map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-pressed={entry.id === model}
                  onClick={() => {
                    session.current.setModel(entry.id).save();
                    setModel(entry.id);
                    setPicker(false);
                    emit({ kind: "muted", text: `pinned ${entry.id} · ${entry.name}` });
                  }}
                >
                  <b>{entry.name}</b>
                  <span>
                    {entry.tier} · {entry.context.toLocaleString()} ctx
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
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
            aria-label="Terminal command or prompt"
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
