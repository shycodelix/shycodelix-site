"use client";
import { useEffect, useRef, useState } from "react";
import Sprite from "./Sprite";
import { bot } from "../app/sprites";
import { subscribe } from "./achievementStore";

/* ---------------------------------------------------------------------------
   ShyBot.exe — the desktop buddy.

   It says one line at a time, reacts to the window that just opened, and can be
   dismissed for the session. Nothing here is a blocker: it sits above the
   taskbar in a corner the windows rarely reach.
   --------------------------------------------------------------------------- */

const IDLE = [
  "Your aim trainer score is a suggestion, not a promise.",
  "The thumbnails are load-bearing. Leave the bin alone.",
  "You have 14 tabs open. Twelve are the same VOD review.",
  "Reminder: the overlay was fine. The internet was not.",
  "Ship the edit. The third revision is the first one again.",
  "A clip is just a highlight that survived the cut.",
  "Ctrl+Alt+Del is not a strategy, but it works.",
  "Your memory card is corrupted. Emotionally.",
  "41 polygons. One emotion. No refunds.",
];

const REACT = {
  snake: "Snake again. The wall remains undefeated.",
  breakout: "Brick breaker: the paddle is the only thing you control.",
  winamp: "This track is synthesised. So is the lag anthem.",
  mines: "Minesweeper: right click is a lifestyle.",
  term: "cmd.exe is real. Type 'help' and see for yourself.",
  specs: "Those specs run the stream. Barely.",
  notavirus: "That is definitely not a virus. Definitely.",
  skullmug: "SKULLMUG_TV.EXE: seven seconds of deadpan, forever.",
  kit: "The stream kit is on. Try not to clip the dead air.",
  avante: "Avante Esports: production with a rate card.",
  error: "Task failed successfully. That one is on you.",
  welcome: "You clicked the note. Bold.",
  setup: "You changed a sensitivity. Bold, but bold.",
};

// The line the buddy was on is remembered for the session: a reload should
// not hand a visitor the same joke they just read.
const rememberLine = (at) => {
  try {
    sessionStorage.setItem("shycodelix.bot.line", String(at));
  } catch {}
};

export default function ShyBot({ active, god }) {
  const [line, setLine] = useState(IDLE[0]);
  const [dismissed, setDismissed] = useState(false);
  const index = useRef(0);
  const last = useRef(0);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("shycodelix.bot") === "off") setDismissed(true);
      const kept = Number(sessionStorage.getItem("shycodelix.bot.line"));
      if (Number.isInteger(kept) && kept >= 0 && kept < IDLE.length) {
        index.current = kept;
        setLine(IDLE[kept]);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!active) return;
    const now = Date.now();
    if (now - last.current < 1200) return;
    last.current = now;
    const next = REACT[active];
    if (next) setLine(next);
  }, [active]);

  useEffect(() => {
    if (god) setLine("GOD MODE. The pixels obey you now.");
  }, [god]);

  // The workbench offloads a file to a worker; the corner is where that is
  // visible on this desktop, once, without a timer or a second animation loop.
  useEffect(() => {
    const onEngine = (event) => {
      if (event.detail?.busy) setLine("Crunching pixels in the background. Leave the window open.");
    };
    window.addEventListener("shy:engine", onEngine);
    return () => window.removeEventListener("shy:engine", onEngine);
  }, []);

  // A secret is the one thing the buddy has never commented on: the log knows
  // the find, and the corner is where the news lands.
  useEffect(() => {
    let timer = 0;
    const stop = subscribe((def) => {
      setLine(`“${def.title}”. Nobody was watching, and the log noticed.`);
      clearTimeout(timer);
      timer = window.setTimeout(() => setLine(IDLE[0]), 6000);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);

  useEffect(() => {
    if (dismissed) return undefined;
    const id = setInterval(() => {
      index.current = (index.current + 1) % IDLE.length;
      setLine(IDLE[index.current]);
      rememberLine(index.current);
    }, 16000);
    return () => clearInterval(id);
  }, [dismissed]);

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("shycodelix.bot", "off");
    } catch {}
  };

  return (
    <aside className="shybot" aria-label="ShyBot desktop companion">
      <div className="shybot-bubble" role="status">
        <p>{line}</p>
        <div className="shybot-actions">
          <button
            type="button"
            onClick={() => {
              index.current = (index.current + 1) % IDLE.length;
              setLine(IDLE[index.current]);
              rememberLine(index.current);
            }}
          >
            Poke
          </button>
          <button type="button" onClick={dismiss}>Dismiss</button>
        </div>
      </div>
      <div className="shybot-body" aria-hidden="true">
        <Sprite art={bot} size={44} />
      </div>
    </aside>
  );
}
