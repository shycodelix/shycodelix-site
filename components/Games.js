"use client";
import Sprite from "./Sprite";
import { preloadHandlers } from "./windowPreload";
import { icons } from "../app/sprites";

/* ---------------------------------------------------------------------------
   GAMES/ — the arcade shelf, now one folder

   The joke content keeps a folder of its own so `TOOLS/` has a counterpart:
   three folders on the desktop, and a visitor can see at a glance which one is
   for working in. Nothing here is opened from outside the folder, so a tool
   window and a game window never share a menu.
   --------------------------------------------------------------------------- */

const LIST = [
  ["arena", "AVANTE_ARENA.EXE", "Aim duel on Avante Engine: raycasts, recoil, ranked MMR.", "star"],
  ["clash", "LANE_CLASH.EXE", "Hold the lane: last hits, denies and a skillshot on a cooldown.", "block"],
  ["studio", "AVANTE_STUDIO.EXE", "Inspect the scene, edit a transform live, export a cartridge.", "gear"],
  ["wmmtd", "WMMTD_XYZ.EXE", "Four expressway routes, six gears, and a rival up the road.", "wave"],
  ["snake", "SNAKE_032.EXE", "20×20, three speeds, three snacks, a best per speed.", "snake"],
  ["nightrun", "NIGHT_RUN.EXE", "Three lanes, one corridor, and the speed only climbs.", "brick"],
  ["breakout", "BRICK_BREAKER.EXE", "One paddle, three lives, levels that rebuild.", "brick"],
  ["tetris", "TETRIS_8BIT.EXE", "Ten by twenty, seven blocks, wall kicks, a saved best.", "block"],
  ["mines", "MINESWEEPER_XP.EXE", "Easy, medium, hard, and a first dig that is always safe.", "mine"],
  ["grass", "TOUCH_GRASS.EXE", "Touch grass or one more queue; the window narrows as you go.", "grass"],
];

export default function Games({ open }) {
  return (
    <div className="px-game tools">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>GAMES</b>
        <span>one shelf</span>
      </div>

      <p className="tools-copy">
        Ten games, one folder, and every score kept in this browser. The tools
        are next door, so a game window is never a tool window. Three of them
        run on Avante Engine — the aim duel, the lane, and the studio that
        inspects both.
      </p>

      <ul className="tools-list">
        {LIST.map(([id, name, note, icon]) => (
          <li key={id}>
            {/* The folder is one chunk; each game is another, and a hand on a
                row asks for that game before the click does. */}
            <button type="button" className="tools-item" onClick={() => open(id)} {...preloadHandlers(id)}>
              <span className="tools-icon" aria-hidden="true"><Sprite art={icons[icon]} size={22} /></span>
              <b>{name}</b>
              <em>{note}</em>
            </button>
          </li>
        ))}
      </ul>

      <p className="tools-note">
        One keyboard, one game: each of these answers arrows only while its
        window is the one on top (`components/desktopFocus.js`).
      </p>
    </div>
  );
}
