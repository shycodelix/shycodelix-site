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
  assert.ok(!/prefers-reduced-motion/.test(css), "no reduced-motion downgrade in the token sheet — motion always plays");
  assert.deepEqual(Object.keys(accentRamp(true)), ["blue", "purple", "pink", "orange", "green", "graphite"]);
});

/* ---------- the pairing, the tween, and the colour that carries the motion ---------- */

import { gsapSpring, SPRING_PAIRS, springPair } from "../lib/motion.js";
import { readdirSync } from "node:fs";

test("every pair has two springs, and a plain one leaves no slower", () => {
  for (const [name, pair] of Object.entries(SPRING_PAIRS)) {
    const enter = springDuration(pair.enter);
    const exit = springDuration(pair.exit);
    assert.ok(enter > 0 && exit > 0, `${name} has a duration both ways`);
    // The damped tokens leave faster than they arrive. The two bouncy ones are
    // Rune's own exception: their exit is *tighter* (less bounce) rather than
    // shorter, which measures a little longer because it rings less.
    if (pair.enter.bounce === 0) {
      assert.ok(exit <= enter, `${name} leaves no slower than it arrives (${exit}ms / ${enter}ms)`);
    } else {
      assert.ok(pair.exit.bounce < pair.enter.bounce, `${name} leaves with less bounce`);
    }
  }
  const custom = springPair(SPRINGS.drift, SPRINGS.snap);
  assert.equal(custom.enter.response, 0.85);
  assert.equal(custom.exit.response, 0.25);
});

test("a GSAP tween follows the same spring as the stylesheet", () => {
  const tween = gsapSpring(SPRINGS.settle);
  assert.ok(tween.duration > 0.1 && tween.duration < 2, `duration in seconds (${tween.duration})`);
  assert.ok(Math.abs(tween.ease(0)) < 0.02, "starts at rest");
  assert.ok(Math.abs(tween.ease(1) - 1) < 0.002, "ends at the target");
  const midway = tween.ease(0.5);
  assert.ok(midway > 0.3 && midway < 1.1, `and passes through the middle (${midway.toFixed(3)})`);
  assert.equal(tween.css.duration, `${springDuration(SPRINGS.settle)}ms`);
});

/* OKLCH → sRGB, so contrast is measured rather than assumed. The conversion is
   the standard Oklab matrix set; if Rune's tokens ever move into a range that
   cannot be read on their own background, this is where it is caught. */
function oklchToLinearRgb([lightness, chroma, hue]) {
  const h = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(h);
  const b = chroma * Math.sin(h);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return rgb.map((value) => Math.min(1, Math.max(0, value)));
}

function luminance(linear) {
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function parseOklch(value) {
  const found = /oklch\(\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s*\)/.exec(value);
  return found ? [Number(found[1]), Number(found[2]), Number(found[3])] : null;
}

test("every accent is readable on the background of its own mode", () => {
  const css = tokensCss();
  const halves = [
    ["dark", css.slice(0, css.indexOf('[data-rune-theme="light"]'))],
    ["light", css.slice(css.indexOf('[data-rune-theme="light"]'))],
  ];
  for (const [mode, block] of halves) {
    const bg = parseOklch(/--rune-bg:\s*([^;]+);/.exec(block)[1]);
    assert.ok(bg, `the ${mode} background is an OKLCH colour`);
    const bgLum = luminance(oklchToLinearRgb(bg));
    const accents = [...block.matchAll(/--rune-accent-([a-z]+):\s*([^;]+);/g)];
    assert.equal(accents.length, 6, `six accent slots in ${mode}`);
    for (const [, name, value] of accents) {
      // Ordering matters: on a light background the accent is the darker of the
      // two, and a ratio written one way round would read as a failure and the
      // other as a pass for the same pair of colours.
      const accentLum = luminance(oklchToLinearRgb(parseOklch(value)));
      const contrast = (Math.max(accentLum, bgLum) + 0.05) / (Math.min(accentLum, bgLum) + 0.05);
      assert.ok(contrast >= 3, `${mode} accent ${name} reads at ${contrast.toFixed(2)}:1`);
    }
    const text = parseOklch(/--rune-text:\s*([^;]+);/.exec(block)[1]);
    const textLum = luminance(oklchToLinearRgb(text));
    const textContrast = (Math.max(textLum, bgLum) + 0.05) / (Math.min(textLum, bgLum) + 0.05);
    assert.ok(textContrast >= 7, `${mode} body text reads at ${textContrast.toFixed(2)}:1`);
  }
});

test("no stylesheet names a rune token the sheet does not define", () => {
  const defined = new Set([...tokensCss().matchAll(/(--rune-[a-z0-9-]+):/g)].map((match) => match[1]));
  const missing = [];
  for (const file of readdirSync(new URL("../app", import.meta.url)).filter((name) => name.endsWith(".css"))) {
    const source = readFileSync(new URL(`../app/${file}`, import.meta.url), "utf8");
    for (const match of source.matchAll(/var\((--rune-[a-z0-9-]+)/g)) {
      if (!defined.has(match[1])) missing.push(`${file}: ${match[1]}`);
    }
  }
  assert.deepEqual(missing, [], "every var() is a token the generated sheet carries");
});

test("the compact density and the forced-colours fallback are in the sheet", () => {
  const css = tokensCss();
  assert.match(css, /:root\[data-rune-density="compact"\]/);
  assert.match(css, /--rune-space-s6: 18px;/);
  assert.match(css, /@media \(forced-colors: active\)/);
  assert.match(css, /--rune-text: CanvasText;/);
  assert.match(css, /--rune-surface: color-mix\(in oklab/);
});
