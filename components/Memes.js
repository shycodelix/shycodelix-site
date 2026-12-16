"use client";
import Sprite from "./Sprite";
import { spriteFor } from "../app/sprites";

/* ---------------------------------------------------------------------------
   MEMES/ — the joke folder

   The parody keeps one folder, the same way the tools do: a fake error, a boss
   key, a screensaver, the two records and the pixel Winamp. Keeping them here
   is what lets `TOOLS/` be clean by folder rather than by promise.
   --------------------------------------------------------------------------- */

const LIST = [
  ["skullmug", "SKULLMUG_TV.EXE", "Seven seconds of deadpan, in low-poly.", "skull"],
  ["notavirus", "NOT_A_VIRUS.EXE", "Harmless popups, all inside its own window.", "virus"],
  ["lookbusy", "LOOK_BUSY.XLS", "F9 covers the desk with a forecast nobody asked for.", "sheet"],
  ["saver", "SCREEN_SAVER.SYS", "Four savers on one canvas; any key wakes it.", "saver"],
  ["achievements", "ACHIEVEMENTS.EXE", "The log of the secrets, kept in this browser only.", "trophy"],
  ["scores", "HIGH_SCORES.EXE", "One wall for the games' records.", "trophy"],
  ["winamp", "WINAMP_8BIT.EXE", "Four synthesised tracks and an equaliser on the same clock.", "wave"],
];

export default function Memes({ open }) {
  return (
    <div className="px-game tools">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>MEMES</b>
        <span>the joke, kept here</span>
      </div>

      <p className="tools-copy">
        Six toys, one folder. Everything in here is a joke at its own expense,
        and everything in here knows it: nothing in this folder claims to be
        useful, and nothing in `TOOLS/` claims to be a joke.
      </p>

      <ul className="tools-list">
        {LIST.map(([id, name, note, icon]) => (
          <li key={id}>
            <button type="button" className="tools-item" onClick={() => open(id)}>
              <span className="tools-icon" aria-hidden="true"><Sprite art={spriteFor(icon)} size={22} /></span>
              <b>{name}</b>
              <em>{note}</em>
            </button>
          </li>
        ))}
      </ul>

      <p className="tools-note">
        The Konami code still works anywhere on the shell, and ShyBot still sits
        in the corner. Some jokes are not windows.
      </p>
    </div>
  );
}
