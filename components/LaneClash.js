"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine } from "../lib/avante/engine";
import { applyResult, rankOf, readRecord, writeRecord } from "../lib/avante/records";
import { createEngine as createSound } from "./Chiptune";
import { isTopWindow } from "./desktopFocus";
import HighScorePrompt from "./HighScorePrompt";

/* ---------------------------------------------------------------------------
   LANE_CLASH.EXE — the lane, reduced to its argument.

   Two waves meet in the middle. Every creep that dies to your hand pays gold;
   every creep the enemy denies pays nothing. The lane is a clock, and the only
   skill in it is knowing when the clock is about to run out — so the health bar
   is drawn as a damage threshold you can learn to read, not a number to guess.
   --------------------------------------------------------------------------- */

const W = 960;
const H = 540;
const LANE_Y = H * 0.62;
const ROUND_MS = 60000;
const LAST_HIT_HP = 34;
const SKILLSHOT_COOLDOWN = 3800;

const PROPS = {
  blade: { name: "Blade line", chip: 16, gold: 34 },
  arc: { name: "Arc bolt", chip: 24, gold: 28 },
};

export default function LaneClash({ sound }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const engineTicks = useRef(0);
  const audio = useRef(null);
  const game = useRef(null);
  const [record, setRecord] = useState(() => readRecord("clash"));
  const [phase, setPhase] = useState("ready");
  const [prop, setProp] = useState("blade");
  const [hud, setHud] = useState({ gold: 0, lastHits: 0, denies: 0, denied: 0, skill: 0, left: ROUND_MS, ticks: 0, streak: 0 });
  const [note, setNote] = useState("");
  const [paused, setPaused] = useState(false);
  const rank = rankOf(record.mmr);

  const play = useCallback((name) => {
    if (!sound) return;
    if (!audio.current) audio.current = createSound(0.28);
    audio.current?.sfx(name);
  }, [sound]);

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  useEffect(() => {
    setRecord(readRecord("clash"));
    void createEngine({ tier: "performance", seed: 0x1a3e }).then((engine) => {
      engineRef.current = engine;
      engineTicks.current = 0;
    });
  }, []);

  const start = useCallback(() => {
    game.current = {
      startedAt: performance.now(),
      minions: [],
      nextWave: 0,
      gold: 0,
      lastHits: 0,
      denies: 0,
      denied: 0,
      enemyGold: 0,
      missed: 0,
      skillAt: 0,
      over: false,
      paused: false,
      pausedAt: 0,
      streak: 0,
    };
    setPaused(false);
    setPhase("live");
    setNote("");
    play("level");
  }, [play]);

  const togglePause = useCallback(() => {
    const state = game.current;
    if (!state || state.over) return;
    const now = performance.now();
    if (!state.paused) {
      state.paused = true;
      state.pausedAt = now;
      setPaused(true);
    } else {
      state.startedAt += now - state.pausedAt;
      state.pausedAt = 0;
      state.paused = false;
      setPaused(false);
    }
  }, []);

  const finish = useCallback((reason) => {
    const state = game.current;
    if (!state || state.over) return;
    state.over = true;
    state.paused = false;
    setPaused(false);
    const score = state.lastHits + Math.round((state.denied || 0) / 8);
    const won = score >= 14;
    const next = applyResult(readRecord("clash"), { won, score, accuracy: state.lastHits + state.missed ? Math.round((state.lastHits / (state.lastHits + state.missed)) * 100) : 0 });
    writeRecord("clash", next);
    setRecord(next);
    setPhase("over");
    setNote(reason);
    play(won ? "coin" : "crash");
  }, [play]);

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

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const state = game.current;
      const engine = engineRef.current;
      if (!state || !engine) return;
      if (now - topAt > 500) {
        top = isTopWindow(canvas);
        topAt = now;
      }
      if (!top || document.hidden) return;
      if (state.paused) { last = now; return; }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;

      // The engine is the clock: its fixed-step return keeps HUD ticks
      // without allocating a state snapshot.
      engineTicks.current += engine.advance(dt, {});

      if (now > state.nextWave && state.minions.length < 14) {
        state.nextWave = now + 2600;
        for (const side of [-1, 1]) {
          state.minions.push({
            side,
            x: side < 0 ? 120 : W - 120,
            hp: 100,
            max: 100,
            speed: 42 + Math.random() * 18,
            target: null,
            dead: false,
            born: now,
            // Every creep carries its own bounty. A deny moves that number out
            // of the enemy's purse; it does not print new gold.
            bounty: 30 + Math.round(Math.random() * 12),
          });
        }
      }

      for (const minion of state.minions) {
        if (minion.dead) continue;
        // Each creep holds its own target until that target dies or drifts out
        // of reach. A wave is not one shared aggro pool: two creeps on the same
        // side can fight two different enemies, which is what makes the lane
        // equilibrium read as a lane instead of a tug of war.
        let enemy = minion.target && !minion.target.dead ? minion.target : null;
        if (!enemy || Math.abs(enemy.x - minion.x) > 64) {
          enemy = null;
          let nearest = 64;
          for (const other of state.minions) {
            if (other.dead || other.side === minion.side) continue;
            const gap = Math.abs(other.x - minion.x);
            if (gap < nearest) { nearest = gap; enemy = other; }
          }
          minion.target = enemy;
        }
        if (!enemy) {
          // Toward the river, whichever side of it you spawned on.
          minion.x -= minion.side * minion.speed * dt;
        } else if (Math.abs(enemy.x - minion.x) > 54) {
          minion.x -= minion.side * minion.speed * dt;
        } else if (now - (minion.hitAt || 0) > 900) {
          minion.hitAt = now;
          enemy.hp -= 9;
          if (enemy.hp <= 0 && !enemy.dead) finishLane(state, enemy, false);
        }
      }
      state.minions = state.minions.filter((minion) => !minion.dead || now - minion.diedAt < 500);

      const elapsed = now - state.startedAt;
      if (elapsed >= ROUND_MS) finish("Sixty seconds of lane.");

      paint(ctx, state, prop, now);

      setHud({
        gold: state.gold,
        lastHits: state.lastHits,
        denies: state.denies,
        denied: state.denied || 0,
        skill: Math.max(0, SKILLSHOT_COOLDOWN - (now - state.skillAt)),
        left: Math.max(0, ROUND_MS - elapsed),
        ticks: engineTicks.current,
        streak: state.streak,
      });
    };

    const finishLane = (state, minion, byPlayer) => {
      minion.dead = true;
      minion.diedAt = performance.now();
      if (byPlayer) {
        if (minion.side > 0) {
          state.gold += minion.bounty || 34;
          state.lastHits += 1;
          state.streak += 1;
          play("coin");
        } else {
          denyBounty(state, minion);
        }
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, prop, finish, play]);

  // A deny is a transfer, not a bonus: the enemy loses exactly the bounty the
  // creep carried, and the player's purse does not grow from it.
  function denyBounty(state, minion) {
    const bounty = minion.bounty || 30;
    state.denies += 1;
    state.denied = (state.denied || 0) + bounty;
    state.enemyGold = Math.max(0, (state.enemyGold || 0) - bounty);
    play("bounce");
  }

  useEffect(() => {
    if (phase !== "live") return undefined;
    const down = (event) => {
      if (!isTopWindow(canvasRef.current)) return;
      const state = game.current;
      if (!state || state.over) return;
      if (event.key === "Escape") {
        finish("Withdrawn.");
        return;
      }
      if (event.key.toLowerCase() === "p") {
        togglePause();
        return;
      }
      if (event.key.toLowerCase() === "q") {
        skillshot();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  });

  const clickLane = (event) => {
    const state = game.current;
    const canvas = canvasRef.current;
    if (!state || !canvas || phase !== "live" || state.over || state.paused) return;
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W;
    let best = null;
    for (const minion of state.minions) {
      if (minion.dead) continue;
      const distance = Math.abs(minion.x - x);
      if (distance < 34 && (!best || distance < best.distance)) best = { minion, distance };
    }
    if (!best) {
      state.missed += 1;
      play("click");
      return;
    }
    const { minion } = best;
    const damage = PROPS[prop]?.chip || 16;
    if (minion.side > 0 && minion.hp <= LAST_HIT_HP) {
      minion.dead = true;
      minion.diedAt = performance.now();
      state.gold += minion.bounty || 34;
      state.lastHits += 1;
      state.streak += 1;
      play("coin");
      return;
    }
    if (minion.side < 0 && minion.hp <= LAST_HIT_HP) {
      minion.dead = true;
      minion.diedAt = performance.now();
      denyBounty(state, minion);
      return;
    }
    minion.hp -= damage;
    if (minion.hp <= 0) {
      minion.dead = true;
      minion.diedAt = performance.now();
    }
    state.streak = 0;
    play("click");
  };

  const skillshot = () => {
    const state = game.current;
    if (!state || phase !== "live" || state.over || state.paused) return;
    const now = performance.now();
    if (now - state.skillAt < SKILLSHOT_COOLDOWN) return;
    state.skillAt = now;
    for (const minion of state.minions) {
      if (!minion.dead && minion.side > 0) {
        minion.hp -= 40;
        if (minion.hp <= 0) {
          minion.dead = true;
          minion.diedAt = now;
          state.lastHits += 1;
          state.gold += 20;
        }
      }
    }
    play("level");
  };

  return (
    <div className="px-game lane">
      <div className="ava-head">
        <span className="ava-led" aria-hidden="true" />
        <b>LANE_CLASH.EXE</b>
        <span className="ava-sub">micro skirmish · {rank.tier} {record.mmr}</span>
      </div>

      <div className="ava-stats">
        <span><small>gold</small><b>{hud.gold}</b></span>
        <span><small>last hits</small><b>{hud.lastHits}</b></span>
        <span><small>denies</small><b>{hud.denies}</b></span>
        <span><small>bounty taken</small><b>{hud.denied}</b></span>
        <span><small>streak</small><b>{hud.streak}</b></span>
        <span><small>skill</small><b>{hud.skill ? `${(hud.skill / 1000).toFixed(1)}s` : "ready"}</b></span>
        <span><small>clock</small><b>{(hud.left / 1000).toFixed(0)}s</b></span>
      </div>

      <div className="px-screen">
        <canvas
          ref={canvasRef}
          className="ava-canvas"
          width={W}
          height={H}
          onPointerDown={clickLane}
          role="img"
          aria-label="Lane Clash: click a creep at low health to last hit it. Q fires a skillshot."
        />
        {(phase !== "live" || paused) && (
          <div className="ava-overlay" role="dialog" aria-modal="true" aria-label={paused ? "Lane paused" : phase === "over" ? "Lane result" : "Lane ready"}>
            <p className="px-kicker">LANE_CLASH.EXE</p>
            <h3>{paused ? "Paused" : phase === "over" ? note || "Lane closed." : "Hold the lane."}</h3>
            {paused ? (
              <p className="ava-result">The lane is frozen. Press P or Resume to keep the wave moving.</p>
            ) : phase === "over" && (
              <>
              <p className="ava-result">
                {hud.lastHits} last hits · {hud.denies} denies · {hud.gold} gold · {rank.tier} {record.mmr}
              </p>
              <HighScorePrompt game="clash" score={hud.lastHits} />
              </>
            )}
            <button type="button" className="px-btn primary" onClick={paused ? togglePause : start}>
              {paused ? "Resume" : phase === "over" ? "Queue again" : "Enter the lane"}
            </button>
            {paused && <button type="button" className="px-btn" onClick={() => finish("Withdrawn.")}>End lane</button>}
          </div>
        )}
      </div>

      <div className="ava-modes" role="group" aria-label="Attack">
        {Object.entries(PROPS).map(([id, value]) => (
          <button
            key={id}
            type="button"
            className={`px-chip ${prop === id ? "on" : ""}`}
            aria-pressed={prop === id}
            onClick={() => setProp(id)}
          >
            {value.name}
          </button>
        ))}
        <button type="button" className="px-chip" onClick={skillshot} disabled={phase !== "live" || hud.skill > 0}>
          Q · skillshot
        </button>
        <button type="button" className="px-chip" onClick={() => finish("Withdrawn.")} disabled={phase !== "live"}>
          End lane
        </button>
      </div>

      <p className="px-help">
        Click a creep that is nearly dead to last hit it, or one of your own to deny it. Q clears the wave on a
        cooldown. The lane is won by timing, not by clicking fast — the bar under each creep is the threshold.
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {phase === "live" ? `${hud.lastHits} last hits, ${hud.gold} gold` : phase === "over" ? note : "Ready."}
      </p>
    </div>
  );
}

function paint(ctx, state, prop, now) {
  ctx.fillStyle = "#080a0f";
  ctx.fillRect(0, 0, W, H);

  // Two bases, one river: the lane reads as a lane before a single creep moves.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#0c1220");
  sky.addColorStop(0.55, "#111a2a");
  sky.addColorStop(1, "#070a12");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(120,190,255,0.06)";
  ctx.fillRect(0, LANE_Y - 70, W, 140);
  ctx.strokeStyle = "rgba(140,200,255,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, LANE_Y);
  ctx.lineTo(W, LANE_Y);
  ctx.stroke();

  for (const minion of state.minions) {
    const pct = Math.max(0, minion.hp / minion.max);
    const alive = !minion.dead;
    const colour = minion.side > 0 ? "#ff6b6b" : "#5fd4ff";
    ctx.globalAlpha = alive ? 1 : Math.max(0, 1 - (now - minion.diedAt) / 500);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(minion.x, LANE_Y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(8,10,16,0.85)";
    ctx.beginPath();
    ctx.arc(minion.x, LANE_Y, 13, 0, Math.PI * 2);
    ctx.fill();
    // The threshold bar: green above the last-hit line, amber below it.
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(minion.x - 26, LANE_Y + 30, 52, 7);
    ctx.fillStyle = pct <= LAST_HIT_HP / 100 ? "#f5c542" : "#7cf0c0";
    ctx.fillRect(minion.x - 26, LANE_Y + 30, 52 * pct, 7);
    ctx.globalAlpha = 1;
  }

  // The player's hand: a reticle at the pointer's last lane position.
  ctx.strokeStyle = prop === "arc" ? "rgba(245,197,66,0.9)" : "rgba(235,245,255,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 14, H - 44);
  ctx.lineTo(W / 2 + 14, H - 44);
  ctx.stroke();

  const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}
