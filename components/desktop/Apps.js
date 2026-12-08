"use client";
/* The six apps on the desk. Each one has real state, real data and an error
   path when the data is not there — no screenshots pretending to be software. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ShyIcon from "../ShyIcon";
import { TOOL_LIST, wordCount, formatJson, minifyJson, toBase64, fromBase64, convertTime, uuid, password, checkContrast } from "../../lib/desktop/tools.js";
import { contrastRatio, composite, parseColor } from "../../lib/desktop/contrast.js";

const TOKEN_GLASS = { paper: "#111110", ink: "#f7f5ef", signal: "#7cf0c0", white: "#ffffff" };
const GLASS_ALPHA = 0.72;

/* ---------- Files ---------- */
function Files() {
  const [content, setContent] = useState(null);
  const [world, setWorld] = useState(null);
  const [error, setError] = useState("");
  const [pick, setPick] = useState("overview");

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch("/content.json").then((res) => {
        if (!res.ok) throw new Error(`content.json answered ${res.status}`);
        return res.json();
      }),
      fetch("/assets/open-world/manifest.json").then((res) => {
        if (!res.ok) throw new Error(`asset manifest answered ${res.status}`);
        return res.json();
      }),
    ])
      .then(([contentData, worldData]) => {
        if (!alive) return;
        setContent(contentData);
        setWorld(worldData);
      })
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, []);

  const assets = world?.assets || world?.models || [];
  const rows = content
    ? [
        ["Person", content.person?.name || "—"],
        ["Status", content.lookingFor?.status || content.person?.status || "—"],
        ["Capabilities", String(content.capabilities?.length ?? 0)],
        ["Achievements", String(content.achievements?.length ?? 0)],
        ["Case studies", String(content.work?.length ?? 0)],
        ["Content stamp", content.contentStamp || "—"],
      ]
    : [];

  return (
    <div className="app-split">
      <ul className="app-list" aria-label="Folders">
        {[
          ["overview", "Overview"],
          ["achievements", "Achievements"],
          ["world", `World assets${assets.length ? ` (${assets.length})` : ""}`],
        ].map(([id, label]) => (
          <li key={id}>
            <button type="button" aria-current={pick === id} onClick={() => setPick(id)}>
              <ShyIcon name={id === "world" ? "cube" : "folder"} size="0.95em" />
              {label}
            </button>
          </li>
        ))}
      </ul>
      <div className="app-pane">
        {error && <p className="app-error">Could not read the site data: {error}. The window stays open so you can try again.</p>}
        {!content && !error && <p className="app-muted">Reading /content.json…</p>}
        {pick === "overview" && content && (
          <>
            <h3>{content.person?.name}</h3>
            <p>{content.person?.bio || content.lookingFor?.note}</p>
            <dl>
              {rows.map(([key, value]) => (
                <div key={key} style={{ display: "contents" }}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {pick === "achievements" && content && (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {(content.achievements || []).slice(0, 12).map((item) => (
              <li key={item.event}>
                <b>{item.place}</b> · {item.event}
                <div className="app-muted">{item.role} · {item.date}</div>
              </li>
            ))}
          </ul>
        )}
        {pick === "world" && (
          <>
            {!world && !error && <p className="app-muted">Reading the asset manifest…</p>}
            {world && (
              <>
                <p className="app-muted">{assets.length} models the open world may draw. Every one is checked by the build gate.</p>
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 4 }}>
                  {assets.slice(0, 40).map((asset) => (
                    <li key={asset.path} style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-2xs)" }}>
                      {asset.path.split("/").pop()} · {Math.round((asset.bytes || asset.size || 0) / 1024)} kB
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Notes ---------- */
const NOTES_KEY = "shy.desk.notes.v1";

function Notes() {
  const [notes, setNotes] = useState([]);
  const [active, setActive] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(NOTES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed) && parsed.length) {
        setNotes(parsed);
        setActive(parsed[0].id);
      } else {
        const first = { id: "n1", title: "Untitled", body: "", updated: Date.now() };
        setNotes([first]);
        setActive(first.id);
      }
    } catch {
      setStatus("This browser is not letting the desk read storage; notes will not survive a reload.");
    }
  }, []);

  const save = useCallback((next) => {
    setNotes(next);
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(next));
      setStatus("Saved in this browser");
    } catch {
      setStatus("Could not write to storage. The note lives in this window only.");
    }
  }, []);

  const current = notes.find((note) => note.id === active) || null;

  return (
    <div className="app-split">
      <div style={{ display: "grid", gap: 8, alignContent: "start" }}>
        <button
          type="button"
          className="shy-btn" data-size="sm"
          onClick={() => {
            const note = { id: `n${Date.now()}`, title: "Untitled", body: "", updated: Date.now() };
            save([note, ...notes]);
            setActive(note.id);
          }}
        >
          New note
        </button>
        <ul className="app-list" aria-label="Notes">
          {notes.map((note) => (
            <li key={note.id}>
              <button type="button" aria-current={note.id === active} onClick={() => setActive(note.id)}>
                <ShyIcon name="note" size="0.9em" />
                {note.title || "Untitled"}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="app-pane" style={{ display: "grid", gap: 8, alignContent: "start" }}>
        {!current && <p className="app-muted">No note selected.</p>}
        {current && (
          <>
            <div className="app-field">
              <label htmlFor="note-title">Title</label>
              <input
                id="note-title"
                value={current.title}
                onChange={(event) => save(notes.map((note) => (note.id === current.id ? { ...note, title: event.target.value, updated: Date.now() } : note)))}
              />
            </div>
            <div className="app-field">
              <label htmlFor="note-body">Body</label>
              <textarea
                id="note-body"
                style={{ minHeight: 150 }}
                value={current.body}
                onChange={(event) => save(notes.map((note) => (note.id === current.id ? { ...note, body: event.target.value, updated: Date.now() } : note)))}
              />
            </div>
            <p className="app-muted">{wordCount(current.body).words} words · {status}</p>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Tools (rebuilt from jellykit) ---------- */
function Tools() {
  const [tab, setTab] = useState("words");
  const [text, setText] = useState("");
  const [fg, setFg] = useState("#f7f5ef");
  const [bg, setBg] = useState("#111110");
  const [time, setTime] = useState("");
  const [length, setLength] = useState(20);

  const stats = wordCount(text);
  const json = formatJson(text);
  const contrast = checkContrast(fg, bg);
  const clock = convertTime(time);
  const [passwordState, setPasswordState] = useState(() => password(20));
  const id = useMemo(() => uuid(), []);

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Tools</h2>
        <p>Six of jellykit&apos;s 548, rebuilt here</p>
      </div>
      <ul className="app-list" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", display: "grid" }} aria-label="Tools">
        {TOOL_LIST.map((tool) => (
          <li key={tool.id}>
            <button type="button" aria-current={tab === tool.id} title={tool.from} onClick={() => setTab(tool.id)}>
              {tool.name}
            </button>
          </li>
        ))}
      </ul>
      {tab !== "contrast" && tab !== "time" && tab !== "ids" && (
        <div className="app-field">
          <label htmlFor="tool-in">{TOOL_LIST.find((tool) => tool.id === tab)?.hint}</label>
          <textarea id="tool-in" value={text} onChange={(event) => setText(event.target.value)} placeholder="Paste text here…" />
        </div>
      )}

      {tab === "words" && (
        <dl className="app-pane">
          <div style={{ display: "contents" }}><dt>Words</dt><dd>{stats.words}</dd></div>
          <div style={{ display: "contents" }}><dt>Characters</dt><dd>{stats.characters}</dd></div>
          <div style={{ display: "contents" }}><dt>No spaces</dt><dd>{stats.charactersNoSpaces}</dd></div>
          <div style={{ display: "contents" }}><dt>Sentences</dt><dd>{stats.sentences}</dd></div>
          <div style={{ display: "contents" }}><dt>Paragraphs</dt><dd>{stats.paragraphs}</dd></div>
          <div style={{ display: "contents" }}><dt>Reading</dt><dd>{stats.reading}</dd></div>
        </dl>
      )}

      {tab === "json" && (
        <div className="app-pane">
          {json.ok ? <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{json.value || "Valid. Nothing to format yet."}</pre> : <p className="app-error">JSON error: {json.error}</p>}
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button type="button" className="shy-btn" data-size="sm" onClick={() => setText(minifyJson(text).value || text)}>Minify</button>
            <button type="button" className="shy-btn" data-size="sm" onClick={() => setText(formatJson(text).value || text)}>Format</button>
          </div>
        </div>
      )}

      {tab === "base64" && (
        <div className="app-pane" style={{ display: "grid", gap: 8 }}>
          <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{text ? toBase64(text) : "Type something above."}</pre>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="shy-btn" data-size="sm" onClick={() => setText(toBase64(text))}>Encode</button>
            <button
              type="button"
              className="shy-btn" data-size="sm"
              onClick={() => {
                const decoded = fromBase64(text);
                setText(decoded.ok ? decoded.value : text);
                if (!decoded.ok) setText(`${text}  ← not valid Base64`);
              }}
            >
              Decode
            </button>
          </div>
        </div>
      )}

      {tab === "time" && (
        <div className="app-pane" style={{ display: "grid", gap: 8 }}>
          <div className="app-field">
            <label htmlFor="tool-time">Epoch seconds, epoch millis or a date</label>
            <input id="tool-time" value={time} onChange={(event) => setTime(event.target.value)} placeholder="e.g. 1765238400" />
          </div>
          {clock ? (
            <dl>
              <div style={{ display: "contents" }}><dt>Epoch</dt><dd>{clock.epoch}</dd></div>
              <div style={{ display: "contents" }}><dt>ISO 8601</dt><dd>{clock.iso}</dd></div>
              <div style={{ display: "contents" }}><dt>Local</dt><dd>{clock.local}</dd></div>
            </dl>
          ) : (
            <p className="app-error">That is not a date this desk can read.</p>
          )}
        </div>
      )}

      {tab === "ids" && (
        <div className="app-pane" style={{ display: "grid", gap: 10 }}>
          <div>
            <p className="app-muted">UUID v4</p>
            <code style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-xs)", overflowWrap: "anywhere" }}>
              {id || "This browser has no crypto.randomUUID"}
            </code>
          </div>
          <div className="app-field">
            <label htmlFor="tool-len">Password length: {length}</label>
            <input id="tool-len" type="range" min="8" max="64" value={length} onChange={(event) => setLength(Number(event.target.value))} />
          </div>
          <code style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-xs)", overflowWrap: "anywhere" }}>{passwordState.value}</code>
          <p className="app-muted">{passwordState.bits} bits · {passwordState.strength}</p>
          <button type="button" className="shy-btn" data-size="sm" onClick={() => setPasswordState(password(length))}>Make another</button>
        </div>
      )}

      {tab === "contrast" && (
        <div className="app-pane" style={{ display: "grid", gap: 10 }}>
          <div className="app-grid-2">
            <div className="app-field"><label htmlFor="fg">Text</label><input id="fg" value={fg} onChange={(event) => setFg(event.target.value)} /></div>
            <div className="app-field"><label htmlFor="bg">Background</label><input id="bg" value={bg} onChange={(event) => setBg(event.target.value)} /></div>
          </div>
          {contrast.ok ? (
            <>
              <p style={{ background: bg, color: fg, padding: "10px 12px", borderRadius: 6, border: "1px solid var(--line)" }}>
                The quick brown fox jumps over the lazy dog.
              </p>
              <p>
                <b style={{ fontSize: "var(--text-xl)", fontVariantNumeric: "tabular-nums" }}>{contrast.ratio}:1</b>{" "}
                {contrast.aa ? "passes AA for body text" : contrast.largeAA ? "passes AA for large text only" : "fails AA"}
              </p>
            </>
          ) : (
            <p className="app-error">{contrast.error}</p>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Terminal ---------- */
const HELP = [
  "help — this list",
  "ls — the apps on this desk",
  "open <app> — open a window",
  "theme paper|light — switch the palette",
  "accent mint|amber|red — switch the signal colour",
  "stats — frame rate and window count",
  "neofetch — the engine this site ships",
  "date, whoami, clear",
];

function Terminal({ ctx }) {
  const [lines, setLines] = useState([{ t: "out", v: "shycodelix desk — type `help`" }]);
  const [cmd, setCmd] = useState("");
  const inputRef = useRef(null);

  const run = (raw) => {
    const [name, ...rest] = raw.trim().split(/\s+/);
    const arg = rest.join(" ");
    const out = [];
    switch (name) {
      case "":
        break;
      case "help":
        out.push(...HELP);
        break;
      case "ls":
        out.push(...ctx.apps.map((app) => `${app.id.padEnd(10)} ${app.title} — ${app.blurb}`));
        break;
      case "open": {
        const app = ctx.apps.find((item) => item.id === arg || item.title.toLowerCase() === arg.toLowerCase());
        if (!app) out.push(`no app called “${arg}”. Try ls.`);
        else {
          ctx.openApp(app.id);
          out.push(`opening ${app.title}…`);
        }
        break;
      }
      case "theme":
        if (arg === "paper" || arg === "light") {
          ctx.set("theme", arg);
          out.push(`theme is ${arg}`);
        } else out.push("theme takes paper or light");
        break;
      case "accent":
        if (["mint", "amber", "red"].includes(arg)) {
          ctx.set("accent", arg);
          out.push(`accent is ${arg}`);
        } else out.push("accent takes mint, amber or red");
        break;
      case "stats":
        out.push(`fps ${ctx.fps.toFixed(1)} · windows ${ctx.windows.length} · minimised ${ctx.windows.filter((w) => w.min).length}`);
        break;
      case "neofetch":
        out.push(`shycodelix desk · ${ctx.engine.repository}@${ctx.engine.revision.slice(0, 7)}`);
        out.push(`engine ${Math.round(ctx.engine.artifact.bytes / 1024)} kB · wasm sha ${ctx.engine.artifact.sha256.slice(0, 12)}`);
        out.push(`assets ${ctx.assets} · windows ${ctx.windows.length}`);
        break;
      case "date":
        out.push(new Date().toString());
        break;
      case "whoami":
        out.push("shy — operations, production, content");
        break;
      case "clear":
        setLines([]);
        setCmd("");
        return;
      default:
        out.push(`${name}: command not found. Try help.`);
    }
    if (out.length) setLines((prev) => [...prev, { t: "in", v: raw }, ...out.map((v) => ({ t: "out", v }))].slice(-200));
    else setLines((prev) => [...prev, { t: "in", v: raw }].slice(-200));
    setCmd("");
  };

  return (
    <div className="app-shell" style={{ minHeight: 0 }} onClick={() => inputRef.current?.focus()}>
      <div className="term" style={{ minHeight: 220 }}>
        {lines.map((line, index) => (
          <div className="term-line" key={index}>
            {line.t === "in" ? <span style={{ color: "var(--signal)" }}>❯ </span> : null}
            {line.v}
          </div>
        ))}
        <form
          className="term-form"
          onSubmit={(event) => {
            event.preventDefault();
            run(cmd);
          }}
        >
          <span>❯</span>
          <input
            ref={inputRef}
            className="term-input"
            value={cmd}
            onChange={(event) => setCmd(event.target.value)}
            aria-label="Command"
            autoComplete="off"
            spellCheck={false}
          />
        </form>
      </div>
    </div>
  );
}

/* ---------- Activity ---------- */
function Monitor({ ctx }) {
  const [fps, setFps] = useState(0);
  const [memory, setMemory] = useState(null);

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now) => {
      frames += 1;
      if (now - last >= 500) {
        setFps((frames * 1000) / (now - last));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const read = () => setMemory(performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
    read();
    const id = setInterval(read, 2000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    ctx.reportFps(fps);
  }, [fps, ctx]);

  const live = ctx.windows.filter((win) => !win.min).length;

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Activity</h2>
        <p>measured in this tab</p>
      </div>
      <div className="mon-bars">
        <div className="mon-bar"><span>Frame rate</span><i><b style={{ width: `${Math.min(100, (fps / 60) * 100)}%` }} /></i><span>{fps.toFixed(0)} fps</span></div>
        <div className="mon-bar"><span>Windows</span><i><b style={{ width: `${Math.min(100, live * 14)}%` }} /></i><span>{live} live</span></div>
        <div className="mon-bar"><span>Heap</span><i><b style={{ width: `${Math.min(100, (memory || 0) / 2)}%` }} /></i><span>{memory === null ? "n/a" : `${memory} MB`}</span></div>
      </div>
      <div className="app-pane">
        <dl>
          <div style={{ display: "contents" }}><dt>Engine</dt><dd>{ctx.engine.repository}</dd></div>
          <div style={{ display: "contents" }}><dt>Revision</dt><dd>{ctx.engine.revision.slice(0, 12)}</dd></div>
          <div style={{ display: "contents" }}><dt>WASM</dt><dd>{ctx.engine.artifact.bytes.toLocaleString()} bytes</dd></div>
          <div style={{ display: "contents" }}><dt>SHA-256</dt><dd>{ctx.engine.artifact.sha256.slice(0, 16)}…</dd></div>
          <div style={{ display: "contents" }}><dt>World assets</dt><dd>{ctx.assets}</dd></div>
          <div style={{ display: "contents" }}><dt>Uptime</dt><dd>{Math.round((Date.now() - ctx.startedAt) / 1000)} s</dd></div>
        </dl>
        {memory === null && <p className="app-muted" style={{ marginTop: 8 }}>This browser does not report a JS heap size. The other numbers still come from the live tab.</p>}
      </div>
    </div>
  );
}

/* ---------- Studio ---------- */
/* Real captures of the running world at device pixel ratio 2, taken 8 December
   2026 from /os/?mode=world. They are the files the build already had in
   artifacts/, copied into public/ unchanged — not new shots, not upscales. */
const STILLS = [
  {
    src: "/stills/world-spawn-dpr2.png",
    title: "Spawn, night",
    note: "The world at its spawn point, DPR 2, 864×2132 handles. The district, the rain and the street lights, drawn by the Avante Engine.",
    w: 864,
    h: 2132,
  },
  {
    src: "/stills/world-hud-landscape-dpr2.png",
    title: "HUD, landscape",
    note: "The mobile HUD in a phone held sideways, DPR 2: drive stick, action buttons, minimap.",
    w: 1688,
    h: 780,
  },
  {
    src: "/stills/world-hud-portrait-dpr2.png",
    title: "HUD, portrait",
    note: "The same HUD upright at 390×844, DPR 2, with the touch controls under the thumb.",
    w: 390,
    h: 844,
  },
  {
    src: "/stills/world-hud-320-dpr2.png",
    title: "HUD, 320 px",
    note: "The narrowest phone the HUD supports, DPR 2, 320×568. Nothing overlaps at this width.",
    w: 320,
    h: 568,
  },
];

function Studio() {
  const [pick, setPick] = useState(0);
  const [broken, setBroken] = useState([]);
  const still = STILLS[pick];

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Studio</h2>
        <p>{STILLS.length - broken.length} of {STILLS.length} stills · captured 8 Dec 2026 at DPR 2</p>
      </div>
      <div className="app-thumbs">
        {STILLS.map((item, index) => (
          <button type="button" key={item.src} className="app-thumb" aria-current={index === pick} onClick={() => setPick(index)}>
            {broken.includes(item.src) ? (
              <span className="app-error" style={{ display: "block", minHeight: 60 }}>Missing: {item.src}</span>
            ) : (
              <img
                src={item.src}
                alt={item.title}
                width={item.w}
                height={item.h}
                loading="lazy"
                onError={() => setBroken((prev) => [...new Set([...prev, item.src])])}
              />
            )}
            <span>{item.title}</span>
          </button>
        ))}
      </div>
      <figure className="app-pane" style={{ margin: 0, display: "grid", gap: 6 }}>
        {broken.includes(still.src) ? (
          <p className="app-error">The still “{still.title}” is not at {still.src}. The desk keeps the caption and explains the gap instead of showing a broken frame.</p>
        ) : (
          <img src={still.src} alt={still.title} width={still.w} height={still.h} style={{ width: "100%", height: "auto", borderRadius: 6 }} />
        )}
        <figcaption className="app-muted">{still.title} — {still.note}</figcaption>
      </figure>
    </div>
  );
}

/* ---------- Settings ---------- */
function Settings({ ctx }) {
  const paper = parseColor(TOKEN_GLASS.paper);
  const white = parseColor(TOKEN_GLASS.white);
  const glass = composite(paper, GLASS_ALPHA, white);
  const ink = parseColor(TOKEN_GLASS.ink);
  const signal = parseColor(TOKEN_GLASS.signal);

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Settings</h2>
        <p>changes apply at once</p>
      </div>
      <div className="app-pane" style={{ display: "grid", gap: 12 }}>
        <div className="app-field">
          <label htmlFor="set-theme">Theme</label>
          <select id="set-theme" value={ctx.settings.theme} onChange={(event) => ctx.set("theme", event.target.value)}>
            <option value="paper">Paper (near black)</option>
            <option value="light">Light (warm white)</option>
          </select>
        </div>
        <div className="app-field">
          <label htmlFor="set-accent">Accent</label>
          <select id="set-accent" value={ctx.settings.accent} onChange={(event) => ctx.set("accent", event.target.value)}>
            <option value="mint">Mint</option>
            <option value="amber">Amber</option>
            <option value="red">Red</option>
          </select>
        </div>
        <div className="cc-grid">
          <button type="button" className="cc-toggle" aria-pressed={ctx.settings.motion === "calm"} onClick={() => ctx.set("motion", ctx.settings.motion === "calm" ? "full" : "calm")}>
            <ShyIcon name="activity" size="0.95em" /> Reduce motion
          </button>
          <button type="button" className="cc-toggle" aria-pressed={ctx.settings.glass === "opaque"} onClick={() => ctx.set("glass", ctx.settings.glass === "opaque" ? "liquid" : "opaque")}>
            <ShyIcon name="sun" size="0.95em" /> Reduce transparency
          </button>
        </div>
      </div>
      <div className="app-pane">
        <h3 style={{ fontSize: "var(--text-sm)" }}>Text over glass, measured</h3>
        <dl>
          <div style={{ display: "contents" }}><dt>Glass over white</dt><dd>rgb({glass.r} {glass.g} {glass.b})</dd></div>
          <div style={{ display: "contents" }}><dt>Ink on it</dt><dd>{contrastRatio(ink, glass).toFixed(2)}:1</dd></div>
          <div style={{ display: "contents" }}><dt>Signal on it</dt><dd>{contrastRatio(signal, glass).toFixed(2)}:1</dd></div>
        </dl>
        <p className="app-muted" style={{ marginTop: 6 }}>
          The glass tint is 72% of the paper colour, so these two ratios hold even when a screenshot is behind the window.
        </p>
      </div>
    </div>
  );
}

export function AppBody({ appId, ctx }) {
  switch (appId) {
    case "files":
      return <Files />;
    case "notes":
      return <Notes />;
    case "tools":
      return <Tools />;
    case "terminal":
      return <Terminal ctx={ctx} />;
    case "monitor":
      return <Monitor ctx={ctx} />;
    case "studio":
      return <Studio />;
    case "settings":
      return <Settings ctx={ctx} />;
    default:
      return <p className="app-error">No app is registered for “{appId}”.</p>;
  }
}
