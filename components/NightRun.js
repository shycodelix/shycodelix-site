"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine } from "./Chiptune";
import { isTopWindow } from "./desktopFocus";

/* ---------------------------------------------------------------------------
   NIGHT_RUN.EXE

   The arcade cabinet's own game: a three-lane night drive down a neon
   corridor. Left and right change lanes, the speed climbs the longer the run
   lasts, and one wreck ends it. Everything is drawn as pixels on one canvas,
   the score is kept in this browser, and nothing is uploaded.
   --------------------------------------------------------------------------- */

const W = 240;
const H = 320;
const LANES = [-56, 0, 56];
const LANE_KEYS = {
  ArrowLeft: -1, a: -1,
  ArrowRight: 1, d: 1,
};

const bestKey = "shycodelix.nightrun.best";

function fresh() {
  return {
    lane: 1,
    x: 0, // easing towards the lane's offset
    scroll: 0,
    speed: 150,
    spawn: 0.7,
    blocks: [], // { lane, z }
    score: 0,
    shown: 0,
    running: true,
    wreck: 0,
  };
}

export default function NightRun({ sound, beep, say, celebrate }) {
  const canvasRef = useRef(null);
  const game = useRef(fresh());
  const audio = useRef(null);
  const swipe = useRef(null);
  const [status, setStatus] = useState("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    try { setBest(Number(localStorage.getItem(bestKey)) || 0); } catch {}
  }, []);

  const play = useCallback((name) => {
    if (!sound) return;
    if (!audio.current) audio.current = createEngine(0.32);
    audio.current?.sfx(name);
  }, [sound]);

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  const finish = useCallback(() => {
    const state = game.current;
    state.running = false;
    state.wreck = 1;
    setStatus("over");
    setScore(state.score);
    play("crash");
    try {
      const stored = Number(localStorage.getItem(bestKey)) || 0;
      if (state.score > stored) {
        localStorage.setItem(bestKey, String(state.score));
        celebrate?.("NIGHT RUN · NEW BEST");
      }
      setBest(Math.max(stored, state.score));
    } catch {}
    say?.(`Night Run: ${state.score} metres before the wall won.`);
    setAnnounce(`Game over. ${state.score} metres, best ${Math.max(state.score, best)}.`);
  }, [play, say, celebrate, best]);

  const start = useCallback(() => {
    game.current = fresh();
    setScore(0);
    setStatus("running");
    setAnnounce("Running.");
    play("level");
  }, [play]);

  const steer = useCallback((direction) => {
    const state = game.current;
    if (!state.running) return;
    const next = Math.max(0, Math.min(LANES.length - 1, state.lane + direction));
    if (next !== state.lane) {
      state.lane = next;
      play("bounce");
    }
  }, [play]);

  useEffect(() => {
    if (status !== "running") return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    let last = 0;
    let top = true;
    let topAt = 0;

    const frame = (now) => {
      raf = 0;
      if (document.hidden) { raf = requestAnimationFrame(frame); return; }
      if (now - topAt > 400) { top = isTopWindow(canvas); topAt = now; }
      if (!top) { raf = requestAnimationFrame(frame); return; }
      const state = game.current;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;

      if (state.running) {
        state.x += (LANES[state.lane] - state.x) * Math.min(1, dt * 9);
        state.speed += dt * 7; // the corridor only gets faster
        state.scroll += state.speed * dt;
        state.score = Math.floor(state.scroll / 12);
        state.spawn -= dt;
        if (state.spawn <= 0) {
          state.spawn = Math.max(0.45, 0.95 - state.scroll / 9000);
          const lane = Math.floor(Math.random() * 3);
          // Never a wall of three: the far lane stays open.
          if (!state.blocks.some((block) => block.z > H - 90)) {
            state.blocks.push({ lane, z: -20 });
          }
        }
        for (const block of state.blocks) block.z += state.speed * dt;
        state.blocks = state.blocks.filter((block) => block.z < H + 40);
        const carZ = H - 74;
        if (state.blocks.some((block) => block.z + 26 > carZ && block.z < carZ + 30 && block.lane === state.lane)) {
          finish();
        }
        if (state.score !== state.shown && state.score % 5 === 0) {
          state.shown = state.score;
          setScore(state.score);
        }
      }

      paint(ctx, state);
      if (state.running) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [status, finish]);

  useEffect(() => {
    const down = (event) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
      if (!isTopWindow(canvasRef.current)) return;
      const direction = LANE_KEYS[event.key] || LANE_KEYS[event.key.toLowerCase()];
      if (direction) {
        event.preventDefault();
        steer(direction);
        return;
      }
      if ((event.key === " " || event.key === "Enter") && status !== "running") {
        event.preventDefault();
        start();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [steer, start, status]);

  function pointerDown(event) {
    swipe.current = { x: event.clientX, y: event.clientY };
  }

  function pointerUp(event) {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) < 18) return;
    steer(dx > 0 ? 1 : -1);
  }

  return (
    <div className="px-game">
      <div className="px-hud">
        <span><small>Distance</small><b>{score} m</b></span>
        <span><small>Best</small><b>{best} m</b></span>
      </div>

      <div className="px-screen">
        <canvas
          ref={canvasRef}
          className="px-canvas run-canvas"
          width={W}
          height={H}
          onPointerDown={pointerDown}
          onPointerUp={pointerUp}
          onPointerCancel={() => (swipe.current = null)}
          role="img"
          aria-label="Night Run: a three-lane neon corridor. Left and right change lanes."
        />
        {status !== "running" && (
          <div className="px-overlay">
            <p className="px-kicker">NIGHT_RUN.EXE</p>
            <h3>{status === "over" ? "The corridor won." : "Outrun the lights."}</h3>
            <button
              type="button"
              className="px-btn primary"
              onClick={start}
            >
              {status === "over" ? "Run it again" : "Start engine"}
            </button>
          </div>
        )}
      </div>

      <div className="px-pad wide" aria-label="Night Run controls">
        <button type="button" onClick={() => steer(-1)} aria-label="Lane left">◀ LEFT</button>
        <button type="button" onClick={() => steer(1)} aria-label="Lane right">RIGHT ▶</button>
      </div>

      <p className="px-help">
        Arrows or A/D change lanes · swipe the road on a phone · the speed climbs the whole run. One wreck ends it.
      </p>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </div>
  );
}

function paint(ctx, state) {
  ctx.fillStyle = "#07070d";
  ctx.fillRect(0, 0, W, H);

  // The corridor: a road with a centre line rushing past.
  const roadLeft = W / 2 - 88;
  ctx.fillStyle = "#12121c";
  ctx.fillRect(roadLeft, 0, 176, H);
  ctx.fillStyle = "#1c1c2c";
  for (let y = (state.scroll % 48) - 48; y < H; y += 48) {
    ctx.fillRect(W / 2 - 2, y, 4, 22);
  }
  ctx.fillStyle = "#2a2a44";
  ctx.fillRect(roadLeft - 6, 0, 6, H);
  ctx.fillRect(roadLeft + 176, 0, 6, H);

  // Neon edges: the only light the road gets.
  const neon = (y, hue) => {
    ctx.fillStyle = hue;
    ctx.fillRect(roadLeft - 12, y, 4, 14);
    ctx.fillRect(roadLeft + 184, y, 4, 14);
  };
  for (let y = (state.scroll * 1.6 % 64) - 64; y < H; y += 64) neon(y, "#ff4a00");
  for (let y = (state.scroll * 1.6 % 64) - 32; y < H; y += 64) neon(y, "#12a37f");

  // Obstacles: barrier blocks.
  for (const block of state.blocks) {
    const x = W / 2 + LANES[block.lane] - 24;
    ctx.fillStyle = "#3a3a52";
    ctx.fillRect(x, block.z, 48, 24);
    ctx.fillStyle = "#ffd76a";
    ctx.fillRect(x, block.z + 4, 48, 5);
    ctx.fillRect(x, block.z + 15, 48, 5);
  }

  // The car: blocky, seen from behind.
  const carX = W / 2 + state.x - 26;
  const carY = H - 74;
  ctx.fillStyle = "#e57343";
  ctx.fillRect(carX, carY, 52, 30);
  ctx.fillStyle = "#8a2f14";
  ctx.fillRect(carX, carY + 30, 52, 8);
  ctx.fillStyle = "#101018";
  ctx.fillRect(carX + 6, carY + 6, 40, 10);
  ctx.fillStyle = "#d7e8f0";
  ctx.fillRect(carX + 2, carY + 8, 6, 8);
  ctx.fillRect(carX + 44, carY + 8, 6, 8);
  ctx.fillStyle = "#ffd76a";
  ctx.fillRect(carX + 2, carY + 26, 10, 4);
  ctx.fillRect(carX + 40, carY + 26, 10, 4);

  // Wreck flash.
  if (state.wreck) {
    ctx.fillStyle = "rgba(255, 74, 0, 0.35)";
    ctx.fillRect(0, 0, W, H);
  }
}
