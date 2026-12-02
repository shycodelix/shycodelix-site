"use client";
import { useCallback, useEffect, useState } from "react";

/* ---------------------------------------------------------------------------
   HIGH_SCORES.EXE

   One place for the four games' records. Each game writes its own key, so this
   window only reads them back — no shared store to migrate, and a score written
   by a game is the same score the wall shows.
   --------------------------------------------------------------------------- */

const SECTIONS = [
  {
    title: "SNAKE_032",
    rows: [
      ["Easy", "shycodelix.snake.best.easy"],
      ["Normal", "shycodelix.snake.best.normal"],
      ["Hard", "shycodelix.snake.best.hard"],
    ],
  },
  {
    title: "BRICK_BREAKER",
    rows: [["Best score", "shycodelix.breakout.best"]],
  },
  {
    title: "MINESWEEPER_XP",
    rows: [
      ["Easy", "shycodelix.mines.best.easy"],
      ["Medium", "shycodelix.mines.best.medium"],
      ["Hard", "shycodelix.mines.best.hard"],
    ],
  },
  {
    title: "TETRIS_8BIT",
    rows: [["Best score", "shycodelix.tetris.best"]],
  },
];

export default function ScoreWall({ say, beep }) {
  const [scores, setScores] = useState({});

  const read = useCallback(() => {
    const next = {};
    SECTIONS.forEach((section) => {
      section.rows.forEach(([, key]) => {
        try {
          next[key] = Number(localStorage.getItem(key)) || 0;
        } catch {
          next[key] = 0;
        }
      });
    });
    setScores(next);
  }, []);

  useEffect(() => {
    read();
  }, [read]);

  const clear = () => {
    SECTIONS.forEach((section) => {
      section.rows.forEach(([, key]) => {
        try { localStorage.removeItem(key); } catch {}
      });
    });
    read();
    beep(240);
    say("Scores cleared. The records are honest again.");
  };

  // One game's record, not the whole wall: a bad run in one game should not
  // cost the records of the other three.
  const clearSection = (section) => {
    section.rows.forEach(([, key]) => {
      try { localStorage.removeItem(key); } catch {}
    });
    read();
    beep(240);
    say(`${section.title} cleared. The record is honest again.`);
  };

  return (
    <div className="px-game scores">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>HIGH_SCORES.EXE</b>
        <span>local, not a leaderboard</span>
      </div>

      <div className="scores-grid">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <p className="px-label">
              {section.title}
              <button type="button" className="scores-clear" onClick={() => clearSection(section)}>Clear</button>
            </p>
            <dl className="scores-rows">
              {section.rows.map(([label, key]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{scores[key] ? scores[key] : "---"}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <div className="scores-actions">
        <button type="button" className="px-btn" onClick={read}>Refresh</button>
        <button type="button" className="px-btn" onClick={clear}>Clear scores</button>
      </div>

      <p className="px-help">
        Every record is kept in this browser only. Clearing them cannot be undone,
        and nobody will believe the score anyway.
      </p>
    </div>
  );
}
