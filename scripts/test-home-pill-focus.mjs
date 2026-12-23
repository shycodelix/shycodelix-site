/* R-377: home primary CTA keyboard focus ring bug fix.
   Run: node --test scripts/test-home-pill-focus.mjs

   Invariants:
   - the primary CTA has a visible 2px accent focus outline with 3px offset;
   - it stays one primary mail CTA with no new link out;
   - existing CTA motion stays on with no reduced-motion downgrade. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const css = readFileSync(root + "app/home.css", "utf8");
const view = readFileSync(root + "components/HomeView.js", "utf8");

test("home primary CTA has a visible focus ring and keeps motion with no new link out", () => {
  assert.match(css, /\.ho-pill\s*\{[^}]*transition:\s*transform 300ms var\(--ho-ease\), background-color 300ms var\(--ho-ease\);/);
  assert.match(css, /@keyframes\s+ho-pill-nudge\s*\{/);
  assert.match(css, /animation:\s*ho-pill-nudge 5s ease-in-out infinite alternate;/);
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  assert.match(view, /<a className="ho-pill" href=\{mail\} data-cta="primary">/);
  assert.equal((view.match(/className="ho-pill"/g) || []).length, 1, "one primary CTA only");
  assert.equal((view.match(/data-cta="primary"/g) || []).length, 1, "one primary CTA marker only");
  const focusBodies = [...css.matchAll(/\.ho-pill:focus-visible\s*\{([^}]*)\}/g)].map((match) => match[1]);
  const ring = focusBodies.find((body) => /outline:\s*2px solid var\(--ed-accent\);/.test(body) && /outline-offset:\s*3px;/.test(body));
  assert.ok(ring, "primary CTA focus-visible rule carries a 2px accent outline with 3px offset");
});
