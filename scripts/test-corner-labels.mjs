/* The four corner labels: every route, no bar, 44 px, and the reference's own
 * four words. The placement is data (lib/site/corners.js), so this is a property
 * over paths rather than a screenshot. Run: node --test scripts/test-corner-labels.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { readFileSync } from "node:fs";
import { CORNERS, cornersFor, TAP_PX } from "../lib/site/corners.js";

const source = readFileSync(new URL("../components/CornerBars.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../app/editorial.css", import.meta.url), "utf8");

const ROUTES = ["/", "/work", "/work/acadarena", "/work/avante", "/os", "/os/desktop", "/lab", "/about", "/room", "/links"];

test("every route carries the same four labels, in the same corners", () => {
  fc.assert(
    fc.property(fc.constantFrom(...ROUTES), (path) => {
      const corners = cornersFor(path);
      assert.equal(corners.length, 4, `${path} has four labels`);
      assert.deepEqual(corners.map((c) => c.corner), ["tl", "tr", "bl", "br"], `${path}: one per corner`);
      assert.deepEqual(corners.map((c) => c.id), ["home", "work", "play", "about"], `${path}: same four, same order`);
      assert.equal(new Set(corners.map((c) => c.href)).size, 4, `${path}: four different destinations`);
    }),
    { numRuns: ROUTES.length },
  );
  // an empty or missing path is the home, not a route with no labels
  assert.equal(cornersFor("").length, 4);
  assert.equal(cornersFor(undefined).length, 4);
});

test("the labels go to the routes they name", () => {
  const href = Object.fromEntries(CORNERS.map((c) => [c.id, c.href]));
  assert.equal(href.home, "/");
  assert.equal(href.work, "/work");
  assert.match(href.play, /^\/os\/desktop\/?\?app=lab$/, "play opens the desk with the lab folder in one hop");
  assert.equal(href.about, "/about");
  // the reference's fourth label is `about` (yanxinzhang.com, read 2026-12-14);
  // a mail link was ours, and it is not one of the four
  assert.equal(CORNERS.find((c) => c.id === "about").word, "about");
  assert.ok(!CORNERS.some((c) => c.word === "mail"), "no mail label among the four");
  assert.ok(!CORNERS.some((c) => c.word === "lab"), "the label is play, not lab");
});

test("exactly one label is current on a route, and it is the right one", () => {
  const current = (path) => cornersFor(path).filter((c) => c.current).map((c) => c.id);
  assert.deepEqual(current("/"), ["home"]);
  assert.deepEqual(current("/work"), ["work"]);
  assert.deepEqual(current("/work/acadarena"), ["work"], "a case page keeps work current");
  assert.deepEqual(current("/os"), ["play"]);
  assert.deepEqual(current("/os/desktop"), ["play"], "the desk keeps play current");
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
