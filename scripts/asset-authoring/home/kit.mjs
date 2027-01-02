// Materials and furniture the apartment's rooms share. Metres, +Z south.
import { linear, mesher } from "../room03/mesher.mjs";
import { CELLS } from "./atlas.mjs";

export const mat = (cell, tint, extra = {}) => ({ cell, tint: linear(tint), ...extra });
export const M = {
  wall: mat("plaster", 0x93816f, { step: 0.42 }), clay: mat("plaster", 0x7a5a48, { step: 0.42 }), moss: mat("plaster", 0x4d5449, { step: 0.42 }), ceiling: mat("plaster", 0x5d544e, { step: 0.6 }),
  slab: mat("slab", 0x94877a, { step: 0.3 }), planks: mat("planks", 0x8d6749, { step: 0.36 }), stone: mat("stone", 0xc4b8a4, { step: 0.4 }), darkstone: mat("stone", 0x4c4843, { step: 0.4 }), kit: mat("kit", 0x7f8f84, { step: 0.4 }), bathkit: mat("kit", 0x5f7672, { step: 0.36 }),
  walnut: mat("walnut", 0x8f6242, { step: 0.55 }), dark: mat("walnut", 0x54382a, { step: 0.8 }), slat: mat("walnut", 0x80543a, { step: 0.7 }), worn: linear(0xc99b70),
  black: mat("metal", 0x1d1c1f), steel: mat("metal", 0x45464a, { step: 0.5 }), chrome: mat("metal", 0xa39d93), brass: mat("metal", 0xae8650), rubber: mat("leather", 0x232326),
  leather: mat("leather", 0x7d4b30, { step: 0.2 }), tan: mat("leather", 0x9b6a45, { step: 0.2 }), sofa: mat("boucle", 0x8a8069, { step: 0.17 }), sofaDark: mat("cloth", 0x4e493c, { step: 0.2 }), moleskin: mat("cloth", 0x565c49, { step: 0.17 }), rust: mat("cloth", 0xa3553a, { step: 0.14, thin: true }), linen: mat("cloth", 0xc7b799, { step: 0.16 }), ink: mat("cloth", 0x34444c, { step: 0.16 }), sheer: mat("cloth", 0x9a968e, { step: 0.5, thin: true }), drape: mat("cloth", 0x6a5f50, { step: 0.5, thin: true }),
  ceramic: mat("plain", 0xc0ad90), glaze: mat("plain", 0x4d6d68), bone: mat("plain", 0xd2c7b2), porcelain: mat("plain", 0xcfcac0), soil: mat("plain", 0x2b1d15), paper: mat("plain", 0xd8cbb0), red: mat("plain", 0xa2432f), blue: mat("plain", 0x35505f), mustard: mat("plain", 0xb8893f), cable: mat("plain", 0x141417),
  leaf: mat("leaf", 0x8fb383, { thin: true }), mirror: mat("plain", 0x48555a), gloss: mat("plain", 0x101316),
  bulb: mat("plain", 0xffcb92, { glow: 2.4 }), strip: mat("plain", 0xffb877, { glow: 1.3 }), led: mat("plain", 0xffa24c, { glow: 1.6 }), lantern: mat("paperlamp", 0xffbf80, { glow: 1.05 }),
};
export const art = (cell, extra) => mat(cell, 0xffffff, { step: 0.3, ...extra });

export function kit(sheet) {
  const k = mesher({ cells: CELLS, ...(sheet && { sheet }) }), { box, tube, lathe, sheet: cloth, quad, picture, pose } = k;
  const wall = (m, a, b, y0, y1, n) => quad([[a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]], [a[0], y0, a[1]]], m, { normals: Array(4).fill(n) });
  const floor = (m, x0, x1, z0, z1, y = 0.004, options = {}) => quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], m, { ...options, normals: Array(4).fill([0, 1, 0]) });
  const ceiling = (m, x0, x1, z0, z1, y) => quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], m, { normals: Array(4).fill([0, -1, 0]) });

  /** Cloth seen from one side: x runs right and z or −y runs on, facing up or out. */
  const upper = (m, cols, rows, fn) => cloth(m, cols, rows, (s, t) => fn(1 - s, t));
  /** A stuffed cushion: rounded box with a domed top. */
  const puff = (m, x, y, z, w, h, d, lift = 0.025, turn = {}) => pose({ x, y, z, ...turn }, () => {
    box(m, 0, 0, 0, w, h, d, { bevel: Math.min(0.045, h * 0.42, d * 0.42), skip: "y", open: "Y" });
    const b = Math.min(0.045, h * 0.42, d * 0.42);
    upper(m, 6, 5, (s, t) => { const u = s * 2 - 1, v = t * 2 - 1; return [u * (w / 2 - b), h / 2 + lift * (1 - u ** 4) * (1 - v ** 4), v * (d / 2 - b)]; });
  });
  /** An upright pillow leaning on something behind it. */
  const pillow = (m, x, y, z, w, h, turn = {}) => pose({ x, y, z, ...turn }, () => {
    for (const s of [-1, 1]) upper(m, 6, 6, (a, b) => { const u = a * 2 - 1, v = b * 2 - 1, pinch = 1 - 0.09 * (1 - Math.abs(u * v)); return [s * u * w * 0.5 * pinch, -v * h * 0.5 * pinch, s * 0.075 * ((1 - u * u) * (1 - v * v)) ** 0.55]; });
  });
  function plant([x, y, z], count, length, spread, wide = 0.42) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + 0.4, lift = 0.35 + 0.6 * ((i * 0.618) % 1), len = length * (0.75 + 0.35 * ((i * 0.41) % 1)), dx = Math.sin(a), dz = Math.cos(a);
      cloth(M.leaf, 3, 2, (s, t) => { const u = (t - 0.5) * wide * len * Math.sin(Math.PI * Math.min(1, s * 0.92 + 0.06)), out = s * len * spread * 1.4; return [x + dx * out + dz * u, y + len * lift * s * 1.5 - len * 0.55 * s * s + Math.abs(t - 0.5) * 0.12 * len, z + dz * out - dx * u]; });
    }
  }
  /** A tall rubber plant in a fired pot: footprint radius r, height h. */
  function tree(x, z, r, h, pot = M.ceramic) {
    const rim = Math.min(0.42, h * 0.27);
    lathe(pot, x, 0.004, z, [[r * 0.56, 0], [r * 0.76, rim * 0.25], [r * 0.82, rim * 0.9], [r * 0.76, rim], [r * 0.7, rim * 0.9]], 18); lathe(M.soil, x, rim * 0.9, z, [[0, 0.01], [r * 0.72, 0]], 14);
    for (const [i, [dx, dz, f]] of [[-0.05, 0.03, 1], [0.06, -0.05, 0.8], [0.01, 0.07, 0.62], [-0.06, -0.06, 0.7]].entries()) {
      const top = (h - rim - 0.08) * f, at = (t) => [x + dx * (0.6 + 1.7 * t) * r * 3, rim * 0.9 + top * t, z + dz * (0.6 + 1.6 * t) * r * 3]; tube(M.dark, [at(0), at(0.5), at(1)], 0.011, 5);
      for (let j = 0; j < 9 - i; j++) {
        const t = 0.28 + (0.72 * j) / (8 - i), [px, py, pz] = at(t), a = j * 2.4 + i * 1.3, L = Math.min(r * 0.78, 0.31) * (0.85 + 0.15 * Math.sin(j * 2.1)), sx = Math.sin(a), cz = Math.cos(a);
        cloth(M.leaf, 4, 2, (s, q) => { const w = (q - 0.5) * L * 0.52 * Math.sin(Math.PI * Math.min(1, s * 0.93 + 0.05)), o = s * L; return [px + sx * o + cz * w, py + 0.17 * s - 0.24 * s * s + Math.abs(q - 0.5) * 0.05, pz + cz * o - sx * w]; });
      }
    }
  }
  /** A framed picture on a wall. */
  const frame = (cell, x, y, z, w, h, yaw, c = M.dark, uv) => pose({ x, y, z, yaw }, () => { box(c, 0, 0, 0.014, w + 0.06, h + 0.06, 0.028, { bevel: 0.007, edge: M.worn, skip: "z" }); picture(art(cell), 0, 0, 0.0295, w, h, 0, { uv }); });
  /** Table lamp: turned foot, linen shade, lit bulb inside. */
  function lamp(x, y, z, s = 1, foot = M.glaze) {
    lathe(foot, x, y, z, [[0.055 * s, 0], [0.085 * s, 0.05 * s], [0.07 * s, 0.13 * s], [0.018 * s, 0.17 * s], [0.012 * s, 0.24 * s]], 14);
    lathe(mat("cloth", 0xffc183, { glow: 1.05 }), x, y + 0.225 * s, z, [[0.155 * s, 0], [0.105 * s, 0.2 * s]], 18); lathe(M.bulb, x, y + 0.27 * s, z, [[0, 0], [0.032 * s, 0.03], [0, 0.07]], 8);
  }
  function mug(x, y, z, m) { lathe(m, x, y, z, [[0.034, 0], [0.04, 0.008], [0.041, 0.092], [0.035, 0.092], [0.034, 0.02]], 12); lathe(M.soil, x, y + 0.072, z, [[0, 0], [0.035, 0]], 10); tube(m, Array.from({ length: 6 }, (_, i) => { const t = -1.3 + (i / 5) * 2.6; return [x + 0.038 + 0.028 * Math.cos(t), y + 0.048 + 0.03 * Math.sin(t), z]; }), 0.006, 5); }
  const books = (x, y, z, list, yaw = 0) => { let h = y; for (const [i, [m, w, t, d]] of list.entries()) { box(m, x, h + t / 2, z, w, t, d, { yaw: yaw + (i % 2 ? 0.12 : -0.06) * (i + 1), bevel: 0.003 }); h += t + 0.001; } };
  /** Vertical folds from y1 down to the floor along a line. */
  const curtain = (m, a, b, y1, folds, depth = 0.05) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; cloth(m, folds * 5, 4, (s, t) => { const w = depth * Math.sin(s * folds * 6.283) * (0.75 + 0.25 * t) + 0.012 * Math.sin(t * 5 + s * 9); return [a[0] + dx * s + nx * w, y1 - t * (y1 - 0.02), a[1] + dz * s + nz * w]; }); };
  /** A shallow bowl or plate. */
  const bowl = (m, x, y, z, r, h) => lathe(m, x, y, z, [[r * 0.45, 0], [r * 0.85, h * 0.45], [r, h], [r * 0.94, h], [r * 0.4, h * 0.25], [0, h * 0.2]], 18);
  return { ...k, cloth, upper, wall, floor, ceiling, puff, pillow, plant, tree, frame, lamp, mug, books, curtain, bowl };
}
