/* R-361: home footer link keyboard focus ring bug fix.
   Run: node --test scripts/test-home-footer-focus.mjs

   Invariants:
   - footer links have a visible 2px accent focus outline with 3px offset;
   - the footer keeps its one mail link, four social links and three internal
     links, with no new link out;
   - existing link motion stays on with no reduced-motion downgrade. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const css = readFileSync(root + "app/home.css", "utf8");
const view = readFileSync(root + "components/HomeView.js", "utf8");

test("footer links have a visible focus ring and keep motion on with no new links", () => {
  assert.match(css, /\.ho-foot-links a\s*\{[^}]*transition:\s*color 260ms var\(--ed-ease\), border-color 260ms var\(--ed-ease\);/);
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  assert.match(view, /<div className="ho-foot-links">\n\s*<a href=\{mail\}>\{HOME_EMAIL\}<\/a>\n\s*\{socialLinks\.slice\(0, 4\)\.map\(\(\[label, href\]\) => \(\n\s*<a key=\{label\} href=\{href\} target="_blank" rel="noreferrer">\{label\}<\/a>\n\s*\)\)\}\n\s*<Link href="\/work">work<\/Link>\n\s*<Link href="\/about">about<\/Link>\n\s*<Link href="\/play">play<\/Link>/);
  const footer = view.slice(view.indexOf('<div className="ho-foot-links">'), view.indexOf("</footer>"));
  assert.equal((footer.match(/<a[\s>]/g) || []).length, 2, "mail and mapped social anchors only in footer source");
  const focusBodies = [...css.matchAll(/\.ho-foot-links a:focus-visible\s*\{([^}]*)\}/g)].map((match) => match[1]);
  const ring = focusBodies.find((body) => /outline:\s*2px solid var\(--ed-accent\);/.test(body) && /outline-offset:\s*3px;/.test(body));
  assert.ok(ring, "footer link focus-visible rule carries a 2px accent outline with 3px offset");
});
