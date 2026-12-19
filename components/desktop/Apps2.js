"use client";
/* The desk's apps, part two: Preview, Calculator, Activity, Settings, Launchpad,
   Trash, the aim trainer, the scenes, achievements and the minesweeper.

   Achievements and Minesweeper are the old room desktop's own components, mounted
   here unchanged, so those two are carried forward rather than re-drawn. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ShyIcon from "../ShyIcon";
import Achievements from "../Achievements";
import AimTrainer from "../AimTrainer";
import Minesweeper from "../Minesweeper";
import { HOME, TRASH, basename, list, move, readFile, remove, resolvePath, usage, walk } from "../../lib/desktop/vfs.js";
import { contrastRatio, composite, parseColor } from "../../lib/desktop/contrast.js";
import { LAB_FILES } from "../../lib/desktop/lab.js";
import LicencesPanel from "../LicencesPanel";

const size = (n) => (n > 1024 * 1024 ? `${(n / 1048576).toFixed(1)} MB` : n > 1024 ? `${(n / 1024).toFixed(1)} kB` : `${n} B`);

/* ---------- Preview ---------- */
const SITE_IMAGES = [
  { name: "world-spawn-dpr2.png", path: "/stills/world-spawn-dpr2.png", note: "the world at spawn, DPR 2" },
  { name: "world-hud-landscape-dpr2.png", path: "/stills/world-hud-landscape-dpr2.png", note: "HUD, landscape, DPR 2" },
  { name: "world-hud-portrait-dpr2.png", path: "/stills/world-hud-portrait-dpr2.png", note: "HUD, portrait, DPR 2" },
  { name: "world-hud-320-dpr2.png", path: "/stills/world-hud-320-dpr2.png", note: "HUD at 320 px, DPR 2" },
];

function PreviewVideo({ src, name, fit, mediaSize, note }) {
  const player = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);

  async function togglePlayback() {
    const video = player.current;
    if (!video) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    setError(false);
    try {
      await video.play();
    } catch {
      setError(true);
    }
  }

  return (
    <>
      <div className="preview-stage" data-fit={fit ? "true" : undefined}>
        <video
          ref={player} src={src} controls loop playsInline preload="metadata" style={mediaSize} aria-label={name}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onDurationChange={(event) => {
            const value = event.currentTarget.duration;
            setDuration(Number.isFinite(value) ? value : 0);
          }}
        />
      </div>
      <div className="preview-video-footer">
        <div className="preview-video-controls">
          <button type="button" className="preview-fit" onClick={togglePlayback} aria-label={`${playing ? "Pause" : "Play"} ${name}`}>
            {playing ? "Pause" : "Play"}
          </button>
          <label className="preview-zoom">
            <span>Seek</span>
            <input
              type="range" min="0" max={duration} step="0.25" value={Math.min(time, duration)} disabled={duration <= 0}
              aria-label={`Seek in ${name}`}
              onChange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                player.current.currentTime = value;
                setTime(value);
              }}
            />
          </label>
        </div>
        <p className="app-muted">{note}</p>
        {error && <p className="app-error" role="status">Couldn’t start playback.</p>}
        {/* The browser tabs through native video controls before the footer. */}
        <span className="sr-only" tabIndex={0} onFocus={(event) => {
          event.currentTarget.closest(".desk-win")?.querySelector('[data-kind="close"]')?.focus();
        }} />
      </div>
    </>
  );
}

export function Preview({ ctx, win }) {
  const { tree } = ctx;
  const fromStore = useMemo(
    () => walk(tree, HOME).filter((row) => row.kind === "file" && /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(row.path)),
    [tree],
  );
  const images = [
    ...fromStore.map((row) => ({ name: basename(row.path), path: row.path, note: "in this desk's store" })),
    ...SITE_IMAGES,
    ...LAB_FILES.map((file) => ({ name: file.name, path: file.src, note: `${file.stamp} · media` })),
  ];
  const pick = win?.path || images[0]?.path || SITE_IMAGES[0].path;
  const [view, setView] = useState(null);
  // A zoom belongs to one file, so the first render of new media is already fit.
  const fileView = view?.path === pick ? view : null;
  const zoom = fileView?.zoom ?? 1;
  const labIndex = LAB_FILES.findIndex((file) => file.src === pick);
  const isLabFile = labIndex >= 0;
  const fitLab = isLabFile && (fileView?.fit ?? true);
  const mediaSize = fitLab ? undefined : { width: `${zoom * 100}%`, maxWidth: "none" };
  const isStore = pick.startsWith("/home");
  const src = isStore ? (() => { try { return readFile(tree, pick); } catch { return ""; } })() : pick;
  const isVideo = /\.(mp4|webm|mov)$/i.test(pick);
  const current = images.find((item) => item.path === pick);

  const choose = (path) => {
    const file = images.find((item) => item.path === path);
    if (!file || file.path === pick) return;
    setView(null);
    ctx.selectPreviewFile(win.id, file);
  };
  const stepLab = (direction) => {
    const next = (labIndex + direction + LAB_FILES.length) % LAB_FILES.length;
    choose(LAB_FILES[next].src);
  };

  return (
    <div className="app-shell preview-app" data-lab-media={isLabFile ? "true" : undefined}>
      <div className="preview-bar">
        {isLabFile && (
          <div className="preview-lab-nav" role="group" aria-label="Browse Lab files">
            <button type="button" className="preview-fit" aria-label="Previous Lab file" onClick={() => stepLab(-1)}>
              <span aria-hidden="true">‹</span>
            </button>
            <span className="preview-lab-position" role="status">
              <span aria-hidden="true">{labIndex + 1}/{LAB_FILES.length}</span>
              <span className="sr-only">{current.name}, file {labIndex + 1} of {LAB_FILES.length}</span>
            </span>
            <button type="button" className="preview-fit" aria-label="Next Lab file" onClick={() => stepLab(1)}>
              <span aria-hidden="true">›</span>
            </button>
          </div>
        )}
        <select aria-label="Media file" value={pick} onChange={(event) => choose(event.target.value)}>
          {images.map((item) => (
            <option key={item.path} value={item.path}>
              {item.name}
            </option>
          ))}
        </select>
        {isLabFile && (
          <button type="button" className="preview-fit" aria-pressed={fitLab} onClick={() => setView({ path: pick, zoom, fit: !fitLab })}>
            Fit to window
          </button>
        )}
        <label className="preview-zoom">
          <span>{fitLab ? "Zoom" : `Zoom ${Math.round(zoom * 100)}%`}</span>
          <input type="range" min="50" max="300" step="10" value={zoom * 100} onChange={(event) => setView({ path: pick, zoom: Number(event.target.value) / 100, fit: false })} aria-label="Zoom" />
        </label>
      </div>
      {src && isVideo ? (
        <PreviewVideo key={src} src={src} name={current?.name || "video"} fit={fitLab} mediaSize={mediaSize} note={current?.note} />
      ) : (
        <>
          <div key={pick} className="preview-stage" data-fit={fitLab ? "true" : undefined}>
            {src ? <img src={src} alt={current?.name || "preview"} style={mediaSize} data-dpr={isLabFile ? undefined : "2"} /> :
              <p className="app-error">That file is not readable as an image. Store a PNG, JPEG, GIF, WebP or SVG first.</p>}
          </div>
          <p className="app-muted">
            {isLabFile ? current?.note : (
              <>{current?.name} — {current?.note}. The stills in /stills are DPR 2 captures, so they stay sharp at 100% on a retina screen.</>
            )}
          </p>
        </>
      )}
    </div>
  );
}

/* ---------- Calculator ---------- */
const KEYS = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+"];

export function Calculator() {
  const [display, setDisplay] = useState("0");
  const [acc, setAcc] = useState(null);
  const [op, setOp] = useState(null);
  const [fresh, setFresh] = useState(true);
  const [error, setError] = useState("");

  const applyOp = (a, b, operator) => {
    if (operator === "+") return a + b;
    if (operator === "-") return a - b;
    if (operator === "*") return a * b;
    if (operator === "/") {
      if (b === 0) throw new Error("Cannot divide by zero");
      return a / b;
    }
    return b;
  };

  const press = (key) => {
    setError("");
    if (/[0-9]/.test(key)) {
      setDisplay((value) => (fresh || value === "0" ? key : value + key));
      setFresh(false);
      return;
    }
    if (key === ".") {
      setDisplay((value) => (fresh ? "0." : value.includes(".") ? value : `${value}.`));
      setFresh(false);
      return;
    }
    if (key === "=") {
      if (op === null || acc === null) return;
      try {
        const value = applyOp(acc, Number(display), op);
        setDisplay(String(Number(value.toFixed(10))));
        setAcc(null);
        setOp(null);
        setFresh(true);
      } catch (problem) {
        setError(problem.message);
        setDisplay("0");
        setAcc(null);
        setOp(null);
        setFresh(true);
      }
      return;
    }
    if (key === "C") {
      setDisplay("0");
      setAcc(null);
      setOp(null);
      setFresh(true);
      return;
    }
    try {
      const next = acc === null ? Number(display) : applyOp(acc, Number(display), op);
      setAcc(next);
      setDisplay(String(next));
      setOp(key);
      setFresh(true);
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <div className="app-shell calc-app">
      <output className="calc-display" aria-live="polite">
        {display}
      </output>
      {error && <p className="app-error">{error}</p>}
      <div className="calc-grid">
        {KEYS.map((key) => (
          <button key={key} type="button" className="calc-key" data-op={"/*-+=".includes(key)} onClick={() => press(key)}>
            {key}
          </button>
        ))}
        <button type="button" className="calc-key" data-op="true" onClick={() => press("C")}>
          C
        </button>
      </div>
      <p className="app-muted">Real arithmetic, including the divide-by-zero error. Keyboard: digits, then Enter for =.</p>
    </div>
  );
}

/* ---------- Activity ---------- */
export function Activity({ ctx }) {
  const [frame, setFrame] = useState({ ms: 0, fps: 0 });
  const [memory, setMemory] = useState(null);
  const stats = useMemo(() => usage(ctx.tree), [ctx.tree]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let frames = 0;
    let total = 0;
    const tick = (now) => {
      const delta = now - last;
      last = now;
      if (delta < 500) {
        frames += 1;
        total += delta;
      }
      if (frames >= 30) {
        setFrame({ ms: total / frames, fps: 1000 / (total / frames) });
        frames = 0;
        total = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const memoryTimer = setInterval(() => {
      const heap = performance.memory;
      setMemory(heap ? heap.usedJSHeapSize : null);
    }, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(memoryTimer);
    };
  }, []);

  const rows = [
    ["Frame time", `${frame.ms.toFixed(1)} ms`],
    ["Frame rate", `${frame.fps.toFixed(0)} fps`],
    ["Windows", String(ctx.windows.length)],
    ["Focused", ctx.focusedTitle || "—"],
    ["Files", `${stats.files} files, ${stats.dirs} folders`],
    ["Store used", size(stats.bytes)],
    ["Storage", ctx.mode === "idb" ? "IndexedDB" : ctx.mode === "localStorage" ? "localStorage" : "memory only"],
    ["Browser quota", ctx.quota ? `${size(ctx.quota.usage)} of ${size(ctx.quota.quota)}` : "not reported by this browser"],
    ["JS heap", memory ? size(memory) : "not exposed by this browser"],
  ];

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Activity</h2>
        <p>measured in this tab, right now</p>
      </div>
      <div className="app-pane">
        <dl>
          {rows.map(([key, value]) => (
            <div key={key} style={{ display: "contents" }}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mon-bars">
        <div className="mon-bar">
          <span>frame</span>
          <i>
            <b style={{ width: `${Math.min(100, (frame.ms / 33.4) * 100).toFixed(0)}%` }} />
          </i>
          <span>{frame.ms.toFixed(1)} ms</span>
        </div>
      </div>
      <p className="app-muted">With several windows open this number is the desk's own cost: the desk renders every pane from the same React tree.</p>
    </div>
  );
}

/* ---------- Settings ---------- */
const WALLS = [
  ["field", "Mint field"],
  ["dune", "Warm dune"],
  ["grid", "Night grid"],
];

export function Settings({ ctx }) {
  const { settings, set } = ctx;
  const paper = parseColor("#111110");
  const glass = composite(paper, 0.72, parseColor("#ffffff"));
  const ink = contrastRatio(parseColor("#f7f5ef"), glass);
  const signal = contrastRatio(parseColor("#7cf0c0"), glass);

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Settings</h2>
        <p>every switch here changes the desk at once</p>
      </div>

      <div className="app-grid-2">
        <div className="app-field">
          <label htmlFor="set-theme">Theme</label>
          <select id="set-theme" value={settings.theme} onChange={(event) => set("theme", event.target.value)}>
            <option value="paper">Paper (dark)</option>
            <option value="light">Light</option>
          </select>
        </div>
        <div className="app-field">
          <label htmlFor="set-accent">Accent</label>
          <select id="set-accent" value={settings.accent} onChange={(event) => set("accent", event.target.value)}>
            <option value="mint">Mint</option>
            <option value="amber">Amber</option>
            <option value="red">Red</option>
          </select>
        </div>
        <div className="app-field">
          <label htmlFor="set-wall">Wallpaper</label>
          <select id="set-wall" value={settings.wall} onChange={(event) => set("wall", event.target.value)}>
            {WALLS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="app-field">
          <label htmlFor="set-glass">Transparency</label>
          <select id="set-glass" value={settings.glass} onChange={(event) => set("glass", event.target.value)}>
            <option value="liquid">Liquid glass</option>
            <option value="opaque">Opaque</option>
          </select>
        </div>
        <div className="app-field">
          <label htmlFor="set-motion">Motion scale</label>
          <select id="set-motion" value={settings.motionScale || "ultra"} onChange={(event) => set("motionScale", event.target.value)}>
            <option value="low">Low</option>
            <option value="balanced">Balanced</option>
            <option value="high">High</option>
            <option value="ultra">Ultra (Full)</option>
          </select>
        </div>
        <div className="app-field">
          <label htmlFor="set-eightbit">8-bit mode</label>
          <select id="set-eightbit" value={settings.eightBit ? "on" : "off"} onChange={(event) => set("eightBit", event.target.value === "on")}>
            <option value="off">Off (Liquid Glass)</option>
            <option value="on">On</option>
          </select>
        </div>
        <div className="app-field">
          <label htmlFor="set-storage">Storage</label>
          <output id="set-storage" style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-xs)" }}>
            {ctx.mode} · {ctx.quota ? size(ctx.quota.usage) : "quota unknown"}
          </output>
        </div>
      </div>

      <div className="app-pane">
        <h3>Contrast on this glass</h3>
        <p>
          Ink on the window tint: <b>{ink.toFixed(2)}:1</b>. Signal colour: <b>{signal.toFixed(2)}:1</b>. Both are measured against a white screenshot behind the pane, which is
          the worst backdrop the desk can produce.
        </p>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className="shy-btn" data-size="sm" onClick={() => ctx.resetFiles()}>
          Reset the files to their first state
        </button>
      </div>

      {/* Under About: the same sheet the Open World pause menu draws, from the
          same JSON. One list, two houses, no second copy to forget. */}
      <section id="settings-licences" aria-labelledby="settings-licences-title" style={{ marginTop: 18 }}>
        <h3 id="settings-licences-title">About · Licences</h3>
        <p>
          Every font, model, texture and library on this site, with its licence and its source. The
          room's pause sheet draws this same list.
        </p>
        <LicencesPanel compact autoFocus={false} />
      </section>
    </div>
  );
}

/* ---------- Launchpad ---------- */
export function Launchpad({ ctx }) {
  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Launchpad</h2>
        <p>{ctx.apps.length} apps on this desk</p>
      </div>
      <div className="launch-grid">
        {ctx.apps.map((app) => (
          <button key={app.id} type="button" className="launch-item" onClick={() => ctx.openApp(app.id)}>
            <ShyIcon name={app.icon} size="1.6em" />
            <span>{app.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Trash ---------- */
export function TrashApp({ ctx }) {
  const { tree, apply, notify } = ctx;
  const rows = useMemo(() => {
    try {
      return list(tree, TRASH);
    } catch {
      return [];
    }
  }, [tree]);

  const restore = (row) => {
    const target = `${HOME}/Documents/${basename(row.name).replace(/ \d{4}-\d{2}-\d{2}.*$/, "")}`;
    try {
      apply((t) => {
        try {
          move(t, row.path, target);
        } catch {
          move(t, row.path, `${target} (restored)`);
        }
      });
      notify("Trash", `${basename(row.name)} restored.`);
    } catch (error) {
      notify("Trash", error.message);
    }
  };

  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Trash</h2>
        <p>{rows.length ? `${rows.length} item(s) — restore one or empty it` : "empty"}</p>
      </div>
      <ul className="finder-list">
        {rows.map((row) => (
          <li key={row.path} className="finder-row" data-kind={row.kind}>
            <span className="finder-name">
              <ShyIcon name={row.kind === "dir" ? "folder" : "file"} size="0.95em" />
              {row.name}
            </span>
            <button type="button" className="shy-btn" data-size="sm" onClick={() => restore(row)}>
              Restore
            </button>
          </li>
        ))}
      </ul>
      {rows.length > 0 && (
        <button
          type="button"
          className="shy-btn"
          data-size="sm"
          onClick={() => {
            apply((t) => {
              for (const row of rows) remove(t, row.path, { recursive: true });
            });
            notify("Trash", "Trash emptied. Those files are gone.");
          }}
        >
          Empty trash
        </button>
      )}
    </div>
  );
}

/* ---------- Aim trainer: the old component, mounted ---------- */
export function Aim({ ctx }) {
  const { notify } = ctx || {};
  const say = useCallback((text) => notify?.("Aim Trainer", String(text)), [notify]);
  return (
    <div className="app-shell aim-app">
      <AimTrainer say={say} />
    </div>
  );
}

/* ---------- Scenes (the three stills, carried forward) ---------- */
export function Scenes() {
  const [pick, setPick] = useState(0);
  const still = SITE_IMAGES[pick];
  return (
    <div className="app-shell">
      <div className="app-head">
        <h2>Scenes</h2>
        <p>{SITE_IMAGES.length} stills of the open world · DPR 2</p>
      </div>
      <div className="app-thumbs">
        {SITE_IMAGES.map((item, index) => (
          <button key={item.path} type="button" className="app-thumb" aria-current={index === pick} onClick={() => setPick(index)}>
            <img src={item.path} alt={item.name} loading="lazy" />
            <span>{item.name}</span>
          </button>
        ))}
      </div>
      <figure className="app-pane" style={{ margin: 0 }}>
        <img src={still.path} alt={still.note} style={{ width: "100%", height: "auto", borderRadius: 6 }} />
        <figcaption className="app-muted">
          {still.note}. Open s&amp;box in the Library to step inside.
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------- Achievements and Minesweeper: the old components, mounted ---------- */
/*
 * The old desktop's windows called beep(), say() and celebrate() on their host.
 * Those are the desk's own sound and notification paths, not the components', so
 * they are wired here: a short Web Audio tone, and a notification in the desk's
 * centre. Nothing is faked and neither component is edited.
 */
function useBeep() {
  return useCallback((hz = 440, ms = 90) => {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      window.__deskAudio = window.__deskAudio || new Audio();
      const audio = window.__deskAudio;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "square";
      osc.frequency.value = hz;
      gain.gain.value = 0.035;
      osc.connect(gain).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + ms / 1000);
    } catch {
      /* a silent desk is not a broken desk */
    }
  }, []);
}

export function OldAchievements() {
  const beep = useBeep();
  return (
    <div className="app-shell">
      <Achievements beep={beep} />
    </div>
  );
}

export function OldMines({ ctx }) {
  const beep = useBeep();
  const { notify } = ctx || {};
  const say = useCallback((text) => notify?.("Minesweeper", String(text)), [notify]);
  const celebrate = useCallback((text) => notify?.("Minesweeper", String(text)), [notify]);
  return (
    <div className="app-shell">
      <Minesweeper beep={beep} say={say} celebrate={celebrate} />
    </div>
  );
}

export { resolvePath };
