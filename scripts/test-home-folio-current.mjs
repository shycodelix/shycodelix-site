/* R-369: home section folio current-link semantics bug fix.
   Run: node --test scripts/test-home-folio-current.mjs

   Invariants:
   - the active folio anchor marks the current location with aria-current="location";
   - no generic aria-current="true" remains in the folio;
   - every folio anchor stays local (no new link out);
   - motion stays on: no reduced-motion downgrade in the folio block. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const folio = readFileSync(root + "components/HomeSectionFolio.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");

test("active folio anchor uses aria-current location; links stay local and motion stays on", () => {
  assert.match(folio, /aria-current=\{current \? "location" : undefined\}/);
  assert.doesNotMatch(folio, /aria-current=\{current \? "true" : undefined\}/);
  assert.equal((folio.match(/aria-current=/g) || []).length, 1, "one aria-current binding only");
  assert.match(folio, /href={`#\$\{section\.id\}`}/);
  assert.doesNotMatch(folio, /href=["'`]https?:|target="_blank"|window\.location|rel="noreferrer"/, "no outbound link");
  assert.doesNotMatch(folio + css.slice(css.indexOf("/* R-266: editorial home section folio")), /prefers-reduced-motion|animation:\s*none|transition:\s*none/);
});
