"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   MINESWEEPER_XP.EXE

   Three sizes, a timer, and the face from 2001. The board is only mined after
   the first click, so the first dig is always safe — the beginner's luck the
   original gave you is now a promise. A flag mode makes right-click optional on
   a phone.
   --------------------------------------------------------------------------- */

const LEVELS = {
  easy: { label: "Easy", cols: 9, rows: 9, mines: 10 },
  medium: { label: "Medium", cols: 12, rows: 12, mines: 24 },
  hard: { label: "Hard", cols: 16, rows: 16, mines: 46 },
};

const bestKey = (level) => `shycodelix.mines.best.${level}`;

function neighbours(index, level) {
  const x = index % level.cols;
  const y = Math.floor(index / level.cols);
  const out = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < level.cols && ny >= 0 && ny < level.rows) out.push(ny * level.cols + nx);
    }
  }
  return out;
}

function blank(level) {
  return Array.from({ length: level.cols * level.rows }, () => ({
    mine: false,
    open: false,
    flag: false,
    count: 0,
  }));
}

function plant(level, safe) {
  const cells = blank(level);
  const blocked = new Set([safe, ...neighbours(safe, level)]);
  const spots = [];
  let guard = 0;
  while (spots.length < level.mines && guard < 900) {
    guard += 1;
    const spot = Math.floor(Math.random() * cells.length);
    if (blocked.has(spot) || spots.includes(spot)) continue;
    spots.push(spot);
  }
  spots.forEach((spot) => {
    cells[spot].mine = true;
  });
  cells.forEach((cell, i) => {
    cell.count = neighbours(i, level).filter((n) => cells[n].mine).length;
  });
  return cells;
}

function clock(seconds) {
  const s = Math.min(999, Math.max(0, Math.floor(seconds)));
  return String(s).padStart(3, "0");
}

export default function Minesweeper({ celebrate, say, beep }) {
  const [levelKey, setLevelKey] = useState("easy");
  const [cells, setCells] = useState(() => blank(LEVELS.easy));
  const [status, setStatus] = useState("idle");
  const [flagMode, setFlagMode] = useState(false);
  const [time, setTime] = useState(0);
  const [best, setBest] = useState(0);
  const [worried, setWorried] = useState(false);
  const [announce, setAnnounce] = useState("");
  const planted = useRef(false);
  const level = LEVELS[levelKey];

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(bestKey(levelKey))) || 0);
    } catch {
      setBest(0);
    }
  }, [levelKey]);

  useEffect(() => {
    if (status !== "playing") return undefined;
    const id = setInterval(() => {
      // A hidden tab is not a minute of play: a timer that counts it is a timer
      // that punishes a visitor for taking a call.
      if (document.hidden) return;
      setTime((value) => Math.min(999, value + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [status]);

  const reset = useCallback(
    (nextKey = levelKey) => {
      const next = LEVELS[nextKey] || LEVELS.easy;
      planted.current = false;
      setCells(blank(next));
      setStatus("idle");
      setTime(0);
      setWorried(false);
    },
    [levelKey]
  );

  // One place opens cells: a dig, a flood from a zero and a chord all take
  // their result from the same walk, so no two paths disagree about a mine.
  function openMany(board, starts) {
    const next = board.map((cell) => ({ ...cell }));
    const queue = [...starts];
    let hitMine = false;
    while (queue.length) {
      const i = queue.pop();
      const cell = next[i];
      if (cell.open || cell.flag) continue;
      cell.open = true;
      if (cell.mine) {
        hitMine = true;
        continue;
      }
      if (cell.count === 0) {
        neighbours(i, level).forEach((n) => {
          if (!next[n].open) queue.push(n);
        });
      }
    }
    if (hitMine) next.forEach((cell) => { if (cell.mine) cell.open = true; });
    return { next, hitMine };
  }

  function finish(next, hitMine) {
    setCells(next);
    if (hitMine) {
      setStatus("lost");
      beep(180);
      say("Skill issue. The mines were right there.");
      setAnnounce("Mine hit. Board lost.");
      return;
    }

    if (next.every((cell) => cell.open || cell.mine)) {
      setStatus("won");
      if (celebrate) celebrate("LEVEL CLEARED · MINESWEEPER");
      setAnnounce(`Board cleared in ${time} seconds.`);
      try {
        const stored = Number(localStorage.getItem(bestKey(levelKey))) || 0;
        const score = Math.max(1, time);
        if (!stored || score < stored) {
          localStorage.setItem(bestKey(levelKey), String(score));
          setBest(score);
        }
      } catch {}
    }
  }

  function reveal(start) {
    if (status === "won" || status === "lost") return;
    if (cells[start].flag || cells[start].open) return;

    let board = cells;
    if (!planted.current) {
      board = plant(level, start);
      planted.current = true;
      setStatus("playing");
    }

    const { next, hitMine } = openMany(board, [start]);
    finish(next, hitMine);
  }

  // A chord: a satisfied number knows exactly how many mines it has, so when
  // the flags agree it clears the rest of its neighbours in one press. It is the
  // move that separates people who play Minesweeper from people who click it.
  function chord(start) {
    if (status === "won" || status === "lost") return;
    const cell = cells[start];
    if (!cell.open || cell.flag || !cell.count) return;
    const around = neighbours(start, level);
    if (around.filter((n) => cells[n].flag).length !== cell.count) return;
    const { next, hitMine } = openMany(cells, around.filter((n) => !cells[n].flag && !cells[n].open));
    finish(next, hitMine);
  }

  function flag(i) {
    if (status === "won" || status === "lost") return;
    setCells((list) => list.map((cell, x) => (x === i && !cell.open ? { ...cell, flag: !cell.flag } : cell)));
  }

  function dig(i) {
    if (flagMode) {
      flag(i);
      return;
    }
    reveal(i);
  }

  const running = status !== "won" && status !== "lost";
  const flags = cells.filter((cell) => cell.flag).length;
  const remaining = Math.max(0, level.mines - flags);
  const face = status === "lost" ? "😵" : status === "won" ? "😎" : worried ? "😮" : "🙂";

  return (
    <div className="px-game ms-wrap">
      <div className="px-hud">
        <span><small>Mines</small><b>{clock(remaining)}</b></span>
        <span><small>Time</small><b>{clock(time)}</b></span>
        <span><small>Best</small><b>{best ? clock(best) : "---"}</b></span>
      </div>

      <div className="px-modes" role="group" aria-label="Minesweeper difficulty">
        {Object.entries(LEVELS).map(([key, value]) => (
          <button
            key={key}
            type="button"
            className={`px-chip ${levelKey === key ? "on" : ""}`}
            aria-pressed={levelKey === key}
            onClick={() => {
              setLevelKey(key);
              reset(key);
              beep(520);
            }}
          >
            {value.label}
          </button>
        ))}
      </div>

      <div className="ms-bar">
        <span className="ms-led">{clock(remaining)}</span>
        <button
          type="button"
          className="ms-face"
          onClick={() => reset()}
          aria-label="Restart the board"
          title="New board"
        >
          {face}
        </button>
        <span className="ms-led">{clock(time)}</span>
      </div>

      <div
        className="ms-board"
        style={{ gridTemplateColumns: `repeat(${level.cols}, 1.55rem)` }}
        onPointerLeave={() => setWorried(false)}
      >
        {cells.map((cell, i) => (
          <button
            key={i}
            type="button"
            className={`${cell.open ? "open" : ""} ${cell.mine && cell.open ? "mine" : ""} ${cell.flag ? "flag" : ""}`}
            data-count={cell.open && !cell.mine ? cell.count : undefined}
            onClick={(event) => (event.shiftKey ? chord(i) : dig(i))}
            onPointerDown={() => running && setWorried(true)}
            onPointerUp={() => setWorried(false)}
            onContextMenu={(event) => {
              event.preventDefault();
              flag(i);
            }}
            aria-label={`Cell ${i + 1}${cell.open ? " open" : cell.flag ? " flagged" : " hidden"}`}
          >
            {cell.open ? (cell.mine ? "✳" : cell.count || "") : cell.flag ? "⚑" : ""}
          </button>
        ))}
      </div>

      <div className="ms-mode">
        <button
          type="button"
          className={`px-chip ${flagMode ? "on" : ""}`}
          aria-pressed={flagMode}
          onClick={() => setFlagMode((on) => !on)}
        >
          {flagMode ? "Flag mode on" : "Flag mode off"}
        </button>
        <span className="px-help">Right click always flags. Flag mode makes a tap flag instead of dig, for a phone. Shift and click a satisfied number chords it.</span>
      </div>

      <p className="px-help">The first dig is always safe. No leaderboard, only pride.</p>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </div>
  );
}
