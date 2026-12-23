import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import { HOME_WORKS } from "../lib/home-data.js";
import { WORK_ROWS } from "../app/work/rows.js";
import { editorialSections, indexRows } from "../lib/editorial-index.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

test("editorial index module exists and orders home sections and work rows", () => {
  assert.ok(existsSync(new URL("lib/editorial-index.js", root)), "lib/editorial-index.js must exist for the wired pages");
  const sections = editorialSections();
  assert.equal(sections.length, 6);
  assert.deepEqual(sections.map((section) => section.marker), ["(01)", "(02)", "(03)", "(04)", "(05)", "(06)"]);
  assert.deepEqual(sections.map((section) => section.id), ["intro", "play", "work", "skills", "clients", "contact"]);
  const homeRows = indexRows(HOME_WORKS);
  assert.equal(homeRows.length, HOME_WORKS.length);
  assert.deepEqual(homeRows.map((row) => row.position), HOME_WORKS.map((_, index) => String(index + 1).padStart(2, "0")));
  const workRows = indexRows(WORK_ROWS);
  assert.equal(workRows.length, WORK_ROWS.length);
});

test("home page renders its section index and featured rows from the module", () => {
  const home = read("components/HomeView.js");
  assert.match(home, /from "\.\.\/lib\/editorial-index\.js"/);
  assert.match(home, /editorialSections\(/);
  assert.match(home, /const FEATURED_WORKS = indexRows\(HOME_WORKS\);/);
  assert.match(home, /HOME_SECTIONS\.map\(/);
  assert.match(home, /FEATURED_WORKS\.map\(/);
  assert.doesNotMatch(home, /HOME_WORKS\.map\(/, "featured rows must not map the raw data");
});

test("work index rows and visible positions come from the module", () => {
  const work = read("app/work/WorkIndex.js");
  assert.match(work, /from "\.\.\/\.\.\/lib\/editorial-index\.js"/);
  assert.match(work, /const rows = indexRows\(/);
  assert.match(work, /row\.position/);
  assert.doesNotMatch(work, /String\(index \+ 1\)\.padStart/, "position must come from indexRows, not markup");
});
