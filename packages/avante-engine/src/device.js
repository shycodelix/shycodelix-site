/* ---------------------------------------------------------------------------
   Avante Engine — what this device can actually do, and what to do about it.

   Two jobs, deliberately separate:

   1. Profiling. Measure the display's real refresh rate from requestAnimationFrame
      deltas (a 144 Hz panel that reports 60 is a lie the browser tells when the
      tab is throttled, so the measurement — not the marketing — decides), read
      the hardware signals that exist, and land on an initial profile.

   2. Governing. Watch P95 frame time in two-second windows and shed cost one
      rung at a time, down when the budget is missed, up when there is real
      headroom. The cost it sheds is **effects, never pixels**: the render scale
      is the display's own resolution and stays at 1. Shadow resolution goes
      first, then post effects, then draw distance. A 60 FPS floor is the
      promise; 120/144/240 is what a device with the headroom is allowed to take.

   Both are pure enough to test in Node: no module-level `window`, and every
   browser read sits behind a guard with a documented fallback.
   --------------------------------------------------------------------------- */

/**
 * Target frame rates a visitor can choose. `auto` follows the display, `uncapped`
 * renders as fast as the display allows and lets the governor hold the scale.
 */
export const TARGET_FPS = ["auto", "60", "120", "144", "240", "uncapped"];

/** Display rates worth naming. A 165 Hz panel buckets to 165, a 59.9 to 60. */
export const REFRESH_STEPS = [30, 60, 75, 90, 120, 144, 165, 240, 360];

/**
 * The detail ladder: what a missed frame budget takes away, in the order it
 * goes. One rung per change, never a jump of three.
 *
 * The render scale is deliberately absent. A downscaled backing store is the
 * cheapest rung on paper and the worst in the picture: text and thin geometry
 * soften at every resolution below the display's, and an exception in a checker
 * is how "zero downscale" becomes 0.5 without anyone deciding it. Cost comes
 * off the effects instead — half-resolution shadows, then no post effects, then
 * a shorter draw distance — and the frame is still drawn at native resolution.
 */
export const DETAIL_STEPS = Object.freeze([
  { id: "full", label: "full detail", shadowMap: 1024, effects: true, draw: 1 },
  { id: "shadows", label: "half-resolution shadows", shadowMap: 512, effects: true, draw: 1 },
  { id: "effects", label: "no post effects", shadowMap: 512, effects: false, draw: 1 },
  { id: "draw", label: "shorter draw distance", shadowMap: 512, effects: false, draw: 0.62 },
]);

/** @typedef {{ id: string, label: string, targetFps: number, scale: number, shadows: boolean, bloom: boolean, draw: number }} DeviceProfile */

/** @type {Record<string, DeviceProfile>} */
export const PROFILES = Object.freeze({
  // `scale` is 1 on every profile: a tier buys effects, not pixels. The tiers
  // still differ, in `shadows`, `bloom` and `draw` — and `draw` only shortens
  // the fog, never the resolution.
  potato: { id: "potato", label: "Potato · 60 FPS", targetFps: 60, scale: 1, shadows: false, bloom: false, draw: 0.5 },
  performance: { id: "performance", label: "Performance · 60 FPS", targetFps: 60, scale: 1, shadows: false, bloom: false, draw: 0.7 },
  balanced: { id: "balanced", label: "Balanced · 120 FPS", targetFps: 120, scale: 1, shadows: true, bloom: false, draw: 0.85 },
  high: { id: "high", label: "High · 144 FPS", targetFps: 144, scale: 1, shadows: true, bloom: true, draw: 1 },
  ultra: { id: "ultra", label: "Ultra · 240 FPS+", targetFps: 240, scale: 1, shadows: true, bloom: true, draw: 1 },
});

export const PROFILE_IDS = Object.keys(PROFILES);

/** Nearest named refresh rate, biased to the panel's own rate, not the one below. */
export function bucketRefresh(hz) {
  if (!Number.isFinite(hz) || hz <= 0) return 60;
  let best = REFRESH_STEPS[0];
  for (const step of REFRESH_STEPS) {
    if (Math.abs(step - hz) < Math.abs(best - hz)) best = step;
  }
  return best;
}

/**
 * The refresh rate implied by a list of frame deltas in milliseconds. The median
 * is used, not the mean: one 300 ms GC pause must not turn a 144 Hz panel into
 * a 50 Hz one.
 */
export function refreshFromDeltas(deltas) {
  const clean = deltas.filter((delta) => Number.isFinite(delta) && delta > 2 && delta < 60);
  if (!clean.length) return 60;
  clean.sort((a, b) => a - b);
  const median = clean[Math.floor(clean.length / 2)];
  return bucketRefresh(1000 / median);
}

/**
 * Measure the display, without blocking the first frame. Resolves to a named
 * refresh rate; a browser with no RAF resolves to 60.
 */
export function measureRefresh({ frames = 26, raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : null } = {}) {
  if (!raf) return Promise.resolve(60);
  return new Promise((resolve) => {
    const deltas = [];
    let previous = 0;
    let count = 0;
    const tick = (now) => {
      if (previous) deltas.push(now - previous);
      previous = now;
      count += 1;
      if (count < frames) raf(tick);
      else resolve(refreshFromDeltas(deltas));
    };
    raf(tick);
  });
}

/**
 * The initial profile. Every signal is optional and every absent one falls back
 * to a desktop-safe default, so the function is usable in a test, a Worker and
 * a browser alike.
 *
 * @param {{ cores?: number, memory?: number, refresh?: number, dpr?: number, reduced?: boolean, gpuTier?: number, mobile?: boolean }} [input]
 */
export function profileFor({
  cores = 4,
  memory = 4,
  refresh = 60,
  dpr: _dpr = 1,
  reduced = false,
  gpuTier = 1,
  mobile = false,
} = {}) {
  const hz = bucketRefresh(refresh);
  if (mobile && (cores <= 4 || memory <= 3)) return PROFILES.potato;
  if (cores <= 2 || memory <= 2 || gpuTier <= 0) return PROFILES.potato;
  if (cores <= 4 || memory <= 4) return reduced ? PROFILES.potato : PROFILES.performance;
  if (hz >= 200 && cores >= 8 && gpuTier >= 2) return PROFILES.ultra;
  if (hz >= 120 && cores >= 6) return PROFILES.high;
  if (hz >= 100) return PROFILES.balanced;
  return reduced ? PROFILES.performance : PROFILES.high;
}

/**
 * The frame budget a target implies. `auto` and `uncapped` both follow the
 * display; `uncapped` additionally tells the governor not to cap anything.
 */
export function targetFpsFor(target, refresh = 60) {
  if (target === "auto" || target === "uncapped" || target === undefined) return bucketRefresh(refresh);
  const value = Number(target);
  return Number.isFinite(value) && value > 0 ? value : 60;
}

/** The 95th percentile of a sample list; the tail is what a player feels. */
export function percentile(samples, p = 95) {
  if (!samples.length) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

/**
 * The rolling governor. Feed it real frame times; it answers with the detail
 * step to use and says whether it moved. `scale` is always 1, because the
 * picture is never drawn below the display — callers read `detail` and shed.
 *
 * Two strikes to step down, three clean windows to step up: a single hitch is
 * a hitch, not a verdict, and a single good window is not headroom.
 *
 * @param {{ targetFps?: number, step?: number, windowMs?: number, ladder?: ReadonlyArray<object> }} [options]
 */
export function createAdaptiveGovernor({
  targetFps = 60,
  step = 0,
  windowMs = 2000,
  ladder = DETAIL_STEPS,
} = {}) {
  let target = targetFps;
  const start = Math.min(Math.max(Math.round(step) || 0, 0), ladder.length - 1);
  let index = start;
  let samples = [];
  let elapsed = 0;
  let strikes = 0;
  let lifts = 0;
  let lastP95 = 0;

  return {
    /** The render scale. Fixed: native resolution is the promise, not a rung. */
    get scale() {
      return 1;
    },
    /** The effects the frame may spend right now. */
    get detail() {
      return ladder[index];
    },
    get step() {
      return index;
    },
    get targetFps() {
      return target;
    },
    get p95() {
      return lastP95;
    },
    /** A new target applies from the next window; the scale is not reset. */
    setTarget(next) {
      target = Number.isFinite(next) && next > 0 ? next : target;
      samples = [];
      elapsed = 0;
      strikes = 0;
      lifts = 0;
    },
    /**
     * @param {number} frameMs
     * @returns {null | { scale: 1, detail: object, step: number, p95: number, direction: "down" | "up" | "hold" }}
     */
    push(frameMs) {
      if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 1000) return null;
      samples.push(frameMs);
      elapsed += frameMs;
      if (elapsed < windowMs) return null;
      const p95 = percentile(samples);
      samples = [];
      elapsed = 0;
      lastP95 = p95;
      const budget = 1000 / target;
      const answer = (direction) => ({ scale: 1, detail: ladder[index], step: index, p95, direction });

      if (p95 > budget * 1.12) {
        strikes += 1;
        lifts = 0;
        if (strikes >= 2 && index < ladder.length - 1) {
          index += 1;
          strikes = 0;
          return answer("down");
        }
        return answer("hold");
      }

      if (p95 < budget * 0.62 && index > 0) {
        lifts += 1;
        strikes = 0;
        if (lifts >= 3) {
          index -= 1;
          lifts = 0;
          return answer("up");
        }
        return answer("hold");
      }

      strikes = 0;
      lifts = 0;
      return answer("hold");
    },
    reset() {
      samples = [];
      elapsed = 0;
      strikes = 0;
      lifts = 0;
      lastP95 = 0;
      index = start;
    },
  };
}
