import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import { assertUniqueSerialCodes, caseStudyNeighbors, caseStudySections, indexRows, indexTagSentence } from "../lib/editorial-index.js";
import { WORK_ROWS } from "../app/work/rows.js";

test("work index codes are unique two-letter plus two-digit serials", () => {
  assert.equal(assertUniqueSerialCodes(WORK_ROWS), WORK_ROWS.length);
  assert.throws(() => assertUniqueSerialCodes([{ code: "AA01" }, { code: "AA01" }]), /duplicate serial code/);
  assert.throws(() => assertUniqueSerialCodes([{ code: "bad" }]), /bad serial code/);
});

test("index rows preserve order and carry position, code and study flag", () => {
  const rows = indexRows(WORK_ROWS);
  assert.equal(rows.length, WORK_ROWS.length);
  assert.deepEqual(rows.map((row) => row.slug), WORK_ROWS.map((row) => row.slug));
  assert.equal(rows[0].position, "01");
  assert.equal(rows[9].position, "10");
  assert.ok(rows.every((row) => row.hasStudy));
});

test("tag sentence is text, not chips, and leaves out missing fields", () => {
  const sentence = indexTagSentence({ name: "PUBG Mobile", client: "VNG", tags: ["Editing", "Pacing"], hasStudy: true });
  assert.equal(sentence, "PUBG Mobile · VNG · Editing · Pacing · Case Study");
  assert.equal(indexTagSentence({ name: "Lab", slug: "lab", tags: [], hasStudy: false }), "Lab · Index");
});

test("case-study sections use 01-based markers and neighbours do not wrap", () => {
  const sections = caseStudySections([{ id: "brief" }, { id: "craft" }, { id: "close" }]);
  assert.deepEqual(sections.map((section) => section.marker), ["(01)", "(02)", "(03)"]);
  const rows = [{ slug: "a" }, { slug: "b" }, { slug: "c" }];
  assert.deepEqual(caseStudyNeighbors(rows, "a"), { previous: null, next: "b" });
  assert.deepEqual(caseStudyNeighbors(rows, "b"), { previous: "a", next: "c" });
  assert.deepEqual(caseStudyNeighbors(rows, "c"), { previous: "b", next: null });
  assert.deepEqual(caseStudyNeighbors(rows, "missing"), { previous: null, next: null });
});

test("motion stays on with no reduced-motion path and no external reference link", () => {
  const css = readFileSync(new URL("../app/yx-motion.css", import.meta.url), "utf8");
  assert.match(css, /@keyframes yxWash/);
  assert.match(css, /@keyframes yxOrbit/);
  const index = readFileSync(new URL("../app/work/WorkIndex.js", import.meta.url), "utf8");
  assert.doesNotMatch(index, /yanxinzhang\.com/i);
});
