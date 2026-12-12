/* packages/motion — the one motion system.
   Every easing and duration is a row of packages/editorial/REFERENCE-TOKENS.md;
   the motion gate rejects anything else. All motion is transform/opacity.
   There is no reduced-motion variant and no auto-lowered scale: Low /
   Balanced / High / Ultra choose how much detail rides along (stagger depth
   and offset, never whether motion plays), and the default is Full (`ultra`).
   One primitive per behaviour; a section names a primitive, never a literal. */

export const EASINGS = Object.freeze({
  reveal: "cubic-bezier(0.16, 1, 0.3, 1)",
  word: "cubic-bezier(0.22, 1, 0.36, 1)",
  paren: "cubic-bezier(0.4, 0, 0.2, 1)",
  underline: "cubic-bezier(0.65, 0, 0.35, 1)",
  route: "ease-out",
  cursor: "cubic-bezier(0.16, 1, 0.3, 1)",
  stagger: "cubic-bezier(0.22, 1, 0.36, 1)",
  media: "cubic-bezier(0.16, 1, 0.3, 1)",
  count: "cubic-bezier(0.16, 1, 0.3, 1)",
  marquee: "linear",
  pull: "cubic-bezier(0.22, 1, 0.36, 1)",
  window: "cubic-bezier(0.22, 1, 0.36, 1)",
  hover: "cubic-bezier(0.4, 0, 0.2, 1)",
});

export const DURATIONS = Object.freeze({
  reveal: 600,
  word: 700,
  wordStagger: 45,
  paren: 300,
  underline: 350,
  route: 400,
  cursor: 250,
  stagger: 55,
  media: 500,
  count: 450,
  // A loop period, not an entrance: the only duration exempt from the
  // 380-700ms entrance band, and it lives here so the token table stays complete.
  marquee: 34000,
  pull: 420,
  window: 380,
  hover: 200,
});

/* Detail intensity, never a switch. `ultra` is Full and the default; nothing
   here reads device, battery, cores or frame timing to lower itself. */
export const MOTION_SCALES = Object.freeze(["low", "balanced", "high", "ultra"]);
export const DEFAULT_MOTION_SCALE = "ultra";

export function normalizeScale(scale) {
  return MOTION_SCALES.includes(scale) ? scale : DEFAULT_MOTION_SCALE;
}

/* Backwards-compatible spelling: an unknown or retired value (including the
   old `auto`) resolves to Full, never down to a device capability. */
export function resolveScale(scale) {
  return normalizeScale(scale);
}

export function motionAllowed() {
  return true;
}

/* Detail factor per scale: shorter offsets and tighter staggers below Full,
   but the duration and the motion itself never change. */
const FACTORS = Object.freeze({ low: 0.5, balanced: 0.75, high: 0.9, ultra: 1 });

export function guarded(scale, primitive) {
  const spec = PRIMITIVES[primitive] || PRIMITIVES.reveal;
  const factor = FACTORS[normalizeScale(scale)] ?? 1;
  return {
    duration: spec.duration,
    easing: spec.easing,
    offsetY: Math.round((spec.offsetY ?? 14) * factor),
    stagger: Math.round((spec.stagger || 0) * factor),
  };
}

export const PRIMITIVES = Object.freeze({
  reveal: Object.freeze({ duration: DURATIONS.reveal, easing: EASINGS.reveal, offsetY: 14 }),
  wordIn: Object.freeze({ duration: DURATIONS.word, easing: EASINGS.word, offsetY: 18, stagger: DURATIONS.wordStagger }),
  stagger: Object.freeze({ duration: DURATIONS.reveal, easing: EASINGS.stagger, offsetY: 14, stagger: DURATIONS.stagger }),
  rowIn: Object.freeze({ duration: DURATIONS.reveal, easing: EASINGS.reveal, offsetY: 14, stagger: DURATIONS.stagger }),
  mediaIn: Object.freeze({ duration: DURATIONS.media, easing: EASINGS.media, offsetY: 0, scale: 0.98 }),
  parenthetical: Object.freeze({ duration: DURATIONS.paren, easing: EASINGS.paren, offsetY: 0 }),
  underline: Object.freeze({ duration: DURATIONS.underline, easing: EASINGS.underline, offsetY: 0 }),
  previewFollow: Object.freeze({ duration: DURATIONS.cursor, easing: EASINGS.cursor, offsetY: 0 }),
  routeTransition: Object.freeze({ duration: DURATIONS.route, easing: EASINGS.route, offsetY: 8 }),
  countUp: Object.freeze({ duration: DURATIONS.count, easing: EASINGS.count, offsetY: 6 }),
  marquee: Object.freeze({ duration: DURATIONS.marquee, easing: EASINGS.marquee, offsetY: 0 }),
  pullUp: Object.freeze({ duration: DURATIONS.pull, easing: EASINGS.pull, offsetY: 12 }),
  windowOpen: Object.freeze({ duration: DURATIONS.window, easing: EASINGS.window, offsetY: 8, scale: 0.96 }),
  hover: Object.freeze({ duration: DURATIONS.hover, easing: EASINGS.hover, offsetY: 0 }),
  // Aliases kept for the three call sites that predate the named primitives.
  word: Object.freeze({ duration: DURATIONS.word, easing: EASINGS.word, offsetY: 18, stagger: DURATIONS.wordStagger }),
  paren: Object.freeze({ duration: DURATIONS.paren, easing: EASINGS.paren, offsetY: 0 }),
  route: Object.freeze({ duration: DURATIONS.route, easing: EASINGS.route, offsetY: 8 }),
  cursor: Object.freeze({ duration: DURATIONS.cursor, easing: EASINGS.cursor, offsetY: 0 }),
});

/* One-shot IntersectionObserver reveal: transform + opacity only, never
   height/width/margin/top. Plays on entry and again on re-entry after the
   element has fully left (hysteresis, so a small scroll jitter cannot
   retrigger it). `will-change` is set only while moving and removed on
   settle. Returns a disconnect function. */
export function revealOnView(el, { scale, onIn, onOut } = {}) {
  if (!el || typeof IntersectionObserver === "undefined") {
    onIn?.();
    return () => {};
  }
  const spec = guarded(scale, "reveal");
  el.style.transitionProperty = "transform, opacity";
  el.style.transitionDuration = `${spec.duration}ms`;
  el.style.transitionTimingFunction = spec.easing;
  el.style.opacity = "0";
  el.style.transform = `translateY(${spec.offsetY}px)`;
  el.style.willChange = "transform, opacity";
  let shown = false;
  let settle = 0;
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !shown) {
        shown = true;
        el.style.opacity = "";
        el.style.transform = "";
        onIn?.();
        settle = window.setTimeout(() => { el.style.willChange = ""; }, spec.duration);
      } else if (!entry.isIntersecting && shown) {
        shown = false;
        window.clearTimeout(settle);
        el.style.opacity = "0";
        el.style.transform = `translateY(${spec.offsetY}px)`;
        el.style.willChange = "transform, opacity";
        onOut?.();
      }
    },
    { threshold: 0.15 },
  );
  io.observe(el);
  return () => { io.disconnect(); window.clearTimeout(settle); };
}

/* Cursor-following preview: transform only, eased by the `cursor` token.
   `will-change` lives only while the follower is moving. */
export function cursorFollower(el, { scale } = {}) {
  if (!el) return () => {};
  const spec = guarded(scale, "cursor");
  el.style.transitionProperty = "transform";
  el.style.transitionDuration = `${spec.duration}ms`;
  el.style.transitionTimingFunction = spec.easing;
  el.style.willChange = "transform";
  let raf = 0;
  const move = (x, y) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
  };
  return {
    move,
    destroy: () => { cancelAnimationFrame(raf); el.style.willChange = ""; },
  };
}
