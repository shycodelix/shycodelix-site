/* R-477: tileable surfaces for the lobby and the first block, painted once as
   plain pixels. Each is multiplied by baked vertex light, so they stay near
   white and carry only joints, grain and wear. `metres` is one tile. */
const TAU = Math.PI * 2, SIZE = 256;
export const SURFACES = Object.freeze({ paver: 1.6, asphalt: 7, stone: 2.4, slat: 1.2, brick: 1.52, plaster: 4, granite: 2.6, metal: 1 });

const hash = (x, y, s = 0) => { let h = Math.imul(x + 7919 * s, 374761393) ^ Math.imul(y + 104729 * s, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 2 ** 32; };
/** Value noise that repeats after `cells`, so every tile edge meets itself. */
export function noise(u, v, cells, seed = 0) {
  const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), ease = (t) => t * t * (3 - 2 * t), fx = ease(x - i), fy = ease(y - j);
  const at = (a, b) => hash((a % cells + cells) % cells, (b % cells + cells) % cells, seed);
  return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
}
const layers = (u, v, cells, seed) => .55 * noise(u, v, cells, seed) + .3 * noise(u, v, cells * 2, seed + 1) + .15 * noise(u, v, cells * 4, seed + 2);

/** Blocks in staggered courses: which block, and how far to its nearest joint. */
function courses(u, v, across, rows, tile) {
  const row = Math.floor(v * rows), shift = row % 2 / 2, x = u * across + shift, column = Math.floor(x) % across;
  const dx = Math.min(x - Math.floor(x), 1 - (x - Math.floor(x))) * tile / across, dy = Math.min(v * rows - row, 1 - (v * rows - row)) * tile / rows;
  return { tone: hash(column, row, 3), joint: Math.min(dx, dy), top: v * rows - row > .5 && dy < .03 };
}

const paint = {
  paver(u, v) {
    const b = courses(u, v, 8, 16, 1.6), n = layers(u, v, 9, 1), k = b.joint < .006 ? .55 : .82 + .16 * b.tone;
    const grey = 232 * k * (.84 + .26 * n); return [grey, grey * (.985 - .03 * b.tone), grey * (.965 - .05 * b.tone), 255];
  },
  asphalt(u, v) {
    // Low ground holds water. Alpha is how much of the road covers the reflection.
    const pool = layers(u, v, 4, 11), wet = Math.min(1, Math.max(0, (pool - .44) / .16)), grit = hash(u * 2048 | 0, v * 2048 | 0, 2);
    const k = 225 * (.8 + .3 * grit * (1 - wet) + .1 * noise(u, v, 24, 5)) * (1 - .3 * wet); return [k, k, k * 1.03, 255 * (.965 - .36 * wet)];
  },
  stone(u, v) {
    const tx = u * 3 % 1, tz = v * 3 % 1, d = Math.min(tx, 1 - tx, tz, 1 - tz) * .8, cell = hash(Math.floor(u * 3), Math.floor(v * 3), 8);
    const vein = Math.abs(Math.sin(TAU * (u * 2 + v) + 5 * layers(u, v, 5, 20))), k = d < .004 ? 168 : 222 + 20 * cell - 26 * Math.exp(-vein * 11) + 10 * noise(u, v, 40, 4);
    return [k, k * .985, k * .96, 255];
  },
  slat(u, v) {
    const s = u * 12, i = Math.floor(s), edge = Math.min(s - i, 1 - s + i), grain = noise(u, v * .25, 64, 6) * .5 + noise(u, v, 16, 9) * .5;
    const k = edge < .14 ? 62 + 200 * edge : 190 + 30 * hash(i, 1, 12) + 30 * grain - 26 * (s - i); return [k, k * .97, k * .93, 255];
  },
  brick(u, v) {
    const b = courses(u, v, 8, 20, 1.52), n = layers(u, v, 12, 31); if (b.joint < .005) return [150 + 30 * n, 146 + 30 * n, 140 + 30 * n, 255];
    const k = 250 * (.66 + .28 * b.tone + .16 * n); return [k, k * (.96 - .07 * b.tone), k * (.93 - .1 * b.tone), 255];
  },
  plaster(u, v) {
    // Rain runs down render, so stains are long and thin.
    const run = noise(u, v, 32, 41) * noise(u, v * .999, 4, 42), k = 240 * (.92 + .07 * layers(u, v, 6, 43) + .02 * noise(u, v, 64, 44)) - 26 * run * run; return [k, k * .985, k * .965, 255];
  },
  granite(u, v) {
    const b = courses(u, v, 2, 4, 2.6), n = layers(u, v, 10, 51), speck = hash(u * 1024 | 0, v * 1024 | 0, 52);
    const k = b.joint < .014 ? 88 : 236 * (.72 + .2 * b.tone + .16 * n + .05 * speck) * (b.top ? 1.08 : 1); return [k, k * .99, k * .97, 255];
  },
  metal(u, v) {
    const s = v * 12 % 1, k = 150 + 95 * Math.sin(Math.PI * s) ** .7 - 34 * noise(u, v, 20, 61) * noise(u, v, 5, 62) - (s < .08 ? 50 : 0); return [k, k, k, 255];
  },
};

export function streetSurface(kind) {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) pixels.set(paint[kind]((x + .5) / SIZE, (y + .5) / SIZE).map((n) => Math.max(0, Math.min(255, Math.round(n)))), 4 * (y * SIZE + x));
  return { pixels, size: SIZE, metres: SURFACES[kind] };
}
