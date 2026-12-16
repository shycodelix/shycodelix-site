/* ---------------------------------------------------------------------------
   Avante Engine — the clock.

   Every game on the site that moves by itself has the same three problems: a
   frame can arrive late, a tab can be hidden for a minute and then hand over one
   enormous delta, and a simulation that steps by whatever the frame gave it
   replays differently on a 60 Hz and a 240 Hz display. The fix is older than any
   of these games: accumulate real time, spend it in fixed steps, and hand the
   renderer the fraction left over so it can interpolate.

   Nothing here reads `performance.now`, `requestAnimationFrame` or the DOM. The
   caller owns the clock; this owns the arithmetic, which is the part a test can
   check.
   --------------------------------------------------------------------------- */

export const DEFAULT_STEP = 1 / 60;

/**
 * A fixed-step accumulator.
 *
 * @param {object} [options]
 * @param {number} [options.step] seconds per simulation step
 * @param {number} [options.maxFrame] longest real frame accepted, so a hidden
 *   tab cannot spend a minute of simulation in one call
 * @param {number} [options.maxSteps] hard ceiling on steps per `advance`
 */
export function createLoop({ step = DEFAULT_STEP, maxFrame = 0.25, maxSteps = 8 } = {}) {
  const fixed = clampStep(step);
  const frame = Math.max(fixed, Number(maxFrame) || 0.25);
  const ceiling = Math.max(1, Math.floor(Number(maxSteps) || 8));
  let accumulator = 0;
  let elapsed = 0;
  let steps = 0;
  let dropped = 0;

  return {
    /** Seconds of simulation represented by the steps taken so far. */
    get time() { return elapsed; },
    /** 0–1 between the last step and the next, for render interpolation. */
    get alpha() { return accumulator / fixed; },
    /** Steps taken by the last `advance`. */
    get steps() { return steps; },
    /** Steps the ceiling refused since the loop was created. */
    get dropped() { return dropped; },
    get step() { return fixed; },

    /**
     * Spend `dt` seconds, calling `run(fixedStep)` once per whole step.
     * Returns the number of steps taken.
     *
     * @param {number} dt seconds since the previous frame
     * @param {(step: number) => void} run
     */
    advance(dt, run) {
      const real = Math.min(frame, Math.max(0, Number(dt) || 0));
      accumulator += real;
      steps = 0;
      while (accumulator >= fixed && steps < ceiling) {
        accumulator -= fixed;
        elapsed += fixed;
        steps += 1;
        if (run) run(fixed);
      }
      // A frame that owed more steps than the ceiling allows loses the excess
      // rather than paying it back next frame: a debt that grows is a spiral.
      if (accumulator >= fixed) {
        const owed = Math.floor(accumulator / fixed);
        dropped += owed;
        accumulator -= owed * fixed;
      }
      return steps;
    },

    /** Forget the unspent fraction, keeping the totals. */
    reset() {
      accumulator = 0;
      steps = 0;
    },
  };
}

function clampStep(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return DEFAULT_STEP;
  return Math.min(0.1, Math.max(1 / 480, number));
}
