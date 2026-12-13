/* Pure geometry and timing for Room 07. No three.js, no DOM: every function
   here is a value in and a value out, so the tests can hold the numbers still.

   The curves follow the five MengTo skills in docs/room07-skills/:
   - a turning leaf keeps its width through the bend (build-readable-3d-books)
   - a lifted case returns to the exact matrix it left (inspect-game-cartridges)
   - the sign never blanks: the emission floor stays above zero (animate-a-station-sign)
   - a ray takes the first solid hit, and a wall ends the search (build-a-cyberpunk-room)
   - a console keeps two silhouettes apart at any angle (model-retro-consoles)
*/

/** Ease a value in and out; used for every lift, camera drift and row change. */
export function easeInOut(t) {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
}

/** A cubic bezier that matches the project's reveal token, sampled at t. */
export function reveal(t) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - (1 - x) ** 3;
}

/**
 * One leaf of a book, laid across its width.
 * Returns `segments + 1` points from the gutter (u=0) to the free edge (u=1).
 * The bend is a circular arc whose arc length stays `width`, so the paper keeps
 * its width through the turn instead of stretching.
 * @param {number} turn 0 closed, 1 fully turned
 * @param {number} width leaf width in metres
 * @param {number} segments strips across the width
 */
export function leafPoints(turn, width = 0.148, segments = 40) {
  const t = Math.min(1, Math.max(0, turn));
  const angle = Math.PI * t;
  const step = width / segments;
  const curvature = 6.4;
  const points = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i <= segments; i += 1) {
    points.push([x, y]);
    const a = angle + (i / segments) * curvature * Math.sin(angle);
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
  }
  return points;
}

/** The leaf's UV run from the gutter to the free edge, never mirrored. */
export function leafUvs(segments = 40) {
  return Array.from({ length: segments + 1 }, (_, i) => i / segments);
}

/** Store the world matrix of a picked object so a return is exact. */
export function saveTransform(position, quaternion) {
  return { position: [...position], quaternion: [...quaternion] };
}

/** True when a return lands on the saved slot (1e-9 of a metre). */
export function sameTransform(a, b, epsilon = 1e-9) {
  if (!a || !b || a.position.length !== b.position.length) return false;
  return a.position.every((v, i) => Math.abs(v - b.position[i]) <= epsilon)
    && a.quaternion.every((v, i) => Math.abs(v - b.quaternion[i]) <= epsilon);
}

/**
 * The sign's rows. Each observation paints one title row and one caption row;
 * `mix` moves from the title to the caption and never reaches zero emission.
 */
export const SIGN_FLOOR = 0.08;
export function signMix(elapsed, hold = 5.5, fade = 0.9) {
  const cycle = hold + fade;
  const t = elapsed % cycle;
  if (t < hold) return 0;
  return Math.min(1, (t - hold) / fade);
}
/** Emission stays lit even between rows. */
export function signEmission(elapsed) {
  return SIGN_FLOOR + (1 - SIGN_FLOOR) * Math.cos(signMix(elapsed) * Math.PI / 2) ** 2;
}

/**
 * Pick the first solid hit along a ray. Hits are `{ id, distance, pass }`;
 * `pass: true` is decorative glass. A solid wall before the target ends the
 * search, which is what stops a click on a book opening the door behind it.
 */
export function frontmost(hits) {
  let best = null;
  for (const hit of hits) {
    if (hit.pass) continue;
    if (!best || hit.distance < best.distance) best = hit;
  }
  return best;
}

/** Every pickable in the room, in one list, so reachability can be checked. */
export const PICKABLES = Object.freeze([
  "book-a",
  "book-b",
  "cartridge-gold",
  "console-front",
  "console-top",
  "sign",
  "window",
]);

/** Hit test for a list of interactable ids in front of a wall. */
export function reachableIds(hits, wallAt = Infinity) {
  return hits
    .filter((h) => !h.pass && h.distance < wallAt)
    .map((h) => h.id)
    .filter((id) => PICKABLES.includes(id));
}

/** Theme check: one accent, and no other colour is allowed through. */
export const ACCENT = "#FE3C01";
export function isAccent(hex) {
  return String(hex).toUpperCase() === ACCENT;
}

/* Canvas text needs a family the page has actually loaded. In this VM only the
   page's webfonts have glyphs (system Helvetica/Arial render nothing), so read
   the body stack and fall back to it everywhere paint happens. */
export function roomFont() {
  if (typeof window === "undefined") return "system-ui, sans-serif";
  return getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
}
