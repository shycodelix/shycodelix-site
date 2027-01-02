// Primary suite. The two bedside lamps are switched live, so they are not baked:
// this is the room with both off, lit by the glass, the headboard and one track.
import { M, art, kit, mat } from "./kit.mjs";

const X0 = 2.112, X1 = 8.98, Z0 = -8, Z1 = -2.3, H = 3.33;
export function bedroom(sheet) {
  const k = kit(sheet), { box, rod, lathe, pose, cloth, upper, wall, floor, ceiling, puff, pillow, plant, frame, books, curtain } = k;
  k.tags.part = "bedroom";
  floor(M.planks, 2.0, 9, Z0, Z1 + 0.04); ceiling(M.ceiling, X0, X1, Z0, Z1, H);
  for (const z of [-6.6, -4.2]) box(M.dark, (X0 + X1) / 2, 3.25, z, X1 - X0, 0.15, 0.2, { bevel: 0.012, skip: "YxX" });
  wall(M.wall, [X0, Z0], [X0, -5.67], 0, H, [1, 0, 0]); wall(M.wall, [X0, -3.93], [X0, Z1], 0, H, [1, 0, 0]); wall(M.wall, [X0, -5.67], [X0, -3.93], 2.38, H, [1, 0, 0]);
  wall(M.wall, [X1, Z0], [X1, Z1], 0, H, [-1, 0, 0]); wall(M.clay, [X0, Z1], [X1, Z1], 0, H, [0, 0, -1]);
  for (const [x, z, w, d] of [[(X0 + X1) / 2, Z1 - 0.012, X1 - X0, 0.024], [X1 - 0.012, (Z0 + Z1) / 2, 0.024, Z1 - Z0], [X0 + 0.012, -6.84, 0.024, 2.32], [X0 + 0.012, -3.12, 0.024, 1.62]]) box(M.dark, x, 0.06, z, w, 0.12, d, { bevel: 0.007, skip: "y" });
  for (const [x, z, w, d] of [[(X0 + X1) / 2, Z1 - 0.02, X1 - X0, 0.04], [X1 - 0.02, (Z0 + Z1) / 2, 0.04, Z1 - Z0], [X0 + 0.02, (Z0 + Z1) / 2, 0.04, Z1 - Z0]]) box(M.dark, x, 3.2, z, w, 0.14, d, { bevel: 0.01, skip: "Y" });
  // Ledge under the glass, heavy drapes at each end.
  box(M.walnut, (X0 + X1) / 2, 0.365, -7.9, X1 - X0, 0.04, 0.24, { bevel: 0.009, edge: M.worn }); box(M.dark, (X0 + X1) / 2, 0.175, -7.87, X1 - X0, 0.35, 0.03, { skip: "yY" });
  rod(M.black, [2.14, 3.04, -7.76], [8.95, 3.04, -7.76], 0.012); for (const [a, b] of [[2.18, 3.25], [7.95, 8.92]]) curtain(M.drape, [a, -7.76], [b, -7.76], 3.02, 8, 0.055);

  // Bed: x 5.17…7.43, z −7.59…−5.05. The mattress top stays at 0.56 for the live quilt.
  const bx = 6.3, bz = -6.32;
  box(M.black, bx, 0.05, bz + 0.05, 1.9, 0.1, 2.2, { skip: "y" }); box(M.walnut, bx, 0.18, bz + 0.03, 2.24, 0.16, 2.46, { bevel: 0.014, edge: M.worn }); box(M.linen, bx, 0.38, bz + 0.06, 2.1, 0.26, 2.32, { bevel: 0.06 });
  box(M.walnut, bx, 0.68, -7.56, 2.26, 1.16, 0.05, { bevel: 0.01, edge: M.worn }); for (let i = 0; i < 6; i++) puff(M.moleskin, bx - 0.925 + i * 0.37, 0.84, -7.487, 0.36, 0.76, 0.09, 0.0);
  // Duvet with a fall over both sides, turned back below the pillows. Three columns of
  // the grid belong to each fall, so no long edge cuts across the corner of the mattress.
  const COLS = 22, ROWS = 14, EDGE = 3, half = COLS / 2 - EDGE;
  const drape = (m, x0, x1, z0, z1, top, fall, wave, foot = false) => upper({ ...m, piece: "duvet" }, COLS, ROWS, (s, t) => {
    const i = (s - 0.5) * COLS, over = Math.max(0, Math.abs(i) - half) / EDGE, flat = Math.min(1, Math.abs(i) / half), j = t * ROWS, last = foot ? ROWS - EDGE : ROWS, end = Math.max(0, j - last) / EDGE;
    const x = bx + Math.sign(i) * (flat * ((x1 - x0) / 2) + 0.028 * over), z = z0 + (z1 - z0) * Math.min(1, j / last), ruffle = Math.sin(x * 7 + z * 3.1) * 0.5 + Math.sin(z * 9 - x * 4) * 0.5;
    return [x, top - Math.max(fall * over, fall * 0.8 * end) + wave * ruffle * (1 - Math.max(over, end)), z + 0.022 * end + 0.006 * Math.sin(i * 1.3) * end];
  });
  drape(M.linen, 5.2, 7.4, -6.86, -5.08, 0.558, 0.27, 0.009, true); drape(mat("cloth", 0xb3a68e, { step: 0.16 }), 5.19, 7.41, -6.9, -6.62, 0.574, 0.24, 0.005); drape(M.rust, 5.185, 7.415, -5.86, -5.24, 0.571, 0.26, 0.006);
  for (const s of [-1, 1]) { pillow(mat("cloth", 0xb7aa92, { step: 0.14 }), bx + s * 0.53, 0.76, -7.32, 0.82, 0.46, { tilt: -0.5, yaw: s * 0.05 }); pillow(M.linen, bx + s * 0.5, 0.7, -7.12, 0.78, 0.42, { tilt: -0.72, yaw: -s * 0.06 }); } pillow(M.ink, bx + 0.05, 0.71, -6.93, 0.54, 0.3, { tilt: -0.7 });

  // Night tables: tops at 0.57. Lamps and books on them are live pieces.
  for (const x of [4.58, 8.05]) {
    box(M.walnut, x, 0.35, -6.87, 0.62, 0.34, 0.6, { bevel: 0.01, edge: M.worn }); box(M.walnut, x, 0.552, -6.87, 0.65, 0.035, 0.65, { bevel: 0.008, edge: M.worn }); box(M.dark, x, 0.36, -6.565, 0.55, 0.24, 0.012, { bevel: 0.004, edge: M.worn }); box(M.brass, x, 0.36, -6.552, 0.16, 0.014, 0.018);
    for (const a of [-0.25, 0.25]) for (const b of [-0.24, 0.24]) rod(M.walnut, [x + a, 0, -6.87 + b], [x + a, 0.19, -6.87 + b], 0.013, 0.02, { sides: 7 });
  }
  floor(art("carpet", { step: 0.29 }), 4.25, 8.0, -6.35, -3.55, 0.009);

  // East: one long picture beside the wardrobe; south: a shelf wall over a low rail.
  frame("ridge", X1, 1.72, -6.55, 1.25, 0.78, -Math.PI / 2);
  const sz = Z1;
  box(M.walnut, 5.4, 0.92, sz - 0.1, 3.3, 0.04, 0.2, { bevel: 0.008, edge: M.worn, skip: "Z" }); box(M.walnut, 5.4, 2.06, sz - 0.1, 3.3, 0.04, 0.2, { bevel: 0.008, edge: M.worn, skip: "Z" }); box(M.strip, 5.4, 2.035, sz - 0.06, 3.1, 0.008, 0.02);
  for (const x of [3.95, 5.4, 6.85]) for (const y of [0.88, 2.02]) box(M.brass, x, y, sz - 0.05, 0.02, 0.06, 0.1);
  frame("tide", 4.35, 1.47, sz, 0.56, 0.75, Math.PI, M.black); frame("hanok", 5.18, 1.5, sz, 0.5, 0.67, Math.PI); frame("posterA", 5.92, 1.44, sz, 0.42, 0.63, Math.PI, M.black);
  const row = (cell, x, y, w, h, uv) => box(M.dark, x, y + h / 2, sz - 0.1, w, h, 0.16, { skip: "yZ", art: { on: "z", mat: art(cell), uv } });
  row("books", 6.58, 0.94, 0.62, 0.26, [0, 0, 1, 1]); row("books", 4.2, 2.08, 0.5, 0.25, [0.2, 0, 1, 1]); row("records", 6.7, 2.08, 0.5, 0.29, [0, 0, 0.7, 1]); books(4.72, 0.94, sz - 0.1, [[M.blue, 0.25, 0.03, 0.17], [M.mustard, 0.22, 0.026, 0.16]]);
  lathe(M.glaze, 5.5, 2.08, sz - 0.1, [[0.05, 0], [0.075, 0.1], [0.066, 0.11]], 12); plant([5.5, 2.18, sz - 0.1], 9, 0.24, 0.6, 0.34); lathe(M.ceramic, 6.15, 0.94, sz - 0.1, [[0.04, 0], [0.075, 0.07], [0.03, 0.16], [0.036, 0.2]], 14); lathe(M.darkstone, 3.95, 0.94, sz - 0.1, [[0.05, 0], [0.08, 0.05], [0.05, 0.11], [0.056, 0.13]], 12);
  // Low rail with a throw and a pair of slippers under it.
  box(M.black, 8.0, 1.6, sz - 0.02, 0.9, 0.05, 0.03, { bevel: 0.006 }); for (const x of [7.7, 8.0, 8.3]) rod(M.brass, [x, 1.6, sz - 0.03], [x, 1.62, sz - 0.1], 0.009, 0.013, { sides: 7, caps: "b" });
  cloth(mat("cloth", 0x6a5a4c, { thin: true, step: 0.16 }), 12, 9, (s, t) => { const u = s * 2 - 1, wide = 0.05 + 0.21 * Math.min(1, t * 2.8) + 0.04 * t; return [7.85 + u * wide, 1.63 - t * 1.0 - 0.03 * u * u * (1 - t), sz - 0.05 - 0.07 * (1 - u * u) * (0.4 + 0.6 * Math.sin(Math.min(1, t * 1.6) * 1.57)) - 0.016 * Math.sin(u * 9 + t * 3) * t]; });
  for (const x of [7.72, 7.88]) pose({ x, z: sz - 0.17, yaw: Math.PI }, () => { box(M.rubber, 0, 0.012, 0, 0.1, 0.018, 0.25, { bevel: 0.006 }); upper(M.moleskin, 6, 4, (s, t) => { const a = s * Math.PI; return [0.048 * Math.cos(a), 0.02 + 0.055 * Math.sin(a) * (0.6 + 0.4 * t), 0.11 - t * 0.13]; }); });
  frame("print", X0, 1.7, -3.1, 0.82, 0.41, Math.PI / 2, M.black); frame("posterB", X0, 1.66, -6.7, 0.42, 0.63, Math.PI / 2);
  box(M.strip, bx, 1.262, -7.575, 2.1, 0.008, 0.012);
  return k.tris;
}
const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n), WARM = [1, 0.6, 0.3];
export const LIGHTS = [
  { name: "glass", at: [1.0, 2.3].flatMap((y) => span(2.2, 8.9, 6).map((x) => [x, y, -7.99])), color: [0.27, 0.45, 1], power: 15, range: 11, normal: [0, -0.3, 0.95], soft: 0.5, skin: 0.35 },
  { name: "track", at: span(5.2, 7.2, 3).map((x) => [x, 3.18, -5]), color: [1, 0.64, 0.36], power: 4.4, range: 7, normal: [0, -1, 0], soft: 0.3 },
  { name: "headboard strip", at: span(5.3, 7.3, 4).map((x) => [x, 1.32, -7.5]), color: WARM, power: 0.8, range: 3, soft: 0.12, wrap: 0.25 },
  { name: "shelf strip", at: span(3.9, 6.9, 5).map((x) => [x, 1.99, Z1 - 0.14]), color: WARM, power: 1.5, range: 4.4, soft: 0.1, wrap: 0.25 },
  { name: "doorway", at: [[2.3, 2.0, -4.8]], color: [1, 0.72, 0.5], power: 0.9, range: 5, soft: 0.4, wrap: 0.2 },
];
export const AMBIENT = { sky: [0.17, 0.18, 0.24], ground: [0.2, 0.155, 0.125] };
