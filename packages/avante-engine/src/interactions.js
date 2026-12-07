/* ---------------------------------------------------------------------------
   Avante Engine — micro-interactions.

   Every control on the site has the same four moments: resting, hover, press,
   and the glide back. The timing for those moments already exists in the Rune
   token layer (`--rune-duration-*`, `--rune-spring-*`), so this file is not a
   second animation library: it is the map from a named interaction to the two
   CSS variables that implement it, plus the reduced-motion answer.

   A component that wants "press" imports the preset rather than inventing a
   duration; that is how a button in the desktop and a button on the reader end
   up on the same spring.
   --------------------------------------------------------------------------- */

/**
 * Named interactions. `token` names a Rune spring; `rest`/`active` are the
 * transform states; `properties` is what the transition covers.
 */
export const INTERACTIONS = Object.freeze({
  // A control acknowledges the finger before anything else happens.
  press: Object.freeze({ token: "instant", rest: "scale(1)", active: "scale(0.97)", properties: "transform" }),
  // A card or tile rises a hair on hover, and only a hair: a layout that moves
  // toward the pointer is a layout that is hard to aim at.
  lift: Object.freeze({ token: "snap", rest: "translateY(0)", active: "translateY(-1px)", properties: "transform" }),
  // A pill, tab or segmented control gliding between its options.
  glide: Object.freeze({ token: "glide", rest: null, active: null, properties: "transform, left, top, width, height" }),
  // A panel or sheet arriving: the one place bounce is allowed.
  sheet: Object.freeze({ token: "pop", rest: null, active: null, properties: "transform, opacity" }),
  // A toast or a status chip: gone before it is in the way.
  toast: Object.freeze({ token: "settle", rest: null, active: null, properties: "transform, opacity" }),
});

const REDUCED = "1ms";

/**
 * The CSS a component needs for one interaction.
 *
 * @param {keyof typeof INTERACTIONS} name
 * @param {{ reduced?: boolean }} [options] `reduced` resolves the instant
 *   variant without the browser (a test, or a renderer with no media query)
 * @returns {{ duration: string, easing: string, properties: string, rest: string|null, active: string|null, transition: string }}
 */
export function interaction(name, { reduced = false } = {}) {
  const preset = INTERACTIONS[name];
  if (!preset) throw new Error(`unknown interaction: ${name}`);
  const duration = reduced ? REDUCED : `var(--rune-duration-${preset.token})`;
  const easing = reduced ? "linear" : `var(--rune-spring-${preset.token})`;
  return {
    duration,
    easing,
    properties: preset.properties,
    rest: preset.rest,
    active: preset.active,
    transition: `${preset.properties} ${duration} ${easing}`,
  };
}

/** Every preset, resolved, for a stylesheet generator or a test. */
export function interactionTable({ reduced = false } = {}) {
  return Object.fromEntries(Object.keys(INTERACTIONS).map((name) => [name, interaction(name, { reduced })]));
}

/** The media query that turns every interaction instant, as text. */
export function reducedMotionCss(selector = ".ui-interactive") {
  return `@media (prefers-reduced-motion: reduce) {\n  ${selector} { transition-duration: ${REDUCED} !important; }\n}`;
}
