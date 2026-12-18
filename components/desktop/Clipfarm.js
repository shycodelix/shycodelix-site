"use client";
/* CLIPFARM.EXE — the clipping studio, in a desk window. The four real app
   views from the clipfarm repository (MIT) switch between the farm and the
   clips room, dark and light, with the current guide and archived download. */

import { useState } from "react";

const VIEWS = [
  ["farm", "The farm"],
  ["clips", "Clips room"],
];
const THEMES = [
  ["dark", "Dark"],
  ["light", "Light"],
];

export default function Clipfarm() {
  const [view, setView] = useState("farm");
  const [theme, setTheme] = useState("dark");
  const src = `/media/clipfarm-${view}-${theme}.png`;
  return (
    <div className="app-shell cfarm" data-app="clipfarm">
      <header className="cfarm-head">
        <div>
          <p className="cfarm-kicker">clipfarm · v0.2.1</p>
          <h2>Long video in. Shorts out.</h2>
        </div>
        <div className="cfarm-tabs" role="group" aria-label="clipfarm view">
          {VIEWS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </div>
      </header>

      <figure className="cfarm-stage">
        <img key={src} src={src} alt={`clipfarm ${view} room, ${theme} palette`} width="1440" height="900" loading="lazy" />
      </figure>

      <p className="cfarm-line">
        A Rust desktop clipping studio: the 60-second wall, burned-in captions, 9:16 export and a raw trim bypass.
        Clipfarm’s source now lives in Avante Engine. The standalone v0.2.1 installers remain available in the archive.
      </p>

      <footer className="cfarm-foot">
        <div className="cfarm-tabs" role="group" aria-label="clipfarm palette">
          {THEMES.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}>
              {label}
            </button>
          ))}
        </div>
        <a className="shy-btn" data-size="sm" href="https://github.com/shycodelix/avante/blob/master/docs/video-editing.md" target="_blank" rel="noreferrer">
          Video editing in Avante
        </a>
        <a className="cfarm-note" href="https://github.com/shycodelix/clipfarm/releases/tag/v0.2.1" target="_blank" rel="noreferrer">
          Archived v0.2.1 installers
        </a>
      </footer>
    </div>
  );
}
