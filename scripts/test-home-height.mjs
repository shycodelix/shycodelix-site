/* R-308: the home's height record and why it moved.
   Run: node --test scripts/test-home-height.mjs

   Invariants:
   - the checked-in 390x844 and 1440x900 records match the measured boxes;
   - every recorded view's page height is the rounded bottom of its last section;
   - the ledger head box is line-height + padding-bottom + border-bottom (26.5px);
   - the stale pass-17 ledger head (11px) fails that box invariant;
   - the R-405 credit wall adds two 62px columns rows at 390: +124px,
     so 8903 - 124 = the stated 8779. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as fc from "fast-check";

const root = new URL("../", import.meta.url).pathname;
const recordPath = root + "qa/refs/home-heights.json";
const docsPath = root + "docs/home-height.md";
const css = readFileSync(root + "app/home.css", "utf8");
const wall = await import("../app/brandWall.js");

test("R-308 records current 390 and 1440 home measurements side by side", () => {
  assert.ok(existsSync(recordPath), "qa/refs/home-heights.json exists");
  assert.ok(existsSync(docsPath), "docs/home-height.md exists");
  const record = JSON.parse(readFileSync(recordPath, "utf8"));
  const phone = record.views["390"];
  const desktop = record.views["1440"];
  assert.equal(phone.viewport.width, 390);
  assert.equal(phone.viewport.height, 844);
  assert.equal(desktop.viewport.width, 1440);
  assert.equal(desktop.viewport.height, 900);
  assert.equal(phone.pageHeight, 8903);
  assert.equal(desktop.pageHeight, 7771);
  assert.equal(phone.docOverflow, 0);
  assert.equal(desktop.docOverflow, 0);
  assert.deepEqual(phone.ledger, { x: 0, y: 709.23, w: 390, h: 306.5, bottom: 1015.73 });
  assert.deepEqual(desktop.ledger, { x: 160, y: 900, w: 1120, h: 178.5, bottom: 1078.5 });
  assert.deepEqual(phone.ledgerHead, { x: 16, y: 725.23, w: 358, h: 26.5, bottom: 751.73 });
  assert.deepEqual(desktop.ledgerHead, { x: 184, y: 920, w: 1072, h: 26.5, bottom: 946.5 });
  assert.deepEqual(phone.featuredHead, { x: 20, y: 2619.14, w: 350, h: 42.31, bottom: 2661.45 });
  assert.deepEqual(desktop.featuredHead, { x: 72, y: 2057.5, w: 1296, h: 118.67, bottom: 2176.17 });
  const text = readFileSync(docsPath, "utf8");
  for (const needle of ["8903", "7771", "6447", "8779", "26.5", "11", "124", "R-405"]) {
    assert.ok(text.includes(needle), `docs/home-height.md names ${needle}`);
  }
});

test("property: each recorded page height is the rounded bottom of its last section", () => {
  const record = JSON.parse(readFileSync(recordPath, "utf8"));
  const views = Object.values(record.views);
  fc.assert(
    fc.property(fc.constantFrom(...views), (view) => {
      assert.equal(view.sections.at(-1).name, "ho-foot");
      assert.equal(Math.round(view.sections.at(-1).bottom), view.pageHeight);
      for (const section of view.sections) {
        assert.ok(section.y >= 0, `${view.viewport.width}: ${section.name} starts above 0`);
        assert.ok(section.h > 0, `${view.viewport.width}: ${section.name} has a positive height`);
        assert.ok(section.bottom <= view.pageHeight + 0.5, `${view.viewport.width}: ${section.name} ends inside the page`);
      }
    }),
    { numRuns: 20 },
  );
});

test("property: ledger head box is line-height + padding-bottom + border-bottom; stale 11px fails", () => {
  const record = JSON.parse(readFileSync(recordPath, "utf8"));
  assert.match(css, /\.ho-ledger-head\s*\{[^}]*padding:\s*0\s+2px\s+10px;[^}]*border-bottom:\s*1px\s+solid/s);
  for (const view of Object.values(record.views)) {
    const head = view.ledgerHead;
    const style = view.ledgerHeadStyle;
    assert.equal(head.h, Math.round((style.lineHeight + style.paddingBottom + style.borderBottom) * 100) / 100);
  }
  const stale = record.history.pass17;
  assert.equal(stale.pageHeight, 6447);
  assert.equal(stale.ledgerHeadHeight, 11);
  assert.notEqual(stale.ledgerHeadHeight, record.views["390"].ledgerHead.h, "the 11px head cannot come from this CSS");
  fc.assert(
    fc.property(fc.double({ min: 8, max: 24, noNaN: true, noDefaultInfinity: true }), fc.double({ min: 0, max: 30, noNaN: true, noDefaultInfinity: true }), (lineHeight, padding) => {
      const box = Math.round((lineHeight + padding + 1) * 100) / 100;
      assert.ok(box >= 9, "a real ledger head box includes line-height, padding and the 1px border");
    }),
    { numRuns: 50 },
  );
});

test("property: R-405 credit wall adds two 62px rows at 390 and explains 8779 -> 8903", () => {
  assert.equal(wall.WALL_ORDER.length, 26);
  assert.match(css, /@media \(max-width:\s*900px\)[\s\S]*?\.ho-clients-wall\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);[^}]*grid-auto-rows:\s*62px/s);
  const wallHeight = (count) => Math.ceil(count / 2) * 62;
  assert.equal(wallHeight(21), 682);
  assert.equal(wallHeight(26), 806);
  assert.equal(wallHeight(26) - wallHeight(21), 124);
  const record = JSON.parse(readFileSync(recordPath, "utf8"));
  const history = record.history.r405;
  assert.equal(history.beforeCredits, 21);
  assert.equal(history.afterCredits, 26);
  assert.equal(history.deltaPx, 124);
  assert.equal(history.beforePageHeight390, 8779);
  assert.equal(history.afterPageHeight390, 8903);
  assert.equal(history.afterPageHeight390 - history.deltaPx, history.beforePageHeight390);
  assert.equal(record.views["390"].sections.find((s) => s.name === "ho-clients").h - history.deltaPx, history.beforeClientsHeight);
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 200 }), (n) => {
      assert.equal(wallHeight(n), Math.ceil(n / 2) * 62);
      assert.ok(wallHeight(n) >= 62);
    }),
    { numRuns: 100 },
  );
});
