/* The library: one app on the desk, and the only door into the world.

   Steam-shaped, not Steam: a grid of games, a panel for the selected one, and
   Play. Pure data and pure functions, so the gate can prove the two rules that
   matter — the world is reachable only from here, and a tile always starts a
   real game rather than a preview.

   The covers are the site's own DPR 2 stills from /public/stills. There is no
   bitmap of a card art that does not exist, and nothing is upscaled or
   downscaled to fit a tile: the cover is a 16:9 crop of an image the room
   already produced at native resolution.
*/

/* `app` is the desk app id the Play button opens. `world` marks the one tile
   that is the penthouse; the library opens it, so no other surface does. */
export const LIBRARY = [
  {
    id: "openworld",
    title: "AVANTE OPEN WORLD",
    line: "The penthouse. Room 07, from the doorway.",
    cover: "/stills/world-spawn-dpr2.png",
    app: "openworld",
    world: true,
    tags: ["open world", "room", "penthouse", "3d"],
    note: "The Streamer Room, first person: a desk, a shelf, two consoles and a station sign. The only way in is this tile.",
  },
  {
    id: "wangan",
    title: "WANGAN",
    line: "A night highway, and a card that keeps the time.",
    cover: "/stills/world-hud-landscape-dpr2.png",
    app: "wangan",
    tags: ["racing", "highway", "night"],
    note: "The desk's own night racer: run the highway, hold the line, beat your own clock.",
  },
  {
    id: "aim",
    title: "AIM TRAINER",
    line: "Thirty seconds, one crosshair, a real score.",
    cover: "/stills/world-hud-portrait-dpr2.png",
    app: "aim",
    tags: ["aim", "trainer"],
    note: "Thirty seconds on the clock. Every hit counts; the score is the score.",
  },
  {
    id: "mines",
    title: "MINESWEEPER",
    line: "The 2001 board, still mined.",
    cover: "/stills/world-hud-320-dpr2.png",
    app: "mines",
    tags: ["puzzle", "board"],
    note: "A board, a counter and a timer. Flag what you are sure of.",
  },
  {
    id: "room07",
    title: "ROOM 07 · PC",
    line: "Three games on the room's monitor.",
    cover: "/stills/world-hud-landscape-dpr2.png",
    app: "openworld",
    tags: ["arcade", "racer", "stacker", "shooter"],
    note: "NIGHT RUN, BLOCK STACK and LAST LIGHT, played on the monitor in the room. Opens the room; the PC is on the desk.",
  },
];

export const GENRES = ["all", "open world", "racing", "arcade", "puzzle", "aim"];

/* A search matches the title, the line, the note and the tags, case-insensitively.
   Empty is everything, which is what an empty field should mean. */
export function searchLibrary(query, rows = LIBRARY) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((row) =>
    [row.title, row.line, row.note, ...(row.tags || [])].join(" ").toLowerCase().includes(q),
  );
}

/* The selected row, or the first: the panel always has something in it. */
export function selectedOf(rows, id) {
  if (!rows.length) return null;
  return rows.find((row) => row.id === id) || rows[0];
}

/* Which app a Play opens. The world is not opened by id from anywhere else: the
   library resolves it, so the id never has to be repeated in a button. */
export function playTarget(row) {
  if (!row) return null;
  if (row.world) return { kind: "world", id: row.id };
  return row.app ? { kind: "app", id: row.app } : null;
}

/* A tile is only in the list if it can be played: every row names an app. */
export function playable(rows = LIBRARY) {
  return rows.every((row) => Boolean(row.app) && row.title.length > 2 && row.line.length > 8);
}

export function bestOf(store, id) {
  const n = Number(store?.[id]);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}
