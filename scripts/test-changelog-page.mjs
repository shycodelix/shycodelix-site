// R-013 #29: public changelog page reads the engine's generated notes.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { CHANGELOG } from "../data/changelog.js";

test("the changelog has releases and entries generated from the engine", () => {
  assert.ok(CHANGELOG.length >= 1);
  const count = CHANGELOG.reduce((n, r) => n + r.groups.reduce((m, g) => m + g.items.length, 0), 0);
  assert.ok(count >= 20, `entries ${count}`);
  assert.match(CHANGELOG[0].name, /Unreleased|0\./);
  for (const r of CHANGELOG) for (const g of r.groups) for (const item of g.items) assert.match(item.hash, /^[a-f0-9]{7}$/);
});

test("the page is linked in the sitemap and has its own card and metadata", () => {
  const sitemap = readFileSync("app/sitemap.js", "utf8");
  const page = readFileSync("app/changelog/page.js", "utf8");
  assert.match(sitemap, /path: "\/changelog"/);
  assert.match(page, /title: "Changelog"/);
  assert.match(page, /alternates: \{ canonical: "\/changelog" \}/);
  assert.ok(existsSync("public/og/changelog.png"));
  assert.equal((page.match(/<h1>/g) || []).length, 1);
  assert.match(page, /id="content" data-skip-target/);
  assert.match(page, /data-cta="primary"/);
});
