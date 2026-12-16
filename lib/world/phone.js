/* ---------------------------------------------------------------------------
   The in-game phone (Phase 3, feature 3).

   A small state machine: Up or P toggles it open, the arrows move between its
   three tabs — Map, Missions, Music — and Music carries a tiny player the audio
   layer (feature 6) reads. The game keeps running behind it (GTA-style, no
   pause). Everything is a pure reducer over an action, so the state is always
   valid: open is a boolean and the tab is always one of the three.

   Settings is deliberately NOT a phone tab: the brief caps the phone at three
   tabs, and settings live with the world/room settings already. (Documented in
   docs/world.md.)

   Invariants proved in scripts/test-world-phone.mjs:
     1. there are exactly three tabs, and the state is always valid;
     2. Up and P both toggle; closing keeps the tab you were on;
     3. next/prev cycle and wrap, never out of range (property);
     4. an unknown tab id is a no-op;
     5. the music player only ever holds a real track and a boolean playing;
     6. the reducer is deterministic and never mutates its input.
   --------------------------------------------------------------------------- */

export const TABS = [
  { id: "map", label: "Map" },
  { id: "missions", label: "Missions" },
  { id: "music", label: "Music" },
];

export const TRACKS = ["off", "lo-fi", "synth", "news"]; // "off" is silence, always valid

/** A fresh, closed phone on the Map tab, music off. */
export function createPhone() {
  return { open: false, tab: 0, music: { track: "off", playing: false } };
}

const wrapTab = (i) => ((i % TABS.length) + TABS.length) % TABS.length;

/** The current tab descriptor. */
export function activeTab(phone) {
  return TABS[wrapTab(phone.tab)];
}

/**
 * Apply an action. Actions:
 *   {type:"toggle"}            — Up or P: open/close
 *   {type:"open"} {type:"close"}
 *   {type:"next"} {type:"prev"}
 *   {type:"tab", id}           — jump to a named tab
 *   {type:"music", track, playing} — set the player (while on any tab)
 * Pure: returns new state, input untouched.
 */
export function phoneReducer(phone, action = {}) {
  const s = { ...phone, music: { ...phone.music } };
  switch (action.type) {
    case "toggle":
      s.open = !phone.open;
      return s;
    case "open":
      s.open = true;
      return s;
    case "close":
      s.open = false; // keep the tab
      return s;
    case "next":
      s.tab = wrapTab(phone.tab + 1);
      return s;
    case "prev":
      s.tab = wrapTab(phone.tab - 1);
      return s;
    case "tab": {
      const idx = TABS.findIndex((t) => t.id === action.id);
      if (idx >= 0) s.tab = idx; // unknown id: no-op
      return s;
    }
    case "music": {
      if (action.track !== undefined && TRACKS.includes(action.track)) s.music.track = action.track;
      if (action.playing !== undefined) s.music.playing = !!action.playing;
      // silence is never "playing"
      if (s.music.track === "off") s.music.playing = false;
      return s;
    }
    default:
      return s;
  }
}

/** Map a key to an action: Up and P both toggle; arrows navigate when open. */
export function keyToAction(key, phone) {
  if (key === "ArrowUp" || key === "p" || key === "P") return { type: "toggle" };
  if (!phone.open) return null; // other keys do nothing unless the phone is up
  if (key === "ArrowRight") return { type: "next" };
  if (key === "ArrowLeft") return { type: "prev" };
  return null;
}
