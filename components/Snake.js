"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine } from "./Chiptune";
import { isTopWindow } from "./desktopFocus";

/* ---------------------------------------------------------------------------
   SNAKE_032.EXE

   The Nokia snake, drawn as pixels and played for a high score. Three speeds,
   three snacks, one wall. The board is 20x20 and the canvas is fixed to 400
   logical pixels, so a cell is exactly 20 and nothing is ever half-lit.
   --------------------------------------------------------------------------- */

const COLS = 20;
const ROWS = 20;
const SIZE = 400;
const CELL = SIZE / COLS;

const MODES = {
  easy: { label: "Easy", step: 200 },
  normal: { label: "Normal", step: 140 },
  hard: { label: "Hard", step: 92 },
};

const FOODS = [
  { kind: "can", grow: 1, score: 5, note: 880 },
  { kind: "burger", grow: 2, score: 15, note: 660 },
  { kind: "star", grow: 3, score: 30, note: 1180 },
];

const bestKey = (mode) => `shycodelix.snake.best.${mode}`;

const KEYS = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 },
};

function spawnFood(state) {
  for (let guard = 0; guard < 500; guard += 1) {
    const x = Math.floor(Math.random() * COLS);
    const y = Math.floor(Math.random() * ROWS);
    if (state.snake.some((part) => part.x === x && part.y === y)) continue;
    state.food = { x, y, kind: Math.floor(Math.random() * FOODS.length) };
    return;
  }
  state.food = { x: 0, y: 0, kind: 0 };
}

function fresh(mode, wrap) {
  const state = {
    mode,
    wrap: !!wrap,
    snake: [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }],
    dir: { x: 1, y: 0 },
    queue: [],
    food: { x: 14, y: 10, kind: 0 },
    step: 0,
    score: 0,
    grow: 0,
    running: true,
    eaten: 0,
  };
  spawnFood(state);
  return state;
}

function treat(ctx, food) {
  const x = food.x * CELL;
  const y = food.y * CELL;
  if (food.kind === 0) {
    // Coke Zero can: dark body, white band, one cyan tab.
    ctx.fillStyle = "#1b1b22";
    ctx.fillRect(x + 5, y + 3, 10, 15);
    ctx.fillStyle = "#f4f2ec";
    ctx.fillRect(x + 5, y + 8, 10, 4);
    ctx.fillStyle = "#b9b4a2";
    ctx.fillRect(x + 5, y + 3, 10, 2);
    ctx.fillStyle = "#7fd1ff";
    ctx.fillRect(x + 9, y + 4, 3, 1);
    return;
  }
  if (food.kind === 1) {
    // Pixel burger: bun, patty, cheese, bun.
    ctx.fillStyle = "#d2a24c";
    ctx.fillRect(x + 4, y + 4, 12, 4);
    ctx.fillStyle = "#39d353";
    ctx.fillRect(x + 5, y + 8, 10, 2);
    ctx.fillStyle = "#7a3f1e";
    ctx.fillRect(x + 4, y + 10, 12, 4);
    ctx.fillStyle = "#d2a24c";
    ctx.fillRect(x + 4, y + 14, 12, 3);
    return;
  }
  // Star: five pixel arms, drawn as rects on a grid.
  ctx.fillStyle = "#ffd76a";
  ctx.fillRect(x + 8, y + 3, 4, 5);
  ctx.fillRect(x + 5, y + 8, 10, 4);
  ctx.fillRect(x + 7, y + 12, 6, 3);
  ctx.fillRect(x + 4, y + 8, 2, 6);
  ctx.fillRect(x + 14, y + 8, 2, 6);
  ctx.fillStyle = "#a4781f";
  ctx.fillRect(x + 8, y + 12, 4, 2);
}

function paint(ctx, state) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = "#0b0f0c";
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.strokeStyle = "rgba(57, 211, 83, 0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < COLS; i += 1) {
    ctx.moveTo(i * CELL + 0.5, 0);
    ctx.lineTo(i * CELL + 0.5, SIZE);
    ctx.moveTo(0, i * CELL + 0.5);
    ctx.lineTo(SIZE, i * CELL + 0.5);
  }
  ctx.stroke();

  treat(ctx, state.food);

  state.snake.forEach((part, index) => {
    const x = part.x * CELL;
    const y = part.y * CELL;
    const head = index === 0;
    ctx.fillStyle = head ? "#8bf7a6" : index < 4 ? "#39d353" : "#2aa845";
    ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
    ctx.fillStyle = head ? "#c8ffd6" : "rgba(255, 255, 255, 0.18)";
    ctx.fillRect(x + 2, y + 2, CELL - 6, 3);
    if (head) {
      const eye = state.dir.x !== 0 ? "x" : "y";
      ctx.fillStyle = "#0b0f0c";
      if (eye === "x") {
        const lx = state.dir.x > 0 ? x + CELL - 8 : x + 3;
        ctx.fillRect(lx, y + 5, 3, 3);
        ctx.fillRect(lx, y + CELL - 9, 3, 3);
      } else {
        const ly = state.dir.y > 0 ? y + CELL - 8 : y + 3;
        ctx.fillRect(x + 5, ly, 3, 3);
        ctx.fillRect(x + CELL - 9, ly, 3, 3);
      }
    }
  });

  ctx.strokeStyle = "rgba(57, 211, 83, 0.28)";
  ctx.strokeRect(0.5, 0.5, SIZE - 1, SIZE - 1);
}

export default function Snake({ sound, beep, say, celebrate }) {
  const canvasRef = useRef(null);
  const game = useRef(fresh("normal"));
  const audio = useRef(null);
  const swipe = useRef(null);
  const [mode, setMode] = useState("normal");
  // Wrap mode: the board has no walls, and the snake comes out the other side.
  const [wrap, setWrap] = useState(false);
  const [status, setStatus] = useState("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  // A canvas is invisible to a screen reader, so the game says what happened in
  // words as well as pixels: milestones, pause and the final score.
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(bestKey(mode))) || 0);
    } catch {}
  }, [mode]);

  const play = useCallback((name) => {
    if (!sound) return;
    if (!audio.current) audio.current = createEngine(0.35);
    audio.current?.sfx(name);
  }, [sound]);

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  const finish = useCallback(() => {
    game.current.running = false;
    setStatus("over");
    play("over");
    const final = game.current.score;
    try {
      const stored = Number(localStorage.getItem(bestKey(game.current.mode))) || 0;
      if (final > stored) {
        localStorage.setItem(bestKey(game.current.mode), String(final));
        if (celebrate) celebrate("LEVEL CLEARED · NEW BEST");
      }
      setBest(Math.max(stored, final));
    } catch {}
    say(`Snake: ${final} points. The wall was right there.`);
    setAnnounce(`Game over. ${final} points, best ${Math.max(final, best)}.`);
  }, [play, say, celebrate, best]);

  const start = useCallback((nextMode = mode, nextWrap = wrap) => {
    game.current = fresh(nextMode, nextWrap);
    setScore(0);
    setStatus("running");
    play("level");
  }, [mode, wrap, play]);

  const turn = useCallback((dir) => {
    const state = game.current;
    if (!state.running) return;
    const last = state.queue.length ? state.queue[state.queue.length - 1] : state.dir;
    if (last.x === -dir.x && last.y === -dir.y) return;
    if (last.x === dir.x && last.y === dir.y) return;
    if (state.queue.length < 3) state.queue.push(dir);
  }, []);

  // One loop: fixed steps from a clock, so the snake never cuts a corner.
  useEffect(() => {
    if (status !== "running") return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    let last = 0;
    // The window on top is re-read at most every 400 ms: a covered game is a
    // paused game, and the check is too heavy to pay every frame.
    let top = true;
    let topAt = 0;

    const frame = (now) => {
      raf = 0;
      // Keep the loop alive while hidden; the stepping below is what pauses.
      if (document.hidden) { raf = requestAnimationFrame(frame); return; }
      if (now - topAt > 400) { top = isTopWindow(canvas); topAt = now; }
      if (!top) { raf = requestAnimationFrame(frame); return; }
      const state = game.current;
      const dt = last ? Math.min(now - last, 90) : 0;
      last = now;
      state.step += dt;
      const interval = MODES[state.mode].step;
      while (state.step >= interval && state.running) {
        state.step -= interval;
        if (state.queue.length) {
          const next = state.queue.shift();
          if (!(next.x === -state.dir.x && next.y === -state.dir.y)) state.dir = next;
        }
        const head = { x: state.snake[0].x + state.dir.x, y: state.snake[0].y + state.dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS) {
          // Wrap mode is the wall-less half of the game: the board becomes a
          // torus, and the score keeps the mode's honest step rate.
          if (state.wrap) {
            head.x = (head.x + COLS) % COLS;
            head.y = (head.y + ROWS) % ROWS;
          } else {
            finish();
            break;
          }
        }
        const eating = head.x === state.food.x && head.y === state.food.y;
        const body = state.snake.slice();
        if (eating) {
          const food = FOODS[state.food.kind];
          state.score += food.score;
          state.grow += food.grow - 1;
          setScore(state.score);
          if (state.score % 15 === 0) setAnnounce(`${state.score} points.`);
          if (sound) {
            if (!audio.current) audio.current = createEngine(0.35);
            audio.current?.tone({ freq: food.note, to: food.note * 1.5, dur: 0.09, gain: 0.05 });
          }
        } else if (state.grow > 0) {
          state.grow -= 1;
        } else {
          body.pop();
        }
        if (body.some((part) => part.x === head.x && part.y === head.y)) {
          finish();
          break;
        }
        state.snake = [head, ...body];
        if (eating) spawnFood(state);
      }
      paint(ctx, state);
      if (state.running) raf = requestAnimationFrame(frame);
    };

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(ctx, game.current);
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [status, finish, sound]);

  useEffect(() => {
    const down = (event) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
      if (!isTopWindow(canvasRef.current)) return;
      const dir = KEYS[event.key] || KEYS[event.key.toLowerCase()];
      if (dir) {
        event.preventDefault();
        turn(dir);
        return;
      }
      if (event.key === " " || event.key === "p") {
        if (status === "running") {
          event.preventDefault();
          setStatus("paused");
        } else if (status === "paused" || status === "ready") {
          event.preventDefault();
          start(mode);
        }
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [mode, start, status, turn]);

  function pointerDown(event) {
    swipe.current = { x: event.clientX, y: event.clientY };
  }

  function pointerUp(event) {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    turn(Math.abs(dx) > Math.abs(dy) ? { x: dx > 0 ? 1 : -1, y: 0 } : { x: 0, y: dy > 0 ? 1 : -1 });
  }

  return (
    <div className="px-game">
      <div className="px-hud">
        <span><small>Score</small><b>{score}</b></span>
        <span><small>Best</small><b>{best}</b></span>
        <span><small>Speed</small><b>{MODES[mode].label}</b></span>
      </div>

      <div className="px-modes" role="group" aria-label="Snake speed">
        {Object.entries(MODES).map(([key, value]) => (
          <button
            key={key}
            type="button"
            className={`px-chip ${mode === key ? "on" : ""}`}
            aria-pressed={mode === key}
            onClick={() => {
              setMode(key);
              game.current = fresh(key, wrap);
              setScore(0);
              setStatus("ready");
              beep(520);
            }}
          >
            {value.label}
          </button>
        ))}
        <button
          type="button"
          className={`px-chip ${wrap ? "on" : ""}`}
          aria-pressed={wrap}
          onClick={() => {
            const next = !wrap;
            setWrap(next);
            game.current.wrap = next;
            game.current = fresh(mode, next);
            setScore(0);
            setStatus("ready");
            beep(480);
          }}
        >
          Wrap walls
        </button>
        <button
          type="button"
          className="px-btn"
          aria-pressed={status === "paused"}
          onClick={() => {
            setStatus((current) => {
              const next = current === "running" ? "paused" : current === "paused" ? "running" : current;
              setAnnounce(next === "paused" ? "Paused." : next === "running" ? "Playing." : "");
              return next;
            });
          }}
          disabled={status === "ready" || status === "over"}
        >
          {status === "paused" ? "Resume" : "Pause"}
        </button>
      </div>

      <div className="px-screen">
        <canvas
          ref={canvasRef}
          className="px-canvas snake-canvas"
          width={SIZE}
          height={SIZE}
          onPointerDown={pointerDown}
          onPointerUp={pointerUp}
          onPointerCancel={() => (swipe.current = null)}
          role="img"
          aria-label="Snake board. Arrow keys or WASD turn the snake, space pauses."
        />
        {status !== "running" && (
          <div className="px-overlay">
            <p className="px-kicker">
              {status === "over" ? `Game over · ${score} points` : status === "paused" ? "Paused" : "SNAKE_032.EXE"}
            </p>
            <h3>{status === "over" ? "Skill issue." : status === "paused" ? "Take your time." : "Eat, grow, repeat."}</h3>
            <button
              type="button"
              className="px-btn primary"
              onClick={() => {
                if (status === "paused") {
                  setStatus("running");
                  setAnnounce("Playing.");
                  return;
                }
                start(mode);
              }}
            >
              {status === "over" ? "Run it again" : status === "paused" ? "Resume" : "Start game"}
            </button>
          </div>
        )}
      </div>

      <div className="px-pad" aria-label="Snake controls">
        <button type="button" onClick={() => turn({ x: 0, y: -1 })} aria-label="Up">▲</button>
        <button type="button" onClick={() => turn({ x: -1, y: 0 })} aria-label="Left">◀</button>
        <button type="button" onClick={() => turn({ x: 0, y: 1 })} aria-label="Down">▼</button>
        <button type="button" onClick={() => turn({ x: 1, y: 0 })} aria-label="Right">▶</button>
      </div>

      <p className="px-help">
        Arrows or WASD · swipe on the board on a phone · space pauses · Wrap walls takes the walls off. Snacks: can +1, burger +2, star +3.
      </p>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </div>
  );
}
