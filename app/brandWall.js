// One list for the wall and the strip.
//
// A mark is used as the client supplied it. `ink` says what colour the artwork
// is: "dark" reads on a white page, "light" needs inverting there. Nothing is
// redrawn, and a brand with no file of its own is set as a name, never as a
// drawn logo.
export const MARKS = [
  { name: "Avante Esports", src: "/brands/avante-esports.svg", width: 1320, height: 1320, ink: "dark" },
  { name: "AcadArena", src: "/brands/acadarena.png", width: 183, height: 66, ink: "dark" },
  { name: "Amazon", src: "/brands/amazon.svg", width: 24, height: 24, ink: "dark" },
  { name: "BOOM Esports", src: "/brands/boom-esports.png", width: 600, height: 802, ink: "dark" },
  { name: "DoorDash", src: "/brands/doordash.svg", width: 24, height: 24, ink: "dark" },
  { name: "McDonald's", src: "/brands/mcdonalds.svg", width: 24, height: 24, ink: "dark" },
  { name: "Drippy Lab", src: "/brands/drippy-lab.png", width: 2551, height: 681, ink: "dark" },
  { name: "PUBG Mobile Esports", src: "/brands/pubg-mobile.png", width: 455, height: 268, ink: "dark" },
  { name: "Tencent Games", src: "/brands/tencent-games.png", width: 174, height: 82, ink: "light" },
  { name: "VNG Corporation", src: "/brands/vng-corporation.png", width: 1441, height: 285, ink: "light" },
  { name: "Glitch Agency", src: "/brands/glitch-agency-mark.svg", width: 200, height: 200, ink: "dark" },
  { name: "ArcherPerezz", src: "/brands/archerperezz.png", width: 1600, height: 492, ink: "dark" },
  { name: "AXA Philippines", src: "/brands/axa-philippines-mark.svg", width: 100, height: 100, ink: "dark" },
  { name: "Whatnot", src: "/brands/whatnot.svg", width: 512, height: 99, ink: "dark" },
  { name: "Abaddon Esports", src: "/brands/abaddon-esports-mark.png", width: 2048, height: 2048, ink: "dark" },
  { name: "Lionne Esports", src: "/brands/lionne-esports.png", width: 2049, height: 2049, ink: "dark" },
  { name: "Polaris Esports", src: "/brands/polaris-esports.png", width: 4551, height: 951, ink: "dark" },
  { name: "Alorica", src: "/brands/alorica.svg", width: 443, height: 127, ink: "dark" },
  { name: "IntouchCX", src: "/brands/intouchcx.svg", width: 241, height: 37, ink: "light" },
  { name: "Nooga Taxi", src: "/brands/nooga-taxi.png", width: 1500, height: 400, ink: "dark" },
  { name: "Gazoop", src: "/brands/gazoop.png", width: 250, height: 200, ink: "dark" },
];

// The names with no file. A type chip says "this is a name", which is true;
// a drawn logo would say something nobody can licence.
export const WORDMARKS = [
  "UNITY Productions",
  "FIFINE", "Zendee", "Seyrah", "Abcidef",
];

export const WALL_ORDER = [
  "Avante Esports", "AcadArena", "Amazon", "BOOM Esports", "DoorDash", "McDonald's",
  "Drippy Lab", "PUBG Mobile Esports", "Tencent Games", "VNG Corporation",
  "Glitch Agency", "FIFINE", "ArcherPerezz", "Zendee", "Seyrah", "Abcidef",
  "AXA Philippines", "Whatnot", "Abaddon Esports", "Lionne Esports",
  "Polaris Esports", "UNITY Productions", "Alorica", "IntouchCX", "Nooga Taxi", "Gazoop",
];
