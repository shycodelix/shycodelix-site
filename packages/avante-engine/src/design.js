/* ---------------------------------------------------------------------------
   Avante Engine — the design rules, as arithmetic.

   A design guideline that lives only in a document is a guideline nobody runs.
   These are the parts that can be checked: WCAG's contrast ratio, Impeccable's
   measure and rhythm, and the minimum shape of a focus ring. The site's colour
   tool and the engines both call these, so a ratio printed in a panel and a
   ratio enforced in an audit cannot disagree.

   The rules are deliberately small and boring. A button that fails AA is not a
   style choice, it is a bug with a number.
   --------------------------------------------------------------------------- */

/** WCAG 2.1 thresholds. `AA_LARGE` is 18.66px bold or 24px regular and up. */
export const AA = 4.5;
export const AA_LARGE = 3;
export const AAA = 7;

/** Impeccable's craft floor: a paragraph that runs longer than this is a wall. */
export const MEASURE = Object.freeze({ min: 45, max: 75 });

/** One spacing rhythm, in pixels. Every gap on a surface is a step on it. */
export const SPACING_RHYTHM = Object.freeze([4, 8, 12, 16, 24, 32, 48, 64]);

/** A modular type scale, ratio 1.25, starting at 13px (the desk's body size). */
export const TYPE_SCALE = Object.freeze(
  [0.72, 0.82, 0.92, 1, 1.25, 1.563, 1.953, 2.441].map((factor) => Math.round(13 * factor * 100) / 100)
);

/** The rules, named once so a document and a test can point at the same list. */
export const CRAFT_RULES = Object.freeze({
  contrast: Object.freeze({ body: AA, large: AA_LARGE, enhanced: AAA }),
  measure: MEASURE,
  spacing: SPACING_RHYTHM,
  type: TYPE_SCALE,
  focus: Object.freeze({ minWidth: 2, minOffset: 2 }),
  motion: Object.freeze({ reduced: "instant", default: "settle" }),
});

/** One sRGB channel, linearised the way WCAG 2.1 defines it. */
export function linearChannel(value) {
  const channel = Math.min(255, Math.max(0, Number(value) || 0)) / 255;
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance of an `{ r, g, b }` colour in 0–255. */
export function relativeLuminance(color = {}) {
  return (
    0.2126 * linearChannel(color.r) +
    0.7152 * linearChannel(color.g) +
    0.0722 * linearChannel(color.b)
  );
}

/**
 * WCAG contrast ratio between two `{ r, g, b }` colours: 1 (identical) to 21.
 * Order does not matter; the lighter colour is always the numerator.
 */
export function contrastRatio(a, b) {
  const [high, low] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Which WCAG grade a ratio earns at body size. */
export function grade(ratio) {
  if (ratio >= AAA) return "AAA";
  if (ratio >= AA) return "AA";
  if (ratio >= AA_LARGE) return "AA large";
  return "below AA";
}

/**
 * Whether a pair passes at a given size. `large` is 18.66px bold or 24px
 * regular; passing AA large is not passing AA for a paragraph.
 */
export function passesAA(ratio, { large = false } = {}) {
  return ratio >= (large ? AA_LARGE : AA);
}

/**
 * The readable ink for a background: the first candidate that clears AA, or the
 * candidate with the highest ratio when none does (a surface can be a bad
 * surface, but it can always be legible).
 */
export function readableInk(background, candidates = []) {
  let best = null;
  for (const candidate of candidates) {
    const ratio = contrastRatio(background, candidate);
    if (!best || ratio > best.ratio) best = { color: candidate, ratio };
    if (ratio >= AA) return { color: candidate, ratio, pass: true };
  }
  return best ? { ...best, pass: false } : null;
}

/**
 * The full audit record for one piece of text. This is what an audit prints and
 * what a test asserts, so "the caption failed" can say by how much.
 */
export function auditText({ ratio, sizePx = 16, weight = 400 } = {}) {
  const large = Number(sizePx) >= 24 || (Number(sizePx) >= 18.66 && Number(weight) >= 700);
  const r = Number(ratio) || 0;
  return {
    ratio: Math.round(r * 100) / 100,
    grade: grade(r),
    large,
    pass: passesAA(r, { large }),
    threshold: large ? AA_LARGE : AA,
  };
}

/** Whether a paragraph's character measure sits inside Impeccable's 45–75. */
export function withinMeasure(characters) {
  const count = Number(characters) || 0;
  return count >= MEASURE.min && count <= MEASURE.max;
}

/** A step on the spacing rhythm, clamped to the ends rather than invented. */
export function space(step) {
  const index = Math.min(SPACING_RHYTHM.length - 1, Math.max(0, Math.round(Number(step) || 0)));
  return SPACING_RHYTHM[index];
}

/** A step on the type scale, clamped the same way. */
export function typeStep(step) {
  const index = Math.min(TYPE_SCALE.length - 1, Math.max(0, Math.round(Number(step) || 0)));
  return TYPE_SCALE[index];
}

/**
 * A focus ring that is visible on both light and dark surfaces: two pixels,
 * two of offset, currentColor so the surface decides the hue.
 */
export function focusRing({ width = CRAFT_RULES.focus.minWidth, offset = CRAFT_RULES.focus.minOffset } = {}) {
  return `${Math.max(CRAFT_RULES.focus.minWidth, Number(width) || 0)}px solid currentColor; outline-offset: ${Math.max(
    CRAFT_RULES.focus.minOffset,
    Number(offset) || 0
  )}px`;
}
