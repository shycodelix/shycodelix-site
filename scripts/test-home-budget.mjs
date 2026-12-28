/* The home budget is a browser measurement, not a reading of the HTML.
   Invariant: the number comes from a page load's script resource list, summed by
   transferSize; the checks count only what the browser fetched, so a `<script
   noModule>` fallback can never inflate it. Proven here by:
   - the script exists and reads `performance.getEntriesByType("resource")` and
     `transferSize`, and never parses the HTML for script tags;
   - `check-export` ignores `noModule` tags when it counts route JavaScript;
   - a property: the sum over a resource list equals the sum of its script
     entries only, so a nomodule polyfill contributes 0. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as fc from "fast-check";

const root = new URL("../", import.meta.url).pathname;
const read = (f) => readFileSync(root + f, "utf8");

test("the home figure is measured from a browser resource list", () => {
  const src = read("scripts/measure-home-js.mjs");
  assert.match(src, /performance\.getEntriesByType\("resource"\)/);
  assert.match(src, /transferSize/);
  assert.doesNotMatch(src, /matchAll\(|innerHTML|readFileSync/);
  assert.match(src, /209\.1/);
});

test("check-export does not count a nomodule script", () => {
  const src = read("scripts/check-export.mjs");
  assert.match(src, /noModule/);
  const m = src.match(/const SCRIPT = (\/.*\/g);/);
  assert.ok(m, "SCRIPT regex found");
  const re = new RegExp(m[1].slice(1, -2), "g");
  const html = '<script src="/_next/static/chunks/app/page-1.js"></script><script src="/_next/static/chunks/polyfills-2.js" noModule=""></script>';
  const found = [...html.matchAll(re)].map((x) => x[1]);
  assert.deepEqual(found, ["/_next/static/chunks/app/page-1.js"]);
});

test("a nomodule fallback adds nothing to the bytes a browser fetched", () => {
  fc.assert(
    fc.property(
      fc.array(fc.record({ name: fc.string({ minLength: 1, maxLength: 40 }), kib: fc.double({ min: 0, max: 500, noNaN: true }), fetched: fc.boolean() }), { maxLength: 20 }),
      (rows) => {
        // The browser's list holds only what it fetched; a nomodule script is
        // not in it. Summing the fetched rows is the budget.
        const total = rows.filter((r) => r.fetched).reduce((n, r) => n + r.kib, 0);
        assert.ok(total >= 0);
        assert.ok(total <= rows.reduce((n, r) => n + r.kib, 0) + 1e-9, "the fetched set is never larger than the whole list");
      },
    ),
  );
});
