/* The library: one app on the desk, and the launch surface for Shy's own games.
   Steam-shaped: a grid of cover tiles, a panel for the selected one, installed
   count, and one Launch button per tile that opens the real app window at once.

   Versions are the real ones where a source declares them: Avante Open World is
   0.1.0 in src-tauri/Cargo.toml and tauri.conf.json; clipfarm is the v0.2.1
   winget release (packaging/winget/shycodelix.clipfarm/0.2.1). Wangan's card
   schema 2 is a save format, not a release version, so the cabinet is 1.0.0.
   The three Room 07 CRT cartridges carry 1.0.1 because the Arcade window changed
   to open straight into a named cartridge.

   Pure data and pure functions, so the gate proves every row maps to a real app
   and a real file on disk — no dead links, no previews. */

export const LIBRARY = [
  {
    id: "avante-open-world",
    title: "AVANTE OPEN WORLD",
    line: "Explore the Kanda Skyhouse penthouse and its Room 07 studio.",
    cover: "/covers/avante-open-world.svg",
    app: "aow",
    world: true,
    version: "0.1.0",
    tags: ["open world", "penthouse", "Room 07"],
    note: "An interior-first Avante Engine build. The foyer, kitchen, lounge, primary suite, bath and Room 07 studio are playable; the skyline is scenery only.",
  },
  {
    id: "streamer-room",
    title: "STREAMER ROOM",
    line: "Start in the Kanda Skyhouse studio and open the Room 07 archive.",
    cover: "/covers/streamer-room.svg",
    app: "openworld",
    version: "1.0.0",
    tags: ["room", "3d", "streamer"],
    note: "Enters the same penthouse from the studio. Its archive offers the original room, books, cartridges, station sign and CRT games without leaving the penthouse session.",
  },
  {
    id: "clipfarm",
    title: "CLIPFARM",
    line: "Long video in, review-ready shorts out — 60-second wall, no cloud.",
    cover: "/media/clipfarm-farm-dark.png",
    app: "clipfarm",
    version: "0.2.1",
    tags: ["studio", "video", "tools"],
    note: "The Rust clipping studio: VAD and whisper.cpp captions, 9:16 reframe, raw trim bypass and local-only exports. This window shows the shipped app's farm and clips rooms.",
  },
  {
    id: "wangan",
    title: "WANGAN",
    line: "A night highway, six gears, and a rival up the road.",
    cover: "/covers/wangan.svg",
    app: "wangan",
    version: "1.0.0",
    tags: ["racing", "highway", "night"],
    note: "The desk's own night racer: run the highway, hold the line, beat your own clock.",
  },
  {
    id: "aim",
    title: "AIM TRAINER",
    line: "Thirty seconds, one crosshair, a real score.",
    cover: "/covers/aim-trainer.svg",
    app: "aim",
    version: "1.0.0",
    tags: ["aim", "trainer"],
    note: "Thirty seconds on the clock. Every hit counts; the score is the score.",
  },
  {
    id: "mines",
    title: "MINESWEEPER",
    line: "The 2001 board, still mined.",
    cover: "/covers/minesweeper.svg",
    app: "mines",
    version: "1.0.0",
    tags: ["puzzle", "board"],
    note: "A board, a counter and a timer. Flag what you are sure of.",
  },
  {
    id: "arena",
    title: "AVANTE ARENA",
    line: "A tactical aim duel on Avante Engine.",
    cover: "/covers/avante-arena.svg",
    app: "arena",
    version: "1.0.0",
    tags: ["aim", "engine", "duel"],
    note: "Flick grid and strafe duel: the engine owns the spheres and the raycast; you own the clock.",
  },
  {
    id: "clash",
    title: "LANE CLASH",
    line: "Hold the lane: last hits, denies and a skillshot.",
    cover: "/covers/lane-clash.svg",
    app: "clash",
    version: "1.0.0",
    tags: ["lane", "engine", "arcade"],
    note: "Two waves meet in the middle; knowing when the clock runs out is the whole skill.",
  },
  {
    id: "snake",
    title: "SNAKE 032",
    line: "20×20, three speeds, three snacks, one wall.",
    cover: "/covers/snake.svg",
    app: "snake",
    version: "1.0.0",
    tags: ["classic", "arcade"],
    note: "The Nokia snake, drawn as pixels and played for a high score.",
  },
  {
    id: "breakout",
    title: "BRICK BREAKER",
    line: "One paddle, three lives, levels that rebuild.",
    cover: "/covers/brick-breaker.svg",
    app: "breakout",
    version: "1.0.0",
    tags: ["classic", "arcade"],
    note: "A 480×360 playfield in flat pixels: eight columns of bricks, three lives, a faster ball every level.",
  },
  {
    id: "tetris",
    title: "TETRIS 8-BIT",
    line: "Ten by twenty, seven blocks, wall kicks, a saved best.",
    cover: "/covers/tetris.svg",
    app: "tetris",
    version: "1.0.0",
    tags: ["classic", "puzzle"],
    note: "Rotation is a matrix transpose, the board is a flat array, and the best stays in this browser.",
  },
  {
    id: "night-run",
    title: "NIGHT RUN",
    line: "Three lanes, one corridor, and the speed only climbs.",
    cover: "/covers/night-run.svg",
    app: "arcade",
    path: "racer",
    version: "1.0.1",
    tags: ["arcade", "racing"],
    note: "The room's CRT racer, launched straight into its own window: left and right change lanes.",
  },
  {
    id: "block-stack",
    title: "BLOCK STACK",
    line: "Ten columns, falling blocks, and the floor rising to meet them.",
    cover: "/covers/block-stack.svg",
    app: "arcade",
    path: "stack",
    version: "1.0.1",
    tags: ["arcade", "puzzle"],
    note: "The room's CRT stacker, launched straight into its own window: rotate, drop, clear rows.",
  },
  {
    id: "last-light",
    title: "LAST LIGHT",
    line: "A station at the end of the line, and something coming down.",
    cover: "/covers/last-light.svg",
    app: "arcade",
    path: "shooter",
    version: "1.0.1",
    tags: ["arcade", "shooter"],
    note: "The room's CRT shooter, launched straight into its own window: hold the line for three waves.",
  },
  {
    id: "touch-grass",
    title: "TOUCH GRASS",
    line: "Touch grass or one more queue; the window narrows as you go.",
    cover: "/covers/touch-grass.svg",
    app: "grass",
    version: "1.0.0",
    tags: ["arcade", "meme"],
    note: "One prompt at a time: G is touch grass, Q is one more queue, and the ping gets worse the longer you play.",
  },
];

export const GENRES = ["all", ...new Set(LIBRARY.flatMap((row) => row.tags || []))];

/* A search matches the title, the line, the note, the version and the tags. */
export function searchLibrary(query, rows = LIBRARY) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((row) =>
    [row.title, row.line, row.note, row.version, row.app, ...(row.tags || [])].join(" ").toLowerCase().includes(q),
  );
}

/* The selected row, or the first: the panel always has something in it. */
export function selectedOf(rows, id) {
  if (!rows.length) return null;
  return rows.find((row) => row.id === id) || rows[0];
}

/* Which app a Launch opens, and the path (if any) that opens straight into a
   particular game on the room's CRT. */
export function playTarget(row) {
  if (!row || !row.app) return null;
  return { kind: row.world ? "world" : "app", id: row.app, path: row.path || null };
}

/* A tile is only in the list if it can be played: every row names an app, a
   cover, a version and a one-line description. */
export function playable(rows = LIBRARY) {
  return rows.every(
    (row) =>
      Boolean(row.app) &&
      Boolean(row.cover) &&
      Boolean(row.version) &&
      row.title.length > 2 &&
      row.line.length > 8,
  );
}

/* How many games the library has installed: every row is installed here. */
export function installedCount(rows = LIBRARY) {
  return rows.filter((row) => row && Boolean(row.app)).length;
}

/* What a tile's Play/Playing state says, given the desk's open windows. */
export function tileState(row, windows = []) {
  const live = Array.isArray(windows) && windows.some(
    (win) => win && win.appId === row?.app && (!row.path || win.path === row.path),
  );
  return live ? "Playing" : "Play";
}

export function bestOf(store, id) {
  let n;
  try {
    n = Number(store?.[id]);
  } catch {
    return 0;
  }
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}
