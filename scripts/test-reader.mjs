/* Reader layout properties. Each names the bug it guards.
   Run: node --test scripts/test-reader.mjs */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import fc from "fast-check";

const shy = readFileSync(new URL("../app/shy.css", import.meta.url), "utf8");
const reader = readFileSync(new URL("../app/reader-mode/reader.css", import.meta.url), "utf8");
const view = readFileSync(new URL("../components/ReaderView.js", import.meta.url), "utf8");

// 6d59973e live: the fixed bottom corners `lab` and `mail` sat on the body line
// "Short-form for the global feed". The corners now sit inside a fixed band that
// paints the page's own ground behind them.
test("the bottom corners sit on a band, not on a word", () => {
  assert.match(shy, /body::after\s*\{[^}]*position:\s*fixed/);
  assert.match(shy, /height:\s*var\(--cb-band/);
  assert.match(shy, /background:\s*var\(--cb-ground/);
  assert.match(shy, /\.cb-bl,\s*\.cb-br\s*\{[^}]*bottom:\s*0/);
  fc.assert(
    fc.property(fc.constantFrom(".cb-bl", ".cb-br"), (corner) => shy.includes(corner)),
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
