/* The motion rules, as tests that fail on the old code:
   - Home and Work honor reduced motion while the simulation remains independent.
   - ambient movement schedules one frame on scroll, writes transform
     only, and its arithmetic is bounded and monotonic.
   - `/lab` is a door to the desk, not a page.
   - the corner mark turns on the reading routes and not over the desk's glass.
   Each assertion names the commit it guards. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as fc from "fast-check";
import test from "node:test";
import { offsetFor } from "../lib/ambientMath.js";

const root = new URL("../", import.meta.url).pathname;

test("Home and Work settle without drifting or autoplay when reduced motion is requested", () => {
  const css=readFileSync(join(root,"app/yx-motion.css"),"utf8");
  const reduced=css.split("@media (prefers-reduced-motion: reduce)")[1];
  assert.ok(reduced);
  assert.match(reduced,/animation: none/);
  assert.match(reduced,/\.reveal/);
  assert.match(reduced,/\.ho-reel/);
  const controller=readFileSync(join(root,"components/MotionSwitch.js"),"utf8");
  assert.match(controller,/prefers-reduced-motion: reduce/);
  assert.match(controller,/video.pause\(\)/);
});

test("the motion system never lowers itself and has no reduce branch (67b6f710)", async () => {
  const { motionAllowed } = await import("../packages/motion/index.js");
  assert.equal(motionAllowed(), true);
  const src = readFileSync(join(root, "packages/motion/index.js"), "utf8");
  assert.doesNotMatch(src, /matchMedia\(|prefers-reduced-motion/);
});

test("ambient scroll schedules one frame and writes transform only", () => {
  const src = readFileSync(join(root, "components/Ambient.js"), "utf8");
  const callbacks = [...src.matchAll(/requestAnimationFrame\(([A-Za-z]+)\)/g)].map((m) => m[1]);
  assert.deepEqual(callbacks, ["update"], "one scheduler callback");
  const update = src.slice(src.indexOf("function update()"), src.indexOf("function schedule()"));
  assert.doesNotMatch(update, /requestAnimationFrame|schedule\(/, "do not enqueue another frame when the page is idle");
  assert.match(src, /addEventListener\("scroll", schedule, \{ passive: true \}/);
  assert.match(src, /\}, \[path\]\)/, "re-measure route changes");
  assert.match(src, /style\.transform = `translate3d\(/);
  assert.doesNotMatch(src, /style\.(width|height|top|left|margin) =/);
});

test("offsetFor stays inside its bounds and is monotonic in scroll", () => {
  fc.assert(
    fc.property(
      fc.double({ min: 0, max: 20000, noNaN: true }),
      fc.double({ min: 0, max: 20000, noNaN: true }),
      fc.double({ min: 1, max: 4000, noNaN: true }),
      fc.integer({ min: 200, max: 2000 }),
      (scrollY, top, height, vh) => {
        const v = offsetFor(scrollY, top, height, vh);
        assert.ok(v >= -1 && v <= 1, `bounded: ${v}`);
        assert.ok(offsetFor(scrollY + 1, top, height, vh) >= v, "monotonic");
      },
    ),
  );
});

test("an element centred in the viewport sits at rest", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: 9000, noNaN: true }), fc.integer({ min: 1, max: 3000 }), (top, height) => {
      const vh = 900;
      const scroll = top + height / 2 - vh / 2;
      assert.ok(Math.abs(offsetFor(scroll, top, height, vh)) < 1e-9);
    }),
  );
});

// An old /lab bookmark is a door, not a page: it forwards to the desk (aafb556d).
test("/lab forwards to the desk and is not a page", () => {
  const src = readFileSync(join(root, "app/lab/page.js"), "utf8");
  assert.match(src, /redirect\("\/play\?app=lab"\)/);
  assert.doesNotMatch(src, /<main|<section/);
});

test("the corner mark turns on the reading routes and never over the desk (ambient)", () => {
  const src = readFileSync(join(root, "components/CornerBars.js"), "utf8");
  // The desk owns /os itself now (the labels go to /os, not /os/desktop), so the
  // mark does not spin anywhere under it either.
  assert.match(src, /pathname\.startsWith\("\/os"\)/);
  assert.match(src, /onDesk \? "" : "amb-spin"/);
  const css = readFileSync(join(root, "app/ambient.css"), "utf8");
  assert.match(css, /ambSpin [\d.]+s linear infinite/);
});


test("secondary editorial pages each have original motion and a shared pause rule", () => {
  const field = readFileSync(join(root, "components/MotionField.js"), "utf8");
  const css = readFileSync(join(root, "app/yx-motion.css"), "utf8");
  assert.match(field, /className="yx-signature"/);
  for (const scene of ["about", "case", "links", "record"]) {
    assert.match(css, new RegExp(`\\[data-yx-scene="${scene}"\\] \\.yx-signature`));
  }
  assert.match(css, /\[data-yx-paused\][^\n]*\.yx-signature/);
  assert.match(css.split("@media (prefers-reduced-motion: reduce)")[1], /\.yx-signature/);
});
