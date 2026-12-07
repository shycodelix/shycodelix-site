/**
 * The design rules and the interaction presets. These are the numbers a UI
 * audit cites, so they are tested rather than trusted.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AA,
  CRAFT_RULES,
  auditText,
  contrastRatio,
  focusRing,
  grade,
  passesAA,
  readableInk,
  space,
  typeStep,
  withinMeasure,
} from "../packages/avante-engine/src/design.js";
import { INTERACTIONS, interaction, interactionTable } from "../packages/avante-engine/src/interactions.js";

const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };
const MID = { r: 119, g: 119, b: 119 };

test("black on white is 21:1, and identical colours are 1:1", () => {
  assert.equal(Math.round(contrastRatio(BLACK, WHITE)), 21);
  assert.equal(contrastRatio(MID, MID), 1);
  // Order does not matter.
  assert.equal(contrastRatio(WHITE, BLACK), contrastRatio(BLACK, WHITE));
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
  // 19px at 500 weight is not "large".
  assert.equal(auditText({ ratio: 3.2, sizePx: 19, weight: 500 }).pass, false);
});

test("readableInk prefers the first candidate that clears AA", () => {
  // Mid grey clears AA on black, so it wins over the brighter candidate.
  const ink = readableInk(BLACK, [MID, WHITE]);
  assert.deepEqual(ink.color, MID);
  assert.equal(ink.pass, true);
  assert.ok(ink.ratio >= AA);
  // A candidate that fails is passed over for one that does not.
  const second = readableInk(BLACK, [{ r: 20, g: 20, b: 20 }, WHITE]);
  assert.deepEqual(second.color, WHITE);
  assert.equal(second.pass, true);
  // Nothing clears it: the best ratio still comes back, marked as a failure.
  const dim = readableInk(BLACK, [{ r: 20, g: 20, b: 20 }]);
  assert.equal(dim.pass, false);
});

test("the measure is 45 to 75 characters, inclusive", () => {
  assert.equal(withinMeasure(44), false);
  assert.equal(withinMeasure(45), true);
  assert.equal(withinMeasure(75), true);
  assert.equal(withinMeasure(76), false);
});

test("spacing and type are steps, clamped rather than extrapolated", () => {
  assert.equal(space(0), 4);
  assert.equal(space(3), 16);
  assert.equal(space(99), 64);
  assert.equal(space(-2), 4);
  assert.equal(typeStep(0), CRAFT_RULES.type[0]);
  assert.equal(typeStep(99), CRAFT_RULES.type.at(-1));
  assert.ok(typeStep(4) > typeStep(3));
});

test("a focus ring is never thinner than the floor", () => {
  assert.match(focusRing(), /^2px solid currentColor; outline-offset: 2px$/);
  assert.match(focusRing({ width: 1, offset: 0 }), /^2px/);
  assert.match(focusRing({ width: 3, offset: 4 }), /^3px solid currentColor; outline-offset: 4px$/);
});

test("interactions resolve to Rune's variables, and collapse under reduced motion", () => {
  const press = interaction("press");
  assert.equal(press.duration, "var(--rune-duration-instant)");
  assert.equal(press.easing, "var(--rune-spring-instant)");
  assert.equal(press.active, "scale(0.97)");
  assert.match(press.transition, /^transform var\(--rune-duration-instant\) var\(--rune-spring-instant\)$/);

  const reduced = interaction("press", { reduced: true });
  assert.equal(reduced.duration, "1ms");
  assert.equal(reduced.easing, "linear");

  assert.equal(interactionTable({ reduced: true }).sheet.duration, "1ms");
  assert.throws(() => interaction("nope"), /unknown interaction/);
  assert.ok(Object.isFrozen(INTERACTIONS));
});
