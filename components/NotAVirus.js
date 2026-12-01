"use client";
import { useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   NOT_A_VIRUS.EXE

   A joke at its own expense: it offers to download more RAM, then apologises in
   the same breath. Every popup is a div inside this window, so nothing escapes
   and nothing can cover the rest of the desktop.
   --------------------------------------------------------------------------- */

const OFFERS = [
  ["Download more RAM", "Task failed successfully. You now have 32 GB of vibes."],
  ["Claim free V-Bucks", "100% legit. Your account is already in the bin."],
  ["Speed up my PC", "Defragmented one folder. It was already empty."],
  ["Fix my aim", "Installed a crosshair. It is the old crosshair."],
  ["Update Windows", "3% complete. It will not finish. It never has."],
  ["Optimise the stream", "Dropped one frame. The frame was the stream."],
];

const rand = (min, max) => min + Math.random() * (max - min);

export default function NotAVirus({ say, beep }) {
  const [popups, setPopups] = useState([]);
  const [shake, setShake] = useState(false);
  const id = useRef(0);

  const spawn = (pair) => {
    const [title, body] = pair || OFFERS[Math.floor(Math.random() * OFFERS.length)];
    id.current += 1;
    setPopups((list) => [
      ...list.slice(-7),
      {
        id: id.current,
        title,
        body,
        x: rand(4, 52),
        y: rand(8, 62),
        turn: rand(-4, 4),
      },
    ]);
    setShake(true);
    beep(180);
    window.setTimeout(() => setShake(false), 320);
    say("That is not a virus. That is a feature.");
  };

  return (
    <div className={`px-game virus ${shake ? "shaking" : ""}`}>
      <div className="virus-head">
        <span className="virus-led" aria-hidden="true" />
        <b>not_a_virus.exe</b>
        <span>{popups.length} popups</span>
      </div>

      <p className="virus-copy">
        This program does nothing. It does nothing very confidently, in the style of
        every download button from 2004. Everything it opens stays inside this window.
      </p>

      <div className="virus-buttons">
        {OFFERS.slice(0, 3).map((offer) => (
          <button key={offer[0]} type="button" className="px-btn" onClick={() => spawn(offer)}>
            {offer[0]}
          </button>
        ))}
        <button type="button" className="px-btn primary" onClick={() => spawn()}>
          Something dangerous
        </button>
        <button
          type="button"
          className="px-btn"
          onClick={() => {
            setPopups([]);
            beep(520);
            say("All popups closed. The RAM you downloaded is gone too.");
          }}
        >
          Close all popups
        </button>
      </div>

      <div className="virus-stage" aria-live="polite">
        {!popups.length && <p className="virus-empty">No popups yet. Click something irresponsible.</p>}
        {popups.map((popup) => (
          <div
            key={popup.id}
            className="virus-pop"
            style={{ left: `${popup.x}%`, top: `${popup.y}%`, transform: `rotate(${popup.turn}deg)` }}
          >
            <div className="virus-pop-bar">
              <span>{popup.title}</span>
              <button
                type="button"
                aria-label={`Close ${popup.title}`}
                onClick={() => setPopups((list) => list.filter((item) => item.id !== popup.id))}
              >
                ×
              </button>
            </div>
            <p>{popup.body}</p>
            <button type="button" className="px-btn" onClick={() => spawn()}>OK</button>
          </div>
        ))}
      </div>
    </div>
  );
}
