import { WORLD_SLUG, WORLD_TITLE } from "../penthouse/identity.js";

/* The app registry: one list that the dock, the menus, spotlight, the launchpad
   and the gate all read. An app is not in the dock unless it is here, and it is
   not searchable unless it is here, so the two can never drift apart. */

export const APPS = [
  {
    id: "library",
    title: "Library",
    icon: "play",
    blurb: "Every game on this desk, with one-click Launch and installed count",
    keywords: ["games", "library", "play", "steam", "world", "penthouse", "room", "arcade", "installed"],
    w: 920,
    h: 600,
  },
  {
    id: "sbox",
    title: WORLD_TITLE,
    icon: "cube",
    blurb: "Walk the Kanda Skyhouse penthouse and enter the Room 03 studio",
    keywords: ["sbox", "s&box", "avante open world", "game", "penthouse", "room 03", "room03", "room 07", "room07", "streamer room", "studio", "kanda"],
    w: 900,
    h: 620,
  },
  {
    id: "clipfarm",
    title: "CLIPFARM.EXE",
    icon: "play",
    blurb: "The clipping studio: long video in, shorts out",
    keywords: ["clipfarm", "clips", "video", "studio", "tool", "captions", "shorts"],
    w: 900,
    h: 640,
  },
  {
    id: "arcade",
    title: "CRT Arcade",
    icon: "play",
    blurb: "Night Run, Block Stack and Last Light on the CRT",
    keywords: ["arcade", "night run", "block stack", "last light", "game", "pc", "crt"],
    w: 760,
    h: 620,
  },
  {
    id: "arena",
    title: "AVANTE_ARENA.EXE",
    icon: "target",
    blurb: "A tactical aim duel on Avante Engine",
    keywords: ["game", "arena", "aim", "duel", "engine", "flick"],
    w: 900,
    h: 600,
  },
  {
    id: "clash",
    title: "LANE_CLASH.EXE",
    icon: "play",
    blurb: "Hold the lane: last hits, denies and a skillshot",
    keywords: ["game", "clash", "lane", "last hit", "deny", "engine"],
    w: 900,
    h: 600,
  },
  {
    id: "snake",
    title: "SNAKE_032.EXE",
    icon: "play",
    blurb: "20×20, three speeds, three snacks, one wall",
    keywords: ["game", "snake", "classic", "nokia", "arcade"],
    w: 520,
    h: 640,
  },
  {
    id: "breakout",
    title: "BRICK_BREAKER.EXE",
    icon: "play",
    blurb: "One paddle, three lives, levels that rebuild",
    keywords: ["game", "brick breaker", "breakout", "paddle", "ball", "classic"],
    w: 620,
    h: 640,
  },
  {
    id: "tetris",
    title: "TETRIS_8BIT.EXE",
    icon: "play",
    blurb: "Ten by twenty, seven blocks, wall kicks, a saved best",
    keywords: ["game", "tetris", "blocks", "classic", "puzzle"],
    w: 520,
    h: 720,
  },
  {
    id: "grass",
    title: "TOUCH_GRASS.EXE",
    icon: "play",
    blurb: "Touch grass or one more queue; the window narrows as you go",
    keywords: ["game", "touch grass", "meme", "queue", "arcade"],
    w: 520,
    h: 560,
  },
  {
    id: "lab",
    title: "lab",
    icon: "image",
    blurb: "The lab folder: real media from public/media/ in a flat grid",
    keywords: ["lab", "media", "photos", "files", "gallery", "grid", "clips"],
    w: 720,
    h: 560,
  },
  {
    id: "launchpad",
    title: "Launchpad",
    icon: "spark",
    blurb: "Every app on this desk, in one grid",
    keywords: ["all", "apps", "grid", "launcher"],
    w: 560,
    h: 400,
  },
  {
    id: "finder",
    title: "Finder",
    icon: "folder",
    blurb: "The files on this device, stored in IndexedDB",
    keywords: ["files", "browse", "documents", "folder", "idb", "upload", "download"],
    w: 760,
    h: 500,
  },
  {
    id: "textedit",
    title: "TextEdit",
    icon: "note",
    blurb: "Write a text file straight into the same store",
    keywords: ["text", "write", "edit", "note", "txt"],
    w: 660,
    h: 460,
  },
  {
    id: "terminal",
    title: "Terminal",
    icon: "terminal",
    blurb: "A shell with an agent: files, /buffy plans and open-weight models",
    keywords: ["shell", "command", "cli", "console", "bash", "zsh", "grep", "pipe"],
    w: 720,
    h: 440,
  },
  {
    id: "code",
    title: "Code",
    icon: "code",
    blurb: "Run JavaScript in a Worker with a timeout",
    keywords: ["js", "javascript", "run", "sandbox", "worker", "test", "console"],
    w: 760,
    h: 520,
  },
  {
    id: "browser",
    title: "Browser",
    icon: "globe",
    blurb: "Load a page in a sandboxed frame, honestly",
    keywords: ["web", "url", "iframe", "http", "site"],
    w: 800,
    h: 520,
  },
  {
    id: "preview",
    title: "Preview",
    icon: "image",
    blurb: "Images from the store or the site, with zoom",
    keywords: ["image", "photo", "picture", "zoom", "png", "jpg"],
    w: 720,
    h: 520,
  },
  {
    id: "calculator",
    title: "Calculator",
    icon: "calc",
    blurb: "A calculator that does the arithmetic",
    keywords: ["sum", "maths", "math", "numbers", "add", "multiply"],
    w: 320,
    h: 440,
  },
  {
    id: "activity",
    title: "Activity",
    icon: "activity",
    blurb: "Frame time, windows and the store this desk uses",
    keywords: ["monitor", "stats", "performance", "fps", "memory", "usage"],
    w: 660,
    h: 480,
  },
  {
    id: "settings",
    title: "Settings",
    icon: "gear",
    blurb: "Theme, accent, motion, transparency, wallpaper",
    keywords: ["preferences", "appearance", "theme", "accent", "contrast", "wallpaper"],
    w: 680,
    h: 500,
  },
  {
    id: "aim",
    title: "Aim Trainer",
    icon: "target",
    blurb: "Thirty seconds, one crosshair, a real score",
    keywords: ["game", "aim", "trainer", "click", "target", "score"],
    w: 520,
    h: 480,
  },
  {
    id: "mines",
    title: "Minesweeper",
    icon: "cube",
    blurb: "The 2001 board, still mined",
    keywords: ["game", "mine", "puzzle", "flags", "board"],
    w: 460,
    h: 480,
  },
  {
    id: "wangan",
    title: "WANGAN.EXE",
    icon: "play",
    blurb: "The night expressway: six gears and a rival up the road",
    keywords: ["game", "wangan", "racing", "highway", "night", "expressway", "race", "drive", "cabinet"],
    w: 880,
    h: 620,
  },
  {
    id: "scenes",
    title: "Scenes",
    icon: "play",
    blurb: "The three world stills, full size",
    keywords: ["world", "stills", "screenshots", "avante", "district", "scene"],
    w: 760,
    h: 540,
  },
  {
    id: "achievements",
    title: "Achievements",
    icon: "trophy",
    blurb: "Every secret this desk keeps",
    keywords: ["secrets", "trophy", "unlock", "record"],
    w: 620,
    h: 500,
  },
  {
    id: "capsules",
    title: "Colourways",
    icon: "note",
    blurb: "The Avante capsules, as shipped",
    keywords: ["colourways", "capsules", "avante", "accents", "palette", "txt"],
    w: 640,
    h: 540,
  },

  {
    id: "creator",
    title: "CREATOR.EXE",
    icon: "grid",
    blurb: "The creator room: the studio, the desk, the setup",
    keywords: ["creator", "room", "studio", "setup", "desk", "gear", "stream"],
    w: 1040,
    h: 700,
  },

  {
    id: "trash",
    title: "Trash",
    icon: "trash",
    blurb: "Put a file back, or empty it for good",
    keywords: ["bin", "recycle", "restore", "delete", "empty"],
    w: 640,
    h: 440,
  },
];

/* The dock is a row a phone can still read: eight items, and the launchpad
   carries the rest. The library sits first: it is the one door to the world. */
export const DOCK_APPS = ["library", "launchpad", "finder", "textedit", "terminal", "code", "settings", "trash"];

// Legacy bookmarks select a starting room, never a second app or window.
export function desktopLink(id) {
  if (id === "openworld" || id === "room07") return { id: "sbox", path: "studio" };
  if (id === "aow" || id === "s&box" || id === WORLD_SLUG) return { id: "sbox" };
  return { id };
}

export function appById(id) {
  return APPS.find((app) => app.id === id) || null;
}

/* Menus: a real model, not JSX. `action` strings are dispatched by the shell. */
export const MENU_BAR = [
  {
    label: "shy",
    items: [
      { label: "About this desk", action: "about" },
      { label: "Settings…", action: "open:settings", key: "⌘," },
      { separator: true },
      { label: "Hide all windows", action: "minimiseAll", key: "⌥⌘H" },
    ],
  },
  {
    label: "File",
    items: [
      { label: "New note", action: "open:textedit", key: "⌘N" },
      { label: "Open Finder", action: "open:finder", key: "⌘O" },
      { label: "Run code", action: "open:code", key: "⌘R" },
      { separator: true },
      { label: "Close window", action: "closeTop", key: "⌘W" },
    ],
  },
  {
    label: "View",
    items: [
      { label: "Spotlight…", action: "spotlight", key: "⌘K" },
      { label: "Show desktop", action: "minimiseAll" },
      { separator: true },
      { label: "Cycle windows", action: "cycle", key: "⌘Tab" },
    ],
  },
  {
    // The open windows are appended to this menu at render: a window menu that
    // does not list the windows is a decoration.
    label: "Window",
    dynamic: true,
    items: [
      { label: "Minimise all", action: "minimiseAll" },
      { label: "Cycle windows", action: "cycle", key: "⌘Tab" },
    ],
  },
  {
    label: "Help",
    items: [
      { label: "Terminal commands", action: "open:terminal", key: "?" },
      { label: "Read the site", action: "link:/" },
      // One door: the app in this desk, never a URL into the scene.
    ],
  },
];
