"use client";
/* The room's PC, switched on.

   The games are lib/room07/arcade.js — pure state machines with no DOM in them.
   This file is the screen: one small canvas drawn from that state, the controls
   under it, and the store that keeps a best score. It is the monitor in the room
   and nothing else: the room's own canvas keeps rendering behind this panel, so
   the scene is still live when the game closes.

   The run lives in a ref and is published to React at most four times a second
   (and at once when its status changes). A render per frame here would put a
   second React tree on top of a live three.js scene, which is exactly the cost
   the room cannot pay while a game is open.

   Everything is reachable by keyboard and by thumb: the pad is 44 px, the action
   row is 44 px, and the keys are the ones the buttons name.
*/

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./Room07.module.css";
import { GAMES, ACCENT, createGame, stepGame, actionGame, settled, gameById } from "../../lib/room07/arcade.js";

const BEST_KEY = "shycodelix.room07.arcade.v1";
const W = 240;
const H = 160;

/* The best score is one small map, and a browser that refuses storage still
   plays: the number is a convenience, not the game. */
function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeBest(next) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(next));
  } catch {
    /* session only */
  }
}

function drawRacer(g, s) {
  g.fillStyle = "#0b0d10";
  g.fillRect(0, 0, W, H);
  const laneW = W / 3;
  for (let lane = 1; lane < 3; lane += 1) {
    g.fillStyle = "rgba(242, 234, 214, .18)";
    g.fillRect(lane * laneW - 1, 20, 2, H - 20);
  }
  g.fillStyle = "rgba(242, 234, 214, .10)";
  g.fillRect(0, 18, W, 2);
  for (const car of s.cars) {
    const y = 20 + (1 - car.z) * (H - 30);
    const x = car.lane * laneW + laneW / 2;
    g.fillStyle = ACCENT;
    g.fillRect(x - 9, y - 12, 18, 24);
    g.fillStyle = "rgba(11, 13, 16, .55)";
    g.fillRect(x - 6, y - 6, 12, 8);
  }
  const px = s.lane * laneW + laneW / 2;
  g.fillStyle = "#f2ead6";
  g.fillRect(px - 10, H - 30, 20, 26);
  g.fillStyle = "#0b0d10";
  g.fillRect(px - 6, H - 24, 12, 7);
}

function drawStack(g, s) {
  g.fillStyle = "#0b0d10";
  g.fillRect(0, 0, W, H);
  const cw = W / 10;
  const ch = H / 16;
  g.strokeStyle = "rgba(242, 234, 214, .07)";
  g.lineWidth = 1;
  for (let c = 1; c < 10; c += 1) {
    g.beginPath(); g.moveTo(c * cw, 0); g.lineTo(c * cw, H); g.stroke();
  }
  for (let r = 0; r < s.grid.length; r += 1) {
    for (let c = 0; c < s.grid[r].length; c += 1) {
      if (!s.grid[r][c]) continue;
      g.fillStyle = "rgba(242, 234, 214, .72)";
      g.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
    }
  }
  if (s.piece) {
    g.fillStyle = ACCENT;
    for (const [x, y] of s.piece.cells) {
      g.fillRect((s.piece.x + x) * cw + 1, (s.piece.y + y) * ch + 1, cw - 2, ch - 2);
    }
  }
}

function drawShooter(g, s) {
  g.fillStyle = "#0b0d10";
  g.fillRect(0, 0, W, H);
  const cw = W / 8;
  const ch = H / 12;
  for (const a of s.aliens) {
    if (!a.alive) continue;
    g.fillStyle = "rgba(242, 234, 214, .78)";
    g.fillRect(a.x * cw + cw * 0.12, 14 + a.y * ch, cw * 0.76, ch * 0.62);
  }
  g.fillStyle = "#f2ead6";
  for (const b of s.bullets) g.fillRect(b.x * cw + cw * 0.44, H - b.y * ch, cw * 0.12, ch * 0.7);
  g.fillStyle = ACCENT;
  for (const b of s.shots) g.fillRect(b.x * cw + cw * 0.44, 14 + b.y * ch, cw * 0.12, ch * 0.7);
  g.fillStyle = "#f2ead6";
  g.fillRect(s.x * cw + cw * 0.2, H - 12, cw * 0.6, 10);
}

const DRAW = { racer: drawRacer, stack: drawStack, shooter: drawShooter };

export default function Arcade({ onExit, initial = null, embedded = false, escapeRef = null, onFocusLost = null }) {
  const [best, setBest] = useState({});
  const [pick, setPick] = useState(null);
  const [view, setView] = useState(null);
  const frame = useRef(null);
  const held = useRef({ left: false, right: false, fire: false });
  const canvas = useRef(null);
  const started = useRef(false);

  useEffect(() => { setBest(readBest()); }, []);

  /* Publish the run to React: the panel's text, not its pixels. */
  const publish = useCallback((next) => {
    frame.current = next;
    setView(next);
  }, []);

  const start = useCallback((id) => {
    const seed = Date.now() % 100000;
    setPick(id);
    publish(createGame(id, seed, best[id] || 0));
  }, [best, publish]);

  const act = useCallback((action) => {
    if (!frame.current) return undefined;
    const next = actionGame(frame.current, action);
    if (next !== frame.current) publish(next);
    return next;
  }, [publish]);

  /* A Library Launch opens straight into the named cartridge, already
     playing — no extra click between the tile and the game. */
  useEffect(() => {
    if (started.current || !initial || !gameById(initial)) return;
    started.current = true;
    const fresh = createGame(initial, Date.now() % 100000, best[initial] || 0);
    setPick(initial);
    publish(actionGame(fresh, "start"));
  }, [initial, best, publish]);

  const leave = useCallback(() => {
    setPick(null);
    frame.current = null;
    setView(null);
  }, []);

  /* A settled run is written once, and only when it beats the best. */
  useEffect(() => {
    const done = settled(view);
    if (!done) return;
    setBest((prev) => {
      if ((prev[done.id] || 0) >= done.best) return prev;
      const next = { ...prev, [done.id]: done.best };
      writeBest(next);
      return next;
    });
  }, [view]);

  /* The screen: one loop, and it stops when the panel does. The room's own
     canvas is untouched by this, which is what keeps the scene running behind
     the game. */
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let since = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const s = frame.current;
      const g = canvas.current?.getContext("2d");
      if (!s || !g) return;
      if (s.status === "playing") frame.current = stepGame(s, dt);
      const at = frame.current;
      DRAW[at.id](g, at);
      since += dt;
      // A status change publishes at once; the score ticks four times a second.
      if (at.status !== s.status || since >= 0.25) {
        since = 0;
        setView(at);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* Held input repeats at a readable rate, so a thumb on a 44 px pad steers the
     same way a held key does. */
  useEffect(() => {
    if (!view || view.status !== "playing") return undefined;
    const moves = view.id === "stack" ? ["left", "right"] : ["left", "right", "fire"];
    const timer = setInterval(() => {
      for (const move of moves) if (held.current[move]) act(move);
    }, 120);
    return () => clearInterval(timer);
  }, [view, act]);

  /* Picking a game or pressing Start removes the button that had focus. */
  useEffect(() => { onFocusLost?.(); }, [onFocusLost, view?.id, view?.status]);

  /* Escape goes back one step: pause the game, leave it, then leave the PC. */
  const back = useCallback(() => {
    const s = frame.current;
    if (s && s.status === "playing") act("pause");
    else if (s) leave();
    else onExit?.();
  }, [act, leave, onExit]);
  useEffect(() => {
    if (!escapeRef) return undefined;
    escapeRef.current = back;
    return () => { escapeRef.current = null; };
  }, [escapeRef, back]);

  useEffect(() => {
    const onKey = (event) => {
      const key = event.key;
      const s = frame.current;
      if (key === "Escape") {
        event.preventDefault();
        back();
        return;
      }
      if (!s) return;
      if (s.status === "ready" && key === "Enter") { event.preventDefault(); act("start"); return; }
      if (s.status === "paused" && key === "Enter") { event.preventDefault(); act("resume"); return; }
      if ((s.status === "won" || s.status === "lost") && (key === "Enter" || key === "r")) { event.preventDefault(); act("restart"); return; }
      if (s.status !== "playing") return;
      if (key === "ArrowLeft" || key === "a") { event.preventDefault(); act("left"); }
      else if (key === "ArrowRight" || key === "d") { event.preventDefault(); act("right"); }
      else if (s.id === "shooter" && (key === "ArrowUp" || key === "w" || key === " ")) { event.preventDefault(); act("fire"); }
      else if (s.id === "stack" && (key === "ArrowUp" || key === "x")) { event.preventDefault(); act("rotate"); }
      else if (s.id === "stack" && key === " ") { event.preventDefault(); act("drop"); }
      else if (key === "p") { event.preventDefault(); act("pause"); }
      else if (key === "r") { event.preventDefault(); act("restart"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act, back]);

  const press = (move) => ({
    onPointerDown: (event) => {
      event.preventDefault();
      held.current = { ...held.current, [move]: true };
      act(move);
    },
    onPointerUp: () => { held.current = { ...held.current, [move]: false }; },
    onPointerLeave: () => { held.current = { ...held.current, [move]: false }; },
    onPointerCancel: () => { held.current = { ...held.current, [move]: false }; },
  });

  const score = view ? Math.round(view.score) : 0;
  const top = view ? Math.max(best[view.id] || 0, view.best || 0) : 0;

  return (
    <div className={styles.pc} data-open="true" role="dialog" aria-label="The room's PC">
      <div className={styles.pcBezel}>
        <div className={styles.pcBar}>
          <span>{view ? `${gameById(view.id)?.machine || "SHY-01"} · ${view.id}` : "SHY-01 · CRT"}</span>
          <span>{view ? `${score} pts · best ${top}` : "no disk"}</span>
        </div>

        {pick ? (
          <canvas ref={canvas} className={styles.pcScreen} width={W} height={H} aria-label={pick} />
        ) : (
          <ul className={styles.pcList} aria-label="Games">
            {GAMES.map((game) => (
              <li key={game.id}>
                <button type="button" className={styles.pcGame} onClick={() => start(game.id)}>
                  <b>{game.title}</b>
                  <small>{game.blurb}</small>
                  <em>{game.machine} · best {best[game.id] || 0}</em>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.pcState}>
        <p className={styles.pcStatus} data-status={view ? view.status : "idle"}>
          {!view ? "insert a cartridge"
            : view.status === "ready" ? "press start"
            : view.status === "playing" ? (view.id === "shooter" ? `wave ${view.wave} · lives ${view.lives}` : view.id === "stack" ? `level ${view.level} · lines ${view.lines}` : `${score} m`)
            : view.status === "paused" ? "paused"
            : view.status === "won" ? "you win"
            : "game over"}
        </p>
        <div className={styles.pcPad}>
          {view ? (
            <>
              <button type="button" className={styles.control} aria-label="Left" {...press("left")}>←</button>
              <button type="button" className={styles.control} aria-label="Right" {...press("right")}>→</button>
              {view.id === "stack" ? (
                <>
                  <button type="button" className={styles.control} onClick={() => act("rotate")}>Rotate <kbd aria-hidden="true">X</kbd></button>
                  <button type="button" className={styles.control} onClick={() => act("drop")}>Drop <kbd aria-hidden="true">␣</kbd></button>
                </>
              ) : null}
              {view.id === "shooter" ? <button type="button" className={styles.control} {...press("fire")}>Fire <kbd aria-hidden="true">↑</kbd></button> : null}
              {view.status === "ready" ? <button type="button" className={styles.control} onClick={() => act("start")}>Start <kbd aria-hidden="true">⏎</kbd></button> : null}
              {view.status === "playing" ? <button type="button" className={styles.control} onClick={() => act("pause")}>Pause <kbd aria-hidden="true">P</kbd></button> : null}
              {view.status === "paused" ? <button type="button" className={styles.control} onClick={() => act("resume")}>Resume <kbd aria-hidden="true">⏎</kbd></button> : null}
              {view.status === "won" || view.status === "lost" ? <button type="button" className={styles.control} onClick={() => act("restart")}>Play again <kbd aria-hidden="true">R</kbd></button> : null}
              <button type="button" className={styles.control} onClick={leave}>Games</button>
            </>
          ) : null}
          <button type="button" className={styles.control} onClick={onExit}>{embedded?"Back to installed games":"Back to the room"}</button>
        </div>
      </div>

      <p className={styles.pcCredit}>
        {/* The desk the monitor is part of, one hop away and out of the games'
            way: the games stay in this panel, the OS is a route. */}
        {!embedded&&<a className={styles.pcDesk} href="/os/desktop">Desktop OS ↗</a>}
        <span>games: original code, MIT · room: MengTo/Skills (MIT) · one accent {ACCENT}</span>
      </p>
    </div>
  );
}
