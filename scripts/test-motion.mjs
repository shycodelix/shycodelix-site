/* ---------------------------------------------------------------------------
   The springs, and the stylesheet they generate.

   Rune's tokens are numbers with a shape: `(response, bounce)`, unit mass. These
   tests assert the shape (a critically damped token never overshoots, a bouncy
   one does, every easing starts at 0 and ends at 1) and that the generated CSS
   is the one the token source would write today.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  SPRINGS,
  linearEasing,
  springCss,
  springDuration,
  springOf,
  springTokens,
  springValue,
} from "../lib/motion.js";
import { accentRamp, tokensCss } from "../lib/runeTokens.js";

test("the token names are Rune's, and every one is a spring", () => {
  assert.deepEqual(Object.keys(SPRINGS).sort(), [
    "camera", "drift", "glide", "instant", "lead", "morph", "pop", "reflow", "settle", "snap",
  ]);
  for (const [name, spring] of Object.entries(SPRINGS)) {
    assert.ok(spring.response > 0 && spring.response < 2, `${name} has a response in seconds`);
    assert.ok(spring.bounce >= 0 && spring.bounce < 0.5, `${name} has a bounce a person can feel`);
  }
  const { omega, zeta } = springOf(SPRINGS.pop);
  assert.ok(omega > 20 && zeta < 1, "a bouncy token is underdamped");
});

test("a spring starts still, and a damped one settles without overshooting", () => {
  assert.equal(springValue(SPRINGS.snap, 0), 0);
  let previous = -1;
  for (let t = 0.002; t <= 1.2; t += 0.004) {
    const value = springValue(SPRINGS.snap, t);
    assert.ok(value >= previous - 1e-6, `snap does not come back down at ${t.toFixed(3)}s`);
    assert.ok(value <= 1 + 1e-9, `snap never overshoots at ${t.toFixed(3)}s`);
    previous = value;
  }
  assert.ok(springValue(SPRINGS.snap, 1.2) > 0.999, "snap is at its target after a second");
});

test("a bouncy spring overshoots, and still comes home", () => {
  let peak = 0;
  for (let t = 0.002; t <= 1; t += 0.002) peak = Math.max(peak, springValue(SPRINGS.pop, t));
  assert.ok(peak > 1.005, `pop overshoots (peak ${peak.toFixed(3)})`);
  assert.ok(peak < 1.25, "and not by so much that a layout would jump");
  assert.ok(springValue(SPRINGS.pop, 2) > 0.999, "pop settles");
});

test("a longer response is a longer transition", () => {
  const snap = springDuration(SPRINGS.snap);
  const settle = springDuration(SPRINGS.settle);
  const camera = springDuration(SPRINGS.camera);
  assert.ok(snap >= 100 && snap < 1000, `snap is a usable duration (${snap}ms)`);
  assert.ok(settle > snap, "settle is slower than snap");
  assert.ok(camera > settle * 2, "camera is the slow one");
  assert.ok(springDuration(SPRINGS.instant) < snap, "instant is the fast one");
});

test("the easing is CSS linear(), starts at 0 and ends at 1", () => {
  const easing = linearEasing(SPRINGS.settle, 16);
  assert.match(easing, /^linear\(0, /);
  assert.match(easing, /, 1\)$/);
  const values = easing.slice("linear(".length, -1).split(",").map(Number);
  assert.equal(values.length, 17, "the samples asked for, plus both ends");
  assert.ok(values.every((value) => Number.isFinite(value) && value >= -0.1 && value <= 1.2));
  const css = springCss(SPRINGS.snap);
  assert.ok(css.ms > 0 && css.easing.startsWith("linear("));
});

test("the stylesheet is the one the token source writes today", () => {
  const written = readFileSync(new URL("../app/rune-tokens.css", import.meta.url), "utf8");
  assert.equal(written, tokensCss(), "run node scripts/gen-rune-css.mjs after changing a token");
});

test("the stylesheet carries the theme, the scale and every spring", () => {
  const css = tokensCss();
  for (const token of ["--rune-bg:", "--rune-text:", "--rune-control-off:", "--rune-accent-blue:"]) {
    assert.ok(css.includes(token), `${token} is in the sheet`);
  }
  for (const [name, spring] of Object.entries(springTokens(24))) {
    assert.ok(css.includes(`--rune-duration-${name}: ${spring.ms}ms;`), `${name} has a duration`);
    assert.ok(css.includes(`--rune-spring-${name}: linear(`), `${name} has an easing`);
  }
  assert.match(css, /prefers-reduced-motion: reduce/, "and a reader who asked for less motion is answered");
  assert.deepEqual(Object.keys(accentRamp(true)), ["blue", "purple", "pink", "orange", "green", "graphite"]);
});
