"use client";
import { useEffect, useRef, useState } from "react";
import { createEngine, midi } from "./Chiptune";

/* ---------------------------------------------------------------------------
   WINAMP_8BIT.EXE

   A pixel player with no files behind it. Each "track" is a 16-step pattern, and
   the equaliser is drawn from the same clock, so the bars move because the notes
   do rather than on a decorative loop.
   --------------------------------------------------------------------------- */

const TRACKS = [
  {
    title: "boss_fight_8bit",
    bpm: 138,
    lead: [76, 0, 79, 0, 83, 79, 76, 0, 74, 0, 76, 79, 83, 0, 79, 0],
    bass: [40, 40, 0, 40, 43, 43, 0, 43, 45, 45, 0, 45, 47, 47, 0, 47],
    hat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
  },
  {
    title: "select_screen_loop",
    bpm: 108,
    lead: [72, 74, 76, 79, 76, 74, 72, 0, 69, 72, 74, 76, 74, 72, 69, 0],
    bass: [36, 0, 36, 0, 41, 0, 41, 0, 43, 0, 43, 0, 45, 0, 45, 0],
    hat: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
  },
  {
    title: "never_gonna_8bit",
    bpm: 118,
    lead: [69, 0, 69, 72, 76, 0, 74, 72, 69, 0, 72, 0, 71, 0, 0, 0],
    bass: [33, 0, 33, 0, 36, 0, 36, 0, 29, 0, 29, 0, 31, 0, 31, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
  },
  {
    title: "lag_anthem_8bit",
    bpm: 96,
    lead: [64, 0, 67, 0, 71, 0, 74, 0, 71, 0, 67, 0, 64, 0, 62, 0],
    bass: [33, 0, 33, 0, 36, 0, 36, 0, 38, 0, 38, 0, 40, 0, 40, 0],
    hat: [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1],
  },
];

export default function Winamp8({ sound, beep }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const audio = useRef(null);
  const stepRef = useRef(0);
  const eqRef = useRef(null);

  const track = TRACKS[index];

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  useEffect(() => {
    if (!sound) setMuted(true);
  }, [sound]);

  useEffect(() => {
    if (!playing) return undefined;
    const engine = audio.current || createEngine(0.32);
    audio.current = engine;
    if (!engine) return undefined;
    engine.setVolume(muted || !sound ? 0 : 0.32);

    const stepMs = 60000 / track.bpm / 4;
    let step = stepRef.current % 16;
    const tick = () => {
      const lead = track.lead[step];
      if (lead) engine.tone({ freq: midi(lead), dur: (stepMs / 1000) * 1.7, gain: 0.03 });
      const bass = track.bass[step];
      if (bass) engine.tone({ freq: midi(bass - 12), type: "triangle", dur: (stepMs / 1000) * 2.4, gain: 0.05 });
      if (track.hat[step]) engine.noise({ dur: 0.03, gain: 0.018, cutoff: 5200 });
      step = (step + 1) % 16;
      stepRef.current = step;
    };

    tick();
    const id = setInterval(tick, stepMs);
    return () => clearInterval(id);
  }, [playing, track, muted, sound]);

  // The equaliser reads the same step clock: a bar is tall when its column in
  // the pattern is playing, and falls away between notes.
  useEffect(() => {
    const canvas = eqRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 300 * dpr;
    canvas.height = 84 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const bars = 24;
    const levels = Array.from({ length: bars }, (_, i) => 0.2 + ((i * 7) % 5) * 0.1);
    let raf = 0;
    let last = 0;

    const frame = (now) => {
      raf = 0;
      if (document.hidden) return;
      const dt = last ? Math.min((now - last) / 16.67, 3) : 1;
      last = now;
      const step = stepRef.current;
      for (let i = 0; i < bars; i += 1) {
        const column = i % 16;
        const playingNow = playing && !muted && sound;
        const target = playingNow
          ? 0.24 + Math.abs(Math.sin((step + column) * 0.9 + i)) * 0.7
          : 0.12;
        levels[i] += (target - levels[i]) * Math.min(1, 0.14 * dt);
      }
      ctx.clearRect(0, 0, 300, 84);
      ctx.fillStyle = "#0b0b10";
      ctx.fillRect(0, 0, 300, 84);
      const barW = 300 / bars;
      for (let i = 0; i < bars; i += 1) {
        const height = Math.max(3, Math.round(levels[i] * 78 / 3) * 3);
        ctx.fillStyle = i % 4 === 0 ? "#ff7a1a" : i % 3 === 0 ? "#ffd76a" : "#39d353";
        ctx.fillRect(Math.round(i * barW) + 1, 82 - height, Math.round(barW) - 2, height);
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, muted, sound]);

  const toggle = () => {
    const next = !playing;
    setPlaying(next);
    if (next) beep(880);
  };

  const shift = (dir) => {
    setIndex((current) => (current + dir + TRACKS.length) % TRACKS.length);
    stepRef.current = 0;
    beep(560);
  };

  return (
    <div className="px-game wamp">
      <div className="wamp-head">
        <span className="wamp-time">{playing ? "▶" : "❚❚"}</span>
        <b>{track.title}</b>
        <span className="wamp-bpm">{track.bpm} BPM</span>
      </div>

      <canvas ref={eqRef} className="px-canvas wamp-eq" width={300} height={84} aria-hidden="true" />

      <div className="wamp-bar">
        <button type="button" className="px-btn" onClick={() => shift(-1)} aria-label="Previous track">⏮</button>
        <button type="button" className="px-btn primary" onClick={toggle} aria-pressed={playing}>
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className="px-btn" onClick={() => shift(1)} aria-label="Next track">⏭</button>
        <button
          type="button"
          className="px-btn"
          aria-pressed={muted}
          onClick={() => setMuted((m) => !m)}
          aria-label="Mute this player"
        >
          {muted ? "Unmute" : "Mute"}
        </button>
      </div>

      <ol className="wamp-list">
        {TRACKS.map((item, i) => (
          <li key={item.title}>
            <button
              type="button"
              aria-current={i === index ? "true" : undefined}
              onClick={() => {
                setIndex(i);
                stepRef.current = 0;
                beep(620);
              }}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              {item.title}
            </button>
          </li>
        ))}
      </ol>

      <p className="px-help">Every note is synthesised in the browser. Nothing is played from a file, and nothing is downloaded.</p>
    </div>
  );
}
