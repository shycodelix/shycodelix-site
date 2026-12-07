// The share cards are drawn at build time by scripts/draw-cards.mjs (which uses
// next/og in a Node script, never in the app bundle) and committed at
// /og/<slug>.png, so a share network always gets a known extension and every
// host serves the same bytes. The app's opengraph-image.js routes only serve
// those committed PNGs.
//
// This script is the single source of truth for the public/og/*.png set. It is
// the same slug list the serving-side Worker regex in sites-static/serve.js uses
// (isPublicPngCard), so a card that is not here can never be served and a served
// card that is missing from public/og is caught here before deploy.
//
// `node scripts/og-sync.mjs` regenerates every committed card from the card
// definitions in scripts/og-card.mjs (via scripts/draw-cards.mjs) and writes
// the result to public/og/<slug>.png. The app's routes only serve those files,
// so this script is the single source of truth for the card set.
// After changing a card's copy or layout:
//   node scripts/og-sync.mjs   (then commit the regenerated PNGs)
import { existsSync, readFileSync } from "node:fs";
import { CARDS as cards } from "../lib/cards.js";

// Must stay in sync with the Worker regex: /^\/og\/[a-z0-9-]+?\.png$/.
const SLUG = /^[a-z0-9-]+$/;

// The set lives in `lib/cards.js`: the page that points at a card, the route
// that draws it and the committed PNG are checked against that one list by
// `scripts/test-cards.mjs`, so the three cannot drift apart.

import { execFileSync } from "node:child_process";

// Validate the slug set against the serving regex before doing anything else, so an
// invalid slug never reaches draw time and never reaches the Worker.
for (const name of Object.keys(cards)) {
  if (!SLUG.test(name)) {
    throw new Error(
      `og-sync: invalid slug "${name}" — lowercase alphanumeric and hyphens only, to match the serving regex`
    );
  }
}

// Regenerate every card from its definition. draw-cards.mjs writes to public/og/.
execFileSync(process.execPath, ["scripts/draw-cards.mjs"], { stdio: "inherit" });

// Verify each card is present and a real PNG.
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
let ok = 0;
for (const name of Object.keys(cards)) {
  const file = `public/og/${name}.png`;
  if (!existsSync(file)) throw new Error(`og-sync: ${file} missing after draw`);
  const head = [...readFileSync(file).subarray(0, 8)];
  if (head.join(",") !== PNG.join(",")) throw new Error(`og-sync: ${file} is not a PNG`);
  ok++;
}
console.log(`og-sync: ${ok}/${Object.keys(cards).length} cards verified in public/og/`);
