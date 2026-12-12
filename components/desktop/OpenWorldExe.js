"use client";
/* AVANTE_OPEN_WORLD.EXE — the only door to the world.

   In the browser this runs the web build of Avante Open World, and says so:
   the Windows binary is a CI Tauri release asset, never native execution in
   a tab. Three modes, switchable without a reload: windowed (a normal desk
   window), borderless (fills the desk viewport, no chrome of ours), and true
   full screen through the Fullscreen API, with Esc leaving back to the
   window. RoomWalk already resizes its renderer through a ResizeObserver at
   full devicePixelRatio, so a resize never reloads the scene. */

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

const RoomWalk = dynamic(() => import("../RoomWalk"), { ssr: false });

const MODES = ["windowed", "borderless", "fullscreen"];

export default function OpenWorldExe({ ctx, win }) {
  const [mode, setMode] = useState(ctx?.settings?.worldMode || "windowed");
  const hostRef = useRef(null);
  const close = useCallback(() => {
    if (win?.id != null && ctx?.closeWindow) ctx.closeWindow(win.id);
  }, [ctx, win]);

  const applyMode = useCallback(
    async (next) => {
      if (!MODES.includes(next)) return;
      setMode(next);
      ctx?.set?.("worldMode", next);
      const el = hostRef.current;
      if (!el) return;
      if (next === "fullscreen") {
        try {
          if (document.fullscreenElement !== el) await el.requestFullscreen?.();
        } catch {
          /* the browser refused; borderless still fits the viewport */
        }
      } else if (document.fullscreenElement) {
        try {
          await document.exitFullscreen?.();
        } catch {
          /* already out */
        }
      }
    },
    [ctx],
  );

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && mode === "fullscreen") setMode("windowed");
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [mode]);

  /* Esc leaves full screen (the browser also exits it); the bent case is
     borderless → windowed, so the key still lands somewhere sensible. */
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (document.fullscreenElement) return;
      if (mode === "borderless") applyMode("windowed");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [mode, applyMode]);

  return (
    <div className="ow-exe" data-mode={mode} ref={hostRef}>
      <div className="ow-exe-bar" role="toolbar" aria-label="Open World display mode">
        <b>AVANTE_OPEN_WORLD.EXE</b>
        <span className="ow-exe-note">web build in this tab — the Windows binary is the CI Tauri release asset</span>
        <span className="ow-exe-modes" role="group" aria-label="Display mode">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              className="shy-btn"
              data-size="sm"
              aria-pressed={mode === m}
              onClick={() => applyMode(m)}
            >
              {m === "windowed" ? "Windowed" : m === "borderless" ? "Borderless" : "Full screen"}
            </button>
          ))}
        </span>
      </div>
      <div className="ow-exe-stage">
        <RoomWalk embedded onExit={close} />
      </div>
    </div>
  );
}
