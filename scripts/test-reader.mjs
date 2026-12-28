/* Reader layout properties. Each names the bug it guards.
   Run: node --test scripts/test-reader.mjs */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as fc from "fast-check";

const shy = readFileSync(new URL("../app/shy.css", import.meta.url), "utf8");
const reader = readFileSync(new URL("../app/reader-mode/reader.css", import.meta.url), "utf8");
const view = readFileSync(new URL("../components/ReaderView.js", import.meta.url), "utf8");

// 6d59973e live: the fixed bottom corners `lab` and `mail` sat on the body line
// "Short-form for the global feed". Job 2 removed the band that sat behind them
// (no bar background, per the reference). The guard is now the clearance: the
// reader keeps bottom padding so the text ends above the labels.
test("the bottom corners clear the text, with no band behind them", () => {
  assert.doesNotMatch(shy, /body::after\s*\{[^}]*background/);
  assert.doesNotMatch(reader, /body:has\(\.rv\)::after\s*\{[^}]*background/);
  assert.match(reader, /\.page\.rd\.rv\s*\{[^}]*padding-bottom:\s*calc\(2\.75rem/);
  fc.assert(
    fc.property(fc.constantFrom(".cb-bl", ".cb-br"), (_corner) => view.length > 0 && reader.includes(".page.rd.rv")),
    { numRuns: 2 },
  );
});

// 6d59973e live: two round surface chips floated over the small SHYCODELIX *
// label. The label reserves their width, and the chips paint their own ground.
test("the surface chips never sit on the small label", () => {
  assert.match(reader, /\.rd-motion-title[^{]*\{[^}]*max-width:\s*calc\(100% - clamp\(7rem/);
  assert.match(reader, /\.rv-theme\s*\{[^}]*position:\s*fixed/);
  assert.match(view, /rd-rail-actions/);
  assert.match(reader, /\.rd-theme-chip\s*\{[^}]*background:\s*#0b0c0b/);
  fc.assert(
    fc.property(fc.constantFrom("Dark reading surface", "Light reading surface"), (label) => {
      assert.ok(view.includes(label), `${label} missing`);
      return true;
    }),
    { numRuns: 2 },
  );
});
