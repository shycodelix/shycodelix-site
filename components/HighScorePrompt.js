"use client";
/* R-013 #24: a local high-score name prompt shown on a result plate. */
import { useState } from "react";
import { addScore } from "../lib/avante/highscores";

export default function HighScorePrompt({ game, score }) {
  const [name, setName] = useState("");
  const [rows, setRows] = useState(null);
  const save = (event) => {
    event.preventDefault();
    if (!score) return;
    setRows(addScore(game, { name, score }, window.localStorage));
  };
  return (
    <div className="hs-prompt" data-highscore={game}>
      {rows ? (
        <ol className="hs-board" aria-label="Local high scores">
          {rows.map((row, i) => <li key={`${row.at}-${i}`}><b>{row.name}</b> <span>{row.score}</span></li>)}
        </ol>
      ) : (
        <form onSubmit={save}>
          <label htmlFor={`hs-${game}`}>Name for the local board</label>
          <input id={`hs-${game}`} value={name} maxLength={12} onChange={(e) => setName(e.target.value)} placeholder="PLAYER" />
          <button type="submit" className="px-btn">Save score</button>
        </form>
      )}
    </div>
  );
}
