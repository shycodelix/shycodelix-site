"use client";
import {
  CRTS,
  CRT_NAME,
  SHELLS,
  SHELL_NAME,
  STORED_KEYS,
  SWAYS,
  SWAY_NAME,
  TYPE_NAME,
  TYPE_SIZES,
  WALLPAPERS,
  WALLPAPER_NAME,
} from "../lib/deskSettings";
import LicencesPanel from "./LicencesPanel";

/* ---------------------------------------------------------------------------
   SYSTEM SETTINGS — the one window the desk's choices live in.

   Before this window the controls existed, but they were scattered: the tray
   carried six cyclers, the wallpaper menu carried a seventh, and the Open
   World's own settings lived in the pause menu. Cycling is a fine gesture and a
   poor map — pressing "CRT soft" until it says "off" tells you nothing about
   the choices you passed on the way.

   So every row here is a list of the options, not a button that changes one, and
   the tray keeps its cyclers as shortcuts into the same state. The 8-bit chrome
   is a row in the Appearance group, and it is off by default: Liquid Glass is
   the shell a visitor lands on, and the pixel chrome is opted into rather than
   escaped from.
   --------------------------------------------------------------------------- */

function Row({ label, hint, children }) {
  return (
    <div className="settings-row">
      <div className="settings-label">
        <b>{label}</b>
        {hint && <span>{hint}</span>}
      </div>
      <div className="settings-choices" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

function Choice({ active, onClick, children, note }) {
  return (
    <button
      type="button"
      className="btn settings-choice ui-press ui-lift"
      aria-pressed={active}
      title={note || undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default function SystemSettings({
  shell = "glass",
  setShell,
  wallpaper = "aurora",
  setWallpaper,
  crt = "soft",
  setCrt,
  sway = "full",
  setSway,
  typeSize = "md",
  setTypeSize,
  sound = false,
  setSound,
  resetSession,
  say = () => {},
  beep = () => {},
}) {
  const pick = (setter, value, message) => () => {
    setter?.(value);
    beep(520);
    say(message);
  };

  return (
    <div className="settings stack">
      <section aria-labelledby="settings-appearance">
        <h2 id="settings-appearance">Appearance</h2>
        <p className="note">
          Liquid Glass is the default chrome. 8-bit is a skin over the same windows, chosen here and
          remembered in this browser.
        </p>
        <Row label="Chrome" hint="The desk's window frames, taskbar and menus.">
          {SHELLS.map((id) => (
            <Choice
              key={id}
              active={shell === id}
              onClick={pick(setShell, id, `Chrome: ${SHELL_NAME[id]}.`)}
            >
              {SHELL_NAME[id]}
              {id === "glass" && <em className="settings-tag">default</em>}
            </Choice>
          ))}
        </Row>
        <Row label="Wallpaper" hint="Aurora is the glass shell's own surface.">
          {WALLPAPERS.map((id) => (
            <Choice
              key={id}
              active={wallpaper === id}
              onClick={pick(setWallpaper, id, `Wallpaper: ${WALLPAPER_NAME[id]}.`)}
            >
              {WALLPAPER_NAME[id]}
            </Choice>
          ))}
        </Row>
        <Row label="Wallpaper sway" hint="How far the wallpaper leans with the pointer.">
          {SWAYS.map((id) => (
            <Choice key={id} active={sway === id} onClick={pick(setSway, id, `Sway: ${SWAY_NAME[id].toLowerCase()}.`)}>
              {SWAY_NAME[id]}
            </Choice>
          ))}
        </Row>
      </section>

      <section aria-labelledby="settings-display">
        <h2 id="settings-display">Display</h2>
        <Row label="Text size" hint="One multiplier for every reading size on the desk.">
          {TYPE_SIZES.map((id) => (
            <Choice key={id} active={typeSize === id} onClick={pick(setTypeSize, id, `Text size: ${TYPE_NAME[id].toLowerCase()}.`)}>
              {TYPE_NAME[id]}
            </Choice>
          ))}
        </Row>
        <Row label="Scanlines" hint="The CRT layer. Hard is a joke at the text's expense.">
          {CRTS.map((id) => (
            <Choice key={id} active={crt === id} onClick={pick(setCrt, id, `${CRT_NAME[id]}.`)}>
              {CRT_NAME[id]}
            </Choice>
          ))}
        </Row>
      </section>

      <section aria-labelledby="settings-audio">
        <h2 id="settings-audio">Sound</h2>
        <Row label="Interface sound" hint="Chiptune clicks and blips, made in the browser. Off until asked.">
          <Choice active={!sound} onClick={() => { setSound?.(false); say("Sound off."); }}>
            Off
          </Choice>
          <Choice active={sound} onClick={() => { setSound?.(true); beep(620); say("Sound on. Sorry in advance."); }}>
            On
          </Choice>
        </Row>
      </section>

      <section aria-labelledby="settings-licences" id="settings-licences">
        <h2 id="settings-licences-title">Licences</h2>
        <p className="note">
          Every third-party asset and library on this site, with its licence and its source. The same
          list is in the Open World pause menu: one file, one screen, both houses.
        </p>
        <LicencesPanel compact autoFocus={false} />
      </section>

      <section aria-labelledby="settings-storage">
        <h2 id="settings-storage">Storage &amp; reset</h2>
        <p className="note">
          The desk keeps its layout and these choices in this browser only — {STORED_KEYS.length} keys,
          nothing leaves the machine. A reset clears them and reopens the desk as a first visit.
        </p>
        <div className="row2">
          <button
            type="button"
            className="btn"
            onClick={() => {
              resetSession?.();
              say("Desktop session reset. The desk is new again.");
            }}
          >
            Reset desktop session
          </button>
        </div>
      </section>
    </div>
  );
}
