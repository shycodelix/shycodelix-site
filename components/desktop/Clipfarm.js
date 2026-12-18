"use client";
/* CLIPFARM.EXE — the clipping studio, in a desk window. The four real app
   views from the clipfarm repository (MIT) switch between the farm and the
   clips room, dark and light, with the release link one click away. */

import { useState } from "react";
import { PIPELINE_NOTE, PIPELINE_RUNS, pipelinePanel } from "../../lib/desktop/clip-pipeline.js";

const VIEWS = [
  ["farm", "The farm"],
  ["clips", "Clips room"],
];
const THEMES = [
  ["dark", "Dark"],
  ["light", "Light"],
];

function PipelinePanel() {
  const panel = pipelinePanel(PIPELINE_RUNS);
  return (
    <section className="cfarm-pipeline" aria-label="Clip pipeline numbers">
      <div className="cfarm-pipeline-head">
        <h3>{panel.title}</h3>
        <span className="cfarm-note">first cut · render per output minute</span>
      </div>
      <p className="cfarm-pipeline-line">{panel.line}</p>
      <ul className="cfarm-pipeline-rows">
        {panel.rows.map((row) => (
          <li key={row.id}>
            <span className="cfarm-pipeline-id">{row.id} · {row.kind} · {row.status}</span>
            <span>{row.line}</span>
          </li>
        ))}
      </ul>
      <p className="cfarm-note">{PIPELINE_NOTE}</p>
    </section>
  );
}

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
        No cloud, no credits — FFmpeg, ffprobe and yt-dlp ship with it.
      </p>

      <PipelinePanel />

      <footer className="cfarm-foot">
        <div className="cfarm-tabs" role="group" aria-label="clipfarm palette">
          {THEMES.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}>
              {label}
            </button>
          ))}
        </div>
        <a className="shy-btn" data-size="sm" href="https://github.com/shycodelix/clipfarm/releases/latest" target="_blank" rel="noreferrer">
          Download clipfarm
        </a>
        <span className="cfarm-note">MIT · runs on your machine</span>
      </footer>
    </div>
  );
}
