// One list for the wall and the strip.
//
// A mark is used as the client supplied it. `ink` says what colour the artwork
// is: "dark" reads on a white page, "light" needs inverting there. Nothing is
// redrawn, and a brand with no file of its own is set as a name, never as a
// drawn logo.
export const MARKS = [
  { name: "Avante Esports", src: "/brands/avante-esports.png", width: 210, height: 263, ink: "dark" },
  { name: "AcadArena", src: "/brands/acadarena.png", width: 183, height: 66, ink: "dark" },
  { name: "Amazon", src: "/brands/amazon.svg", width: 24, height: 24, ink: "dark" },
  { name: "BOOM Esports", src: "/brands/boom-esports.png", width: 600, height: 802, ink: "dark" },
  { name: "DoorDash", src: "/brands/doordash.svg", width: 24, height: 24, ink: "dark" },
  { name: "McDonald's", src: "/brands/mcdonalds.svg", width: 24, height: 24, ink: "dark" },
  { name: "Drippy Lab", src: "/brands/drippy-lab.png", width: 2551, height: 681, ink: "dark" },
  { name: "PUBG Mobile Esports", src: "/brands/pubg-mobile.png", width: 455, height: 268, ink: "dark" },
  { name: "Tencent Games", src: "/brands/tencent-games.png", width: 174, height: 82, ink: "light" },
  { name: "VNG Corporation", src: "/brands/vng-corporation.png", width: 1441, height: 285, ink: "light" },
];

// The names with no file. A type chip says "this is a name", which is true;
// a drawn logo would say something nobody can licence.
export const WORDMARKS = [
  "Glitch Agency",
  "AXA Philippines",
  "Whatnot",
  "Abaddon Esports",
  "Lionne Esports",
  "Polaris Esports",
  "UNITY Productions",
  "Alorica",
  "IntouchCX",
  "Nooga Taxi",
  "Gazoop",
];

export const WALL_ORDER = [
  "Avante Esports", "AcadArena", "Amazon", "BOOM Esports", "DoorDash", "McDonald's",
  "Drippy Lab", "PUBG Mobile Esports", "Tencent Games", "VNG Corporation",
];
