"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine } from "./Chiptune";
import { isTopWindow } from "./desktopFocus";

/* ---------------------------------------------------------------------------
   TETRIS_8BIT.EXE

   Ten columns, twenty rows, seven blocks. Rotation is a matrix transpose, the
   board is a flat array of tone strings, and the only React state is the number
   in the HUD — the falling piece lives in a ref so a frame never re-renders.
   --------------------------------------------------------------------------- */

const COLS = 10;
const ROWS = 20;
const CELL = 22;
const W = COLS * CELL;
const H = ROWS * CELL;
const BEST_KEY = "shycodelix.tetris.best";

const SHAPES = {
  I: { tone: "#7fd1ff", cells: [[1, 1, 1, 1]] },
  O: { tone: "#ffd76a", cells: [[1, 1], [1, 1]] },
  T: { tone: "#d9cff7", cells: [[0, 1, 0], [1, 1, 1]] },
  S: { tone: "#39d353", cells: [[0, 1, 1], [1, 1, 0]] },
  Z: { tone: "#e5484d", cells: [[1, 1, 0], [0, 1, 1]] },
  J: { tone: "#7a9cff", cells: [[1, 0, 0], [1, 1, 1]] },
  L: { tone: "#ff9f43", cells: [[0, 0, 1], [1, 1, 1]] },
};

const KEYS = Object.keys(SHAPES);

function turn(cells) {
  const rows = cells.length;
  const cols = cells[0].length;
  const out = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) out[x][rows - 1 - y] = cells[y][x];
  }
  return out;
}

function fresh() {
  return {
    board: Array.from({ length: ROWS * COLS }, () => 0),
    piece: null,
    hold: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    fall: 0,
    running: false,
    next: KEYS[Math.floor(Math.random() * KEYS.length)],
  };
}

function spawn(state) {
  const key = state.next;
  const shape = SHAPES[key];
  const piece = {
    key,
    tone: shape.tone,
    cells: shape.cells.map((row) => row.slice()),
    x: Math.floor((COLS - shape.cells[0].length) / 2),
    y: 0,
  };
  state.next = KEYS[Math.floor(Math.random() * KEYS.length)];
  // A fresh piece may be held once, until the next one lands.
  state.canHold = true;
  if (blocked(state.board, piece.cells, piece.x, piece.y)) {
    state.piece = piece;
    return false;
  }
  state.piece = piece;
  return true;
}

// Where the piece would land if it were dropped: the ghost is the promise the
// hard drop keeps, drawn so a player never loses a piece to a guess.
function ghostY(state) {
  let y = state.piece.y;
  while (!blocked(state.board, state.piece.cells, state.piece.x, y + 1)) y += 1;
  return y;
}

function blocked(board, cells, px, py) {
  for (let y = 0; y < cells.length; y += 1) {
    for (let x = 0; x < cells[y].length; x += 1) {
      if (!cells[y][x]) continue;
      const bx = px + x;
      const by = py + y;
      if (bx < 0 || bx >= COLS || by >= ROWS) return true;
      if (by >= 0 && board[by * COLS + bx]) return true;
    }
  }
  return false;
}

function lock(state) {
  const piece = state.piece;
  if (!piece) return 0;
  piece.cells.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (!cell) return;
      const by = piece.y + y;
      const bx = piece.x + x;
      if (by >= 0 && by < ROWS) state.board[by * COLS + bx] = piece.tone;
    });
  });
  state.piece = null;

  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y -= 1) {
    const row = state.board.slice(y * COLS, y * COLS + COLS);
    if (row.every(Boolean)) {
      state.board.splice(y * COLS, COLS);
      state.board.unshift(...Array(COLS).fill(0));
      cleared += 1;
      y += 1;
    }
  }
  if (cleared) {
    state.lines += cleared;
    state.score += [0, 100, 300, 500, 800][cleared] || 800;
    state.level = Math.floor(state.lines / 10) + 1;
  }
  return cleared;
}

function paint(ctx, state) {
  ctx.fillStyle = "#0b0b10";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(127, 209, 255, 0.06)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x += 1) {
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, H);
  }
  for (let y = 1; y < ROWS; y += 1) {
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(W, y * CELL + 0.5);
  }
  ctx.stroke();

  const block = (bx, by, tone) => {
    const x = bx * CELL;
    const y = by * CELL;
    ctx.fillStyle = tone;
    ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
    ctx.fillRect(x + 1, y + 1, CELL - 2, 3);
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.fillRect(x + 1, y + CELL - 3, CELL - 2, 2);
  };

  state.board.forEach((tone, i) => {
    if (tone) block(i % COLS, Math.floor(i / COLS), tone);
  });

  if (state.piece) {
    state.piece.cells.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (!cell) return;
        const by = state.piece.y + y;
        if (by < 0) return;
        block(state.piece.x + x, by, state.piece.tone);
      });
    });
    // The ghost: an outline where the piece rests if it were dropped now.
    const gy = ghostY(state);
    if (gy > state.piece.y) {
      ctx.save();
      ctx.strokeStyle = state.piece.tone;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      state.piece.cells.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (!cell) return;
          const by = gy + y;
          if (by < 0 || by === state.piece.y + y) return;
          ctx.strokeRect(state.piece.x * CELL + x * CELL + 2, by * CELL + 2, CELL - 4, CELL - 4);
        });
      });
      ctx.restore();
    }
  }

  ctx.strokeStyle = "rgba(127, 209, 255, 0.3)";
  ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
}

export default function Tetris({ sound, beep, say, celebrate }) {
  const canvasRef = useRef(null);
  const game = useRef(fresh());
  const audio = useRef(null);
  const actions = useRef({});
  // Pause skips the step and keeps the frame, so a resume never rebuilds the
  // board; the state is only the button's label.
  const paused = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [status, setStatus] = useState("ready");
  const [hud, setHud] = useState({ score: 0, lines: 0, level: 1 });
  const [best, setBest] = useState(0);
  const [holdKey, setHoldKey] = useState("");

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY)) || 0);
    } catch {}
  }, []);

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  const play = (name) => {
    if (!sound) return;
    if (!audio.current) audio.current = createEngine(0.32);
    audio.current?.sfx(name);
  };

  const start = useCallback(() => {
    const state = fresh();
    state.running = true;
    spawn(state);
    game.current = state;
    setHud({ score: 0, lines: 0, level: 1 });
    setHoldKey("");
    setStatus("running");
    beep(660);
    play("level");
  }, [beep, sound]);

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
    let raf = 0;
    let last = 0;

    const finish = () => {
      state.running = false;
      setStatus("over");
      play("over");
      const final = Math.floor(state.score);
      setBest((current) => {
        if (final > current) {
          try { localStorage.setItem(BEST_KEY, String(final)); } catch {}
          if (celebrate) celebrate("LEVEL CLEARED · NEW BEST");
          return final;
        }
        return current;
      });
      say(`Tetris: ${final} points, ${state.lines} lines. The blocks won.`);
      setAnnounce(`Game over. ${final} points, ${state.lines} lines.`);
    };

    const step = (dt) => {
      if (!state.piece) {
        if (!spawn(state)) {
          finish();
          return;
        }
      }
      const speed = Math.max(110, 720 - (state.level - 1) * 70);
      state.fall += dt * 1000;
      if (state.fall >= speed) {
        state.fall = 0;
        if (!blocked(state.board, state.piece.cells, state.piece.x, state.piece.y + 1)) {
          state.piece.y += 1;
        } else {
          const cleared = lock(state);
          if (cleared) {
            play("level");
            setAnnounce(`${cleared} ${cleared === 1 ? "line" : "lines"} cleared. ${state.score} points.`);
            if (cleared === 4 && celebrate) celebrate("TETRIS · FOUR LINES");
          } else {
            play("hit");
          }
          setHud({ score: Math.floor(state.score), lines: state.lines, level: state.level });
          if (!spawn(state)) finish();
        }
      }
    };

    const frame = (now) => {
      raf = 0;
      // Keep the loop alive when the tab is hidden or another window covers
      // the board: skipping the schedule here is how a game used to freeze
      // forever after a switch. The step below is what gets paused.
      if (document.hidden) { raf = requestAnimationFrame(frame); return; }
      // A game behind another window is a paused game: the keyboard cannot
      // reach it, so the pieces should not fall where nobody can see them.
      if (now - topAt > 400) { top = isTopWindow(canvas); topAt = now; }
      if (!top || paused.current) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      step(dt);
      paint(ctx, state);
      if (state.running) raf = requestAnimationFrame(frame);
    };

    let top = true;
    let topAt = 0;
    paint(ctx, state);
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [status, sound, celebrate, say]);

  useEffect(() => {
    const move = (dx) => {
      const state = game.current;
      if (!state.running || !state.piece) return;
      if (!blocked(state.board, state.piece.cells, state.piece.x + dx, state.piece.y)) {
        state.piece.x += dx;
        play("click");
      }
    };
    const rotatePiece = () => {
      const state = game.current;
      if (!state.running || !state.piece) return;
      const turned = turn(state.piece.cells);
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!blocked(state.board, turned, state.piece.x + kick, state.piece.y)) {
          state.piece.cells = turned;
          state.piece.x += kick;
          play("click");
          return;
        }
      }
    };
    const down = () => {
      const state = game.current;
      if (!state.running || !state.piece) return;
      if (!blocked(state.board, state.piece.cells, state.piece.x, state.piece.y + 1)) {
        state.piece.y += 1;
      } else {
        lock(state);
        setHud({ score: Math.floor(state.score), lines: state.lines, level: state.level });
        if (!spawn(state)) {
          game.current.running = false;
          setStatus("over");
        }
      }
    };
    const drop = () => {
      const state = game.current;
      if (!state.running || !state.piece) return;
      while (!blocked(state.board, state.piece.cells, state.piece.x, state.piece.y + 1)) {
        state.piece.y += 1;
      }
      const cleared = lock(state);
      if (cleared) play("level");
      setHud({ score: Math.floor(state.score), lines: state.lines, level: state.level });
      if (!spawn(state)) {
        state.running = false;
        setStatus("over");
      }
    };
    // Hold parks the falling piece and brings back the parked one: one swap
    // per piece, the rule every Tetris since the Game Boy kept.
    const holdPiece = () => {
      const state = game.current;
      if (!state.running || !state.piece || !state.canHold) return;
      const current = state.piece.key;
      if (state.hold) {
        const shape = SHAPES[state.hold];
        const piece = {
          key: state.hold,
          tone: shape.tone,
          cells: shape.cells.map((row) => row.slice()),
          x: Math.floor((COLS - shape.cells[0].length) / 2),
          y: 0,
        };
        // If the piece coming back cannot fit, the swap is refused: refusing
        // is kinder than ending the game on a keyboard shortcut.
        if (blocked(state.board, piece.cells, piece.x, piece.y)) return;
        state.hold = current;
        state.piece = piece;
      } else {
        state.hold = current;
        state.piece = null;
      }
      state.canHold = false;
      setHoldKey(state.hold || "");
      play("click");
    };

    const onKey = (event) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
      if (!isTopWindow(canvas)) return;
      const key = event.key;
      if (key === "ArrowLeft" || key.toLowerCase() === "a") { event.preventDefault(); move(-1); return; }
      if (key === "ArrowRight" || key.toLowerCase() === "d") { event.preventDefault(); move(1); return; }
      if (key === "ArrowDown" || key.toLowerCase() === "s") { event.preventDefault(); down(); return; }
      if (key === "ArrowUp" || key.toLowerCase() === "w") { event.preventDefault(); rotatePiece(); return; }
      if (key.toLowerCase() === "c") { event.preventDefault(); holdPiece(); return; }
      if (key === " ") { event.preventDefault(); drop(); }
    };

    actions.current = { move, rotate: rotatePiece, down, drop, hold: holdPiece };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      actions.current = {};
    };
  }, [sound]);

  return (
    <div className="px-game tet">
      <div className="px-hud">
        <span><small>Score</small><b>{hud.score}</b></span>
        <span><small>Lines</small><b>{hud.lines}</b></span>
        <span><small>Level</small><b>{hud.level}</b></span>
        <span><small>Best</small><b>{best}</b></span>
        <span><small>Hold</small><b>{holdKey || "—"}</b></span>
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

      <div className="px-screen tet-screen">
        <canvas
          ref={canvasRef}
          className="px-canvas tet-canvas"
          width={W}
          height={H}
          role="img"
          aria-label="Tetris board. Arrow keys move, up rotates, space drops."
        />
        {status !== "running" && (
          <div className="px-overlay">
            <p className="px-kicker">{status === "over" ? `Game over · ${hud.score} points` : "TETRIS_8BIT.EXE"}</p>
            <h3>{status === "over" ? "The tower fell." : "Seven blocks, one column."}</h3>
            <button type="button" className="px-btn primary" onClick={start}>
              {status === "over" ? "Stack again" : "Start game"}
            </button>
          </div>
        )}
      </div>

      <div className="px-pad tet-pad">
        <button type="button" aria-label="Move left" onPointerDown={() => actions.current.move?.(-1)}>◀</button>
        <button type="button" aria-label="Rotate" onPointerDown={() => actions.current.rotate?.()}>⟳</button>
        <button type="button" aria-label="Move right" onPointerDown={() => actions.current.move?.(1)}>▶</button>
        <button type="button" aria-label="Soft drop" onPointerDown={() => actions.current.down?.()}>▼</button>
        <button type="button" aria-label="Hold piece" onPointerDown={() => actions.current.hold?.()}>⇄</button>
        <button type="button" className="tet-drop" onClick={() => actions.current.drop?.()}>Hard drop</button>
      </div>

      <p className="px-help">Arrows or WASD to move · up rotates · space drops · C holds the piece. Ten lines is a level.</p>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </div>
  );
}
