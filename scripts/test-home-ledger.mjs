/* R-275: editorial chapter ledger, second pattern from yanxinzhang.com.
   Run: node --test scripts/test-home-ledger.mjs

   Invariants:
   - one chapter ledger on the home, local anchors only from editorialSections();
   - no reference site URL or copied copy;
   - two columns at desktop, one column at 390, 44 px targets;
   - uses shared motion tokens, motion stays on, no reduced-motion escape;
   - every link keeps an explicit accessible name. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { editorialSections } from "../lib/editorial-index.js";

const root = new URL("../", import.meta.url).pathname;
const view = readFileSync(root + "components/HomeView.js", "utf8");
const ledger = readFileSync(root + "components/HomeChapterLedger.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");

test("home renders exactly one chapter ledger using editorialSections", () => {
  assert.match(view, /import HomeChapterLedger from "\.\/HomeChapterLedger";/);
  assert.equal((view.match(/<HomeChapterLedger\s*\/>/g) || []).length, 1);
  assert.match(ledger, /editorialSections\(\)/);
  assert.match(ledger, /SECTIONS\.map\(\(section\)/);
  assert.doesNotMatch(ledger + view, /yanxinzhang\.com|yanxin/i, "pattern only, no reference link or name in the home source");
  assert.match(ledger, /aria-label="Section ledger"/);
  assert.match(ledger, /\{SECTIONS\.length\} sections/, "the only number is counted from real section data");
});

test("property: every ledger anchor is local, unique and follows the section order", () => {
  const sections = editorialSections();
  assert.equal(sections.length, 6);
  assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
  for (const section of sections) {
    assert.ok(ledger.includes("href={`#${section.id}`}"), `${section.id}: local anchor built from data`);
    assert.match(section.marker, /^\(\d{2}\)$/);
  }
  assert.doesNotMatch(ledger, /href=["'`]https?:|window\.location|target="_blank"/, "no outbound link");
});

test("ledger layout is a bounded two-column grid at 1440 and one column at 390, with motion on shared tokens", () => {
  const start = css.indexOf("/* R-275: editorial chapter ledger");
  assert.ok(start > -1, "ledger CSS block exists");
  const block = css.slice(start);
  assert.match(block, /\.ho-ledger\s*\{[^}]*max-width:\s*\d+px;/s);
  assert.match(block, /\.ho-ledger-list\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s);
  assert.match(block, /\.ho-ledger-list a\s*\{[^}]*min-height:\s*44px;/s);
  assert.match(block, /@media \(max-width:\s*720px\)/);
  assert.match(block, /\.ho-ledger-list\s*\{\s*grid-template-columns:\s*1fr;/s);
  assert.match(block, /transition:[^;]*var\(--dur-fast\)[^;]*var\(--ed-ease\)/s);
  assert.match(block, /\.ho-ledger-go\s*\{[^}]*transition:\s*transform\s+var\(--dur-fast\)\s+var\(--ed-ease\);/s);
  assert.doesNotMatch(block, /var\(--dur\)/, "no undefined --dur token in the ledger block");
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|transition:\s*none/);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, "no colour literals in the new block");
  assert.doesNotMatch(block, /position:\s*fixed/, "ledger sits in normal flow");
});

test("property: every ledger link keeps an explicit accessible name", () => {
  assert.match(ledger, /aria-label=\{`Jump to \$\{section\.label\}`\}/, "links need an explicit accessible name");
  for (const section of editorialSections()) assert.ok(section.label && section.label.trim(), `${section.id}: label is non-empty`);
});
