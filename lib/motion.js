/* ---------------------------------------------------------------------------
   Springs, tuned the way Rune tunes them.

   Adapted from `anomalyco/rune` (MIT), `crates/rune-motion/src/spring.rs` and
   `crates/rune-motion/src/tokens.rs`. A Rune spring is `(response, bounce)` for
   a unit mass: ω = 2π / response and ζ = 1 − bounce, which is the same shape
   SwiftUI exposes and the reason their buttons feel like buttons.

   Rune solves the spring in closed form; there is no DOM equivalent, so this
   samples that solution into a CSS `linear()` easing. The point is not to fake
   a spring — it is that a card in this site and a card in Rune settle on the
   same curve instead of on two hand-picked cubic-beziers.
   --------------------------------------------------------------------------- */

/** Rune's motion tokens, verbatim: name → (response seconds, bounce). */
export const SPRINGS = Object.freeze({
  instant: Object.freeze({ response: 0.1, bounce: 0 }),
  snap: Object.freeze({ response: 0.25, bounce: 0 }),
  settle: Object.freeze({ response: 0.3, bounce: 0 }),
  glide: Object.freeze({ response: 0.32, bounce: 0 }),
  reflow: Object.freeze({ response: 0.4, bounce: 0 }),
  morph: Object.freeze({ response: 0.3, bounce: 0.16 }),
  pop: Object.freeze({ response: 0.25, bounce: 0.15 }),
  drift: Object.freeze({ response: 0.85, bounce: 0 }),
  camera: Object.freeze({ response: 1.2, bounce: 0 }),
  lead: Object.freeze({ response: 0.2, bounce: 0 }),
});

const TAU = Math.PI * 2;

/** Unit-mass angular frequency and damping ratio for a token. */
export function springOf(spring) {
  const response = Math.max(0.01, Number(spring?.response) || 0.3);
  const bounce = Math.min(0.9, Math.max(0, Number(spring?.bounce) || 0));
  return { omega: TAU / response, zeta: 1 - bounce };
}

/**
 * The step response at time `t` seconds: where the value is, from 0 to 1 (and a
 * little past 1 when the spring is underdamped, which is the bounce).
 */
export function springValue(spring, t) {
  const { omega, zeta } = springOf(spring);
  const at = Math.max(0, Number(t) || 0);
  if (at === 0) return 0;
  if (zeta < 0.999) {
    const damped = omega * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * omega * at) * (Math.cos(damped * at) + ((zeta * omega) / damped) * Math.sin(damped * at));
  }
  if (zeta <= 1.001) {
    // Critically damped: the case every `bounce: 0` token lands on.
    return 1 - Math.exp(-omega * at) * (1 + omega * at);
  }
  const over = omega * Math.sqrt(zeta * zeta - 1);
  return 1 - Math.exp(-zeta * omega * at) * (Math.cosh(over * at) + ((zeta * omega) / over) * Math.sinh(over * at));
}

/**
 * How long the spring takes to be within a thousandth of its target, in
 * milliseconds. Measured rather than derived: the envelope differs per regime
 * and a wrong formula here would make every transition slightly wrong.
 */
export function springDuration(spring, { step = 0.001, cap = 2 } = {}) {
  for (let t = step; t <= cap; t += step) {
    if (Math.abs(1 - springValue(spring, t)) < 0.001) return Math.round(t * 1000);
  }
  return Math.round(cap * 1000);
}

/**
 * A CSS `linear()` easing that follows the spring. `samples` is the number of
 * stops; 24 is smooth at a 60 Hz eyeball and still a short string.
 */
export function linearEasing(spring, samples = 24) {
  const duration = springDuration(spring) / 1000;
  const stops = [];
  for (let index = 0; index <= samples; index += 1) {
    const t = (duration * index) / samples;
    const value = index === samples ? 1 : springValue(spring, t);
    stops.push(String(Math.round(value * 1000) / 1000));
  }
  return `linear(${stops.join(", ")})`;
}

/** Everything a CSS transition or animation needs for one token. */
export function springCss(spring, samples = 24) {
  return { ms: springDuration(spring), easing: linearEasing(spring, samples) };
}

/** Every token, resolved once, so a stylesheet and a script cannot disagree. */
export function springTokens(samples = 24) {
  return Object.fromEntries(
    Object.entries(SPRINGS).map(([name, spring]) => [name, springCss(spring, samples)])
  );
}
