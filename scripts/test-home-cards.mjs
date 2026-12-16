/* The dark /og cards are also the featured-work row thumbnails. Every word on
   them must sit inside the box both row crops show. Run:
   node --test scripts/test-home-cards.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { CARD, CARD_SAFE, ROW_BOXES } from "../scripts/og-card.mjs";
import { HOME_WORKS } from "../lib/home-data.js";
import { CARDS } from "../lib/cards.js";

const view = readFileSync(new URL("../components/HomeView.js", import.meta.url), "utf8");
const ogWorks = HOME_WORKS.filter((work) => work.media.startsWith("/og/"));

function visibleCrop(box) {
  const scale = Math.max(box.width / CARD.width, box.height / CARD.height);
  const drawnWidth = CARD.width * scale;
  const drawnHeight = CARD.height * scale;
  const left = (box.width - drawnWidth) * 0.5;
  const top = (box.height - drawnHeight) * 0.5;
  return {
    x: Math.max(0, -left / scale),
    y: Math.max(0, -top / scale),
    width: Math.min(CARD.width, box.width / scale),
    height: Math.min(CARD.height, box.height / scale),
  };
}

test("the card text safe box fits every featured-work row cover crop", () => {
  fc.assert(
    fc.property(fc.constantFrom(...ROW_BOXES), (box) => {
      const crop = visibleCrop(box);
      assert.ok(CARD_SAFE.x >= crop.x, `${box.name}: safe box left is inside the crop`);
      assert.ok(CARD_SAFE.y >= crop.y, `${box.name}: safe box top is inside the crop`);
      assert.ok(CARD_SAFE.x + CARD_SAFE.width <= crop.x + crop.width, `${box.name}: safe box right is inside the crop`);
      assert.ok(CARD_SAFE.y + CARD_SAFE.height <= crop.y + crop.height, `${box.name}: safe box bottom is inside the crop`);
      return true;
    }),
    { numRuns: ROW_BOXES.length },
  );
});

test("every row card is in the card set, is a full share-card PNG, and is centered in its row", () => {
  assert.ok(ogWorks.length >= 8, "the featured rows still use the /og cards");
  assert.match(view, /work\.media\.startsWith\("\/og\/"\)\s*\?\s*"50% 50%"/, "rows center the /og card crop");
  fc.assert(
    fc.property(fc.constantFrom(...ogWorks), (work) => {
      const slug = work.media.replace(/^\/og\//, "").replace(/\.png$/, "");
      assert.ok(CARDS[slug], `${slug} is a listed card`);
      const png = readFileSync(new URL(`../public/og/${slug}.png`, import.meta.url));
      const width = png.readUInt32BE(16);
      const height = png.readUInt32BE(20);
      assert.ok((width === 2400 && height === 1260) || (width === 1200 && height === 630), `${slug}: ${width}x${height}`);
      return true;
    }),
    { numRuns: ogWorks.length },
  );
});

test("the phone row shows the whole card instead of a cover crop", () => {
  const css = readFileSync(new URL("../app/home.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 520px\)[\s\S]*?\.ho-work-media\s*\{[^}]*aspect-ratio:\s*1200\s*\/\s*630/s);
});
