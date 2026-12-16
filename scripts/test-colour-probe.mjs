import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

/* ---------------------------------------------------------------------------
   One colour readback, three callers, and nothing that drifts.

   The pixel-readback normaliser used to live in three page functions that
   serialisation kept apart — the audit's collector, its hover probe and the
   zone script's band read — and the check that died when one copy drifted
   was the light sweep, minutes into a browser job. `scripts/lib/page-colour.mjs`
   is now the one copy, installed into every page with `addInitScript`, so
   this suite holds the source of truth to the shape that makes it honest
   and holds every caller to delegating to it.

   A readback that regresses to a `fillStyle` round-trip without a pixel
   read (the failure that painted the light reader near-black at 1.08:1), a
   digit-grab, or a caller that re-declares its own inline copy fails here
   in under a second.
   --------------------------------------------------------------------------- */

const SOURCE = "scripts/lib/page-colour.mjs";
const CALLERS = ["scripts/contrast-audit.mjs", "scripts/zone-text-contrast.mjs"];

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("the shared readback sets the sentinel and reads the answer out of the pixels", () => {
  const source = read(SOURCE);
  assert.match(source, /fillStyle = "#010203"/, "the sentinel is what an unparsable value fails to overwrite");
  assert.match(source, /getImageData\(0, 0, 1, 1\)/, "the answer must come out of the pixels, not out of a string");
  assert.match(source, /if \(r === 1 && g === 2 && b === 3\) return \[\]/, "an unparsable value must leave the sentinel and read as nothing");
});

test("the shared readback never trusts an echoed fillStyle", () => {
  const source = read(SOURCE);
  assert.doesNotMatch(source, /probe\.fillStyle\s*;\s*probe\.fillStyle/, "reading a colour back out of the fillStyle property is the round-trip that lied");
});

test("every caller delegates to the installed readback instead of carrying a copy", () => {
  for (const file of CALLERS) {
    const source = read(file);
    assert.match(source, /page-colour\.mjs/, `${file} imports the one readback`);
    assert.match(source, /window\.__rdColour/, `${file} calls the installed parser`);
    // An inline re-declaration is a second copy, the thing this file exists
    // to stop: a canvas parser declared inside a page function.
    assert.doesNotMatch(source, /getContext\("2d"\)[^]*?fillStyle = "#010203"/, `${file} must not re-declare the inline parser`);
  }
});

test("the installed parser throws rather than measuring nothing", () => {
  for (const file of CALLERS) {
    const source = read(file);
    assert.match(source, /the colour readback was not installed/, `${file} must fail loudly when addInitScript did not run`);
  }
});
