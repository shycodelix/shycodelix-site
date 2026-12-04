/**
 * The share cards, checked against the app and the commit.
 *
 * A card lives in three places that can disagree: `lib/cards.js` (the set
 * `scripts/og-sync.mjs` generates from), a page that names `/og/<slug>.png` in
 * its metadata, and the committed `public/og/<slug>.png` every host serves. A
 * card that is drawn but not committed is a share link that 404s; a page that
 * points at a card nobody draws is the same, one step earlier.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { CARDS } from "../lib/cards.js";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const dirs = () =>
  readdirSync("app/work", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

// Every route that draws a card, wherever it lives: the case studies are under
// `app/work/`, and the three surfaces this pass gave a card of their own are not.
const cardSources = () => {
  const found = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(full);
      else if (entry.name === "opengraph-image.js") found.push(full.replace(/^app\//, ""));
    }
  };
  walk("app");
  return found;
};

test("every card source has an entry in the set", () => {
  const named = new Set(Object.values(CARDS));
  for (const file of cardSources()) {
    const dir = file.replace(/\/opengraph-image\.js$/, "");
    // `app/opengraph-image.js` is the layout's default card, served at
    // /opengraph-image.png, not one of the named /og/<slug>.png set.
    if (dir === "opengraph-image.js") continue;
    assert.ok(named.has(dir), `app/${file} draws a card that lib/cards.js does not list`);
  }
  assert.ok(existsSync("app/work/opengraph-image.js"), "the index card source is missing");
});

test("every card in the set has a source that draws it", () => {
  for (const [slug, dir] of Object.entries(CARDS)) {
    const source = `app/${dir}/opengraph-image.js`;
    assert.ok(existsSync(source), `${slug} is listed but ${source} does not exist`);
  }
});

test("every card is committed, and is a PNG", () => {
  for (const slug of Object.keys(CARDS)) {
    const file = `public/og/${slug}.png`;
    assert.ok(existsSync(file), `${file} is missing — run node scripts/og-sync.mjs --write`);
    const head = [...readFileSync(file).subarray(0, 8)];
    assert.deepEqual(head, PNG, `${file} is not a PNG`);
  }
});

test("a page only points at a card that is in the set", () => {
  const slugs = new Set(Object.keys(CARDS));
  const pages = [
    "app/work/page.js",
    "app/os/page.js",
    "app/os/desktop/page.js",
    "app/links/page.js",
    ...dirs().map((name) => `app/work/${name}/page.js`),
  ];
  for (const page of pages) {
    if (!existsSync(page)) continue;
    const text = readFileSync(page, "utf8");
    for (const [, slug] of text.matchAll(/\/og\/([a-z0-9-]+)\.png/g)) {
      assert.ok(slugs.has(slug), `${page} points at /og/${slug}.png, which lib/cards.js does not list`);
    }
  }
});
