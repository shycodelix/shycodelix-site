// R-013 #28: one obvious call to action per page, marked once and styled as primary.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const PAGES = [
  ["home", "components/HomeView.js"],
  ["about", "app/about/page.js"],
  ["links", "app/links/page.js"],
  ["work index", "app/work/WorkIndex.js"],
  ["case study", "app/work/CaseStudy.js"],
  ["room exit", "components/room07/Room07.js"],
  ["changelog", "app/changelog/page.js"],
];

for (const [name, file] of PAGES) {
  test(`${name}: exactly one primary CTA`, () => {
    const src = readFileSync(file, "utf8");
    const count = (src.match(/data-cta="primary"/g) || []).length;
    assert.equal(count, 1, `${file} has one primary CTA`);
  });
}

test("the primary CTA is a real link or button to a mail or exit action", () => {
  for (const [, file] of PAGES) {
    const src = readFileSync(file, "utf8");
    const at = src.indexOf('data-cta="primary"');
    const around = src.slice(Math.max(0, at - 200), at + 220);
    assert.match(around, /mailto:|href=\{mail\}|data-control="exit"|onClick/, `${file} CTA does something`);
  }
});
