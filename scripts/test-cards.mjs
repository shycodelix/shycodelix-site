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

test("every card source has an entry in the set", () => {
  const named = new Set(Object.values(CARDS).map((dir) => dir.replace(/^work\//, "")));
  for (const name of dirs()) {
    if (!existsSync(`app/work/${name}/opengraph-image.js`)) continue;
    assert.ok(named.has(name), `app/work/${name}/opengraph-image.js draws a card that lib/cards.js does not list`);
  }
  assert.ok(existsSync("app/work/opengraph-image.js"), "the index card source is missing");
});

test("every card in the set has a source that draws it", () => {
  for (const [slug, dir] of Object.entries(CARDS)) {
    const source = dir === "work" ? "app/work/opengraph-image.js" : `app/work/${dir.replace(/^work\//, "")}/opengraph-image.js`;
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
