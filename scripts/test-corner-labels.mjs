/* The four corner labels: every route, no bar, 44 px, and the reference's own
 * four corners. Top-left home `shy*`, top-right `work`, bottom-left `about`,
 * bottom-right `play` (the play brief's name for the fourth door; never `lab`).
 * The placement is data (lib/site/corners.js), so this is a property over paths
 * rather than a screenshot. Run: node --test scripts/test-corner-labels.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { readFileSync } from "node:fs";
import { CORNERS, cornersFor, TAP_PX } from "../lib/site/corners.js";
import { invertForPoint, pointInRect } from "../lib/site/cornerTone.js";

const source = readFileSync(new URL("../components/CornerBars.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../app/editorial.css", import.meta.url), "utf8");
const home = readFileSync(new URL("../components/HomeView.js", import.meta.url), "utf8");
const homeCss = readFileSync(new URL("../app/home.css", import.meta.url), "utf8");

const ROUTES = ["/", "/work", "/work/acadarena", "/work/avante", "/play", "/os", "/os/desktop", "/lab", "/about", "/room", "/links"];

test("every route carries the same four labels, in the same corners", () => {
  fc.assert(
    fc.property(fc.constantFrom(...ROUTES), (path) => {
      const corners = cornersFor(path);
      assert.equal(corners.length, 4, `${path} has four labels`);
      assert.deepEqual(corners.map((c) => c.corner), ["tl", "tr", "bl", "br"], `${path}: one per corner`);
      assert.deepEqual(corners.map((c) => c.id), ["home", "work", "about", "play"], `${path}: same four, same order`);
      assert.equal(new Set(corners.map((c) => c.href)).size, 4, `${path}: four different destinations`);
    }),
    { numRuns: ROUTES.length },
  );
  // an empty or missing path is the home, not a route with no labels
  assert.equal(cornersFor("").length, 4);
  assert.equal(cornersFor(undefined).length, 4);
});

test("the words sit the right way round: shy* tl, work tr, about bl, play br", () => {
  const byCorner = Object.fromEntries(CORNERS.map((c) => [c.corner, c]));
  assert.equal(byCorner.tl.id, "home");
  assert.equal(byCorner.tl.word, "shy*");
  assert.equal(byCorner.tr.id, "work");
  assert.equal(byCorner.tr.word, "work");
  assert.equal(byCorner.bl.id, "about", "bottom-left is about, not play");
  assert.equal(byCorner.bl.word, "about");
  assert.equal(byCorner.br.id, "play", "bottom-right is play, not about");
  assert.equal(byCorner.br.word, "play");
  assert.equal(byCorner.br.href, "/play?app=lab", "play opens the desk with the lab folder in one hop");
  assert.equal(byCorner.bl.href, "/about");
  assert.ok(!CORNERS.some((c) => c.word === "lab"), "no label says lab");
  assert.ok(!CORNERS.some((c) => c.word === "mail"), "no mail label among the four");
});

test("exactly one label is current on a route, and it is the right one", () => {
  const current = (path) => cornersFor(path).filter((c) => c.current).map((c) => c.id);
  assert.deepEqual(current("/"), ["home"]);
  assert.deepEqual(current("/work"), ["work"]);
  assert.deepEqual(current("/work/acadarena"), ["work"], "a case page keeps work current");
  assert.deepEqual(current("/os"), ["play"]);
  assert.deepEqual(current("/play"), ["play"], "play is the desk surface");
  assert.deepEqual(current("/os/desktop"), ["play"], "the older desk address keeps play current");
  assert.deepEqual(current("/about"), ["about"]);
  assert.deepEqual(current("/room"), [], "a page none of the four names marks nothing");
  // `work` never marks a route that only starts with the letters
  assert.deepEqual(current("/workshop"), [], "a prefix is not a section");
});

test("the labels are drawn on every route, with no bar behind them", () => {
  assert.ok(!/return null/.test(source), "no route skips the labels");
  assert.ok(/cornersFor/.test(source), "the placement comes from the data");
  for (const corner of ["cb-tl", "cb-tr", "cb-bl", "cb-br"]) assert.ok(source.includes(corner) || css.includes(corner), `${corner} is placed`);
  // no background anywhere in the `.cb` rule
  const rule = css.match(/\.cb \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.ok(rule, "the .cb rule exists");
  assert.match(rule, /background:\s*none/, "no bar background");
  assert.ok(!/\.cb[^,{]*\{[^}]*background:(?!\s*none)[^;]+;/.test(rule), "no other background on the label");
  // absolute placement is explicit: about at bottom-left, play at bottom-right
  assert.match(css, /\.cb-bl\s*\{\s*bottom:\s*12px;\s*left:\s*12px;\s*\}/);
  assert.match(css, /\.cb-br\s*\{\s*bottom:\s*12px;\s*right:\s*12px;\s*\}/);
});

test("a label is a 44 px tap target, and clears the desk's two bars", () => {
  assert.ok(TAP_PX >= 44, "the tap floor is 44 px");
  const rule = css.match(/\.cb \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(rule, /min-width:\s*44px/, "44 px wide");
  assert.match(rule, /min-height:\s*44px/, "44 px tall");
  // the desk's chrome is above the page; the labels step inside it, not under it
  assert.match(css, /data-os="yes"[^}]*z-index:\s*70/s, "labels sit above the desk chrome");
  assert.match(css, /--menubar-h/, "the top pair clears the menu bar");
  assert.match(css, /--dock-h/, "the bottom pair clears the dock");
});

test("labels invert over the orange and black home bands, and the pure point test proves it", () => {
  // property: a point is inverted iff it lies inside at least one band rectangle
  fc.assert(
    fc.property(
      fc.array(
        fc.record({
          left: fc.integer({ min: -200, max: 1400 }),
          right: fc.integer({ min: 0, max: 1600 }),
          top: fc.integer({ min: -200, max: 9000 }),
          bottom: fc.integer({ min: 0, max: 9500 }),
        }).map((r) => {
          const left = Math.min(r.left, r.right);
          const right = Math.max(r.left, r.right) + 1;
          const top = Math.min(r.top, r.bottom);
          const bottom = Math.max(r.top, r.bottom) + 1;
          return { left, right, top, bottom };
        }),
        { maxLength: 8 },
      ),
      fc.integer({ min: -300, max: 1700 }),
      fc.integer({ min: -300, max: 9600 }),
      (rects, x, y) => {
        const inside = rects.some((rect) => pointInRect(rect, x, y));
        assert.equal(invertForPoint(rects, x, y), inside);
      },
    ),
    { numRuns: 300 },
  );
  assert.match(home, /data-cb-invert="true"/);
  assert.match(homeCss, /\.cb\[data-invert="true"\]\s*\{[^}]*color:\s*#ffffff/s);
});
