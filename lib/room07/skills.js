/* The five MengTo room skills, as data and small pure functions.
 *
 * docs/room07-skills/ holds the MIT skill files and their scripts; this module
 * is what the room runs. Nothing here touches three.js, the DOM or a clock, so
 * every rule the room promises can be tested without a browser:
 *
 *   1. build-a-cyberpunk-room   pick() — one logical action per ray, and a
 *                               solid surface with no action ends the ray.
 *   2. build-readable-3d-books  leafAt() — the print is pinned at the gutter
 *                               and never stretched as the leaf turns.
 *   3. inspect-game-cartridges  cartridgeAt() — a lifted case turns through a
 *                               full circle and returns to its slot exactly.
 *   4. model-retro-consoles     CONSOLES — two vintage machines and a CRT.
 *   5. animate-a-station-sign   signAt() — the label changes with a wipe and
 *                               the lamp emission never falls to zero.
 *
 * Motion is never reduced here and no preference is read.
 */

export const ACCENT = "#FE3C01";

/* ---------------------------------------------------------------- 1. pick -- */

/* A hit is {kind, id, distance, action} near to far. An action is the name of
   the thing a click does. A hit with `solid: true` and no action — a wall, a
   floor, a door that only opens from the corridor — ends the search, so a
   click that passes a book and lands on the door behind it does nothing.
   Returns the action of the nearest hit that has one, or null. */
export function pick(hits) {
  // A hit without a real distance is not on the ray: drop it rather than let
  // NaN decide which object the click lands on.
  const ordered = hits.filter((h) => Number.isFinite(h.distance)).sort((a, b) => a.distance - b.distance);
  for (const hit of ordered) {
    if (hit.action) return { kind: hit.kind, id: hit.id, action: hit.action };
    if (hit.solid) return null;
  }
  return null;
}

/* ---------------------------------------------------------------- 2. leaf -- */

/* The turning leaf of an odd-numbered page. `progress` runs 0 (flat on the
   right) to 1 (flat on the left). The leaf turns about the gutter and only
   ever rotates: the print keeps its width, its aspect and its place on the
   paper. A leaf that scaled would smear the type; this cannot. */
export function leafAt(progress) {
  // A NaN progress would turn into a NaN pose and paint nothing. No input, no turn.
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  return {
    rotateY: p ? -Math.PI * p : 0, // +0, so a closed leaf is not negative zero
    scaleX: 1,
    scaleY: 1,
    hinge: "left", // the gutter, not the centre
    uv: { u0: 0, u1: 1, v0: 0, v1: 1 },
    // a leaf, not a pane: the free edge curls forward as it passes upright
    curl: Math.sin(Math.PI * p) * 0.06,
  };
}

/* The two pages a spread shows, given a book and the spread asked for. */
export function spreadAt(book, index) {
  const last = Math.max(0, book.spreads.length - 1);
  const at = Math.min(last, Math.max(0, Math.round(index)));
  return { index: at, last, ...book.spreads[at], bookmark: at };
}

/* ------------------------------------------------------- 3. cartridges ---- */

export const CARTRIDGES = [
  { title: "CAVE FLYER", note: "1989 · 8-bit · side-scrolling flight, one button." },
  { title: "TRACK DAY", note: "1992 · 16-bit · isometric racing, four tracks." },
  { title: "STAR POST", note: "1995 · 32-bit · a delivery run between stations." },
];

/* Each case owns its shelf pose. The pose is data, so "returns to its slot" is
   an equality test and not a hope about a spring settling. */
export const SLOTS = CARTRIDGES.map((_, i) => ({
  x: -0.02 + i * 0.05,
  y: 0.8 + i * 0.055,
  z: -1.3 + i * 0.02,
  rx: 0.04 * i,
  ry: 0.06 * i,
  rz: 0,
}));

export function lifted(slot, amount) {
  const k = Number.isFinite(amount) ? Math.min(1, Math.max(0, amount)) : 0;
  return { ...slot, y: slot.y + k * 0.24, lift: k };
}

/* A case in the hand: turned about its own face by `angle` radians, held up. */
export function turned(slot, angle, amount = 1) {
  const up = lifted(slot, amount);
  return { ...up, ry: slot.ry + angle };
}

/* Put it back: the slot's own numbers, not a spring that settles near them. */
export function setBack(slot) {
  return { ...slot };
}

/* ------------------------------------------------------ 4. retro consoles - */

/* Two machines and a monitor, on the shelf, in metres, with the cables that
   hang from their sockets. The shell builder turns these into boxes. */
export const CONSOLES = [
  { name: "C-64", body: [1.42, 0.93, -1.6, 0.3, 0.07, 0.2], tone: [0.78, 0.75, 0.68], keys: 12 },
  { name: "MEGA", body: [1.42, 0.99, -1.6, 0.26, 0.05, 0.17], tone: [0.2, 0.21, 0.22], keys: 8 },
  { name: "CRT", body: [1.44, 1.13, -1.62, 0.28, 0.22, 0.24], tone: [0.62, 0.58, 0.5], keys: 0 },
];
export const CABLES = [
  { from: { x: 1.36, y: 0.92, z: -1.7 }, to: { x: 1.22, y: 0.78, z: -1.66 }, sag: 0.05 },
  { from: { x: 1.46, y: 0.98, z: -1.68 }, to: { x: 1.3, y: 0.78, z: -1.7 }, sag: 0.07 },
];

/* The two lights of the room, colour and side, baked into the shell: the warm
   service tube on the right wall and the cool platform window on the left. */
export const LIGHTS = {
  window: { x: -2.1, color: [0.62, 0.74, 0.85] },
  service: { x: 1.5, color: [1, 0.85, 0.62] },
};

/* A cable from its socket to its end, sagging under its own weight: the
   middle hangs below the straight line between the two. */
export function cableSag(from, to, sag = 0, segments = 6) {
  const n = Math.max(1, Math.floor(segments));
  const points = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    points.push({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - sag * 4 * t * (1 - t),
      z: from.z + (to.z - from.z) * t,
    });
  }
  return points;
}

/* Every cable cut into straight runs between its sag samples. The shell builder
   turns each run into a sliver of geometry; the data is separate so a test can
   prove a cable starts at its socket, ends at its end, and never loses length. */
export function cableSegments(cables = CABLES, segments = 6) {
  const out = [];
  for (const cable of cables) {
    const pts = cableSag(cable.from, cable.to, cable.sag, segments);
    for (let i = 1; i < pts.length; i += 1) out.push({ a: pts[i - 1], b: pts[i] });
  }
  return out;
}

/* ------------------------------------------------------- 5. station sign -- */

/* The sign above the bed. Two rows: where the room is, and what the weather
   and the air are doing. It holds a complete line for HOLD seconds, then
   wipes to the next row in WIPE seconds. `mix` drives the wipe and `emission`
   is the lamp brightness for that frame: it never reaches zero, so the sign
   is lit through the change rather than blinking dark. */
export const HOLD = 8;
export const WIPE = 1.4;
export const EMISSION_FLOOR = 0.34;

/* The two rows the sign shows: the Japanese title, then the weather and the
   air. Each row is three lamp lines, wiped as one. */
export const SIGN_ROWS = [
  ["神田", "夜間通信", "KANDA · 23:40"],
  ["14°C", "AQI 32", "KANDA · 00:06"],
];

export function signAt(seconds, rows, opts = {}) {
  const at = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const hold = opts.hold ?? HOLD;
  const wipe = opts.wipe ?? WIPE;
  const period = hold + wipe;
  const cycle = at / period;
  const index = Math.floor(cycle) % rows.length;
  const phase = cycle - Math.floor(cycle);
  const changing = phase > hold / period;
  const mix = changing ? (phase - hold / period) / (wipe / period) : 0;
  const next = (index + 1) % rows.length;
  return {
    index,
    next,
    changing,
    mix: changing ? Math.min(1, Math.max(0, mix)) : 0,
    // one row of lamps starts its wipe a little after the one above it
    offsets: [0, 0.08, 0.16],
    emission: Math.max(EMISSION_FLOOR, 1 - Math.sin(Math.PI * mix) * 0.5),
    // `from` is the row that is leaving and is always a row, so a painter never
    // has an empty sign to draw: it paints `from` in full, then `row` inside the
    // wipe edge. A single row clipped by a wipe can erase both, and did.
    from: rows[index],
    row: changing ? rows[next] : rows[index],
  };
}

/* One lamp line's two layers at a frame: what stays whole underneath and what
   the wipe reveals on top. Each row starts a little after the one above it. */
export function signCells(frame) {
  const under = Array.isArray(frame.from) ? frame.from : frame.row;
  const over = Array.isArray(frame.row) ? frame.row : frame.from;
  const offsets = Array.isArray(frame.offsets) ? frame.offsets : [];
  return under.map((text, i) => {
    const offset = Number.isFinite(offsets[i]) ? offsets[i] : 0;
    const wipe = Math.min(1, Math.max(0, (Number.isFinite(frame.mix) ? frame.mix : 0) * 1.6 - offset));
    return { under: String(text ?? ""), over: String(over?.[i] ?? text ?? ""), wipe };
  });
}

/* Pixel ratio for the room's canvas: native up to 2x, never softer than the
   floor, and never more pixels than the budget can present at the target rate.
   A browser with a GPU keeps native ratio; software rasterisation backs off. */
export function pixelRatioFor({ width, height, dpr = 1, maxPixels = 240000, min = 0.5 }) {
  const w = Number.isFinite(width) && width > 0 ? width : 1;
  const h = Number.isFinite(height) && height > 0 ? height : 1;
  const want = Math.min(2, Number.isFinite(dpr) && dpr > 0 ? dpr : 1);
  const budget = Math.sqrt(maxPixels / (w * h));
  return Math.min(want, Math.max(min, budget));
}

/* ------------------------------------------------------ 5b. baked light -- */

/* The room's light, taken from mengto.com's interior pass (see
   docs/streamer-room-mengto.md): a warm service tube on the right at
   #ffdbab/0.115 and the cool platform window on the left at #dcefff/0.94.
   The ratio is about 8:1, so the two sides never read as two colours, only as
   warmth and coolness. These are positions in metres, power in absorption, and
   reach in metres; nothing here reads the clock, so a surface's light cannot
   change between two frames. */
export const LAMPS = [
  { id: "service", at: [1.5, 1.58, -1.3], tint: [1.0, 0.86, 0.67], power: 0.62, reach: 2.2 },
  { id: "window", at: [-2.06, 1.55, -0.35], tint: [0.72, 0.86, 1.0], power: 0.78, reach: 2.6 },
];

/* The light at one point: inverse-square-ish falloff, no shadow, no lamp
   cut-off. Out of every reach the answer is 0, never a negative number. */
export function lightAt(x, y, z, lamps = LAMPS) {
  if (![x, y, z].every(Number.isFinite)) return [0, 0, 0];
  let r = 0;
  let g = 0;
  let b = 0;
  for (const lamp of lamps) {
    const dx = x - lamp.at[0];
    const dy = y - lamp.at[1];
    const dz = z - lamp.at[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    const k = lamp.power / (1 + d2 / (lamp.reach * lamp.reach));
    r += lamp.tint[0] * k;
    g += lamp.tint[1] * k;
    b += lamp.tint[2] * k;
  }
  return [r, g, b];
}

/* What a surface's own colour becomes once the room's light is baked into it.
   `tilt` is the six-face stand-in for a normal the merged shell does not carry:
   a face turned away from the room is darker, and it is darker in the room's
   own warm/cool mix rather than in flat grey. Bounded: a colour never goes
   below 14 % of itself (the room is never black) and never above 1.6×, so a
   bright lamp cannot clip the paper to white. */
/* The room is dark by design: black and white with one accent. The light is a
   modulation of the surface, not an addition to it, so a lamp can colour a
   wall warm or cool but can never wash the room to flat grey. `LIGHT_GAIN` is
   the brightest a surface gets, as a fraction of its own colour: 0.55. The
   dimmest is 0.55 of that again, so the six face tilts keep their contrast. */
export const LIGHT_GAIN = 0.55; // the brightest a surface gets, before tint
export const DIM_MIN = 0.55; // …and the dimmest, as a fraction of that
/* How far a lamp may push one channel away from the mean of the three, as a
   fraction of that mean. Brightness is the mean; the tint is the spread. */
export const LIGHT_TINT = 1.2;
export const HUE_MIN = 0.55;
export const HUE_MAX = 1.45;
/* The documented bounds of one baked channel: the dimmest and brightest that
   base × tilt × light can be. Both are reachable, neither is exceeded. */
export const LIGHT_FLOOR = LIGHT_GAIN * DIM_MIN * HUE_MIN;
export const LIGHT_CEIL = LIGHT_GAIN * HUE_MAX;

export function bakeLight(x, y, z, base, lamps = LAMPS, tilt = 1) {
  const [r, g, b] = lightAt(x, y, z, lamps);
  const t = Number.isFinite(tilt) ? tilt : 1;
  // One brightness from the mean light, so the two lamps set how lit a surface
  // is and not how bright the room gets; one tint per channel from the spread
  // around that mean, so warm stays warm and cool stays cool. The tint is
  // stronger than the base colour's own warmth, or a warm wall under the cool
  // window still reads warm.
  const mean = (r + g + b) / 3;
  const bright = LIGHT_GAIN * (DIM_MIN + (1 - DIM_MIN) * Math.min(1, Math.max(0, mean)));
  const hue = (v) => Math.min(HUE_MAX, Math.max(HUE_MIN, 1 + (LIGHT_TINT * (v - mean)) / Math.max(mean, 1e-3)));
  return [base[0] * t * bright * hue(r), base[1] * t * bright * hue(g), base[2] * t * bright * hue(b)];
}

/* ------------------------------------------------- 6. keyboard and touch -- */

export const TARGET_PX = 44;

/* Every interactive thing in the room, the key that reaches it and the button
   that reaches it. The component renders one button per entry, and the gate
   checks the list against the DOM. */
export const CONTROLS = [
  { id: "books", label: "Books", key: "b", action: "open-book" },
  { id: "cartridges", label: "Cartridges", key: "c", action: "inspect-cart" },
  { id: "console", label: "Console", key: "m", action: "use-console" },
  { id: "sign", label: "Sign", key: "s", action: "read-sign" },
  { id: "doorway", label: "Back to the doorway", key: "d", action: "to-doorway" },
];

/* ------------------------------------------------ 7. walk from the doorway */

/* The threshold, the aisle, the chair and the desk, in metres. The route is a
   list of points a visitor can stand on; the desk is reachable when the last
   point is within arm's reach of it and every point is inside the room. */
export const ROOM = { w: 4.2, d: 3.6, h: 2.7 };
export const ARM = 1.3;
export const DOORWAY = { x: 0.1, y: 1.62, z: 1.55 };
export const DESK = { x: 0.55, y: 1.1, z: -1.22 };
export const ROUTE = [
  { x: 0.1, y: 1.62, z: 1.55 },
  { x: 0.3, y: 1.62, z: 0.4 },
  { x: 0.45, y: 1.62, z: -0.55 },
];

export function inside(point) {
  const { w, d } = ROOM;
  return Math.abs(point.x) < w / 2 && Math.abs(point.z) < d / 2;
}

export function walkToDesk(route = ROUTE) {
  const clear = route.every(inside);
  const last = route[route.length - 1];
  const reach = Math.hypot(last.x - DESK.x, last.z - DESK.z);
  const step = route.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - route[i].x, p.z - route[i].z), 0);
  return { clear, reach, reachable: clear && reach <= ARM, metres: +step.toFixed(2) };
}

/* The camera's eye along the route, by fraction of its length: 0 is the
   doorway, 1 is the end by the desk. Writes into `out`, so the frame loop does
   not allocate. A missing progress is the doorway. */
export function routeAt(route = ROUTE, p = 0, out = { x: 0, y: 0, z: 0 }) {
  const q = Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 0;
  let total = 0;
  for (let i = 1; i < route.length; i += 1) total += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z);
  out.x = route[0].x; out.y = route[0].y; out.z = route[0].z;
  let d = q * total;
  for (let i = 1; i < route.length; i += 1) {
    const a = route[i - 1];
    const b = route[i];
    const leg = Math.hypot(b.x - a.x, b.z - a.z);
    if (d <= leg || i === route.length - 1) {
      const k = leg > 0 ? Math.min(1, d / leg) : 0;
      out.x = a.x + (b.x - a.x) * k;
      out.y = a.y + (b.y - a.y) * k;
      out.z = a.z + (b.z - a.z) * k;
      return out;
    }
    d -= leg;
  }
  return out;
}
