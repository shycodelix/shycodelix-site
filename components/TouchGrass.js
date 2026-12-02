"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { isTopWindow } from "./desktopFocus";

/* ---------------------------------------------------------------------------
   TOUCH_GRASS.EXE

   One prompt at a time: touch grass, or one more queue. G answers the first,
   Q answers the second, and the arrows do the same on a keyboard that has them.

   The window to answer narrows as the streak grows and the ping on the readout
   gets worse — the server is somehow further away the longer you play. Answering
   the wrong side, or too slowly, ends the streak, because it always does.

   The bar is written straight into its element rather than into state: a timer
   that re-renders sixty times a second is a timer that stutters.
   --------------------------------------------------------------------------- */

const BEST_KEY = "shycodelix.grass.v1";

const GRASS = ["TOUCH GRASS", "GO OUTSIDE", "LOG OFF", "SLEEP, ACTUALLY", "DRINK WATER", "OPEN A WINDOW"];
const QUEUE = ["ONE MORE QUEUE", "RUN IT BACK", "LAST ONE, PROMISE", "JUST ONE MORE", "RE-QUEUE", "ONE MORE GAME"];

const OVER = [
  "The queue won. It always does.",
  "Skill issue. The grass was right there.",
  "You queued again. The ping noticed.",
  "That was the moment. You missed it.",
  "Touch grass: still undefeated.",
];

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export default function TouchGrass({ beep, say, celebrate }) {
  const [best, setBest] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState("idle");
  const [prompt, setPrompt] = useState({ text: "THE QUEUE IS WAITING", side: "" });
  const [line, setLine] = useState("");

  const root = useRef(null);
  const bar = useRef(null);
  const phaseRef = useRef("idle");
  const sideRef = useRef("");
  const scoreRef = useRef(0);
  const deadline = useRef(0);
  const windowMs = useRef(1600);
  const raf = useRef(0);
  const turn = useRef(0);

  useEffect(() => {
    setBest(readBest());
  }, []);

  // A pending round and a pending frame both outlive a closed window.
  useEffect(() => () => {
    cancelAnimationFrame(raf.current);
    clearTimeout(turn.current);
  }, []);

  const finish = useCallback((text) => {
    phaseRef.current = "over";
    setPhase("over");
    setLine(text);
    cancelAnimationFrame(raf.current);
    if (bar.current) bar.current.style.transform = "scaleX(0)";

    const streak = scoreRef.current;
    const previous = readBest();
    if (streak > previous) {
      try {
        localStorage.setItem(BEST_KEY, String(streak));
      } catch {}
      setBest(streak);
      if (previous > 0) {
        beep?.(980);
        celebrate?.("NEW STREAK");
      }
    }
    beep?.(160);
    say?.(`Streak over. ${text}`);
  }, [beep, celebrate, say]);

  // The window is wall-clock, so a call or a locked screen would end a streak
  // the player never saw: the deadline moves by however long the tab was gone.
  useEffect(() => {
    let away = 0;
    const onVisibility = () => {
      if (phaseRef.current !== "live") return;
      if (document.hidden) {
        away = performance.now();
        return;
      }
      if (!away) return;
      deadline.current += performance.now() - away;
      away = 0;
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const next = useCallback(() => {
    if (phaseRef.current !== "live") return;
    const grass = Math.random() < 0.5;
    const list = grass ? GRASS : QUEUE;
    sideRef.current = grass ? "grass" : "queue";
    setPrompt({ text: list[Math.floor(Math.random() * list.length)], side: sideRef.current });

    // 1.6s at the start, never under half a second: the streak buys speed and
    // the readout says it is the ping.
    const streak = scoreRef.current;
    windowMs.current = Math.max(520, 1600 - streak * 90);
    deadline.current = performance.now() + windowMs.current;

    cancelAnimationFrame(raf.current);
    const tick = () => {
      if (phaseRef.current !== "live") return;
      const left = deadline.current - performance.now();
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, left / windowMs.current)})`;
      if (left <= 0) {
        finish("Too slow. The queue won.");
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [finish]);

  const start = useCallback(() => {
    scoreRef.current = 0;
    setScore(0);
    setLine("");
    phaseRef.current = "live";
    setPhase("live");
    beep?.(520);
    next();
  }, [beep, next]);

  const answer = useCallback((side) => {
    if (phaseRef.current !== "live") return;
    if (side !== sideRef.current) {
      finish(OVER[Math.floor(Math.random() * OVER.length)]);
      return;
    }
    scoreRef.current += 1;
    setScore(scoreRef.current);
    beep?.(600 + Math.min(scoreRef.current, 12) * 30);
    cancelAnimationFrame(raf.current);
    clearTimeout(turn.current);
    turn.current = window.setTimeout(() => next(), 220);
  }, [beep, finish, next]);

  // Only the top window takes the keys: two games open both listen for arrows.
  useEffect(() => {
    const onKey = (event) => {
      if (!isTopWindow(root.current)) return;
      const k = event.key.toLowerCase();
      if (k === "g" || event.key === "ArrowLeft") {
        event.preventDefault();
        answer("grass");
        return;
      }
      if (k === "q" || event.key === "ArrowRight") {
        event.preventDefault();
        answer("queue");
        return;
      }
      if (event.key === "Enter" && phaseRef.current !== "live") {
        event.preventDefault();
        start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, start]);

  const ping = score ? 6 + score * 9 : 0;

  return (
    <div className="px-game grass" ref={root}>
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>TOUCH_GRASS.EXE</b>
        <span>{phase === "live" ? `${score} in a row` : `best ${best}`}</span>
      </div>

      <p className="grass-copy">
        One prompt at a time. <b>G</b> is touch grass, <b>Q</b> is one more queue,
        and the window gets smaller the longer you go.
      </p>

      <div className="grass-stage" data-phase={phase}>
        <p className="grass-prompt" data-side={prompt.side}>{prompt.text}</p>
        <div className="grass-bar" aria-hidden="true"><i ref={bar} /></div>
        <p className="grass-readout">
          <span>PING {ping} MS</span>
          <span>STREAK {score}</span>
        </p>
      </div>

      {phase === "live" ? (
        <div className="grass-keys">
          <button type="button" className="px-btn" onClick={() => answer("grass")}>Touch grass (G)</button>
          <button type="button" className="px-btn" onClick={() => answer("queue")}>One more queue (Q)</button>
        </div>
      ) : (
        <button type="button" className="px-btn primary" onClick={start}>
          {phase === "over" ? "Run it back (Enter)" : "Queue up (Enter)"}
        </button>
      )}

      <p className="grass-line" role="status" aria-live="polite">
        {line || (phase === "live"
          ? "One prompt at a time."
          : "0 ms clutch or 300 ms ping: the choice is yours.")}
      </p>
      {best > 0 && <p className="px-help">Best streak in this browser: {best}. The rest went outside.</p>}
    </div>
  );
}
