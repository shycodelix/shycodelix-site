// R-013 #5: a visual piece is done only when it has a gate, a 390-first capture
// pair, a commit and a line in the brief. This gate checks the capture half:
// every manifest entry names the gate that ran and the commit that made it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const DIR = new URL("../qa/captures/r013/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("manifest.json", DIR), "utf8"));

test("every capture names its gate and commit", () => {
  assert.ok(manifest.captures.length > 0);
  for (const entry of manifest.captures) {
    assert.match(entry.commit, /^[a-f0-9]{7,40}$/, `${entry.file} names its commit`);
    assert.ok(entry.gate && existsSync(new URL(`../../../${entry.gate}`, DIR)), `${entry.file} names an existing gate`);
  }
});

test("every captured page has a gate and a commit on its 390 and 1440 pair", () => {
  const pages = new Map();
  for (const entry of manifest.captures) {
    if (!pages.has(entry.page)) pages.set(entry.page, []);
    pages.get(entry.page).push(entry);
  }
  for (const [page, entries] of pages) {
    assert.deepEqual(entries.map((e) => e.width), [390, 1440], `${page} pair order`);
    assert.ok(entries[0].gate && entries[0].commit, `${page} gate`);
  }
});
