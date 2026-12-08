"use client";
/* The desk: menu bar, windows, dock, spotlight. State lives in
   lib/desktop/windows.js; this file is the pointer, the keyboard and the paint. */

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import ShyIcon from "../ShyIcon";
import { APPS, MENU_BAR, appById } from "../../lib/desktop/apps.js";
import { SHORTCUTS, createState, topWindow, windowsReducer } from "../../lib/desktop/windows.js";
import { searchApps } from "../../lib/desktop/search.js";
import { AppBody } from "./Apps";
import engineLock from "../../engine.lock.json";

const SETTINGS_KEY = "shy.desk.settings.v1";
const DEFAULT_SETTINGS = { theme: "paper", accent: "mint", motion: "full", glass: "liquid" };

function useClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/* ---------- a window ---------- */
function WindowFrame({ win, focused, layer, dispatch, children }) {
  const drag = useRef(null);

  const startDrag = (event) => {
    if (event.button !== 0) return;
    dispatch({ type: "focus", id: win.id });
    const bounds = layer.current?.getBoundingClientRect();
    drag.current = {
      mode: "move",
      startX: event.clientX,
      startY: event.clientY,
      x: win.x,
      y: win.y,
      maxX: (bounds?.width || 1200) - 120,
      maxY: (bounds?.height || 700) - 60,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const startResize = (edge) => (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    dispatch({ type: "focus", id: win.id });
    drag.current = { mode: "resize", edge, startX: event.clientX, startY: event.clientY, x: win.x, y: win.y, w: win.w, h: win.h };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onMove = (event) => {
    const state = drag.current;
    if (!state) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (state.mode === "move") {
      dispatch({
        type: "move",
        id: win.id,
        x: Math.max(-win.w + 120, Math.min(state.maxX, state.x + dx)),
        y: Math.max(0, Math.min(state.maxY, state.y + dy)),
      });
      return;
    }
    const { edge } = state;
    let { x, y, w, h } = state;
    if (edge.includes("e")) w = state.w + dx;
    if (edge.includes("s")) h = state.h + dy;
    if (edge.includes("w")) { w = state.w - dx; x = state.x + dx; }
    if (edge.includes("n")) { h = state.h - dy; y = state.y + dy; }
    dispatch({ type: "resize", id: win.id, w, h, x, y });
  };

  const endDrag = () => {
    drag.current = null;
  };

  const app = appById(win.appId);

  return (
    <section
      className="win"
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
      data-focused={focused}
      data-window={win.appId}
      aria-label={win.title}
      onPointerDown={() => dispatch({ type: "focus", id: win.id })}
      onPointerMove={onMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <header
        className="win-bar"
        onPointerDown={startDrag}
        onDoubleClick={() => {
          const rect = layer.current?.getBoundingClientRect();
          dispatch({ type: "zoom", id: win.id, bounds: rect ? { x: 8, y: 8, w: rect.width - 16, h: rect.height - 16 } : undefined });
        }}
      >
        <div className="win-lights">
          <button type="button" className="win-light" data-kind="close" aria-label={`Close ${win.title}`} onClick={() => dispatch({ type: "close", id: win.id })} />
          <button type="button" className="win-light" data-kind="min" aria-label={`Minimise ${win.title}`} onClick={() => dispatch({ type: "minimise", id: win.id })} />
          <button type="button" className="win-light" data-kind="zoom" aria-label={`Zoom ${win.title}`} onClick={() => {
            const rect = layer.current?.getBoundingClientRect();
            dispatch({ type: "zoom", id: win.id, bounds: rect ? { x: 8, y: 8, w: rect.width - 16, h: rect.height - 16 } : undefined });
          }} />
        </div>
        <span className="win-title">{win.title}</span>
        <ShyIcon name={app?.icon || "cube"} size="0.9em" title={app?.title} />
      </header>
      <div className="win-body">{children}</div>
      {["n", "s", "e", "w", "nw", "ne", "sw", "se"].map((edge) => (
        <span key={edge} className="win-handle" data-edge={edge} onPointerDown={startResize(edge)} />
      ))}
    </section>
  );
}

/* ---------- the desk ---------- */
export default function DesktopShell() {
  const [state, dispatch] = useReducer(windowsReducer, undefined, () => createState());
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [openMenu, setOpenMenu] = useState(null);
  const [controlCentre, setControlCentre] = useState(false);
  const [spotlight, setSpotlight] = useState(false);
  const [query, setQuery] = useState("");
  const [activeRow, setActiveRow] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [volume, setVolume] = useState(65);
  const [fps, setFps] = useState(0);
  const [bouncing, setBouncing] = useState(null);
  const [notice, setNotice] = useState("");
  const layer = useRef(null);
  const startedAt = useRef(Date.now());
  const clock = useClock();

  /* settings: read once, write on change, apply to the desk element */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
    } catch {
      /* storage blocked: the defaults stand */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* nothing to do: settings are session-only then */
    }
  }, [settings]);

  const set = useCallback((key, value) => setSettings((prev) => ({ ...prev, [key]: value })), []);

  const openApp = useCallback(
    (id) => {
      const app = appById(id);
      if (!app) {
        setNotice(`No app called “${id}”.`);
        return;
      }
      dispatch({ type: "open", app });
      setBouncing(id);
      setTimeout(() => setBouncing(null), 700);
      setSpotlight(false);
      setQuery("");
    },
    [],
  );

  /* first paint: one window, and ?app= can name another */
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("app");
    openApp(wanted && appById(wanted) ? wanted : "files");
  }, [openApp]);

  /* keys */
  useEffect(() => {
    const onKey = (event) => {
      if (SHORTCUTS.spotlight(event)) {
        event.preventDefault();
        setSpotlight((value) => !value);
        setQuery("");
        setActiveRow(0);
        return;
      }
      if (SHORTCUTS.escape(event)) {
        if (spotlight) return setSpotlight(false);
        if (openMenu) return setOpenMenu(null);
        if (controlCentre) return setControlCentre(false);
        const top = topWindow(state);
        if (top) dispatch({ type: "close", id: top.id });
        return;
      }
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(event.target?.tagName);
      if (typing) return;
      const top = topWindow(state);
      if (SHORTCUTS.close(event) && top) {
        event.preventDefault();
        dispatch({ type: "close", id: top.id });
      } else if (SHORTCUTS.minimise(event) && top) {
        event.preventDefault();
        dispatch({ type: "minimise", id: top.id });
      } else if (SHORTCUTS.cycle(event)) {
        event.preventDefault();
        dispatch({ type: "cycle", direction: event.shiftKey ? -1 : 1 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, spotlight, openMenu, controlCentre]);

  /* outside click closes the menus */
  useEffect(() => {
    const onDown = (event) => {
      if (!event.target.closest?.(".mb")) setOpenMenu(null);
      if (!event.target.closest?.(".cc") && !event.target.closest?.(".mb-status")) setControlCentre(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const results = useMemo(() => searchApps(query), [query]);
  const runningIds = useMemo(() => new Set(state.windows.map((win) => win.appId)), [state.windows]);
  const focused = topWindow(state);
  const assets = 38;

  const runMenuAction = (action) => {
    setOpenMenu(null);
    if (action.startsWith("open:")) return openApp(action.slice(5));
    if (action.startsWith("link:")) {
      window.location.href = action.slice(5);
      return;
    }
    if (action === "about") return setNotice("shycodelix desk — a macOS-shaped desktop drawn with the site's own tokens.");
    if (action === "spotlight") return setSpotlight(true);
    if (action === "minimiseAll") return dispatch({ type: "minimiseAll" });
    if (action === "closeTop" && focused) return dispatch({ type: "close", id: focused.id });
    if (action === "cycle") return dispatch({ type: "cycle", direction: 1 });
    return undefined;
  };

  const ctx = {
    apps: APPS,
    openApp,
    windows: state.windows,
    settings,
    set,
    fps,
    reportFps: setFps,
    engine: engineLock,
    assets,
    startedAt: startedAt.current,
  };

  return (
    <main
      id="content"
      data-skip-target
      tabIndex={-1}
      className="desk"
      data-theme={settings.theme}
      data-accent={settings.accent}
      data-motion={settings.motion}
      data-glass={settings.glass}
      data-shell="glass"
    >
      <div
        className="desk-wall"
        style={{ filter: `brightness(${0.55 + (brightness / 100) * 0.45}) saturate(0.85)` }}
        aria-hidden="true"
      />
      <div className="desk-scrim" aria-hidden="true" />

      {/* menu bar */}
      <div className="mb" role="menubar">
        {/* Brand glyph only. The app menu beside it is the one place the name is
            printed, so the bar never reads the same word twice. */}
        <span className="mb-mark" aria-hidden="true"><ShyIcon name="spark" size="0.95em" /></span>
        {MENU_BAR.map((menu) => (
          <div className="mb-menu" key={menu.label}>
            <button
              type="button"
              className="mb-trigger"
              aria-haspopup="menu"
              aria-expanded={openMenu === menu.label}
              onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
              onPointerEnter={() => openMenu && setOpenMenu(menu.label)}
            >
              {menu.label}
            </button>
            {openMenu === menu.label && (
              <div className="mb-pop" role="menu" aria-label={menu.label}>
                {menu.items.map((item, index) =>
                  item.separator ? (
                    <div className="mb-sep" key={`sep-${index}`} />
                  ) : (
                    <button type="button" role="menuitem" className="mb-item" key={item.label} onClick={() => runMenuAction(item.action)}>
                      <span>{item.label}</span>
                      {item.key ? <kbd>{item.key}</kbd> : null}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        ))}
        <div className="mb-right">
          <span className="mb-status" style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-2xs)" }}>{fps.toFixed(0)} fps</span>
          <button type="button" className="mb-status" aria-label="Spotlight" onClick={() => setSpotlight(true)}>
            <ShyIcon name="search" size="0.95em" />
          </button>
          <button type="button" className="mb-status" aria-expanded={controlCentre} aria-label="Control centre" onClick={() => setControlCentre((value) => !value)}>
            <ShyIcon name="wifi" size="0.95em" />
            <ShyIcon name="battery" size="1.05em" />
            <ShyIcon name="volume" size="0.95em" />
          </button>
          <span className="mb-status" aria-label="Clock">
            {clock ? clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--"}
          </span>
        </div>
      </div>

      {controlCentre && (
        <div className="cc" role="dialog" aria-label="Control centre">
          <div className="cc-head"><b>Display</b><output>{brightness}%</output></div>
          <div className="cc-row">
            <ShyIcon name="sun" size="1em" />
            <input type="range" min="30" max="100" value={brightness} aria-label="Brightness" onChange={(event) => setBrightness(Number(event.target.value))} />
          </div>
          <div className="cc-head"><b>Sound</b><output>{volume}%</output></div>
          <div className="cc-row">
            <ShyIcon name="volume" size="1em" />
            <input type="range" min="0" max="100" value={volume} aria-label="Volume" onChange={(event) => setVolume(Number(event.target.value))} />
          </div>
          <div className="cc-grid">
            <button type="button" className="cc-toggle" aria-pressed={settings.theme === "light"} onClick={() => set("theme", settings.theme === "light" ? "paper" : "light")}>
              <ShyIcon name={settings.theme === "light" ? "sun" : "moon"} size="0.95em" /> Light
            </button>
            <button type="button" className="cc-toggle" aria-pressed={settings.glass === "opaque"} onClick={() => set("glass", settings.glass === "opaque" ? "liquid" : "opaque")}>
              <ShyIcon name="image" size="0.95em" /> Opaque
            </button>
          </div>
        </div>
      )}

      {/* windows */}
      <div className="win-layer" ref={layer}>
        {state.windows
          .filter((win) => !win.min)
          .map((win) => (
            <WindowFrame key={win.id} win={win} focused={focused?.id === win.id} layer={layer} dispatch={dispatch}>
              <AppBody appId={win.appId} ctx={ctx} />
            </WindowFrame>
          ))}
      </div>

      {/* dock */}
      <div className="dock-wrap">
        <div className="dock" role="toolbar" aria-label="Dock" onPointerMove={(event) => {
          const items = event.currentTarget.querySelectorAll(".dock-item");
          items.forEach((item) => {
            const rect = item.getBoundingClientRect();
            const distance = Math.abs(event.clientX - (rect.left + rect.width / 2));
            const scale = distance > 90 ? 1 : 1 + 0.38 * (1 - distance / 90);
            item.style.setProperty("--mag", scale.toFixed(3));
            item.style.transform = `scale(${scale.toFixed(3)}) translateY(${(-14 * (scale - 1)).toFixed(2)}px)`;
          });
        }} onPointerLeave={(event) => {
          event.currentTarget.querySelectorAll(".dock-item").forEach((item) => {
            item.style.transform = "";
            item.style.removeProperty("--mag");
          });
        }}>
          {APPS.map((app) => (
            <button
              key={app.id}
              type="button"
              className="dock-item"
              data-running={runningIds.has(app.id)}
              data-bounce={bouncing === app.id}
              aria-label={`Open ${app.title}`}
              onClick={() => openApp(app.id)}
            >
              <ShyIcon name={app.icon} size="1.35em" />
              <span className="dock-tip">{app.title}</span>
            </button>
          ))}
          <span className="dock-sep" aria-hidden="true" />
          <button type="button" className="dock-item" aria-label="Move all windows aside" onClick={() => dispatch({ type: "minimiseAll" })}>
            <ShyIcon name="trash" size="1.35em" />
            <span className="dock-tip">Show desktop</span>
          </button>
        </div>
      </div>

      {/* spotlight */}
      {spotlight && (
        <div className="spot-backdrop" role="dialog" aria-label="Spotlight" onClick={(event) => event.target === event.currentTarget && setSpotlight(false)}>
          <div className="spot">
            <input
              className="spot-field"
              autoFocus
              value={query}
              placeholder="Search apps and settings"
              aria-label="Spotlight search"
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveRow(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActiveRow((row) => Math.min(results.length - 1, row + 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveRow((row) => Math.max(0, row - 1));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  const hit = results[activeRow];
                  if (hit) {
                    openApp(hit.appId);
                    if (hit.kind === "setting") setNotice(`${hit.title} is in Settings.`);
                  }
                }
              }}
            />
            {results.length === 0 ? (
              <p className="spot-empty">Nothing matches “{query}”. Try an app name: Files, Notes, Tools, Terminal, Activity, Studio, Settings.</p>
            ) : (
              <ul className="spot-list" role="listbox" aria-label="Results">
                {results.map((hit, index) => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      className="spot-row"
                      role="option"
                      aria-selected={index === activeRow}
                      data-active={index === activeRow}
                      onPointerEnter={() => setActiveRow(index)}
                      onClick={() => {
                        openApp(hit.appId);
                        if (hit.kind === "setting") setNotice(`${hit.title} is in Settings.`);
                      }}
                    >
                      <ShyIcon name={appById(hit.appId)?.icon || "search"} size="0.95em" />
                      <span className="spot-label">
                        <b>{hit.title}</b>
                        <small>{hit.blurb}</small>
                      </span>
                      <small className="spot-kind">{hit.kind === "app" ? "App" : "Setting"}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {notice && (
        <p role="status" style={{ position: "absolute", left: "50%", bottom: "calc(var(--dock-h) + 16px)", transform: "translateX(-50%)", padding: "6px 12px", borderRadius: 999, background: "var(--paper-raised)", border: "1px solid var(--line)", color: "var(--ink)", fontSize: "var(--text-xs)", zIndex: 9600 }} onClick={() => setNotice("")}>
          {notice}
        </p>
      )}
    </main>
  );
}
