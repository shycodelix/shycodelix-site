/**
 * Every caption clears 4.5:1, by arithmetic rather than by a photograph.
 *
 * A caption plate is `rgba(base, a)` under white text. The worst background it
 * can sit on is the brightest pixel a photograph can hold, which is white, so
 * the worst case is the plate composited over #fff — no screenshot needed.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const CSS = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

const lin = (k) => {
  const c = k / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => {
  const [hi, lo] = L(a) >= L(b) ? [L(a), L(b)] : [L(b), L(a)];
  return (hi + 0.05) / (lo + 0.05);
};

test("the caption scrim clears 4.5:1 over the brightest pixel a photo can hold", () => {
  const rule = CSS.match(/\.shot figcaption \{[^}]*\}/);
  assert.ok(rule, "the caption rule is where this test expects it");
  const stops = [...rule[0].matchAll(/rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/g)];
  assert.ok(stops.length >= 1, "the scrim is a column of rgba stops");
  for (const stop of stops) {
    const [, r, g, b, alpha] = stop;
    const a = Number(alpha);
    // The plate over pure white: the brightest background a caption can sit on.
    const over = [r, g, b].map((channel) => a * Number(channel) + (1 - a) * 255);
    const ratio = contrast([255, 255, 255], over);
    assert.ok(
      ratio >= 4.5,
      `a stop at alpha ${a} is ${ratio.toFixed(2)}:1 over white, under the 4.5:1 floor`,
    );
  }
});
