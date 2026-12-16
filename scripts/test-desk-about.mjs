/* ---------------------------------------------------------------------------
   R-013 #21 and #22 — the About plate, the clock, and the keyboard contract.

   The dialog's words and the layer's key handling are pure data, so they are
   tested here. The focus ring is asserted against the stylesheet that draws it;
   a computed style needs a browser, which this gate does not have, and the test
   says so rather than pretending.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { about, desktopBuild, LICENCES, PRODUCT, REPO } from "../lib/desktop/about.js";
import { FALLBACK_FOCUS, layerKey, pointOutside, returnTarget } from "../lib/desktop/focus.js";

test("the about dialog reads the version from the build and never from a string in this file", () => {
  const built = about({ version: "9.9.9", build: "abc1234" });
  console.log(`[#21] about: ${built.line}`);
  assert.equal(built.version, "9.9.9");
  assert.equal(built.build, "abc1234");
  assert.equal(built.product, PRODUCT);
  assert.ok(!built.line.includes("1.0.0"), "the package's own number is not baked in here");
});

test("a build that cannot name itself says dev and local, not a made-up version", () => {
  for (const junk of [{}, { version: "", build: "   " }, { version: null, build: 7 }]) {
    const plate = about(junk);
    assert.equal(plate.version, "dev");
    assert.equal(plate.build, "local");
  }
  assert.deepEqual(desktopBuild({}), { version: undefined, build: undefined });
  assert.deepEqual(desktopBuild({ SITE_VERSION: "9.9.9", SITE_BUILD: "abc1234" }), { version: "9.9.9", build: "abc1234" });
});

test("the plate names the licence file and one link, and nothing else", () => {
  const plate = about();
  console.log(`[#21] rows: ${plate.rows.map((row) => `${row.label}: ${row.value}`).join(" | ")}`);
  assert.equal(plate.rows.length, 3);
  assert.ok(plate.rows.find((row) => row.label === "Licence").value.includes(LICENCES));
  assert.equal(plate.link.href, REPO);
  assert.ok(plate.link.href.startsWith("https://github.com/shycodelix/"), "the link is the repository");
});

test("escape closes the top layer and hands focus back to what opened it", () => {
  assert.deepEqual(layerKey("Escape", { index: 1, count: 3 }), { close: true });
  assert.equal(returnTarget("#about-button"), "#about-button");
  assert.equal(returnTarget(""), FALLBACK_FOCUS);
  assert.equal(returnTarget(undefined), FALLBACK_FOCUS, "no opener means the page content, never nowhere");
});

test("tab wraps inside the dialog instead of leaving it", () => {
  assert.deepEqual(layerKey("Tab", { index: 0, count: 3 }), { index: 1 });
  assert.deepEqual(layerKey("Tab", { index: 2, count: 3 }), { index: 0 }, "Tab on the last control goes to the first");
  assert.deepEqual(layerKey("Tab", { shift: true, index: 0, count: 3 }), { index: 2 }, "Shift+Tab on the first goes to the last");
  assert.equal(layerKey("ArrowDown", { index: 0, count: 3 }), null, "the dialog does not use the arrow keys");
  assert.equal(layerKey("Tab", { index: 0, count: 0 }), null, "nothing to move between");
});

test("a pointer down outside closes the dialog and one inside does not", () => {
  const box = { x: 400, y: 300, w: 420, h: 240 };
  assert.equal(pointOutside(box, { x: 10, y: 10 }), true);
  assert.equal(pointOutside(box, { x: 500, y: 400 }), false);
  assert.equal(pointOutside(box, { x: 400, y: 300 }), false, "the corner counts as inside");
  assert.equal(pointOutside(box, { x: 820, y: 540 }), false, "the far corner counts as inside");
  assert.equal(pointOutside(box, { x: 821, y: 540 }), true);
  assert.equal(pointOutside(null, { x: 1, y: 1 }), true, "an unmeasured layer owns no click");
});

test("the stylesheet gives the desk's focusable controls a visible ring", () => {
  const css = readFileSync("app/desktop.css", "utf8");
  const rules = css.split("}");
  const ringFor = (selector) =>
    rules.some((rule) => rule.includes(selector) && rule.includes(":focus-visible") && /outline:\s*\d+px/.test(rule));
  for (const selector of [".mb-item", ".desk-dock-item", ".desk-win-menu", ".desk-plate"]) {
    assert.ok(ringFor(selector), `${selector} has a focus-visible rule with a pixel outline in app/desktop.css`);
  }
});
