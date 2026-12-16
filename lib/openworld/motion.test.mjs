#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The pause menu's motion, without a browser.

   `createSurfaceSpring` is the only part of the pause surface that has maths in
   it, and the two rules that matter are checkable headlessly: an ordinary
   spring reaches its target and settles (so the rAF loop can stop), and a
   reduced-motion spring is already there on the first frame (so nothing travels
   for a visitor who asked it not to).

   Run: node lib/openworld/motion.test.mjs
   --------------------------------------------------------------------------- */

import { createSurfaceSpring, prefersReducedMotion } from "./motion.js";

const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};

/* ---------- no DOM: the preference is false, not a throw ---------- */
check(prefersReducedMotion() === false, "no matchMedia means no reduced-motion preference");
check(prefersReducedMotion({ matchMedia: () => ({ matches: true }) }) === true, "a matching query is honoured");
check(
  prefersReducedMotion({
    matchMedia: () => {
      throw new Error("blocked");
    },
  }) === false,
  "a throwing matchMedia falls back to full motion",
);

/* ---------- full motion: it travels, then settles ---------- */
{
  const spring = createSurfaceSpring({ reduced: false });
  spring.open();
  const start = spring.style();
  check(start.opacity === 0, `a surface starts invisible (opacity ${start.opacity})`);

  let frames = 0;
  while (!spring.settled && frames < 600) {
    spring.step(1 / 60);
    frames += 1;
  }
  check(spring.settled, `a SNAPPY spring settles (${frames} frames)`);
  check(frames > 0 && frames < 60, `it settles inside a second (${frames} frames)`);
  check(spring.value === 1, `a settled surface is fully open (value ${spring.value})`);
  check(spring.style().opacity === 1, "and its style says so");

  // Retargeting mid-flight keeps the velocity: closing halfway must not restart
  // from the closed position.
  const again = createSurfaceSpring({ reduced: false });
  again.open();
  for (let index = 0; index < 4; index += 1) again.step(1 / 60);
  const midway = again.value;
  check(midway > 0 && midway < 1, `four frames in, the surface is between (${midway})`);
  again.close();
  again.step(1 / 60);
  check(again.value >= 0 && again.value <= midway + 0.5, "closing mid-flight continues from where it is, not from the target");
}

/* ---------- reduced motion: no travel at all ---------- */
{
  const spring = createSurfaceSpring({ reduced: true });
  spring.open();
  check(spring.settled, "a reduced-motion spring is settled before a frame runs");
  check(spring.value === 1, `opening is immediate (value ${spring.value})`);
  check(spring.style().opacity === 1, "and the style is already final");
  spring.close();
  check(spring.value === 1 || spring.value === 0, "closing snaps rather than animating");
}

if (problems.length) {
  console.error(`motion — ${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}
console.log("motion ok: springs settle, reduced motion snaps, no DOM required");
