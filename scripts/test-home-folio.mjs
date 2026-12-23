/* R-266: editorial home section folio, pattern only from yanxinzhang.com.
   Run: node --test scripts/test-home-folio.mjs

   Invariants:
   - one folio on the home, local anchors only from editorialSections();
   - no reference site URL or copied copy;
   - fixed rail at desktop, compact bottom strip at 390;
   - uses shared motion tokens, motion stays on, no reduced-motion escape;
   - anonymous labels/numbers only from the existing section data. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { editorialSections } from "../lib/editorial-index.js";

const root = new URL("../", import.meta.url).pathname;
const view = readFileSync(root + "components/HomeView.js", "utf8");
const folio = readFileSync(root + "components/HomeSectionFolio.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");

test("home renders exactly one section folio using editorialSections", () => {
  assert.match(view, /import HomeSectionFolio from "\.\/HomeSectionFolio";/);
  assert.equal((view.match(/<HomeSectionFolio\s*\/>/g) || []).length, 1);
  assert.match(folio, /editorialSections\(\)/);
  assert.match(folio, /SECTIONS\.map\(\(section\)/);
  assert.doesNotMatch(folio + view, /yanxinzhang\.com|yanxin/i, "pattern only, no reference link or name in the home source");
  assert.match(folio, /aria-label="Section progress"/);
  assert.match(folio, /aria-current=\{current \? "location" : undefined\}/);
  assert.match(folio, /IntersectionObserver/);
});

test("property: every folio anchor is local, unique and follows the section order", () => {
  const sections = editorialSections();
  assert.equal(sections.length, 6);
  assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
  for (const section of sections) {
    assert.ok(folio.includes("href={`#${section.id}`}"), `${section.id}: local anchor built from data`);
    assert.match(section.marker, /^\(\d{2}\)$/);
    assert.equal(section.marker, `(${section.position})`);
  }
  assert.doesNotMatch(folio, /href=["'`]https?:|window\.location|target="_blank"/, "no outbound link");
});

test("folio layout is fixed and bounded at 390 and 1440, with motion on shared tokens", () => {
  const start = css.indexOf("/* R-266: editorial home section folio");
  assert.ok(start > -1, "folio CSS block exists");
  const block = css.slice(start);
  assert.match(block, /\.ho-folio\s*\{[^}]*position:\s*fixed;/s);
  assert.match(block, /\.ho-folio\s*\{[^}]*z-index:\s*\d+;/s);
  assert.match(block, /\.ho-folio a\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/s);
  assert.match(block, /@media \(max-width:\s*720px\)/);
  assert.match(block, /max-width:\s*calc\(100vw - 24px\)/);
  assert.match(block, /transition:[^;]*var\(--dur-fast\)[^;]*var\(--ed-ease\)/s);
  assert.match(block, /transition:[^;]*var\(--dur\)[^;]*var\(--ed-ease\)/s);
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|transition:\s*none/);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, "no colour literals in the new block");
});

test("property: folio is mounted outside the animated main so fixed is viewport-relative", () => {
  const mainEnd = view.indexOf("</main>");
  const folioAt = view.indexOf("<HomeSectionFolio />");
  assert.ok(mainEnd > -1 && folioAt > mainEnd, "folio must follow </main>; animated main creates a containing block");
});

test("property: every folio link keeps an accessible name when the mobile label is hidden", () => {
  assert.match(folio, /aria-label=\{section\.label\}/, "links need an explicit accessible name; mobile hides .ho-folio-label and the marker is aria-hidden");
  for (const section of editorialSections()) assert.ok(section.label && section.label.trim(), `${section.id}: label is non-empty`);
});
