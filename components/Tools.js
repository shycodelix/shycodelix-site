"use client";
import Sprite from "./Sprite";
import { icons } from "../app/sprites";

/* ---------------------------------------------------------------------------
   TOOLS/ — the folder on the desktop

   Four client-side utilities and nothing else: no sign-in, no request, no key,
   and no file that leaves the tab. The folder is the boundary the parody apps
   are kept outside of: a tool window never opens a fake error or a screamer
   over another window, so what is open here is only what was asked for.
   --------------------------------------------------------------------------- */

const LIST = [
  ["tooljson", "JSON.TXT", "Format, minify, validate and diff a block, locally.", "doc"],
  ["toolimage", "IMAGE.TXT", "Resize and convert an image, and name a colour.", "monitor"],
  ["tooltext", "CAPTION.TXT", "Case, counts and a clip stamp.", "doc"],
  ["toolgen", "GENERATE.EXE", "A UUID, a password, a slug and a focus timer.", "gear"],
];

export default function Tools({ open }) {
  return (
    <div className="px-game tools">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>TOOLS</b>
        <span>zero uploads</span>
      </div>

      <p className="tools-copy">
        Four things that are useful on a Tuesday. Every one runs in this tab:
        nothing is sent anywhere, nothing is saved when the window closes, and
        there is no account.
      </p>

      <ul className="tools-list">
        {LIST.map(([id, name, note, icon]) => (
          <li key={id}>
            <button type="button" className="tools-item" onClick={() => open(id)}>
              <span className="tools-icon" aria-hidden="true"><Sprite art={icons[icon]} size={22} /></span>
              <b>{name}</b>
              <em>{note}</em>
            </button>
          </li>
        ))}
      </ul>

      <p className="tools-note">
        The games, the savers and the fake popups are not in this folder. They
        keep their own windows, so a tool window stays a tool window.
      </p>
    </div>
  );
}
