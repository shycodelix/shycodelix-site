/* The app registry: one list that the dock, the menus, spotlight and the gate
   all read. An app is not in the dock unless it is here, and it is not
   searchable unless it is here, so the two can never drift apart. */

export const APPS = [
  {
    id: "files",
    title: "Files",
    icon: "folder",
    blurb: "The site's content and the world's 38 assets",
    keywords: ["finder", "browse", "content", "assets", "glb", "documents"],
    w: 720,
    h: 460,
  },
  {
    id: "notes",
    title: "Notes",
    icon: "note",
    blurb: "Write, saved in this browser",
    keywords: ["text", "write", "memo", "draft", "localstorage"],
    w: 600,
    h: 420,
  },
  {
    id: "tools",
    title: "Tools",
    icon: "wrench",
    blurb: "Word count, JSON, Base64, time, IDs, contrast",
    keywords: ["jellykit", "utility", "word", "json", "base64", "timestamp", "uuid", "password", "contrast", "wcag"],
    w: 700,
    h: 460,
  },
  {
    id: "terminal",
    title: "Terminal",
    icon: "terminal",
    blurb: "The site's own commands",
    keywords: ["shell", "command", "cli", "console", "bash"],
    w: 660,
    h: 400,
  },
  {
    id: "monitor",
    title: "Activity",
    icon: "activity",
    blurb: "Live frame rate, windows and the engine build",
    keywords: ["monitor", "stats", "performance", "fps", "cpu", "engine"],
    w: 620,
    h: 440,
  },
  {
    id: "studio",
    title: "Studio",
    icon: "image",
    blurb: "Captured stills from the world",
    keywords: ["media", "photos", "gallery", "preview", "world", "screenshots"],
    w: 680,
    h: 470,
  },
  {
    id: "settings",
    title: "Settings",
    icon: "gear",
    blurb: "Theme, accent, motion, transparency",
    keywords: ["preferences", "appearance", "theme", "accent", "contrast", "reduce motion"],
    w: 620,
    h: 460,
  },
];

export const DOCK_APPS = APPS.map((app) => app.id);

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
      { label: "New note", action: "open:notes", key: "⌘N" },
      { label: "Open Files", action: "open:files", key: "⌘O" },
      { separator: true },
      { label: "Close window", action: "closeTop", key: "⌘W" },
    ],
  },
  {
    label: "View",
    items: [
      { label: "Spotlight…", action: "spotlight", key: "⌘Space" },
      { label: "Show desktop", action: "minimiseAll" },
      { separator: true },
      { label: "Cycle windows", action: "cycle", key: "⌘Tab" },
    ],
  },
  {
    label: "Help",
    items: [
      { label: "Keyboard shortcuts", action: "open:terminal", key: "?" },
      { label: "Read the site", action: "link:/" },
      { label: "Walk the world", action: "link:/os/?mode=world" },
    ],
  },
];
