/* The reveal contract, as a pure state machine.
 *
 * A reveal is at rest (`in: false`) only until the page mounts, loads,
 * reloads, or comes back from history / the back-forward cache. After that it
 * is visible for good: leaving the viewport, scrolling, resizing or an
 * intersection observer firing "out" never removes `in`.
 *
 * The component only calls `nextReveal` on those events; a property test in
 * scripts/test-home-reveal.mjs runs arbitrary event sequences through this
 * table and proves visibility is monotone.
 */
export const REVEAL_IN = "in";

export const REVEAL_SHOW_EVENTS = new Set(["mount", "load", "reload", "pageshow", "popstate"]);

export function shouldShow(event) {
  return REVEAL_SHOW_EVENTS.has(event);
}

export function nextReveal(state, event) {
  if (shouldShow(event)) return { ...state, in: true };
  return state;
}
