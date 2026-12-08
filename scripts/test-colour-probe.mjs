import { readFileSync } from "node:fs";
import test from "node:test";

/* ---------------------------------------------------------------------------
   The three colour parsers must not drift.

   The pixel-readback normaliser lives in three page functions that
   serialisation keeps apart — the audit's collector, its hover probe and the
   zone script's band read. Nothing can share the code across a
   `page.evaluate` boundary, so the check that dies when one copy drifts is
   normally the light sweep, halfway through a browser job. This suite reads
   the three sources instead and holds each copy to the shape that makes it
   honest: a sentinel is set before the value, the value is left on a
   one-pixel canvas, and the answer is read back out of the pixels — so every
   syntax arrives as sRGB bytes and an unparsable value leaves the sentinel.

   A copy that regresses to a `fillStyle` round-trip without a readback (the
   failure that painted the light reader near-black at 1.08:1), or to a plain
   digit-grab, fails here in under a second.
   --------------------------------------------------------------------------- */

const COPIES = [
  ["scripts/contrast-audit.mjs", "the collector's rgba"],
  ["scripts/zone-text-contrast.mjs", "the zone walk's parse"],
];

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("every normaliser copy sets the sentinel before the value", () => {
  for (const [file] of COPIES) {
    const source = read(file);
    const hits = source.match(/fillStyle = "#010203"/g) || [];
    assert.ok(hits.length >= 2, `${file} keeps ${hits.length} sentinel(s); the collector, its hover probe and the zone walk each need one`);
  }
});

test("every normaliser copy reads the answer back out of the pixels", () => {
  for (const [file] of COPIES) {
    const source = read(file);
    const sentinels = (source.match(/fillStyle = "#010203"/g) || []).length;
    const readbacks = (source.match(/getImageData\(0, 0, 1, 1\)/g) || []).length;
    assert.ok(readbacks >= sentinels, `${file} reads ${readbacks} answer(s) back for ${sentinels} sentinel(s) — a fillStyle left unread is the round-trip that lied`);
  }
});

test("no copy normalises by trusting the echoed string", () => {
  for (const [file] of COPIES) {
    const source = read(file);
    // The round-trip failure: `fillStyle = value` read back through
    // `fillStyle` (the property, not the pixels). The honest copies only ever
    // read `getImageData`.
    assert.doesNotMatch(source, /fillStyle[^;=]*=.*(ctx|probe)\.fillStyle/, `${file} must not read a colour back out of fillStyle`);
  }
});
