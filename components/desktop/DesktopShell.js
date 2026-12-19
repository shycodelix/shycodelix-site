"use client";
/* The desk: menu bar, windows, dock, spotlight, notifications.

   State lives in lib/desktop/windows.js (the window manager), lib/desktop/vfs.js
   (the filesystem) and lib/desktop/layout.js (where a window may sit). This file
   is the pointer, the keyboard and the paint. It holds no files of its own: the
   tree it passes to every app is the one IndexedDB gave it. */

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import ShyIcon from "../ShyIcon";
import { APPS, DOCK_APPS, MENU_BAR, appById, desktopLink } from "../../lib/desktop/apps.js";
import { SHORTCUTS, createState, moveFocusedWindow, topWindow, windowsReducer } from "../../lib/desktop/windows.js";
import { searchApps } from "../../lib/desktop/search.js";
import { seedTree } from "../../lib/desktop/vfs.js";
import { createHomeIndex, searchIndex } from "../../lib/desktop/fileindex.js";
import { loadTree, quota, saveTree, storageMode } from "../../lib/desktop/idb.js";
import { nextDisplay } from "../../lib/desktop/display.js";
import { CHROME, clampWindow, minFor, nextTrapIndex, resizeRect, snapToPeers, spotFor, workArea } from "../../lib/desktop/layout.js";
import { DESK_STORE_KEY, normalizeSettings, recalledWindow, rememberWindow, snapRect } from "../../packages/desktop/index.js";
import { readSession, snapshotSession } from "../../lib/desktop/session.js";
import { firstEnabled, menuPlacement, menuStep, windowMenu } from "../../lib/desktop/windowmenu.js";
import { about, desktopBuild } from "../../lib/desktop/about.js";
import { layerKey, pointOutside, returnTarget } from "../../lib/desktop/focus.js";
import { resolveScale } from "../../packages/motion/index.js";
import AppBody from "./AppBody";
import Lab from "./Lab";

const SETTINGS_KEY = DESK_STORE_KEY;
const DEFAULT_SETTINGS = normalizeSettings();
const LAB_DOCK_APPS = ["finder", "preview", "terminal", "settings"];

function useClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/* The safe areas, read from the CSS the desk sets from env(safe-area-inset-*). */
function useInsets() {
  const [insets, setInsets] = useState({ top: 0, bottom: 0 });
  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      setInsets({
        top: parseFloat(style.getPropertyValue("--safe-top")) || 0,
        bottom: parseFloat(style.getPropertyValue("--safe-bottom")) || 0,
      });
    };
    read();
    window.addEventListener("resize", read);
    window.addEventListener("orientationchange", read);
    return () => {
      window.removeEventListener("resize", read);
      window.removeEventListener("orientationchange", read);
    };
  }, []);
  return insets;
}

/* ---------- one window ---------- */
function WindowFrame({ win, area, peers, focused, dispatch, onGeometry, onGuide, children }) {
  const drag = useRef(null);

  const startDrag = (event) => {
    if (event.button !== 0) return;
    // A press on a control is not a drag. Capturing the pointer on the bar
    // retargets the click that follows to the bar itself, so a close light's
    // own click never arrives and no window can be closed by it — the two
    // browser jobs that click the lights caught exactly that.
    if (event.target.closest("button")) return;
    dispatch({ type: "focus", id: win.id });
    event.preventDefault();
    window.getSelection?.()?.removeAllRanges?.();
    drag.current = { mode: "move", startX: event.clientX, startY: event.clientY, rect: { x: win.x, y: win.y, w: win.w, h: win.h } };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const startResize = (edge) => (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    dispatch({ type: "focus", id: win.id });
    drag.current = { mode: "resize", edge, startX: event.clientX, startY: event.clientY, rect: { x: win.x, y: win.y, w: win.w, h: win.h } };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onMove = (event) => {
    const state = drag.current;
    if (!state || !area) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (state.mode === "move") {
      const raw = { ...state.rect, x: state.rect.x + dx, y: state.rect.y + dy };
      // Out past the edge: half the desk. Inside it: a neighbour's edge, or the
      // desk's own, with a guide drawn for exactly as long as the snap holds.
      const spilled = snapRect(raw, area);
      if (spilled.w !== raw.w) {
        onGuide?.({ x: raw.x < state.rect.x ? area.x + area.w / 2 : null, y: null });
        const next = clampWindow(spilled, area);
        dispatch({ type: "move", id: win.id, x: next.x, y: next.y });
        return;
      }
      const snapped = snapToPeers(raw, peers, area);
      onGuide?.(snapped.guide);
      const next = clampWindow({ ...snapped, w: raw.w, h: raw.h }, area);
      dispatch({ type: "move", id: win.id, x: next.x, y: next.y });
      return;
    }
    const { edge, rect } = state;
    const next = clampWindow(resizeRect(rect, edge, dx, dy, minFor(win.appId)), area);
    dispatch({ type: "resize", id: win.id, w: next.w, h: next.h, x: next.x, y: next.y });
  };

  const endDrag = () => {
    const state = drag.current;
    drag.current = null;
    onGuide?.(null);
    if (state) onGeometry?.(win.appId, { x: win.x, y: win.y, w: win.w, h: win.h });
  };

  const app = appById(win.appId);
  const zoom = () => dispatch({ type: "zoom", id: win.id, bounds: area });

  /* Right click on the title bar: the same three actions the lights carry, with
     the chords written out. Kept inside the window's own box, so it can never be
     half off the desk. */
  const [menu, setMenu] = useState(null);
  const [active, setActive] = useState(0);
  const items = windowMenu(win, { area });

  const openMenu = (event) => {
    event.preventDefault();
    dispatch({ type: "focus", id: win.id });
    const box = { x: win.x, y: win.y, w: win.w, h: win.h };
    const at = menuPlacement(box, { x: event.clientX, y: event.clientY });
    setMenu({ x: at.x - win.x, y: at.y - win.y });
    setActive(firstEnabled(items));
  };

  const runItem = (id) => {
    setMenu(null);
    if (id === "close") dispatch({ type: "close", id: win.id });
    else if (id === "minimise") dispatch({ type: "minimise", id: win.id });
    else if (id === "zoom") zoom();
  };

  const onMenuKey = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      const item = items[active];
      if (!item || item.disabled) return;
      event.preventDefault();
      runItem(item.id);
      return;
    }
    const next = menuStep(active, items.length, event.key);
    if (next === -1) setMenu(null);
    else setActive(next);
    if (next !== active) event.preventDefault();
  };

  // A click anywhere else, or a key on the desk, closes it: a menu that outlives
  // its pointer is a menu you have to hunt for.
  useEffect(() => {
    if (!menu) return undefined;
    const close = () => setMenu(null);
    window.addEventListener("pointerdown", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("blur", close);
    };
  }, [menu]);

  return (
    <section
      className="desk-win"
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
      data-focused={focused}
      data-window={win.appId}
      aria-label={win.title}
      onPointerDown={() => dispatch({ type: "focus", id: win.id })}
      onPointerMove={onMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <header className="desk-win-bar" onPointerDown={startDrag} onDoubleClick={zoom} onContextMenu={openMenu}>
        <div className="desk-win-lights">
          <button type="button" className="desk-win-light" data-kind="close" aria-label={`Close ${win.title}`} onClick={() => dispatch({ type: "close", id: win.id })} />
          <button type="button" className="desk-win-light" data-kind="min" aria-label={`Minimise ${win.title}`} onClick={() => dispatch({ type: "minimise", id: win.id })} />
          <button type="button" className="desk-win-light" data-kind="zoom" aria-label={`Zoom ${win.title}`} onClick={zoom} />
        </div>
        <span className="desk-win-title">{win.title}</span>
        <ShyIcon name={app?.icon || "cube"} size="0.9em" title={app?.title} />
      </header>
      {menu ? (
        <div
          className="desk-win-menu"
          role="menu"
          aria-label={`${win.title} menu`}
          style={{ left: menu.x, top: menu.y }}
          onKeyDown={onMenuKey}
          tabIndex={-1}
          ref={(node) => node?.focus?.()}
        >
          {items.map((item, index) => (
            <button
              type="button"
              role="menuitem"
              className="mb-item"
              key={item.id}
              disabled={item.disabled}
              aria-disabled={item.disabled}
              data-active={index === active}
              onClick={() => runItem(item.id)}
              onMouseEnter={() => setActive(index)}
            >
              <span>{item.label}</span>
              <kbd>{item.shortcut}</kbd>
            </button>
          ))}
        </div>
      ) : null}
      <div className="desk-win-body">{children}</div>
      {["n", "s", "e", "w", "nw", "ne", "sw", "se"].map((edge) => (
        <span key={edge} className="desk-win-handle" data-edge={edge} onPointerDown={startResize(edge)} />
      ))}
    </section>
  );
}

/* ---------- the desk ---------- */
export default function DesktopShell({ initialApp = "finder", initialLab = false }) {
  const [state, dispatch] = useReducer(windowsReducer, undefined, () => createState());
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [openMenu, setOpenMenu] = useState(null);
  const [controlCentre, setControlCentre] = useState(false);
  const [noticeCentre, setNoticeCentre] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [spotlight, setSpotlight] = useState(false);
  // Arrived from the walked room (`?from=room`): the door back. The legacy desk
  // rendered it and the re-shell kept its styles but dropped the element, so
  // the room's own flow had no way back.
  const [fromRoom, setFromRoom] = useState(false);
  const [labSurface, setLabSurface] = useState(initialLab);
  const [query, setQuery] = useState("");
  const [activeRow, setActiveRow] = useState(0);
  // The home tree, indexed once on the first open of Spotlight. One walk, one
  // job: the indexer answers the same promise to every caller while it runs.
  const [fileIndex, setFileIndex] = useState(null);
  const [indexNote, setIndexNote] = useState("");
  const [brightness, setBrightness] = useState(100);
  const [volume, setVolume] = useState(65);
  const [fps, setFps] = useState(0);
  const [bouncing, setBouncing] = useState(null);
  const [notice, setNotice] = useState("");
  const [guide, setGuide] = useState(null);
  const [tree, setTree] = useState(null);
  const [storeMode, setStoreMode] = useState("idb");
  const [quotaInfo, setQuotaInfo] = useState(null);
  const [area, setArea] = useState(null);
  const treeRef = useRef(null);
  const saveTimer = useRef(null);
  const layer = useRef(null);
  const labPreviewOrigin = useRef(null);
  const clock = useClock();
  // The About plate. `openedFrom` is the id to hand focus back to, which is the
  // menu bar's own trigger: a dialog that drops focus on the body is a dialog
  // that loses a keyboard's place.
  const [plate, setPlate] = useState(null);
  const plateRef = useRef(null);
  const plateInfo = useMemo(() => about(desktopBuild({
    SITE_VERSION: process.env.SITE_VERSION,
    SITE_BUILD: process.env.SITE_BUILD,
  })), []);
  const insets = useInsets();

  /* ---------- storage ---------- */
  useEffect(() => {
    let alive = true;
    loadTree()
      .then((saved) => {
        if (!alive) return;
        const next = saved || seedTree(Date.now());
        treeRef.current = next;
        setTree(next);
        setStoreMode(storageMode());
        quota().then((value) => alive && setQuotaInfo(value));
      })
      .catch(() => {
        if (!alive) return;
        const next = seedTree(Date.now());
        treeRef.current = next;
        setTree(next);
        setStoreMode("memory");
      });
    return () => {
      alive = false;
    };
  }, []);

  /* Every mutation runs against the one tree, then saves. `fn` may mutate in
     place and may return a value for the caller (the Terminal does). */
  const apply = useCallback((fn) => {
    if (!treeRef.current) return { out: "", err: "The filesystem is still loading.\n", code: 1, cwd: "/home/shy" };
    const result = fn(treeRef.current);
    setTree({ ...treeRef.current });
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTree(treeRef.current).then((outcome) => {
        setStoreMode(outcome.mode);
        if (!outcome.ok) setNotice("Storage is refusing writes. Files live in this window only.");
      });
    }, 180);
    return result;
  }, []);

  const resetFiles = useCallback(() => {
    const fresh = seedTree(Date.now());
    treeRef.current = fresh;
    setTree({ ...fresh });
    saveTree(fresh).then((outcome) => setStoreMode(outcome.mode));
    setNotice("Files reset to their first state.");
  }, []);

  /* ---------- geometry ---------- */
  useEffect(() => {
    const measure = () => {
      const next = workArea({
        vw: window.innerWidth,
        vh: window.innerHeight,
        menubar: window.innerWidth <= 640 ? 28 : CHROME.menubar,
        dock: window.innerWidth <= 640 ? 62 : CHROME.dock,
        safeTop: insets.top,
        safeBottom: insets.bottom,
      });
      setArea(next);
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [insets]);

  /* A resize never leaves a window under the dock or off the edge. */
  useEffect(() => {
    if (!area) return;
    dispatch({ type: "reclamp", area });
  }, [area]);

  /* ---------- settings + window manager: one store, shared with the phone ---------- */
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(DESK_STORE_KEY) || "{}");
      setSettings(normalizeSettings(saved));
      // The play lab starts with visible files, not a window covering the canvas.
      if (initialLab) return;
      // One app in the URL means one window: the session is not restored over it.
      const params = new URLSearchParams(window.location.search);
      if (appById(desktopLink(params.get("app") || window.location.hash.slice(1)).id)) return;
      // The desk you left, put back inside the screen you are on now. A window
      // whose app is gone is dropped here, not restored as a blank frame.
      const restored = readSession(saved, {
        area: workArea({
          vw: window.innerWidth,
          vh: window.innerHeight,
          menubar: window.innerWidth <= 640 ? 28 : CHROME.menubar,
          dock: window.innerWidth <= 640 ? 62 : CHROME.dock,
          safeTop: insets.top,
          safeBottom: insets.bottom,
        }),
        known: (id) => Boolean(appById(id)),
      });
      if (restored.windows.length) dispatch({ type: "hydrate", windows: restored.windows });
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      // `session` is the open windows; `windows` stays the per-app geometry map
      // that `rememberWindow` writes. One key for both lost the map on reload.
      window.localStorage.setItem(DESK_STORE_KEY, JSON.stringify({ ...settings, session: snapshotSession(state) }));
    } catch { /* ignore */ }
  }, [state, settings]);

  const set = useCallback((key, value) => setSettings((prev) => normalizeSettings({ ...prev, [key]: value })), []);

  const notify = useCallback((title, body) => {
    setNotifications((prev) => [{ id: `${Date.now()}-${prev.length}`, title, body, at: Date.now() }, ...prev].slice(0, 20));
  }, []);

  const openApp = useCallback(
    (id, options = {}) => {
      if (id === "sbox") {
        const path = options.path === "studio" ? "/penthouse/?room=studio" : "/penthouse/";
        window.location.assign(path);
        return;
      }
      const app = appById(id);
      if (!app) {
        setNotice(`No app called “${id}”.`);
        return;
      }
      const here = workArea({
        vw: window.innerWidth,
        vh: window.innerHeight,
        menubar: window.innerWidth <= 640 ? 28 : CHROME.menubar,
        dock: window.innerWidth <= 640 ? 62 : CHROME.dock,
        safeTop: insets.top,
        safeBottom: insets.bottom,
      });
      const spot = spotFor(here, state.seq);
      const remembered = recalledWindow(settings, id);
      // The app's own size replaces the spot's, so clamp again: an app wider
      // than the work area must still start inside it, not off the right edge.
      // A remembered rect (same store) wins over the spot, size included.
      const box = remembered
        ? clampWindow({ x: remembered.x, y: remembered.y, w: remembered.w, h: remembered.h }, here)
        : clampWindow({ ...spot, w: Math.min(app.w, here.w), h: Math.min(app.h, here.h) }, here);
      dispatch({
        type: "open",
        options: { ...box, path: options.path, title: options.title || app.title },
        app,
      });
      setBouncing(id);
      setTimeout(() => setBouncing(null), 700);
      setSpotlight(false);
      setQuery("");
    },
    // The spot uses the current sequence number; state.seq changes on every open.
    [insets, state.seq, settings],
  );

  /* first paint: one window, and ?app= (or #app, for a link that cannot 404
     the static router) can name another */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFromRoom(params.get("from") === "room");
    const { id: wanted, path } = desktopLink(params.get("app") || window.location.hash.slice(1));
    // ?panel=licences is a shareable door into Settings, on the licences
    // section, so the pause menu and a link land on the same screen.
    const licences = params.get("panel") === "licences";
    const directLab = !licences && (wanted === "lab" || (initialLab && !appById(wanted)));
    setLabSurface(directLab);
    if (!directLab) openApp(licences ? "settings" : wanted && appById(wanted) ? wanted : initialApp, { path: licences ? undefined : path });
    if (licences) {
      setTimeout(() => document.getElementById("settings-licences")?.scrollIntoView({ block: "start" }), 420);
    }
  }, []);

  /* ---------- keys ---------- */
  const areaRef = useRef(null);
  areaRef.current = area;
  // The desk itself, for the browser's fullscreen: the element asked for is this
  // page's own shell, never the window's chrome.
  const deskRef = useRef(null);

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
        if (noticeCentre) return setNoticeCentre(false);
        // A field keeps Escape for itself: it cancels an edit, and closing the
        // whole window on the same key threw away work the visitor could not get
        // back. The window closes from a control or from the focused chrome.
        const editing = ["INPUT", "TEXTAREA", "SELECT"].includes(event.target?.tagName) || event.target?.isContentEditable;
        if (editing) return undefined;
        const top = topWindow(state);
        if (top) dispatch({ type: "close", id: top.id });
        return;
      }
      // Events from the browser's internal media controls retarget to VIDEO.
      const fromVideo = event.target?.matches?.(".preview-stage video[controls]");
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(event.target?.tagName);
      if (typing) return;
      /* Tab stays in the open window: the desk behind it is not a place a
         keyboard can wander into by accident. */
      if (event.key === "Tab" && topWindow(state)) {
        const frame = document.querySelector('.desk-win[data-focused="true"]');
        if (frame) {
          const video = frame.querySelector(".preview-stage video[controls]");
          if (video && frame.contains(document.activeElement)) {
            if (event.shiftKey && document.activeElement.matches('[data-kind="close"]')) {
              event.preventDefault();
              const footer = frame.querySelector(".preview-video-controls");
              (footer?.querySelector("input:not(:disabled)") || footer?.querySelector("button"))?.focus();
            }
            // Tab through the browser's media controls. The preview's end
            // guard returns forward focus to Close after the last control.
            return;
          }
          const items = [...frame.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
            (el) => el.offsetParent !== null,
          );
          const index = items.indexOf(document.activeElement);
          const next = nextTrapIndex(index, items.length, event.shiftKey);
          if (next >= 0) {
            event.preventDefault();
            items[next].focus();
          }
          return;
        }
      }
      const top = topWindow(state);
      if (SHORTCUTS.close(event) && top) {
        event.preventDefault();
        dispatch({ type: "close", id: top.id });
      } else if (SHORTCUTS.minimise(event) && top) {
        event.preventDefault();
        dispatch({ type: "minimise", id: top.id });
      } else if (SHORTCUTS.quit(event) && top) {
        event.preventDefault();
        dispatch({ type: "close", id: top.id });
      } else if (SHORTCUTS.cycle(event)) {
        event.preventDefault();
        dispatch({ type: "cycle", direction: event.shiftKey ? -1 : 1 });
      } else if (SHORTCUTS.display(event)) {
        // windowed → borderless → fullscreen, one setting, no reload.
        event.preventDefault();
        set("worldMode", nextDisplay(settings.worldMode));
      } else if (top && !fromVideo && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        const step = event.shiftKey ? 24 : 8;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        const next = moveFocusedWindow(state, dx, dy);
        dispatch({ type: "move", id: top.id, x: next.windows.find((w) => w.id === top.id)?.x ?? top.x, y: next.windows.find((w) => w.id === top.id)?.y ?? top.y });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, spotlight, openMenu, controlCentre, noticeCentre]);

  /* outside click closes the menus */
  useEffect(() => {
    const onDown = (event) => {
      if (!event.target.closest?.(".mb")) setOpenMenu(null);
      if (!event.target.closest?.(".cc") && !event.target.closest?.(".mb-status")) setControlCentre(false);
      if (!event.target.closest?.(".nc")) setNoticeCentre(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  /* The display mode is one setting in the desk's store, so a reload comes back
     to the same desk. True fullscreen is the browser's own, asked for on the
     desk element; the browser's Esc leaves it without telling the store, so the
     change is followed back to windowed rather than asked for again. */
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk || typeof document === "undefined") return undefined;
    const inFullscreen = document.fullscreenElement === desk;
    if (settings.worldMode === "fullscreen" && !inFullscreen) {
      const asked = desk.requestFullscreen?.();
      // A refused request is a browser that will not go fullscreen; the desk
      // stays windowed rather than showing a mode it is not in.
      if (asked?.catch) asked.catch(() => set("worldMode", "windowed"));
    }
    if (settings.worldMode !== "fullscreen" && inFullscreen) {
      const left = document.exitFullscreen?.();
      if (left?.catch) left.catch(() => {});
    }
    const sync = () => {
      if (!document.fullscreenElement && settings.worldMode === "fullscreen") set("worldMode", "windowed");
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [settings.worldMode, set]);

  /* frame rate, for the menu bar */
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
        setFps(1000 / (total / frames));
        frames = 0;
        total = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const appHits = useMemo(() => searchApps(query), [query]);

  const indexer = useMemo(() => createHomeIndex({ get: () => tree }), [tree]);
  useEffect(() => {
    if (!spotlight) return undefined;
    let live = true;
    indexer.index().then((built) => {
      if (!live) return;
      setFileIndex(built);
      setIndexNote(built.capped ? `File index stopped at ${built.cap.toLocaleString()} entries.` : "");
    });
    return () => {
      live = false;
    };
  }, [spotlight, indexer]);

  const fileHits = useMemo(() => {
    if (!fileIndex || query.trim().length < 2) return [];
    return searchIndex(fileIndex, query, 5);
  }, [fileIndex, query]);

  const results = useMemo(
    () => [
      ...appHits.map((hit) => ({ ...hit, kind: hit.kind || "app" })),
      ...fileHits.map((row) => ({
        id: `file:${row.path}`,
        title: row.name,
        // The folder under each hit, not the whole path: the name is above it.
        blurb: row.folder,
        path: row.path,
        folder: row.folder,
        kind: row.kind === "dir" ? "folder" : "file",
        appId: row.kind === "dir" ? "finder" : /\.(png|jpe?g|gif|webp|svg)$/i.test(row.path) ? "preview" : "textedit",
      })),
    ],
    [appHits, fileHits],
  );

  const runningIds = useMemo(() => new Set(state.windows.map((win) => win.appId)), [state.windows]);
  const focused = topWindow(state);

  const openLabPreview = (file, trigger) => {
    labPreviewOrigin.current = { trigger, path: file.src, id: null };
    openApp("preview", { path: file.src, title: file.name });
  };
  useEffect(() => {
    const origin = labPreviewOrigin.current;
    if (!origin) return;
    if (!origin.id) {
      if (focused?.appId !== "preview" || focused.path !== origin.path) return;
      origin.id = focused.id;
      layer.current?.querySelector('.desk-win[data-window="preview"][data-focused="true"] [data-kind="close"]')
        ?.focus({ preventScroll: true });
      return;
    }
    const previous = state.windows.find(win => win.id === origin.id);
    if (!previous || previous.min || previous.path !== origin.path) {
      labPreviewOrigin.current = null;
      if (!focused && origin.trigger.isConnected) origin.trigger.focus({ preventScroll: true });
    }
  }, [focused, state.windows]);

  const openAbout = useCallback(() => {
    // The element itself, not its id: the row that opened this lives inside a
    // menu that closes at the same moment, and an id is no use once the node it
    // names has left the document.
    const opener = typeof document !== "undefined" ? document.activeElement : null;
    setOpenMenu(null);
    setPlate({ openedFrom: opener });
  }, []);

  const closeAbout = useCallback(() => {
    setPlate((open) => {
      if (open) {
        // After the plate leaves the tree, not before: focusing a node that is
        // about to unmount is how a dialog loses the keyboard.
        const opener = open.openedFrom;
        const fallback = returnTarget(null);
        setTimeout(() => {
          const target = opener && opener.isConnected ? opener : document.querySelector(fallback);
          target?.focus?.();
        }, 0);
      }
      return null;
    });
  }, []);

  const onPlateKey = (event) => {
    const count = plateRef.current?.querySelectorAll("a[href], button:not([disabled])").length || 0;
    const index = 0;
    const answer = layerKey(event.key, { shift: event.shiftKey, index, count });
    if (!answer) return;
    event.preventDefault();
    if (answer.close) closeAbout();
  };

  useEffect(() => {
    if (!plate) return undefined;
    const onDown = (event) => {
      const box = plateRef.current?.getBoundingClientRect?.();
      if (pointOutside(box && { x: box.left, y: box.top, w: box.width, h: box.height }, { x: event.clientX, y: event.clientY })) closeAbout();
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [plate, closeAbout]);

  const runMenuAction = (action) => {
    setOpenMenu(null);
    if (action.startsWith("open:")) return openApp(action.slice(5));
    if (action.startsWith("focus:")) return dispatch({ type: "focus", id: action.slice(6) });
    if (action.startsWith("link:")) {
      window.location.href = action.slice(5);
      return;
    }
    if (action === "about") return openAbout();
    if (action === "spotlight") return setSpotlight(true);
    if (action === "minimiseAll") return dispatch({ type: "minimiseAll" });
    if (action === "closeTop" && focused) return dispatch({ type: "close", id: focused.id });
    if (action === "cycle") return dispatch({ type: "cycle", direction: 1 });
    return undefined;
  };

  const ctx = {
    standalone: true,
    apps: APPS,
    openApp,
    windows: state.windows,
    focusedTitle: focused?.title || "",
    settings,
    set,
    fps,
    reportFps: setFps,
    tree,
    apply,
    mode: storeMode,
    quota: quotaInfo,
    notify,
    resetFiles,
    area,
    selectPreviewFile: (id, file) => {
      const origin = labPreviewOrigin.current;
      if (origin?.id === id) origin.path = file.path;
      dispatch({ type: "previewFile", id, path: file.path, title: file.name });
    },
    // An app can close its own window.
    closeWindow: (id) => dispatch({ type: "close", id }),
  };

  const unread = notifications.length;

  return (
    <main
      id="content"
      data-skip-target
      tabIndex={-1}
      ref={deskRef}
      className="desk"
      data-surface={labSurface ? "lab" : "desk"}
      data-display={settings.worldMode}
      data-guide={guide ? "on" : "off"}
      data-theme={settings.theme}
      data-accent={settings.accent}
      data-motion={resolveScale(settings.motionScale)}
      data-motion-scale={resolveScale(settings.motionScale)}
      data-eightbit={settings.eightBit ? "on" : "off"}
      data-glass={settings.glass}
      data-wall={settings.wall}
      data-shell={settings.eightBit ? "classic" : "glass"}
    >
      <div
        className="desk-wall"
        style={{ filter: `brightness(${0.55 + (brightness / 100) * 0.45}) saturate(0.85)` }}
        aria-hidden="true"
      />
      <div className="desk-scrim" aria-hidden="true" />

      {fromRoom && (
        <a className="room-back" href="/os">← Back to the room</a>
      )}

      {/* The desktop's own icon, beside the wallpaper. The lab grid opens from
          here, from the play corner label and from the file browser. */}
      {labSurface ? (
        <Lab desktop onOpen={openLabPreview} />
      ) : (
        <div className="desk-icons">
          <button type="button" className="desk-icon" aria-label="Open the lab folder" title="Open the lab folder" onClick={() => openApp("lab")}>
            <ShyIcon name="image" size="1.6em" />
            <span>lab</span>
          </button>
        </div>
      )}

      {/* menu bar */}
      {/* No `role="menubar"`: a menubar requires `menu`/`menuitem` children and
          this bar is a disclosure pattern — buttons that open panels — so the
          role without its required children is axe's `aria-required-children`
          critical. The triggers keep `aria-haspopup` and keyboard access. */}
      <div className="mb">
        {/* Brand glyph only. The app menu beside it is the one place the name is
            printed, so the bar never reads the same word twice. */}
        <span className="mb-mark" aria-hidden="true"><ShyIcon name="spark" size="0.95em" /></span>
        {MENU_BAR.map((menu) => {
          const items = menu.dynamic
            ? [...menu.items, { separator: true }, ...state.windows.map((win) => ({ label: win.title, action: `focus:${win.id}` }))]
            : menu.items;
          return (
            <div className="mb-menu" key={menu.label}>
              <button
                type="button"
                className="mb-trigger"
                aria-haspopup="menu"
                aria-expanded={openMenu === menu.label}
                onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
                onPointerEnter={() => openMenu && setOpenMenu(menu.label)}
              >
                {menu.label === "shy" && focused?.title ? focused.title : menu.label}
              </button>
              {openMenu === menu.label && (
                <div className="mb-pop" role="menu" aria-label={menu.label}>
                  {items.map((item, index) =>
                    item.separator ? (
                      <div className="mb-sep" key={`sep-${index}`} />
                    ) : (
                      <button type="button" role="menuitem" className="mb-item" key={`${item.label}-${index}`} onClick={() => runMenuAction(item.action)}>
                        <span>{item.label}</span>
                        {item.key ? <kbd>{item.key}</kbd> : null}
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          );
        })}
        <div className="mb-right">
          <a className="mb-link" href="/work">work</a>
          <a className="mb-link" href="/">shy*</a>
          <a className="mb-link" href="mailto:adam@glitch.inc">mail</a>
          {/* A readout prints only a measured number. The counter needs a few
              frames before it has one, and `0 fps` was that empty state, not a
              stalled desk. */}
          <span className="mb-status mb-fps" aria-label={fps >= 1 ? `Frame rate ${fps.toFixed(0)} fps` : "Frame rate measuring"}>
            {fps >= 1 ? `${fps.toFixed(0)} fps` : "—"}
          </span>
          <button type="button" className="mb-status" aria-label="Spotlight" onClick={() => setSpotlight(true)}>
            <ShyIcon name="search" size="0.95em" />
          </button>
          <button
            type="button"
            className="mb-status nc-trigger"
            aria-expanded={noticeCentre}
            aria-label={`Notifications${unread ? ` (${unread})` : ""}`}
            onClick={() => {
              setNoticeCentre((value) => !value);
              setControlCentre(false);
            }}
          >
            <ShyIcon name="spark" size="0.95em" />
            {unread ? <span className="nc-count">{unread}</span> : null}
          </button>
          <button type="button" className="mb-status" aria-expanded={controlCentre} aria-label="Control centre" onClick={() => setControlCentre((value) => !value)}>
            <ShyIcon name="wifi" size="0.95em" />
            <ShyIcon name="battery" size="1.05em" />
            <ShyIcon name="volume" size="0.95em" />
          </button>
          <span className="mb-status mb-clock" aria-label={clock ? `Time ${clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Time not read yet"}>
            {clock ? <time dateTime={clock.toISOString()}>{clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time> : "--:--"}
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
          <div className="cc-head"><b>Windows</b><output>{settings.worldMode}</output></div>
          <div className="cc-grid" role="group" aria-label="Display mode">
            {["windowed", "borderless", "fullscreen"].map((mode) => (
              <button
                key={mode}
                type="button"
                className="cc-toggle"
                aria-pressed={settings.worldMode === mode}
                onClick={() => set("worldMode", mode)}
              >
                {mode === "windowed" ? "Windowed" : mode === "borderless" ? "Borderless" : "Fullscreen"}
              </button>
            ))}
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

      {noticeCentre && (
        <div className="nc" role="dialog" aria-label="Notification centre">
          <div className="cc-head">
            <b>Notifications</b>
            <button type="button" className="shy-btn" data-size="sm" onClick={() => setNotifications([])}>
              Clear
            </button>
          </div>
          {!notifications.length && <p className="app-muted">Nothing yet. Saving a file, running code or emptying the trash lands here.</p>}
          <ul className="nc-list">
            {notifications.map((item) => (
              <li key={item.id}>
                <b>{item.title}</b>
                <span>{item.body}</span>
                <time>{new Date(item.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
              </li>
            ))}
          </ul>
        </div>
      )}

      {plate ? (
        <div
          className="desk-plate"
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-title"
          tabIndex={-1}
          ref={(node) => {
            plateRef.current = node;
            node?.focus?.();
          }}
          onKeyDown={onPlateKey}
        >
          <h2 id="about-title">{plateInfo.product}</h2>
          <dl>
            {plateInfo.rows.map((row) => (
              <div key={row.label} style={{ display: "contents" }}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="app-muted" style={{ margin: 0 }}>{plateInfo.line}</p>
          <a href={plateInfo.link.href} target="_blank" rel="noreferrer noopener">{plateInfo.link.label}</a>
          <button type="button" onClick={closeAbout}>Close</button>
        </div>
      ) : null}

      {/* windows */}
      <div className="desk-win-layer" ref={layer}>
        {state.windows
          .filter((win) => !win.min)
          .map((win) => (
            <WindowFrame
              key={win.id}
              win={win}
              area={area}
              peers={state.windows}
              focused={focused?.id === win.id}
              dispatch={dispatch}
              onGuide={setGuide}
              onGeometry={(appId, rect) => setSettings((prev) => rememberWindow(prev, appId, rect))}
            >
              <AppBody key={win.appId === "preview" ? win.openRevision ?? 0 : undefined} appId={win.appId} ctx={ctx} win={win} />
            </WindowFrame>
          ))}
        {/* The snap guide: one line, only while a drag is stuck to an edge. */}
        {guide ? (
          <span
            className="desk-guide"
            data-axis={guide.x != null ? "x" : "y"}
            style={guide.x != null ? { left: guide.x } : { top: guide.y }}
            aria-hidden="true"
          />
        ) : null}
      </div>

      {/* dock */}
      <div className="desk-dock-wrap">
        <div
          className="desk-dock"
          role="toolbar"
          aria-label="Dock"
          onPointerMove={(event) => {
            if (labSurface || event.pointerType !== "mouse") return;
            event.currentTarget.querySelectorAll(".desk-dock-item").forEach((item) => {
              const rect = item.getBoundingClientRect();
              const distance = Math.abs(event.clientX - (rect.left + rect.width / 2));
              const scale = distance > 90 ? 1 : 1 + 0.38 * (1 - distance / 90);
              item.style.setProperty("--mag", scale.toFixed(3));
              item.style.transform = `scale(${scale.toFixed(3)}) translateY(${(-14 * (scale - 1)).toFixed(2)}px)`;
            });
          }}
          onPointerLeave={(event) => {
            event.currentTarget.querySelectorAll(".desk-dock-item").forEach((item) => {
              item.style.transform = "";
              item.style.removeProperty("--mag");
            });
          }}
        >
          {(labSurface ? LAB_DOCK_APPS : DOCK_APPS).map((id) => {
            const app = appById(id);
            return (
              <button
                key={id}
                type="button"
                className="desk-dock-item"
                data-running={runningIds.has(id)}
                data-bounce={bouncing === id}
                aria-label={`Open ${app.title}`}
                onClick={() => openApp(id)}
              >
                <ShyIcon name={app.icon} size="1.35em" />
                <span className="desk-dock-tip">{app.title}</span>
              </button>
            );
          })}
          <span className="desk-dock-sep" aria-hidden="true" />
          <button type="button" className="desk-dock-item" aria-label="Move all windows aside" onClick={() => dispatch({ type: "minimiseAll" })}>
            <ShyIcon name="play" size="1.35em" />
            <span className="desk-dock-tip">Show desktop</span>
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
              placeholder="Search apps, settings and files"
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
                  if (!hit) return;
                  // Enter on a file opens the folder that holds it, so the hit is
                  // seen in its place; a click still opens the file itself.
                  if (hit.kind === "file" || hit.kind === "folder") {
                    openApp("finder", { path: hit.folder, title: "Finder" });
                    setNotice(`Showing ${hit.folder} in Finder.`);
                    return;
                  }
                  openApp(hit.appId, {});
                  if (hit.kind === "setting") setNotice(`${hit.title} is in Settings.`);
                }
              }}
            />
            {indexNote && <p className="spot-note">{indexNote}</p>}
            {results.length === 0 ? (
              <p className="spot-empty">Nothing matches “{query}”. Try an app name or a file: Finder, Terminal, Code, notes.txt.</p>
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
                        openApp(hit.appId, hit.kind === "file" ? { path: hit.path, title: hit.title } : {});
                        if (hit.kind === "setting") setNotice(`${hit.title} is in Settings.`);
                      }}
                    >
                      <ShyIcon name={appById(hit.appId)?.icon || "search"} size="0.95em" />
                      <span className="spot-label">
                        <b>{hit.title}</b>
                        <small>{hit.blurb}</small>
                      </span>
                      <small className="spot-kind">
                        {hit.kind === "app" ? "App" : hit.kind === "file" ? "File" : hit.kind === "folder" ? "Folder" : "Setting"}
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {notice && (
        <p role="status" className="desk-toast" onClick={() => setNotice("")}>
          {notice}
        </p>
      )}
    </main>
  );
}
