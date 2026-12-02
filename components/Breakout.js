"use client";
import { useEffect, useRef, useState } from "react";
import { createEngine } from "./Chiptune";
import { isTopWindow } from "./desktopFocus";

/* ---------------------------------------------------------------------------
   BRICK_BREAKER.EXE

   A 480x360 playfield in flat pixels: eight columns of bricks, a paddle, three
   lives and a ball that gets faster every level. The canvas is fixed logical
   pixels, so a brick is never half a pixel wide on any screen.
   --------------------------------------------------------------------------- */

const W = 480;
const H = 360;
const COLS = 8;
const ROWS = 5;
const GAP = 3;
const EDGE = 10;
const TOP = 42;
const BRICK_W = (W - EDGE * 2 - GAP * (COLS - 1)) / COLS;
const BRICK_H = 15;
const PADDLE_W = 74;
const PADDLE_H = 9;
const PADDLE_Y = H - 26;
const BALL_R = 4;
const ROW_TONES = ["#ff7a1a", "#ffd76a", "#39d353", "#7fd1ff", "#d9cff7"];
const BEST_KEY = "shycodelix.breakout.best";

function buildBricks() {
  const out = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      out.push({
        x: EDGE + col * (BRICK_W + GAP),
        y: TOP + row * (BRICK_H + GAP),
        tone: ROW_TONES[row % ROW_TONES.length],
        alive: true,
        hits: row === 0 ? 2 : 1,
      });
    }
  }
  return out;
}

function fresh() {
  return {
    paddle: W / 2,
    ball: { x: W / 2, y: PADDLE_Y - BALL_R - 2, vx: 0, vy: 0 },
    bricks: buildBricks(),
    lives: 3,
    score: 0,
    level: 1,
    stuck: true,
    speed: 210,
  };
}

function paint(ctx, state) {
  ctx.fillStyle = "#0b0b10";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(127, 209, 255, 0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < W; x += 24) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
  }
  for (let y = 0; y < H; y += 24) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  ctx.stroke();

  state.bricks.forEach((brick) => {
    if (!brick.alive) return;
    ctx.fillStyle = brick.hits > 1 ? "#f4f2ec" : brick.tone;
    ctx.fillRect(brick.x, brick.y, BRICK_W, BRICK_H);
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.fillRect(brick.x, brick.y, BRICK_W, 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(brick.x, brick.y + BRICK_H - 2, BRICK_W, 2);
  });

  ctx.fillStyle = "#39d353";
  ctx.fillRect(state.paddle - PADDLE_W / 2, PADDLE_Y, PADDLE_W, PADDLE_H);
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.fillRect(state.paddle - PADDLE_W / 2, PADDLE_Y, PADDLE_W, 2);

  ctx.fillStyle = "#fff2b5";
  ctx.fillRect(state.ball.x - BALL_R, state.ball.y - BALL_R, BALL_R * 2, BALL_R * 2);
  ctx.fillStyle = "#ffd76a";
  ctx.fillRect(state.ball.x - 1, state.ball.y - 1, 2, 2);
}

export default function Breakout({ sound, beep, say, celebrate }) {
  const canvasRef = useRef(null);
  const game = useRef(fresh());
  const audio = useRef(null);
  const keys = useRef({ left: false, right: false });
  // Pause is a ref, not a status: the loop keeps its frame but skips the step, so
  // resuming does not rebuild the ball or the level. The state beside it is only
  // for the button's label.
  const paused = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [status, setStatus] = useState("ready");
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1 });
  const [best, setBest] = useState(0);

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY)) || 0);
    } catch {}
  }, []);

  const play = (name) => {
    if (!sound) return;
    if (!audio.current) audio.current = createEngine(0.35);
    audio.current?.sfx(name);
  };

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  const start = () => {
    game.current = fresh();
    setHud({ score: 0, lives: 3, level: 1 });
    setStatus("running");
    beep(660);
    play("level");
  };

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

    const state = game.current;
    state.stuck = true;
    state.ball.x = state.paddle;
    state.ball.y = PADDLE_Y - BALL_R - 2;
    state.ball.vx = 0;
    state.ball.vy = 0;

    let raf = 0;
    let last = 0;

    const finish = () => {
      setStatus("over");
      play("over");
      const final = Math.floor(state.score);
      setBest((current) => {
        const next = Math.max(current, final);
        if (next !== current) {
          try { localStorage.setItem(BEST_KEY, String(next)); } catch {}
        }
        return next;
      });
      say(`Brick breaker: ${final} points, ${state.level} ${state.level === 1 ? "level" : "levels"}.`);
      setAnnounce(`Game over. ${final} points.`);
    };

    const step = (dt) => {
      if (keys.current.left) state.paddle -= 320 * dt;
      if (keys.current.right) state.paddle += 320 * dt;
      state.paddle = Math.max(PADDLE_W / 2, Math.min(W - PADDLE_W / 2, state.paddle));

      if (state.stuck) {
        state.ball.x = state.paddle;
        state.ball.y = PADDLE_Y - BALL_R - 2;
        return;
      }

      state.ball.x += state.ball.vx * dt;
      state.ball.y += state.ball.vy * dt;

      if (state.ball.x - BALL_R < 0) {
        state.ball.x = BALL_R;
        state.ball.vx = Math.abs(state.ball.vx);
        play("bounce");
      }
      if (state.ball.x + BALL_R > W) {
        state.ball.x = W - BALL_R;
        state.ball.vx = -Math.abs(state.ball.vx);
        play("bounce");
      }
      if (state.ball.y - BALL_R < 0) {
        state.ball.y = BALL_R;
        state.ball.vy = Math.abs(state.ball.vy);
        play("bounce");
      }

      if (
        state.ball.vy > 0 &&
        state.ball.y + BALL_R >= PADDLE_Y &&
        state.ball.y - BALL_R <= PADDLE_Y + PADDLE_H &&
        state.ball.x > state.paddle - PADDLE_W / 2 - BALL_R &&
        state.ball.x < state.paddle + PADDLE_W / 2 + BALL_R
      ) {
        const offset = (state.ball.x - state.paddle) / (PADDLE_W / 2);
        const angle = offset * 1.05;
        const speed = Math.min(430, Math.hypot(state.ball.vx, state.ball.vy) * 1.015);
        state.ball.vx = Math.sin(angle) * speed;
        state.ball.vy = -Math.abs(Math.cos(angle) * speed);
        state.ball.y = PADDLE_Y - BALL_R - 1;
        play("bounce");
      }

      for (const brick of state.bricks) {
        if (!brick.alive) continue;
        const nearX = Math.max(brick.x, Math.min(state.ball.x, brick.x + BRICK_W));
        const nearY = Math.max(brick.y, Math.min(state.ball.y, brick.y + BRICK_H));
        if ((state.ball.x - nearX) ** 2 + (state.ball.y - nearY) ** 2 > BALL_R ** 2) continue;
        brick.hits -= 1;
        if (brick.hits <= 0) brick.alive = false;
        state.score += 12;
        setHud({ score: Math.floor(state.score), lives: state.lives, level: state.level });
        const fromTop = state.ball.y < brick.y + BRICK_H / 2;
        state.ball.vy = fromTop ? -Math.abs(state.ball.vy) : Math.abs(state.ball.vy);
        play(brick.alive ? "bounce" : "brick");
        break;
      }

      if (state.ball.y - BALL_R > H) {
        state.lives -= 1;
        setHud({ score: Math.floor(state.score), lives: state.lives, level: state.level });
        if (state.lives <= 0) {
          finish();
          return;
        }
        state.stuck = true;
        state.ball.x = state.paddle;
        state.ball.y = PADDLE_Y - BALL_R - 2;
        state.ball.vx = 0;
        state.ball.vy = 0;
        play("hit");
        setAnnounce(`Life lost. ${state.lives} left.`);
      }

      if (state.bricks.every((brick) => !brick.alive)) {
        state.level += 1;
        state.bricks = buildBricks();
        state.speed = Math.min(420, state.speed + 26);
        state.stuck = true;
        state.score += 100;
        setHud({ score: Math.floor(state.score), lives: state.lives, level: state.level });
        play("level");
        if (celebrate) celebrate(`LEVEL CLEARED · LEVEL ${state.level}`);
        say(`Level ${state.level}. The wall rebuilt itself.`);
        setAnnounce(`Level ${state.level}.`);
      }
    };

    const launch = () => {
      if (!state.stuck) return;
      const speed = state.speed;
      state.ball.vx = speed * 0.42;
      state.ball.vy = -speed;
      state.stuck = false;
      play("bounce");
    };

    // The window on top is re-read at most every 400 ms: a covered game is a
    // paused game. And the schedule is kept while hidden, so the loop never
    // dies on a tab switch.
    let top = true;
    let topAt = 0;
    const frame = (now) => {
      raf = 0;
      if (document.hidden) { raf = requestAnimationFrame(frame); return; }
      if (now - topAt > 400) { top = isTopWindow(canvas); topAt = now; }
      if (!top || paused.current) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      step(dt);
      paint(ctx, state);
      if (state.lives > 0) raf = requestAnimationFrame(frame);
    };

    const onKey = (event) => {
      if (!isTopWindow(canvas)) return;
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") keys.current.left = true;
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") keys.current.right = true;
      if (event.key === " " || event.key === "ArrowUp") {
        event.preventDefault();
        launch();
      }
    };
    const offKey = (event) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") keys.current.left = false;
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") keys.current.right = false;
    };
    const onPointer = (event) => {
      const box = canvas.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * W;
      state.paddle = Math.max(PADDLE_W / 2, Math.min(W - PADDLE_W / 2, x));
      launch();
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", offKey);
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerdown", onPointer);
    paint(ctx, state);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", offKey);
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, [status, sound]);

  const nudge = (dir) => {
    const state = game.current;
    state.paddle = Math.max(PADDLE_W / 2, Math.min(W - PADDLE_W / 2, state.paddle + dir * 34));
    if (state.stuck) return;
  };

  return (
    <div className="px-game">
      <div className="px-hud">
        <span><small>Score</small><b>{hud.score}</b></span>
        <span><small>Lives</small><b>{hud.lives}</b></span>
        <span><small>Level</small><b>{hud.level}</b></span>
        <span><small>Best</small><b>{best}</b></span>
      </div>

      <div className="px-modes">
        <button
          type="button"
          className="px-btn"
          aria-pressed={isPaused}
          disabled={status !== "running"}
          onClick={() => {
            const next = !paused.current;
            paused.current = next;
            setIsPaused(next);
            setAnnounce(next ? "Paused." : "Playing.");
          }}
        >
          {isPaused ? "Resume" : "Pause"}
        </button>
      </div>

      <div className="px-screen">
        <canvas
          ref={canvasRef}
          className="px-canvas brk-canvas"
          width={W}
          height={H}
          role="img"
          aria-label="Brick breaker. Move with the arrow keys, the mouse or the buttons below, and press space to launch."
        />
        {status !== "running" && (
          <div className="px-overlay">
            <p className="px-kicker">{status === "over" ? `Game over · ${hud.score} points` : "BRICK_BREAKER.EXE"}</p>
            <h3>{status === "over" ? "The wall won." : "One paddle. Three lives."}</h3>
            <button type="button" className="px-btn primary" onClick={start}>
              {status === "over" ? "Play again" : "Start game"}
            </button>
          </div>
        )}
      </div>

      <div className="px-pad wide">
        <button type="button" aria-label="Paddle left" onClick={() => nudge(-1)}>◀</button>
        <button type="button" aria-label="Paddle right" onClick={() => nudge(1)}>▶</button>
      </div>

      <p className="px-help">Arrow keys, mouse or the paddle buttons · space launches the ball · bricks on the top row take two hits.</p>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </div>
  );
}
