/* R-344: home close mail focus ring bug fix.
   Run: node --test scripts/test-home-close-focus.mjs

   Invariants:
   - the contact close mail link has a visible 2px accent focus outline with 3px offset;
   - the link stays one link with the same mail target, no new link out;
   - existing hover/focus motion stays on with no reduced-motion downgrade. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const css = readFileSync(root + "app/home.css", "utf8");
const view = readFileSync(root + "components/HomeView.js", "utf8");

test("contact close mail has a visible focus ring and keeps its motion and single mail link", () => {
  const mailBlock = css.slice(css.indexOf(".ho-close-mail {"), css.indexOf(".ho-close-mail:hover"));
  assert.ok(mailBlock.length > 50, "close mail rule exists");
  assert.match(mailBlock, /transition:\s*transform[^;]*var\(--ho-ease\)[^;]*color[^;]*var\(--ed-ease\)/);
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  assert.match(view, /<a className="ho-close-mail" href=\{mail\}>/);
  assert.equal((view.match(/className="ho-close-mail"/g) || []).length, 1, "one close mail link only");
  const focusBodies = [...css.matchAll(/\.ho-close-mail:focus-visible\s*\{([^}]*)\}/g)].map((match) => match[1]);
  const ring = focusBodies.find((body) => /outline:\s*2px solid var\(--ed-accent\);/.test(body) && /outline-offset:\s*3px;/.test(body));
  assert.ok(ring, "close mail focus-visible rule carries a 2px accent outline with 3px offset");
});
