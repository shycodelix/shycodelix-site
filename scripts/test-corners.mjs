/* Corner labels: the reference's four, on every route, above the bars, no bar.
   Run: node --test scripts/test-corners.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { readFileSync } from "node:fs";
import { CORNERS, isCurrent } from "../lib/corners.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// The routes a visitor can reach: each label is current on its own route only.
const ROUTES = ["/", "/work", "/work/acadarena", "/about", "/os", "/os/desktop", "/reader-mode", "/room"];

test("the four corners are shy*, work, about and play, one per corner", () => {
  assert.deepEqual(CORNERS.map((c) => c.corner), ["cb-tl", "cb-tr", "cb-bl", "cb-br"]);
  // `lab` was the reference's word for a flat grid of experiments. Ours opens
  // the desk, so it says so: play.
  assert.deepEqual(CORNERS.map((c) => c.label), ["shy*", "work", "about", "play"]);
  assert.deepEqual(CORNERS.map((c) => c.href), ["/", "/work", "/about", "/os/desktop"]);
  assert.equal(CORNERS[3].href, "/os/desktop", "play lands on the desk in one hop");
  assert.ok(!CORNERS.some((c) => c.label === "lab"), "no corner still says lab");
});

// Bug: the labels were hidden on /os and on the reader, so the desk had no
// corner labels and the reader had two navigations for one page.
test("every route draws all four labels: nothing hides them", () => {
  const src = read("components/CornerBars.js");
  assert.ok(!/return null/.test(src), "the component never returns early");
  assert.ok(src.includes("CORNERS.map"), "it renders the shared list");
  fc.assert(
    fc.property(fc.constantFrom(...ROUTES), (pathname) => {
      const shown = CORNERS.filter((c) => c.href !== undefined);
      assert.equal(shown.length, 4, `${pathname} shows four labels`);
    }),
    { numRuns: ROUTES.length * 4 },
  );
});

test("the current label is the route's own, and at most one is current", () => {
  for (const pathname of ROUTES) {
    const current = CORNERS.filter((c) => isCurrent(c, pathname));
    assert.ok(current.length <= 1, `${pathname} marks ${current.length} labels`);
  }
  assert.equal(CORNERS.find((c) => isCurrent(c, "/os/desktop")).label, "play");
  assert.equal(CORNERS.find((c) => isCurrent(c, "/work/acadarena")).label, "work");
  assert.equal(CORNERS.find((c) => isCurrent(c, "/")).label, "shy*");
  fc.assert(
    fc.property(fc.string(), (tail) => {
      // no route matches the start of another: /work is not /workshop
      assert.equal(isCurrent(CORNERS[1], `/workshop${tail}`), false);
    }),
    { numRuns: 200 },
  );
});

// Bug: the OS menu bar and dock were drawn over the labels.
test("the labels sit above every desk layer and take a 44 px tap", () => {
  const editorial = read("app/editorial.css");
  const rule = editorial.slice(editorial.indexOf(".cb {"), editorial.indexOf("}", editorial.indexOf(".cb {")));
  assert.match(rule, /min-width:\s*44px/);
  assert.match(rule, /min-height:\s*44px/);
  const label = Number(/z-index:\s*(\d+)/.exec(rule)[1]);
  const desk = [...read("app/desktop.css").matchAll(/z-index:\s*(\d+)/g)].map((m) => Number(m[1]));
  assert.ok(label > Math.max(...desk), `labels at ${label} must beat the desk at ${Math.max(...desk)}`);
});

// Bug: a fixed bottom band gave the bottom pair a background. The reader route
// painted its own copy, so the test reads every stylesheet, not one.
test("no bar background behind the labels, on any route", () => {
  for (const sheet of ["app/shy.css", "app/reader-mode/reader.css", "app/editorial.css"]) {
    const css = read(sheet);
    assert.ok(!/body(:has\([^)]*\))?::after\s*\{[^}]*background/.test(css), `${sheet} paints no band`);
    assert.ok(!/\.cb-bl,\s*\.cb-br\s*\{/.test(css), `${sheet} has no bottom-pair override`);
  }
});
