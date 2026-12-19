/* The case-study chapter rail is derived from the study's own sections.
   Run: node --test scripts/test-case-chapters.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import "./import-shim.mjs";

const { caseStudies, caseStudyOrder } = await import("../app/work/case-studies.js");

const root = new URL("../", import.meta.url).pathname;
const study = readFileSync(root + "app/work/CaseStudy.js", "utf8");
const css = readFileSync(root + "app/editorial.css", "utf8");

test("every case study renders one chapter link per section and a matching anchor id", () => {
  assert.match(study, /<nav className="st-chapters" aria-label="Case study sections">/);
  assert.match(study, /cs\.sections\.map\(\(section\) => \([\s\S]*?href=\{`#st-sec-\$\{section\.n\}`\}/);
  assert.match(study, /id=\{`st-sec-\$\{section\.n\}`\}/);
  assert.ok(study.indexOf("st-chapters") < study.indexOf('className="st-body"'), "the chapter rail sits before the body");
  for (const slug of caseStudyOrder) {
    const entry = caseStudies[slug];
    if (!entry) continue;
    const ids = entry.sections.map((section) => section.n);
    assert.ok(ids.length > 0, `${slug} has sections`);
    assert.equal(new Set(ids).size, ids.length, `${slug} has unique section numbers`);
    for (const id of ids) assert.ok(String(id).length > 0);
  }
});

test("chapter ids are unique for any section list and anchors stay local", () => {
  fc.assert(
    fc.property(fc.uniqueArray(fc.oneof(fc.integer({ min: 1, max: 99 }), fc.constantFrom("a", "b", "c", "d")), { minLength: 1, maxLength: 12 }), (numbers) => {
      const hrefs = numbers.map((n) => `#st-sec-${n}`);
      assert.equal(new Set(hrefs).size, hrefs.length);
      assert.ok(hrefs.every((href) => href.startsWith("#")));
      return true;
    }),
    { numRuns: 100 },
  );
  assert.doesNotMatch(study, /yanxinzhang\.com/i, "no link or copy of the reference site");
});

test("the chapter rail styles use motion tokens and never reduce motion", () => {
  assert.match(css, /\.st-chapters a\s*\{[^}]*transition:\s*color var\(--dur-fast\) var\(--ed-ease\)/s);
  assert.match(css, /\.st-chapters-label\s*\{[^}]*transition:\s*transform var\(--dur-fast\) var\(--ed-ease\)/s);
  assert.match(css, /\.st-chapters a:hover \.st-chapters-label,\s*\n\.st-chapters a:focus-visible \.st-chapters-label\s*\{[^}]*transform:\s*translateX\(4px\)/s);
  assert.match(css, /\.st-sec\s*\{[^}]*scroll-margin-top:\s*96px/s);
  assert.doesNotMatch(css.slice(css.indexOf(".st-chapters"), css.indexOf(".st-body")), /prefers-reduced-motion/);
});
