/**
 * The share cards, as one list.
 *
 * A card is two things that have to agree: the file a page points at
 * (`/og/<slug>.png`, committed because a share network wants a known extension)
 * and the route that draws it (`app/work/<dir>/opengraph-image.js`, built into
 * `out/<dir>/opengraph-image`). `scripts/og-sync.mjs` generates from this map,
 * and `scripts/test-cards.mjs` checks it against the app and the committed PNGs,
 * so a card cannot be drawn and never served, or served and never drawn.
 */
export const CARDS = {
  ti11: "work/ti11",
  "vcl-ph": "work/vcl-ph",
  avante: "work/avante",
  "red-bull-wings-cup": "work/red-bull-wings-cup",
  "pubg-mobile": "work/pubg-mobile",
  lilith: "work/lilith",
  "shycodelix-site": "work/shycodelix-site",
  "acadarena": "work/acadarena",
  "abaddon": "work/abaddon",
  "lionne": "work/lionne",
  "polaris": "work/polaris",
  "drippy-lab": "work/drippy-lab",
  "glitch-agency": "work/glitch-agency",
  "axa": "work/axa",
  "clipfarm": "work/clipfarm",
  "reels-shorts": "work/reels-shorts",
  work: "work",
  // The three surfaces that used to inherit the layout's generic card. A link
  // pasted into a message is the first time anyone sees these pages.
  links: "links",
  os: "os",
  "os-desktop": "os/desktop",
};

// Where the build writes a card, from the route Next draws it at.
export const buildPathOf = (slug) => `out/${CARDS[slug]}/opengraph-image`;
