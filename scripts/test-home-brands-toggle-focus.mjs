/* R-353: home brand ticker button keyboard focus ring bug fix.
   Run: node --test scripts/test-home-brands-toggle-focus.mjs

   Invariants:
   - the brand ticker toggle has a visible 2px accent focus outline with 3px offset;
   - the ticker keeps its single button, no link out, and motion stays on with no
     reduced-motion downgrade. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const css = readFileSync(root + "app/home.css", "utf8");
const view = readFileSync(root + "components/BrandTicker.js", "utf8");

test("brand ticker toggle has a visible focus ring and keeps motion on with no link out", () => {
  assert.match(css, /\.ho-brands-track\s*\{[^}]*animation:\s*ho-marquee 34s linear infinite;/);
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  assert.match(view, /<button className="ho-brands-toggle" type="button" aria-pressed=\{paused\} onClick=\{\(\) => setPaused\(!paused\)\}>/);
  assert.equal((view.match(/className="ho-brands-toggle"/g) || []).length, 1, "one brand ticker button only");
  assert.equal((view.match(/<a[\s>]/g) || []).length, 0, "no link out added in the ticker");
  const focusBodies = [...css.matchAll(/\.ho-brands-toggle:focus-visible\s*\{([^}]*)\}/g)].map((match) => match[1]);
  const ring = focusBodies.find((body) => /outline:\s*2px solid var\(--ed-accent\);/.test(body) && /outline-offset:\s*3px;/.test(body));
  assert.ok(ring, "brand ticker focus-visible rule carries a 2px accent outline with 3px offset");
});
