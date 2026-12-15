/* The home reveal settles once and stays visible.
   Run: node --test scripts/test-home-reveal.mjs

   The bug this guards: `Reveal` used to toggle `in` with intersection, so a
   section that scrolled out of view lost `in` and went back to opacity 0 (or
   froze mid-transition). The contract is now monotone: once a reveal section
   has been mounted, loaded, reloaded or restored from history, its `in` class
   is present for good. Every reveal section on the home is in the same list,
   and the stylesheet has no reduced-motion branch. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { REVEAL_IN, nextReveal, shouldShow } from "../lib/site/revealState.js";

const root = new URL("../", import.meta.url).pathname;
const reveal = readFileSync(root + "components/Reveal.js", "utf8");
const view = readFileSync(root + "components/HomeView.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");
const globals = readFileSync(root + "app/globals.css", "utf8");
const page = readFileSync(root + "app/page.js", "utf8");
const cursor = readFileSync(root + "components/Cursor.js", "utf8");

const HOME_REVEAL_SECTIONS = [
  "ho-intro",
  "ho-play-sec",
  "ho-featured",
  "ho-what",
  "ho-clients",
  "ho-close",
  "ho-foot",
];

test("reveal state is monotone: once visible, no later event hides it", () => {
  const events = fc.constantFrom("mount", "load", "reload", "pageshow", "popstate", "intersect", "leave", "scroll", "resize");
  fc.assert(
    fc.property(fc.array(events, { maxLength: 80 }), (sequence) => {
      let state = { in: false };
      for (const event of sequence) {
        const before = state.in;
        state = nextReveal(state, event);
        if (before) assert.equal(state.in, true, `event ${event} un-hid a revealed section`);
      }
      if (sequence.some((event) => event === "mount" || event === "load" || event === "reload" || event === "pageshow" || event === "popstate")) {
        assert.equal(state.in, true, "a loaded, mounted, reloaded or restored page is visible");
      }
    }),
    { numRuns: 500 },
  );
  // A leave event alone must never change the resting state.
  assert.deepEqual(nextReveal({ in: true }, "leave"), { in: true });
  assert.deepEqual(nextReveal({ in: false }, "leave"), { in: false });
  assert.equal(shouldShow("pageshow"), true);
  assert.equal(shouldShow("leave"), false);
});

test("Reveal adds in and never removes it, and restores it on pageshow/popstate", () => {
  assert.match(reveal, /classList\.add\((?:"in"|REVEAL_IN)\)/, "Reveal adds in");
  assert.doesNotMatch(reveal, /classList\.toggle\(/, "Reveal never toggles the class on intersection");
  assert.doesNotMatch(reveal, /classList\.remove\(/, "Reveal never removes the class");
  assert.doesNotMatch(reveal, /isIntersecting/, "visibility does not depend on the observer leaving the viewport");
  assert.match(reveal, /pageshow/, "back/forward cache restores visibility");
  assert.match(reveal, /popstate/, "history navigation restores visibility");
  assert.match(reveal, /REVEAL_IN/, "Reveal reads the shared state constant");
});

test("every home reveal section reaches opacity 1 in CSS, with no reduced-motion branch", () => {
  assert.match(globals, /\.reveal\s*\{[^}]*opacity:\s*0[^}]*transition:\s*opacity/s);
  assert.match(globals, /\.reveal\.in\s*\{[^}]*opacity:\s*1/s);
  assert.doesNotMatch(view + css + reveal + globals, /prefers-reduced-motion/);
  const at = HOME_REVEAL_SECTIONS.map((name) => view.indexOf(`className="${name}`));
  at.forEach((index, i) => assert.ok(index > -1, `${HOME_REVEAL_SECTIONS[i]} is in HomeView`));
  for (const name of HOME_REVEAL_SECTIONS) {
    assert.ok(new RegExp(`<Reveal[^>]*className="${name}`).test(view), `${name} is wrapped in Reveal`);
  }
  assert.equal((view.match(/<Reveal\b/g) || []).length, HOME_REVEAL_SECTIONS.length, "exactly the seven reveal sections use Reveal");
});

test("the home no longer mounts Lenis/GSAP scroll loops or a per-frame GSAP cursor ticker", () => {
  assert.doesNotMatch(page, /SmoothScroll|ReactLenis|LenisGsap/, "home scrolls natively; no Lenis/ScrollTrigger wheel hijack");
  assert.match(page, /<HomeView\s*\/>/, "home renders HomeView directly");
  assert.doesNotMatch(cursor, /onGsapTick|gsap/, "cursor does not keep the GSAP ticker alive");
});
