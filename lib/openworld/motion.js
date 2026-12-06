/* ---------------------------------------------------------------------------
   Open World — the springs behind the pause menu and the settings window.

   Both surfaces used to appear with a CSS `transition`. That is fine until a
   visitor asks for reduced motion (the transition has to be disabled by a media
   query in the stylesheet, where it cannot see the settings panel's own motion
   switch) or until the menu is reopened mid-animation (the CSS transition
   restarts from wherever it is, which reads as a jump).

   A spring is retargeted instead of restarted, so reopening mid-flight picks up
   the velocity it had. The primitives come from the engine package
   (`./ui-rune`), which is also where the reduced-motion rule lives: `springFor`
   returns a spring that snaps, so a surface does not have to branch.

   Dependency-free and DOM-free: the caller owns the rAF loop and the element.
   --------------------------------------------------------------------------- */

import { resolveMotion, springFor } from "../../packages/avante-engine/src/ui-rune.js";

/** The visitor's reduced-motion preference, without throwing where there is no DOM. */
export function prefersReducedMotion(scope = globalThis) {
  try {
    return Boolean(scope?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  } catch {
    return false;
  }
}

/**
 * One 0..1 spring for a surface that appears and disappears. `open()` and
 * `close()` only retarget it; `step(dt)` advances it; `style()` is what an
 * element needs, so the component never computes a transform itself.
 */
export function createSurfaceSpring(options = {}) {
  const reduced = options.reduced ?? prefersReducedMotion(options.scope);
  const spring = springFor(resolveMotion(reduced), options.preset || "SNAPPY");
  const rise = Number.isFinite(options.rise) ? options.rise : 12;
  const from = Number.isFinite(options.scale) ? options.scale : 0.98;

  spring.set(0);

  return {
    reduced,
    get value() {
      return spring.value;
    },
    get settled() {
      return spring.settled === undefined ? true : spring.settled;
    },
    open() {
      return spring.set(1);
    },
    close() {
      return spring.set(0);
    },
    step(dt) {
      return spring.step(dt);
    },
    /** Inline style for the animating element. No unit maths in the component. */
    style() {
      const value = spring.value;
      return {
        opacity: value,
        transform: `translateY(${(1 - value) * rise}px) scale(${from + (1 - from) * value})`,
      };
    },
  };
}
