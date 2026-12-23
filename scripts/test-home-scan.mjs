/* R-291: ledger scan motion piece on the home ledger head.
   Run: node --test scripts/test-home-scan.mjs

   Invariants:
   - one scan pseudo element in the R-291 CSS block, decorative only;
   - no new DOM, no new link out, six ledger links stay named;
   - absolute against the ledger head with no flow height;
   - motion stays on shared tokens, no reduced-motion escape. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const ledger = readFileSync(root + "components/HomeChapterLedger.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");
const block = css.slice(css.indexOf("/* R-291: ledger scan"));

function tokenFaults(source) {
  const editorial = readFileSync(root + "app/editorial.css", "utf8");
  const tokens = readFileSync(root + "app/tokens.css", "utf8");
  const defined = new Set();
  for (const sheet of [css, editorial, tokens]) {
    for (const match of sheet.matchAll(/--([a-z0-9-]+)\s*:/g)) defined.add(match[1]);
  }
  return [...source.matchAll(/var\(--([a-z0-9-]+)/g)].map((match) => match[1]).filter((name) => !defined.has(name));
}

test("ledger scan adds no DOM and no new link out; six ledger links stay named", () => {
  assert.doesNotMatch(block, /<a\b|href=|https?:\/\//, "scan has no link");
  assert.equal((ledger.match(/aria-label=\{`Jump to \$\{section\.label\}`\}/g) || []).length, 1);
  assert.doesNotMatch(ledger, /https?:\/\//, "ledger has no outbound link");
});

test("ledger scan lays on the ledger head rule with motion on tokens", () => {
  assert.ok(block.length > 100, "R-291 block exists");
  assert.match(block, /\.ho-ledger-head\s*\{\s*position:\s*relative;\s*\}/);
  assert.match(block, /\.ho-ledger-head::after\s*\{[^}]*content:\s*"";[^}]*position:\s*absolute;[^}]*height:\s*1px;/s);
  assert.match(block, /animation:\s*ho-scan-slide\s+var\(--dur-base\)\s+var\(--ed-ease\)\s+infinite\s+alternate;/);
  assert.match(block, /@keyframes\s+ho-scan-slide\s*\{[\s\S]*translateX\(257%\)/);
  assert.doesNotMatch(block + ledger, /prefers-reduced-motion|animation:\s*none|transition:\s*none|animation-play-state:\s*paused/);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, "no colour literals in the scan block");
  assert.doesNotMatch(block, /position:\s*fixed/, "scan is not fixed");
});

test("property: scan tokens resolve; a mutated undefined token is caught", () => {
  const used = [...block.matchAll(/var\(--([a-z0-9-]+)/g)].map((match) => match[1]);
  assert.ok(used.length >= 2, "the scan block uses motion tokens");
  assert.deepEqual(tokenFaults(block), [], "current scan block uses only defined tokens");
  const broken = block.replace("var(--dur-base)", "var(--dur)");
  assert.deepEqual(tokenFaults(broken), ["dur"], "property catches the old undefined --dur bug");
});
