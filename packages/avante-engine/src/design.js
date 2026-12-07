/* ---------------------------------------------------------------------------
   Avante Engine — the design rules that can be checked.

   Two rules earn a module: contrast, because a ratio is arithmetic, and the
   audit record around it, because "the caption failed" should say by how much.
   Everything else a design guide says (spacing, measure, focus rings) is already
   expressible in CSS and is enforced by the stylesheet and the audit scripts;
   repeating it here as exportable constants would make a second source of truth
   that nothing reads.

   The site's colour tool and the engine both call these, so a ratio printed in a
   panel and a ratio enforced by an audit cannot disagree.
   --------------------------------------------------------------------------- */

/** WCAG 2.1 thresholds. `AA_LARGE` is 18.66px bold or 24px regular and up. */
export const AA = 4.5;
export const AA_LARGE = 3;
export const AAA = 7;

/** One sRGB channel, linearised the way WCAG 2.1 defines it. */
function linearChannel(value) {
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
 * The audit record for one piece of text: the ratio, its grade, and the floor it
 * was held to. A size of 24px (or 18.66px at 700) moves the floor, which is the
 * one place WCAG's "large text" exception is allowed to apply.
 */
export function auditText({ ratio, sizePx = 16, weight = 400 } = {}) {
  const large = Number(sizePx) >= 24 || (Number(sizePx) >= 18.66 && Number(weight) >= 700);
  const value = Number(ratio) || 0;
  return {
    ratio: Math.round(value * 100) / 100,
    grade: grade(value),
    large,
    pass: passesAA(value, { large }),
    threshold: large ? AA_LARGE : AA,
  };
}
