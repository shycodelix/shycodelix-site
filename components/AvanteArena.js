"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine, tierOptions } from "../lib/avante/engine";
import { applyResult, rankOf, readRecord, writeRecord } from "../lib/avante/records";
import { detectTier } from "../lib/avante/facade";
import { createEngine as createSound } from "./Chiptune";
import { isTopWindow } from "./desktopFocus";
import HighScorePrompt from "./HighScorePrompt";

/* ---------------------------------------------------------------------------
   AVANTE_ARENA.EXE — a tactical aim duel.

   The engine owns the world: targets are spheres in one scene, a shot is a
   swept ray through it, and the same shot either finds a sphere, finds a wall,
   or finds nothing. This component owns only what a game owns — the camera, the
   score, the clock, and the manners of the duel.

   Two modes, both real:
     FLICK GRID   30 seconds, one target at a time, reaction measured.
     STRAFE DUEL  a rival fires on a fixed cadence; standing still costs HP.
   --------------------------------------------------------------------------- */

const W = 960;
const H = 540;
const FOCAL = 620;
const ROUND_MS = 30000;
const MODES = [
  ["flick", "Flick grid"],
  ["strafe", "Strafe duel"],
];

export default function AvanteArena({ sound }) {
  const canvasRef = useRef(null);
  const audio = useRef(null);
  const play = useCallback((name) => {
    if (!sound) return;
    if (!audio.current) audio.current = createSound(0.3);
    audio.current?.sfx(name);
  }, [sound]);

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);
  const engineRef = useRef(null);
  const engineTicks = useRef(0);
  const aim = useRef({ yaw: 0, pitch: 0, recoil: 0 });
  const duel = useRef(null);
  const strafePointers = useRef(new Map());
  const clearMovement = useCallback(() => {
    strafePointers.current.clear();
    if (duel.current) duel.current.keys = {};
  }, []);
  const [record, setRecord] = useState(() => readRecord("arena"));
  const [mode, setMode] = useState("flick");
  const [phase, setPhase] = useState("ready"); // ready | live | over
  const [tier, setTier] = useState("high");
  const [backend, setBackend] = useState("");
  const [hud, setHud] = useState({ score: 0, acc: 0, hs: 0, reaction: 0, hp: 100, rival: 100, left: ROUND_MS, ttk: 0 });
  const [note, setNote] = useState("");
  const [paused, setPaused] = useState(false);

  const rank = rankOf(record.mmr);
  // The tier the engine is running at, under the name the picker shows it by.
  // A frame budget is a setting until the player can see which one the scene is
  // actually drawn at, and a device that picked its own on mount is exactly the
  // case where the picker and the truth differ.
  const quality = tierOptions().find((option) => option.id === tier) || { label: tier };

  useEffect(() => {
    setRecord(readRecord("arena"));
    // The device picks its own tier on mount. It is set in an effect, not in the
    // initial state, so the server-rendered "high" and the client's first paint
    // agree and hydration stays quiet.
    setTier(detectTier());
  }, []);

  const boot = useCallback(async () => {
    const engine = await createEngine({ tier, seed: 0x4a17 });
    engine.spawnBox({ x: -14, y: 0, z: -22 }, { x: 14, y: 0.4, z: -21.4 });
    for (let index = 0; index < 3; index += 1) {
      engine.spawnTarget(-5 + index * 5, 1.6, -9 - index * 2, 0.42);
    }
    engineRef.current = engine;
    engineTicks.current = 0;
    setBackend(engine.backend);
    return engine;
  }, [tier]);

  useEffect(() => {
    void boot();
  }, [boot]);

  const start = useCallback(async () => {
    const engine = engineRef.current || (await boot());
    if (!engine) return;
    clearMovement();
    duel.current = {
      startedAt: performance.now(),
      spawnAt: performance.now(),
      shots: 0,
      kills: 0,
      heads: 0,
      reaction: [],
      ttk: [],
      rivalAt: performance.now() + 1600,
      hp: 100,
      rival: 100,
      moving: 0,
      over: false,
      paused: false,
      pausedAt: 0,
    };
    aim.current = { yaw: 0, pitch: 0, recoil: 0 };
    setPaused(false);
    setPhase("live");
    setNote("");
    play?.("level");
  }, [boot, clearMovement, play]);

  const togglePause = useCallback(() => {
    const state = duel.current;
    if (!state || state.over) return;
    const now = performance.now();
    if (!state.paused) {
      clearMovement();
      state.paused = true;
      state.pausedAt = now;
      setPaused(true);
    } else {
      state.startedAt += now - state.pausedAt;
      state.pausedAt = 0;
      state.paused = false;
      setPaused(false);
    }
  }, [clearMovement]);

  const finish = useCallback((reason) => {
    const state = duel.current;
    if (!state || state.over) return;
    clearMovement();
    state.over = true;
    state.paused = false;
    setPaused(false);
    const avgReaction = state.reaction.length
      ? Math.round(state.reaction.reduce((sum, value) => sum + value, 0) / state.reaction.length)
      : 0;
    const accuracy = state.shots ? Math.round((state.kills / state.shots) * 100) : 0;
    const headshots = state.kills ? Math.round((state.heads / state.kills) * 100) : 0;
    const won = mode === "strafe" ? state.rival <= 0 : state.kills >= 8;
    const next = applyResult(readRecord("arena"), {
      won,
      score: state.kills,
      accuracy,
      headshots,
      reaction: avgReaction,
    });
    writeRecord("arena", next);
    setRecord(next);
    setPhase("over");
    setNote(reason);
    play?.(won ? "coin" : "crash");
  }, [mode, clearMovement, play]);

  // The loop: fixed steps through the engine, then one paint.
  useEffect(() => {
    if (phase !== "live") return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let last = 0;
    let topAt = 0;
    let top = true;
    // The scene is read four times a second, not sixty: a cartridge is a whole
    // allocation, and "where the targets are" does not change between frames.
    const scene = { targets: [], at: 0 };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const engine = engineRef.current;
      const state = duel.current;
      if (!engine || !state) return;
      if (now - topAt > 500) {
        top = isTopWindow(canvas);
        topAt = now;
      }
      if (!top || document.hidden) {
        clearMovement();
        return;
      }
      if (state.paused) { last = now; return; }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;

      // Movement: in a duel the feet matter as much as the aim.
      const keys = state.keys || {};
      let leftHeld = keys.a;
      let rightHeld = keys.d;
      for (const key of strafePointers.current.values()) {
        if (key === "a") leftHeld = true;
        if (key === "d") rightHeld = true;
      }
      const right = Number(!!rightHeld) - Number(!!leftHeld);
      engineTicks.current += engine.advance(dt, { right, fire: false });

      if (mode === "strafe" && now > state.rivalAt) {
        state.rivalAt = now + 1400;
        if (Math.abs(right) < 0.5) {
          state.hp = Math.max(0, state.hp - 18);
          play?.("bounce");
          if (state.hp <= 0) finish("The rival read your feet.");
        } else {
          state.moving += 1;
        }
      }

      const elapsed = now - state.startedAt;
      if (mode === "flick" && elapsed >= ROUND_MS) finish("Thirty seconds.");
      aim.current.recoil *= 0.86;
      if (now - scene.at > 240) {
        scene.at = now;
        scene.targets = engine.cartridge()?.targets || [];
      }

      paint(ctx, aim.current, state, mode, scene.targets);

      setHud({
        score: state.kills,
        acc: state.shots ? Math.round((state.kills / state.shots) * 100) : 0,
        hs: state.kills ? Math.round((state.heads / state.kills) * 100) : 0,
        reaction: state.reaction.length ? Math.round(state.reaction.reduce((a, b) => a + b, 0) / state.reaction.length) : 0,
        hp: Math.round(state.hp),
        rival: Math.round(state.rival),
        left: Math.max(0, ROUND_MS - elapsed),
        ttk: state.ttk.length ? Math.round(state.ttk.reduce((a, b) => a + b, 0) / state.ttk.length) : 0,
        ticks: engineTicks.current,
      });
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, mode, finish, play, clearMovement]);

  useEffect(() => {
    if (phase !== "live") return undefined;
    const down = (event) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
      if (!isTopWindow(canvasRef.current)) return;
      const state = duel.current;
      if (!state) return;
      state.keys = state.keys || {};
      const key = event.key.toLowerCase();
      if (key === "a" || key === "d") state.keys[key] = true;
      if (key === "p") togglePause();
      if (event.key === "Escape") finish("Withdrawn.");
    };
    const up = (event) => {
      const state = duel.current;
      if (!state || !state.keys) return;
      const key = event.key.toLowerCase();
      if (key === "a" || key === "d") state.keys[key] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clearMovement);
    document.addEventListener("visibilitychange", clearMovement);
    return () => {
      clearMovement();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clearMovement);
      document.removeEventListener("visibilitychange", clearMovement);
    };
  }, [phase, finish, togglePause, clearMovement]);

  const holdStrafe = (event, key) => {
    if (event.button !== 0 || phase !== "live" || paused || !isTopWindow(canvasRef.current)) return;
    event.preventDefault(); // Keep a second touch on the canvas free to aim and fire.
    event.currentTarget.setPointerCapture(event.pointerId);
    strafePointers.current.set(event.pointerId, key);
  };
  const releaseStrafe = (event) => {
    strafePointers.current.delete(event.pointerId);
  };

  const aimAt = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const box = canvas.getBoundingClientRect();
    const nx = (event.clientX - box.left) / box.width - 0.5;
    const ny = (event.clientY - box.top) / box.height - 0.5;
    aim.current.yaw = nx * 1.15;
    aim.current.pitch = -ny * 0.7;
  };

  const shoot = useCallback(() => {
    const engine = engineRef.current;
    const state = duel.current;
    if (!engine || !state || phase !== "live" || state.over || state.paused) return;
    const pitch = aim.current.pitch + aim.current.recoil;
    const dir = {
      x: Math.tan(aim.current.yaw),
      y: Math.tan(pitch),
      z: -1,
    };
    const length = Math.hypot(dir.x, dir.y, dir.z) || 1;
    dir.x /= length;
    dir.y /= length;
    dir.z /= length;
    state.shots += 1;
    const hit = engine.fire(dir, 60);
    aim.current.recoil += 0.02;
    play?.("click");
    if (hit && hit.target) {
      const now = performance.now();
      state.kills += 1;
      state.reaction.push(Math.max(60, now - state.spawnAt));
      state.ttk.push(Math.max(60, now - state.spawnAt));
      if (hit.point.y > 1.9) state.heads += 1;
      if (mode === "strafe") {
        state.rival = Math.max(0, state.rival - 14);
        if (state.rival <= 0) {
          finish("Duel won.");
          return;
        }
      }
      engine.respawn();
      state.spawnAt = now;
    }
  }, [phase, mode, finish, play]);

  const restart = () => {
    setPhase("ready");
    setNote("");
  };

  return (
    <div className="px-game ava">
      <div className="ava-head">
        <span className="ava-led" aria-hidden="true" />
        <b>AVANTE_ARENA.EXE</b>
        <span className="ava-sub">
          {backend === "wasm" ? "avante engine · wasm" : backend === "js" ? "avante engine · js fallback" : "booting engine"}
          {` · ${quality.label}`}
        </span>
      </div>

      <div className="ava-stats">
        <span><small>rank</small><b>{rank.tier}</b></span>
        <span><small>mmr</small><b>{record.mmr}</b></span>
        <span><small>best</small><b>{record.best}</b></span>
        <span><small>acc</small><b>{hud.acc}%</b></span>
        <span><small>hs</small><b>{hud.hs}%</b></span>
        <span><small>reaction</small><b>{hud.reaction ? `${hud.reaction} ms` : "—"}</b></span>
      </div>

      <div className="px-screen">
        <canvas
          ref={canvasRef}
          className="ava-canvas"
          width={W}
          height={H}
          onPointerMove={aimAt}
          onPointerDown={(event) => {
            aimAt(event);
            shoot();
          }}
          role="img"
          aria-label="Avante Arena: aim with the pointer, click or press fire to shoot the target."
        />
        {(phase !== "live" || paused) && (
          <div className="ava-overlay" role="dialog" aria-modal="true" aria-label={paused ? "Round paused" : phase === "over" ? "Round result" : "Arena ready"}>
            <p className="px-kicker">AVANTE_ARENA.EXE</p>
            <h3>{paused ? "Paused" : phase === "over" ? note || "Round over." : "Aim. Strafe. Repeat."}</h3>
            {paused ? (
              <p className="ava-result">The clock is stopped. Press P or Resume to return to the round.</p>
            ) : phase === "over" && (
              <>
              <p className="ava-result">
                {hud.score} kills · {hud.acc}% accurate · {hud.hs}% head · {hud.reaction || "—"} ms · {rank.tier} {record.mmr}
              </p>
              <HighScorePrompt game="arena" score={hud.score} />
              </>
            )}
            <button type="button" className="px-btn primary" onClick={paused ? togglePause : phase === "over" ? restart : start}>
              {paused ? "Resume" : phase === "over" ? "Back to the ready room" : "Enter the arena"}
            </button>
            {paused && <button type="button" className="px-btn" onClick={() => finish("Withdrawn.")}>End round</button>}
          </div>
        )}
      </div>

      <div className="ava-modes" role="group" aria-label="Duel mode">
        {MODES.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`px-chip ${mode === id ? "on" : ""}`}
            aria-pressed={mode === id}
            onClick={() => {
              setMode(id);
              setPhase("ready");
            }}
          >
            {label}
          </button>
        ))}
        <button type="button" className="px-chip" onClick={shoot} disabled={phase !== "live"}>Fire</button>
        <button type="button" className="px-chip" onClick={() => finish("Withdrawn.")} disabled={phase !== "live"}>End round</button>
      </div>

      {mode === "strafe" && (
        <div className="ava-strafe" role="group" aria-label="Strafe controls">
          {[["a", "left"], ["d", "right"]].map(([key, direction]) => (
            <button
              key={key}
              type="button"
              className="px-chip"
              disabled={phase !== "live" || paused}
              onPointerDown={(event) => holdStrafe(event, key)}
              onPointerUp={releaseStrafe}
              onPointerCancel={releaseStrafe}
              onLostPointerCapture={releaseStrafe}
            >
              Strafe {direction}
            </button>
          ))}
        </div>
      )}

      <div className="ava-row">
        <label className="ava-tier">
          <span>Quality</span>
          <select value={tier} onChange={(event) => { setTier(event.target.value); setPhase("ready"); }}>
            {tierOptions().map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
        </label>
        <div className="ava-bars" aria-hidden="true">
          <span className="ava-hp"><i style={{ width: `${hud.hp}%` }} /></span>
          <span className="ava-rival"><i style={{ width: `${hud.rival}%` }} /></span>
          <span className="ava-clock">{mode === "flick" ? `${(hud.left / 1000).toFixed(1)}s` : "duel"}</span>
        </div>
      </div>

      <p className="px-help">
        Aim and fire by tapping the arena. In a strafe duel, hold Strafe left or right (or A/D) between shots.
        Rounds are 30 seconds or first to 100 damage.
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {phase === "live" ? `${hud.score} kills, ${hud.acc} percent accuracy` : phase === "over" ? note : "Ready."}
      </p>
    </div>
  );
}

/* ---------- the picture ---------- */

function project(point, aim) {
  // The camera yaws and pitches with the pointer; everything ahead is drawn in
  // that space, so a sphere off to the side slides out of frame correctly.
  const cosY = Math.cos(-aim.yaw);
  const sinY = Math.sin(-aim.yaw);
  const x = point[0] * cosY - point[2] * sinY;
  const z0 = point[0] * sinY + point[2] * cosY;
  const cosP = Math.cos(aim.pitch);
  const sinP = Math.sin(aim.pitch);
  const y = point[1] * cosP - z0 * sinP;
  const z = point[1] * sinP + z0 * cosP;
  if (z > -0.4) return null;
  const scale = FOCAL / -z;
  return { x: W / 2 + x * scale, y: H / 2 - y * scale, r: Math.max(6, scale * 0.42), depth: -z };
}

function paint(ctx, aim, state, mode, targets) {
  ctx.fillStyle = "#07080c";
  ctx.fillRect(0, 0, W, H);

  // Floor grid: the fastest way to read a camera that is moving.
  ctx.strokeStyle = "rgba(120,160,220,0.09)";
  ctx.lineWidth = 1;
  for (let z = 4; z < 30; z += 3) {
    const near = project([-12, -1.6, -z], aim);
    const far = project([12, -1.6, -z], aim);
    if (!near || !far) continue;
    ctx.beginPath();
    ctx.moveTo(near.x, near.y);
    ctx.lineTo(far.x, far.y);
    ctx.stroke();
  }

  for (const target of targets || []) {
    if (!target.alive) continue;
    const p = project(target.p, aim);
    if (!p) continue;
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
    glow.addColorStop(0, "rgba(255,120,80,0.95)");
    glow.addColorStop(0.35, "rgba(255,120,80,0.35)");
    glow.addColorStop(1, "rgba(255,120,80,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd7c2";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,190,160,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crosshair, with the recoil actually drawn: the ring grows after a shot.
  const cx = W / 2;
  const cy = H / 2 - aim.recoil * 260;
  ctx.strokeStyle = "rgba(235,245,255,0.9)";
  ctx.lineWidth = 2;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 10, cy + dy * 10);
    ctx.lineTo(cx + dx * (18 + aim.recoil * 160), cy + dy * (18 + aim.recoil * 160));
    ctx.stroke();
  }

  if (mode === "strafe" && state) {
    ctx.fillStyle = "rgba(255,77,109,0.16)";
    ctx.fillRect(0, 0, W, H);
  }

  // Vignette: the arena's lights are above it.
  const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}
