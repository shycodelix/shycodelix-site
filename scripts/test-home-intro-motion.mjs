/* R-326: home intro statement rule motion piece.
   Run: node --test scripts/test-home-intro-motion.mjs

   Invariants:
   - the intro statement carries a pseudo-element rule sweep on shared tokens;
   - no new DOM, no link out, no flow height and no reduced-motion downgrade. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const css = readFileSync(root + "app/home.css", "utf8");
const view = readFileSync(root + "components/HomeView.js", "utf8");
const ledger = readFileSync(root + "components/HomeChapterLedger.js", "utf8");

function tokenFaults(source) {
  const editorial = readFileSync(root + "app/editorial.css", "utf8");
  const tokens = readFileSync(root + "app/tokens.css", "utf8");
  const defined = new Set();
  for (const sheet of [css, editorial, tokens]) {
    for (const match of sheet.matchAll(/--([a-z0-9-]+)\s*:/g)) defined.add(match[1]);
  }
  return [...source.matchAll(/var\(--([a-z0-9-]+)/g)].map((match) => match[1]).filter((name) => !defined.has(name));
}

test("intro statement rule sweep is a pseudo element with motion on shared tokens and no link out", () => {
  const block = css.slice(css.indexOf("/* R-326: intro statement rule sweep"));
  assert.ok(block.length > 100, "R-326 block exists");
  assert.match(block, /\.ho-intro \.ho-stmt\s*\{\s*position:\s*relative;\s*\}/);
  assert.match(block, /\.ho-intro \.ho-stmt::after\s*\{[^}]*content:\s*"";[^}]*position:\s*absolute;[^}]*width:\s*14%;[^}]*height:\s*2px;/s);
  assert.match(block, /animation:\s*ho-intro-rule\s+var\(--dur-base\)\s+var\(--ed-ease\)\s+infinite\s+alternate;/);
  assert.match(block, /@keyframes\s+ho-intro-rule\s*\{[\s\S]*translateX\(614%\)/);
  assert.doesNotMatch(block, /<a\b|href=|https?:\/\//, "the slide block adds no link");
  assert.doesNotMatch(ledger, /https?:\/\//, "ledger keeps no outbound link");
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|animation-play-state:\s*paused/);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, "no colour literals in the slide block");
  assert.doesNotMatch(block, /position:\s*fixed/);
  assert.deepEqual(tokenFaults(block), [], "intro slide uses only defined tokens");
  assert.match(view, /<Reveal as="section" className="ho-intro ed-sec--intro"/);
  assert.match(view, /className="ed-stmt ho-stmt"/);
});
