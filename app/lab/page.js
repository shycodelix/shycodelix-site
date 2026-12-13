"use client";

import { useEffect, useState } from "react";
import "./lab.css";

const TILES = [
  { name: "spotlight.js", kind: "route", note: "Fuzzy search over every route, window and file." },
  { name: "files.tile", kind: "view", note: "The tile file browser: folders as grids, files as cards." },
  { name: "motion.js", kind: "setting", note: "Low / Balanced / High / Ultra. Never lowered for you." },
  { name: "finder", kind: "app", note: "The desk's file browser, opened from the dock." },
  { name: "reader", kind: "app", note: "Reader mode, the long form." },
  { name: "os", kind: "route", note: "The room and the desktop." },
];

const LEVELS = ["low", "balanced", "high", "ultra"];

export default function Lab() {
  // High by default, and it stays where the visitor put it: nothing here reads
  // a reduced-motion preference or lowers the level by itself.
  const [level, setLevel] = useState("high");
  useEffect(() => {
    const saved = window.localStorage.getItem("shy.motion.level");
    if (saved && LEVELS.includes(saved)) setLevel(saved);
  }, []);
  const pick = (next) => {
    setLevel(next);
    window.localStorage.setItem("shy.motion.level", next);
  };
  return (
    <main className="lab">
      <header className="lab-head">
        <p className="lab-eyebrow">Lab · 01</p>
        <h1>Three tools from the desk, on a page of their own.</h1>
        <p className="lab-lede">
          Spotlight finds things. The tile browser shows files as cards. The motion switch changes how much of the
          site moves — and it starts at High, not at whatever the browser guesses.
        </p>
      </header>

      <section className="lab-panel" aria-labelledby="lab-spot">
        <h2 id="lab-spot">Spotlight</h2>
        <form className="lab-spot" role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="lab-q">Search routes and files</label>
          <input id="lab-q" name="q" type="search" placeholder="try “motion”, “os”, “reader”" autoComplete="off" />
        </form>
        <p className="lab-note">The desk opens it with Cmd+K or Cmd+Space.</p>
      </section>

      <section className="lab-panel" aria-labelledby="lab-files">
        <h2 id="lab-files">Tile file browser</h2>
        <ul className="lab-tiles">
          {TILES.map((t) => (
            <li key={t.name}>
              <span className="lab-tile-kind">{t.kind}</span>
              <b>{t.name}</b>
              <span>{t.note}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="lab-panel" aria-labelledby="lab-motion">
        <h2 id="lab-motion">Motion level</h2>
        <div className="lab-switch" role="group" aria-labelledby="lab-motion">
          {LEVELS.map((name) => (
            <button key={name} type="button" aria-pressed={name === level} data-level={name} onClick={() => pick(name)}>
              {name[0].toUpperCase() + name.slice(1)}
            </button>
          ))}
        </div>
        <p className="lab-note">Default High. The site never lowers it for you.</p>
      </section>
    </main>
  );
}
