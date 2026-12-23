/* R-283: ledger motion trace, third editorial motion piece on the home.
   Run: node --test scripts/test-home-trace.mjs

   Invariants:
   - one trace on the home, mounted inside the chapter ledger;
   - decorative only, so no new links and the six ledger links stay named;
   - sits on the ledger edge without changing flow height;
   - motion stays on shared tokens, no reduced-motion escape. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const ledger = readFileSync(root + "components/HomeChapterLedger.js", "utf8");
const trace = readFileSync(root + "components/HomeLedgerTrace.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");

test("home mounts exactly one ledger trace inside the chapter ledger", () => {
  assert.match(ledger, /import HomeLedgerTrace from "\.\/HomeLedgerTrace";/);
  assert.equal((ledger.match(/<HomeLedgerTrace\s*\/>/g) || []).length, 1);
  assert.match(trace, /className="ho-trace"/);
  assert.equal((trace.match(/className="ho-trace-bar"/g) || []).length, 3);
  assert.match(trace, /aria-hidden="true"/, "decorative trace is hidden from assistive tech");
});

test("ledger trace adds no links and keeps the six ledger names", () => {
  assert.doesNotMatch(trace, /<a\b|href=|Link\b/, "trace has no link");
  assert.equal((ledger.match(/aria-label=\{`Jump to \$\{section\.label\}`\}/g) || []).length, 1);
  assert.match(ledger, /SECTIONS\.map\(\(section\)/);
});

test("ledger trace layout stays absolute on the ledger edge with motion on tokens", () => {
  const start = css.indexOf("/* R-283: ledger motion trace");
  assert.ok(start > -1, "trace CSS block exists");
  const block = css.slice(start);
  assert.match(block, /\.ho-trace\s*\{[^}]*position:\s*absolute;/s);
  assert.match(block, /\.ho-trace\s*\{[^}]*height:\s*2px;/s);
  assert.match(block, /\.ho-trace-bar\s*\{[^}]*animation:\s*ho-trace-pulse\s+var\(--dur-base\)\s+var\(--ed-ease\)\s+infinite\s+alternate;/s);
  assert.match(block, /@keyframes\s+ho-trace-pulse/);
  assert.match(block, /@media \(max-width:\s*720px\)/);
  assert.doesNotMatch(block + trace, /prefers-reduced-motion|animation:\s*none|transition:\s*none|animation-play-state:\s*paused/);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/, "no colour literals in the trace block");
  assert.doesNotMatch(block, /position:\s*fixed/, "trace is not fixed");
});

test("property: every motion token in the trace block resolves to a defined token", () => {
  const start = css.indexOf("/* R-283: ledger motion trace");
  const block = css.slice(start);
  const editorial = readFileSync(root + "app/editorial.css", "utf8");
  const tokens = readFileSync(root + "app/tokens.css", "utf8");
  const defined = new Set();
  for (const source of [css, editorial, tokens]) {
    for (const match of source.matchAll(/--([a-z0-9-]+)\s*:/g)) defined.add(match[1]);
  }
  const used = [...block.matchAll(/var\(--([a-z0-9-]+)/g)].map((match) => match[1]);
  assert.ok(used.length >= 2, "the trace block uses motion tokens");
  for (const name of used) assert.ok(defined.has(name), `motion token --${name} must be defined`);
});
