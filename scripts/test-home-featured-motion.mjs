/* R-301: home featured reel motion piece and the ledger arrow motion-token fix.
   Run: node --test scripts/test-home-featured-motion.mjs

   Invariants:
   - .ho-ledger-go uses the defined --dur-fast token, not the undefined --dur;
   - the featured head carries a pseudo-element motion slide on shared tokens;
   - no new DOM, no link out and no reduced-motion downgrade. */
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

const ledgerGo = css.slice(css.indexOf(".ho-ledger-go"), css.indexOf(".ho-ledger-list a:hover"));

test("bug fix: ledger arrow motion uses the defined --dur-fast token, not undefined --dur", () => {
  assert.match(ledgerGo, /\.ho-ledger-go\s*\{[^}]*transition:\s*transform\s+var\(--dur-fast\)\s+var\(--ed-ease\);/s);
  assert.doesNotMatch(ledgerGo, /var\(--dur\)/, "the old undefined --dur token is gone");
  assert.deepEqual(tokenFaults(ledgerGo), [], "ledger arrow uses only defined tokens");
  const broken = ledgerGo.replace("var(--dur-fast)", "var(--dur)");
  assert.deepEqual(tokenFaults(broken), ["dur"], "property catches the old undefined --dur bug");
});

test("featured reel slide is a pseudo element with motion on shared tokens and no link out", () => {
  const block = css.slice(css.indexOf("/* R-301: featured reel slide"));
  assert.ok(block.length > 100, "R-301 block exists");
  assert.match(block, /\.ho-featured-head\s*\{\s*position:\s*relative;\s*\}/);
  assert.match(block, /\.ho-featured-head::after\s*\{[^}]*content:\s*"";[^}]*position:\s*absolute;[^}]*width:\s*20%;[^}]*height:\s*2px;/s);
  assert.match(block, /animation:\s*ho-reel-slide\s+var\(--dur-base\)\s+var\(--ed-ease\)\s+infinite\s+alternate;/);
  assert.match(block, /@keyframes\s+ho-reel-slide\s*\{[\s\S]*translateX\(400%\)/);
  assert.doesNotMatch(block, /<a\b|href=|https?:\/\//, "the slide block adds no link");
  assert.doesNotMatch(ledger, /https?:\/\//, "ledger keeps no outbound link");
  assert.doesNotMatch(block, /prefers-reduced-motion|animation:\s*none|animation-play-state:\s*paused/);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, "no colour literals in the slide block");
  assert.doesNotMatch(block, /position:\s*fixed/);
  assert.deepEqual(tokenFaults(block), [], "featured slide uses only defined tokens");
  assert.match(view, /<h2 className="ed-head ho-head ho-featured-head">/);
});
