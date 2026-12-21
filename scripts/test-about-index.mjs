#!/usr/bin/env node
/* Track D: absorbed quiet index strip on About, original facts only, nothing
   linked out to yanxinzhang.com, motion stays on. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("About carries the quiet index strip with three original rows and no links", () => {
  const page = read("app/about/page.js");
  const section = page.match(/<section className="ed-sec ab-glance"[\s\S]*?<\/section>/);
  assert.ok(section, "glance section exists");
  const html = section[0];
  assert.equal((html.match(/<dt>/g) || []).length, 3);
  assert.equal((html.match(/<dd>/g) || []).length, 3);
  assert.doesNotMatch(html, /<a\s|href=|yanxinzhang\.com/i, "nothing linked out");
  assert.match(html, /Mandaue City/);
  assert.match(html, /Avante Esports/);
  assert.doesNotMatch(page, /yanxinzhang\.com/i);
});

test("index strip CSS keeps motion and uses shared tokens", () => {
  const css = read("app/editorial.css");
  const block = css.slice(css.indexOf(".ab-index {"));
  assert.ok(block.length > 100);
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|transition:\s*none/i);
  assert.match(block, /transition: transform var\(--dur-fast/);
  assert.match(block, /@media \(max-width: 40rem\)/);
});
