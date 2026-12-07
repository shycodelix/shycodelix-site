/**
 * The design rules and the interaction presets. These are the numbers a UI
 * audit cites and the stylesheet the site actually ships, so both are checked
 * against their sources rather than trusted.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AA,
  auditText,
  contrastRatio,
  grade,
  passesAA,
} from "../packages/avante-engine/src/design.js";
import { INTERACTIONS, interaction, interactionsCss } from "../packages/avante-engine/src/interactions.js";
import { SPRINGS } from "../lib/motion.js";

const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };
const MID = { r: 119, g: 119, b: 119 };

test("black on white is 21:1, and identical colours are 1:1", () => {
  assert.equal(Math.round(contrastRatio(BLACK, WHITE)), 21);
  assert.equal(contrastRatio(MID, MID), 1);
  assert.equal(contrastRatio(WHITE, BLACK), contrastRatio(BLACK, WHITE));
  assert.ok(contrastRatio(MID, BLACK) >= AA, "mid grey clears AA on black");
});

test("the WCAG grades match the thresholds", () => {
  assert.equal(grade(21), "AAA");
  assert.equal(grade(7), "AAA");
  assert.equal(grade(4.5), "AA");
  assert.equal(grade(3), "AA large");
  assert.equal(grade(2.9), "below AA");
});

test("AA is a body-text rule, and large text has its own floor", () => {
  assert.equal(passesAA(4.5), true);
  assert.equal(passesAA(4.4), false);
  assert.equal(passesAA(3, { large: true }), true);
  assert.equal(passesAA(3), false);
});

test("auditText reads size and weight like WCAG does", () => {
  assert.equal(auditText({ ratio: 4.6 }).pass, true);
  assert.equal(auditText({ ratio: 3.2 }).pass, false);
  assert.equal(auditText({ ratio: 3.2, sizePx: 24 }).pass, true);
  assert.equal(auditText({ ratio: 3.2, sizePx: 19, weight: 700 }).pass, true);
  assert.equal(auditText({ ratio: 3.2, sizePx: 19, weight: 500 }).pass, false);
  assert.deepEqual(auditText({ ratio: 3.21 }).ratio, 3.21);
  assert.equal(auditText({ ratio: 3.2 }).threshold, AA);
});

test("every interaction preset names a spring the site actually has", () => {
  for (const [name, preset] of Object.entries(INTERACTIONS)) {
    assert.ok(SPRINGS[preset.token], `${name} → ${preset.token} is not in SPRINGS`);
  }
});

test("interactions resolve to Rune's variables, and collapse under reduced motion", () => {
  const press = interaction("press");
  assert.equal(press.duration, "var(--rune-duration-instant)");
  assert.equal(press.easing, "var(--rune-spring-instant)");
  assert.equal(press.to, "scale(0.97)");
  assert.equal(press.transition, "transform var(--rune-duration-instant) var(--rune-spring-instant)");

  const reduced = interaction("press", { reduced: true });
  assert.equal(reduced.duration, "1ms");
  assert.equal(reduced.easing, "linear");

  // An entrance has no transition; it has keyframes.
  assert.equal(interaction("sheet").transition, null);
  assert.throws(() => interaction("nope"), /unknown interaction/);
  assert.ok(Object.isFrozen(INTERACTIONS));
});

test("the shipped micro-interaction stylesheet matches its source", () => {
  const file = readFileSync(new URL("../app/ui-motion.css", import.meta.url), "utf8");
  assert.equal(file, interactionsCss(), "run node scripts/gen-interactions.mjs");
});
