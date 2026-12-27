#!/usr/bin/env node
/* R-196: next yanxinzhang.com page patterns (project index, work detail meta
   and footer, About footer rhythm) — layout only, no copied text/assets, no
   outbound link, motion stays on. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("project index carries a column head above the rows and keeps the reveal", () => {
  const src = read("app/work/WorkIndex.js");
  const css = read("app/editorial.css");
  const head = src.match(/<div className="wx-head"[\s\S]*?<\/div>/);
  assert.ok(head, "index column head exists");
  assert.equal((head[0].match(/<span>/g) || []).length, 4);
  assert.match(src, /<Reveal as="li" key=\{row\.slug\}/);
  assert.ok(src.indexOf("wx-head") < src.indexOf("wx-rows"), "head sits above rows");
  assert.doesNotMatch(src, /yanxinzhang\.com|https?:\/\//i);
  const block = css.slice(css.indexOf(".wx-head {"));
  assert.match(block, /grid-template-columns:\s*3\.2rem minmax\(0, 1\.5fr\) minmax\(0, 1fr\) auto/);
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|transition:\s*none/i);
});

test("work detail carries a meta record strip and a local footer rhythm", () => {
  const src = read("app/work/CaseStudy.js");
  const css = read("app/editorial.css");
  assert.match(src, /<dl className="st-meta" aria-label="Project record">/);
  assert.match(src, /cs\.meta\.map\(\(\[label, value\]\) => \(/);
  assert.match(src, /<Link href="\/work">All work<\/Link>/);
  assert.match(src, /<a href="#content">Back to top ↑<\/a>/);
  assert.doesNotMatch(src, /yanxinzhang\.com|https?:\/\/yanxin/i);
  const block = css.slice(css.indexOf(".st-meta {"));
  assert.match(block, /grid-template-columns:\s*repeat\(auto-fit, minmax\(150px, 1fr\)\)/);
  assert.match(block, /transition:\s*transform var\(--dur-fast\) var\(--ed-ease\)/);
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|transition:\s*none/i);
});

test("About footer rhythm links only to local anchors and mail, with motion tokens", () => {
  const src = read("app/about/page.js");
  const css = read("app/editorial.css");
  const foot = src.match(/<footer className="ab-foot"[\s\S]*?<\/footer>/);
  assert.ok(foot, "About footer exists");
  assert.equal((foot[0].match(/href="/g) || []).length, 4, "four local section anchors");
  assert.equal((foot[0].match(/href={`mailto:/g) || []).length, 1, "one mail link in the note");
  for (const id of ["glance", "lanes", "record", "portraits"]) {
    assert.match(foot[0], new RegExp(`href="#${id}"`));
    assert.match(src, new RegExp(`id="${id}"`));
  }
  assert.doesNotMatch(foot[0], /href="https?:|yanxinzhang\.com/i, "no outbound link in the footer");
  assert.doesNotMatch(src, /yanxinzhang\.com/i);
  const block = css.slice(css.indexOf(".ab-foot {"));
  assert.match(block, /transition:\s*transform var\(--dur-fast\) var\(--ed-ease\), color var\(--dur-fast\) var\(--ed-ease\)/);
  assert.match(block, /translate3d\(0, -2px, 0\)/);
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|transition:\s*none/i);
});
