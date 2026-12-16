/* ---------------------------------------------------------------------------
   The secrets.

   One persistent record of what has been found, in this browser and nothing
   else. Every unlock is written once with its date, and anyone who is listening
   is told — the desktop's toast, the reader's, and the window that lists them all.

   No hooks live here: it is a plain module so the desktop and the reader can both
   import it, and so a secret found in one place shows up in the other.
   --------------------------------------------------------------------------- */

import { readStoredJson, writeStoredJson } from "../lib/storage";

const KEY = "shycodelix.achievements.v1";

const DEFS = [
  { id: "god", title: "8-BIT OVERDRIVE", note: "Found the Konami code and turned the shell rainbow." },
  { id: "readme", title: "Read the manual", note: "Opened README.TXT, the file you were supposed to open first." },
  { id: "rig", title: "Know the machine", note: "Opened PC_SPECS.SYS and looked at the rig." },
  { id: "snake", title: "Still hungry", note: "Opened SNAKE_032.EXE." },
  { id: "bricks", title: "Wall breaker", note: "Opened BRICK_BREAKER.EXE." },
  { id: "tetris", title: "Block party", note: "Opened TETRIS_8BIT.EXE." },
  { id: "mines", title: "Swept", note: "Opened MINESWEEPER_XP.EXE." },
  { id: "winamp", title: "It really whips", note: "Opened WINAMP_8BIT.EXE." },
  { id: "virus", title: "Definitely not", note: "Opened NOT_A_VIRUS.EXE. It was a virus." },
  { id: "palette", title: "Found the map", note: "Used the site command palette." },
  { id: "quiet", title: "Stillness", note: "Quieted the reader's background field." },
  { id: "sound", title: "Heard it", note: "Turned the reader's interface sound on." },
  { id: "boss", title: "Look busy", note: "Opened LOOK_BUSY.XLS with F9, and nobody asked." },
  { id: "saver", title: "Never sleep", note: "Let a screensaver take the whole screen." },
  { id: "grass", title: "Touched it", note: "Played TOUCH_GRASS.EXE. The grass was not touched." },
  { id: "tools", title: "Zero uploads", note: "Used one of the TOOLS/ utilities. Nothing left the tab." },
  { id: "bot", title: "Met the crew", note: "Talked to ShyBot in the walked room." },
];

/** How many there are, without reading storage: the count is fixed. */
export const TOTAL = DEFS.length;

// A window id that is a secret. Everything else in the Start menu is content.
const WINDOW_FOR = {
  specs: "rig",
  readme: "readme",
  snake: "snake",
  breakout: "bricks",
  tetris: "tetris",
  mines: "mines",
  winamp: "winamp",
  notavirus: "virus",
  lookbusy: "boss",
  saver: "saver",
  grass: "grass",
  tools: "tools",
  tooljson: "tools",
  toolimage: "tools",
  tooltext: "tools",
  toolgen: "tools",
};

const isAchievementRecord = (value) => value !== null
  && typeof value === "object"
  && !Array.isArray(value)
  && Object.entries(value).every(([id, at]) => DEFS.some((def) => def.id === id)
    && typeof at === "string" && Number.isFinite(Date.parse(at)));

const listeners = new Set();
let state = null;

function read() {
  if (state) return state;
  state = readStoredJson(KEY, {}, isAchievementRecord);
  return state;
}

/** Every secret, found or not, in the order they are listed. */
export function all() {
  const found = read();
  return DEFS.map((def) => ({ ...def, at: found[def.id] || null }));
}

/** How many have been found. */
export function foundCount() {
  const found = read();
  return DEFS.filter((def) => found[def.id]).length;
}

/** Listen for a newly found secret. Returns an unsubscribe. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Find a secret. Finding one twice is not a second find, and does not tell. */
export function unlock(id) {
  const def = DEFS.find((item) => item.id === id);
  if (!def) return;
  const found = read();
  if (found[id]) return;
  found[id] = new Date().toISOString();
  writeStoredJson(KEY, found, isAchievementRecord);
  listeners.forEach((fn) => fn(def));
}

/** A window that was opened may be a secret; everything else is just content. */
export function unlockWindow(id) {
  const secret = WINDOW_FOR[id];
  if (secret) unlock(secret);
}
