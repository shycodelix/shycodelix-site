// Spa bath: dark glazed tile, a lit mirror, one rain head. The running water in the
// basin, bowl and shower is live and lands inside these shapes.
import { M, art, kit, mat } from "./kit.mjs";
import { PROPS } from "../../../lib/penthouse/layout.js";
import { BASIN, WC } from "../../../lib/penthouse/furnishings.js";
import { PLATE, TRAY_TOP } from "../../../lib/penthouse/shower.js";

/** A point in a fixture's unit box, in world metres: the same sums the live water uses. */
function at(kind, x, y, z) { const p = PROPS.find((q) => q.kind === kind), [w, d, h] = p.size, c = Math.cos(p.turn ?? 0), s = Math.sin(p.turn ?? 0); return [p.at[0] + x * w * c + z * d * s, y * h, p.at[1] - x * w * s + z * d * c]; }

const X0 = 2.112, X1 = 8.98, Z0 = -2.1, Z1 = 1.2, H = 3.33, SPLIT = 1.32;
export function bath(sheet) {
  const k = kit(sheet), { box, rod, tube, lathe, pose, cloth, wall, floor, ceiling, plant, frame, bowl, picture } = k;
  k.tags.part = "bath";
  const wet = mat("slab", 0x6f716b, { step: 0.28 });
  floor(wet, 2.0, 9, -2.14, 1.24); ceiling(M.ceiling, X0, X1, Z0, Z1, H);
  for (const x of [4.4, 6.9]) box(M.dark, x, 3.25, (Z0 + Z1) / 2, 0.2, 0.15, Z1 - Z0, { bevel: 0.012, skip: "YzZ" });
  // Tile to shoulder height, full height in the shower corner, plaster above.
  const run = (a, b, n) => { wall(M.bathkit, a, b, 0.0, SPLIT, n); wall(M.moss, a, b, SPLIT, H, n); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), alongX = n[0] === 0; box(M.brass, (a[0] + b[0]) / 2 + n[0] * 0.008, SPLIT, (a[1] + b[1]) / 2 + n[2] * 0.008, alongX ? l : 0.016, 0.018, alongX ? 0.016 : l); };
  run([X0, Z0], [7.24, Z0], [0, 0, 1]); run([X0, Z1], [X1, Z1], [0, 0, -1]); run([X0, 0.42], [X0, Z1], [1, 0, 0]); run([X0, Z0], [X0, -1.32], [1, 0, 0]); wall(M.moss, [X0, -1.32], [X0, 0.42], 2.38, H, [1, 0, 0]); run([X1, -0.72], [X1, Z1], [-1, 0, 0]);
  wall(M.bathkit, [7.24, Z0], [X1, Z0], 0, H, [0, 0, 1]); wall(M.bathkit, [X1, Z0], [X1, -0.72], 0, H, [-1, 0, 0]);

  // Shower: x 7.32…8.78, z −2.03…−0.81. A flush stone tray the player steps onto and a thin steel frame.
  const sx = 8.05, sz = -1.42;
  const tray = at("shower", 0, TRAY_TOP, 0)[1]; box(M.darkstone, sx, tray / 2, sz, 1.46, tray, 1.23, { bevel: 0.012 }); box(M.black, sx, 0.033, sz, 0.5, 0.004, 0.07); for (let i = 0; i < 9; i++) box(M.chrome, sx - 0.21 + i * 0.052, 0.0355, sz, 0.02, 0.003, 0.05);
  for (const z of [-2.0, -0.83]) box(M.black, 7.33, 1.13, z, 0.028, 2.1, 0.028); for (const y of [0.11, 2.17]) box(M.black, 7.33, y, sz, 0.028, 0.028, 1.2); box(M.black, 7.33, 1.13, -1.42, 0.02, 2.06, 0.016);
  const [rx, ry, rz] = at("shower", PLATE[0], PLATE[1] - PLATE[4] / 2, PLATE[2]); rod(M.brass, [rx, H, rz], [rx, ry + 0.04, rz], 0.011); lathe(M.brass, rx, H - 0.03, rz, [[0.012, 0], [0.05, 0.02], [0.05, 0.03]], 14); lathe(M.brass, rx, ry, rz, [[0.17, 0], [0.19, 0.004], [0.19, 0.012], [0.03, 0.026], [0.02, 0.05]], 24); lathe(M.black, rx, ry, rz, [[0, 0], [0.17, 0]], 24);
  rod(M.brass, [8.95, 0.95, -1.42], [8.95, 1.95, -1.42], 0.01); pose({ x: 8.93, y: 1.12, z: -1.42 }, () => { box(M.brass, 0, 0, 0, 0.05, 0.07, 0.26, { bevel: 0.012 }); for (const z of [-0.17, 0.17]) rod(M.brass, [0, 0, z - 0.03], [0, 0, z + 0.03], 0.027, 0.027, { sides: 10, caps: "ab" }); }); rod(M.brass, [8.94, 1.78, -1.42], [8.86, 1.8, -1.42], 0.012); rod(M.brass, [8.87, 1.68, -1.42], [8.84, 1.86, -1.42], 0.012, 0.03, { sides: 9, caps: "b" }); tube(M.chrome, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [8.9 - 0.02 * Math.sin(t * 3), 1.68 - 0.95 * Math.sin(t * Math.PI) * 0.6 - t * 0.5, -1.42 + 0.12 * Math.sin(t * Math.PI)]; }), 0.006, 5);
  box(M.gloss, 8.35, 1.32, Z0 + 0.006, 0.62, 0.34, 0.012); box(M.walnut, 8.35, 1.16, Z0 + 0.05, 0.62, 0.024, 0.1, { bevel: 0.005, edge: M.worn }); for (const [x, m, h] of [[8.16, M.glaze, 0.17], [8.27, M.ceramic, 0.14], [8.38, M.red, 0.16]]) { lathe(m, x, 1.172, Z0 + 0.055, [[0.03, 0], [0.032, h * 0.75], [0.012, h * 0.85], [0.012, h]], 10); } box(M.strip, 8.35, 1.482, Z0 + 0.03, 0.58, 0.008, 0.02);

  // Vanity: x 5.11…7.19, z 0.43…1.09. The basin and spout stand where the live water runs.
  const vx = 6.15, vz = 0.76, [bx, well, bz] = at("vanity", BASIN.x, BASIN.drain, BASIN.z), mouth = at("vanity", 0, BASIN.outlet, 0)[1];
  box(M.black, vx, 0.06, vz + 0.04, 1.94, 0.12, 0.5, { skip: "y" }); box(M.walnut, vx, 0.34, vz + 0.01, 2.04, 0.44, 0.6, { bevel: 0.01, edge: M.worn, skip: "Y" }); for (const s of [-0.68, 0, 0.68]) { box(M.slat, vx + s, 0.34, vz - 0.296, 0.65, 0.39, 0.014, { bevel: 0.005, edge: M.worn }); box(M.brass, vx + s, 0.475, vz - 0.311, 0.2, 0.013, 0.018); }
  box(M.stone, vx, 0.585, vz, 2.08, 0.05, 0.66, { bevel: 0.009 });
  lathe(M.darkstone, bx, 0.61, bz, [[0.1, 0], [0.19, 0.055], [0.236, 0.196], [0.227, 0.208], [0.214, 0.196], [0.166, 0.095], [0.09, well - 0.607], [0, well - 0.61]], 24); lathe(M.brass, bx, well, bz, [[0.024, 0], [0, 0.002]], 10);
  const tz = 0.995; lathe(M.brass, bx, 0.61, tz, [[0.032, 0], [0.03, 0.014], [0.016, 0.022]], 12); tube(M.brass, [[bx, 0.61, tz], [bx, mouth, tz], [bx, mouth + 0.07, tz - 0.03], [bx, mouth + 0.1, (tz + bz) / 2], [bx, mouth + 0.07, bz + 0.03], [bx, mouth, bz]], 0.014, 7); lathe(M.brass, bx, mouth, bz, [[0, 0], [0.017, 0], [0.017, 0.026], [0.013, 0.032]], 10);
  for (const s of [-0.12, 0.12]) { lathe(M.brass, bx + s, 0.61, tz, [[0.026, 0], [0.024, 0.02], [0.014, 0.03], [0.014, 0.055]], 10); rod(M.brass, [bx + s - 0.035, 0.67, tz], [bx + s + 0.035, 0.67, tz], 0.007, 0.007, { sides: 6 }); }
  lathe(M.glaze, 6.32, 0.61, 0.9, [[0.034, 0], [0.036, 0.12], [0.012, 0.14], [0.012, 0.17]], 12); rod(M.brass, [6.32, 0.78, 0.9], [6.32, 0.79, 0.84], 0.006); bowl(M.ceramic, 6.52, 0.61, 0.78, 0.07, 0.03);
  // Three towels, each folded once: two rounded layers that rest on the one below.
  for (const [i, m] of [M.linen, M.rust, M.linen].entries()) for (const j of [0, 1]) box(m, 6.92 + (i - 1) * 0.006, 0.61 + 0.017 + (i * 2 + j) * 0.0335, 0.82 + j * 0.004, 0.34 - i * 0.012, 0.034, 0.26 - i * 0.008, { bevel: 0.014, step: 0.08 }); lathe(M.ceramic, 5.24, 0.61, 0.92, [[0.05, 0], [0.075, 0.1], [0.066, 0.11]], 12); plant([5.24, 0.71, 0.92], 9, 0.26, 0.6, 0.32);
  // Backlit mirror: the halo is the light, the glass holds a dim, soft room.
  box(M.black, vx, 1.62, Z1 - 0.02, 1.86, 0.92, 0.03, { skip: "Z" }); box(mat("plain", 0xffc48c, { glow: 1.25 }), vx, 1.62, Z1 - 0.04, 1.84, 0.9, 0.01, { skip: "Z" }); box(M.mirror, vx, 1.62, Z1 - 0.056, 1.76, 0.82, 0.02, { bevel: 0.004, skip: "Z" }); pose({ x: vx, y: 1.62, z: Z1 - 0.0665, yaw: Math.PI }, () => picture(art("glass"), 0, 0, 0, 1.744, 0.804, 0));

  // Toilet: x 7.61…8.35, z 0.15…1.05, seat at 0.42 around the live water.
  const tx = 7.98;
  box(M.porcelain, tx, 0.8, 1.08, 0.42, 0.42, 0.18, { bevel: 0.025 }); box(M.porcelain, tx, 1.02, 1.08, 0.44, 0.03, 0.2, { bevel: 0.01 }); box(M.brass, tx, 1.039, 1.08, 0.09, 0.01, 0.045, { bevel: 0.004 }); box(M.porcelain, tx, 0.2, 0.88, 0.3, 0.4, 0.36, { bevel: 0.04 }); box(M.porcelain, tx, 0.5, 1.09, 0.34, 0.24, 0.15, { bevel: 0.02 });
  const [, , cz] = at("toilet", 0, 0, WC.z); const oval = (m, y, prof) => { const n = 26; for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) { const pt = (a, [r, h]) => { const t = (a / n) * Math.PI * 2; return [tx + Math.sin(t) * r, y + h, cz + Math.cos(t) * r * 1.346]; }, nx = (a) => { const t = (a / n) * Math.PI * 2, [r0, h0] = prof[j - 1], [r1, h1] = prof[j], l = Math.hypot(h1 - h0, r1 - r0) || 1; return [(Math.sin(t) * (h1 - h0)) / l, (r0 - r1) / l, (Math.cos(t) * (h1 - h0)) / l]; }; k.quad([pt(i, prof[j - 1]), pt(i + 1, prof[j - 1]), pt(i + 1, prof[j]), pt(i, prof[j])], m, { normals: [nx(i), nx(i + 1), nx(i + 1), nx(i)] }); } };
  oval(M.porcelain, 0, [[0.13, 0], [0.125, 0.15], [0.186, 0.31], [0.2, 0.39]]); oval(M.bone, 0, [[0.206, 0.39], [0.21, 0.416], [0.2, 0.432], [0.15, 0.432], [0.143, 0.41], [0.134, 0.332], [0.054, 0.206], [0.03, 0.188], [0, 0.188]]);
  pose({ x: tx, y: 0.44, z: 0.79, tilt: 0.12 }, () => box(M.bone, 0, 0.24, 0.03, 0.42, 0.48, 0.028, { bevel: 0.012 }));
  rod(M.brass, [8.93, 0.78, 0.28], [8.93, 0.78, 0.46], 0.008); rod(M.paper, [8.92, 0.78, 0.31], [8.92, 0.78, 0.43], 0.055, 0.055, { sides: 14, caps: "ab" }); box(M.walnut, 8.87, 1.5, 0.76, 0.2, 0.03, 0.8, { bevel: 0.006, edge: M.worn, skip: "X" }); lathe(M.glaze, 8.87, 1.515, 0.98, [[0.05, 0], [0.075, 0.1], [0.066, 0.11]], 12); plant([8.87, 1.62, 0.98], 9, 0.26, 0.5, 0.34); lathe(M.bone, 8.87, 1.515, 0.6, [[0.035, 0], [0.036, 0.07], [0, 0.071]], 12); lathe(M.led, 8.87, 1.586, 0.6, [[0, 0], [0.008, 0.014], [0, 0.035]], 6);

  // North wall: heated rail, towels, a print; hooks by the door.
  for (const x of [4.2, 4.9]) rod(M.black, [x, 0.55, Z0 + 0.09], [x, 1.95, Z0 + 0.09], 0.013); for (let i = 0; i < 7; i++) rod(M.black, [4.2, 0.65 + i * 0.2, Z0 + 0.09], [4.9, 0.65 + i * 0.2, Z0 + 0.09], 0.009, 0.009, { sides: 6 }); for (const x of [4.2, 4.9]) for (const y of [0.7, 1.8]) rod(M.black, [x, y, Z0], [x, y, Z0 + 0.09], 0.01);
  for (const [x, w, y, d, m] of [[4.42, 0.32, 1.85, 0.72, M.linen], [4.74, 0.24, 1.45, 0.5, M.rust]]) cloth({ ...m, thin: true }, 7, 9, (s, t) => { const over = t < 0.12; return [x + (s - 0.5) * w, over ? y + 0.012 : y + 0.012 - (t - 0.12) * d, Z0 + (over ? 0.075 + t * 0.35 : 0.117 + 0.006 * Math.sin(s * 15 + t * 4))]; });
  frame("tide", 6.0, 1.98, Z0, 0.5, 0.66, 0, M.black);
  box(M.walnut, 3.1, 1.75, Z1 - 0.015, 0.8, 0.08, 0.03, { bevel: 0.006, edge: M.worn, skip: "Z" }); for (const x of [2.82, 3.1, 3.38]) rod(M.brass, [x, 1.74, Z1 - 0.03], [x, 1.77, Z1 - 0.1], 0.009, 0.013, { sides: 7, caps: "b" });
  cloth(mat("cloth", 0xa99c86, { thin: true, step: 0.16 }), 12, 9, (s, t) => { const u = s * 2 - 1, wide = 0.05 + 0.2 * Math.min(1, t * 2.8) + 0.04 * t; return [3.1 + u * wide, 1.77 - t * 1.06 - 0.03 * u * u * (1 - t), Z1 - 0.05 - 0.07 * (1 - u * u) * (0.4 + 0.6 * Math.sin(Math.min(1, t * 1.6) * 1.57)) - 0.016 * Math.sin(u * 9 + t * 3) * t]; });
  floor(mat("boucle", 0x8b7f69, { step: 0.2 }), 5.1, 6.6, -0.62, 0.12, 0.012); floor(mat("boucle", 0x6e4030, { step: 0.2 }), 5.16, 6.54, -0.56, 0.06, 0.0135);
  return k.tris;
}
const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n), WARM = [1, 0.62, 0.33];
export const LIGHTS = [
  { name: "mirror halo", at: [1.18, 2.08].flatMap((y) => span(5.25, 7.05, 5).map((x) => [x, y, Z1 - 0.1])), color: WARM, power: 2.6, range: 5.5, soft: 0.12, wrap: 0.25 },
  { name: "track", at: span(5.3, 7.3, 3).map((x) => [x, 3.18, 0]), color: [1, 0.66, 0.4], power: 4, range: 6.5, normal: [0, -1, 0], soft: 0.3 },
  { name: "shower", at: [[8.15, 3.1, -1.42]], color: [0.5, 0.72, 1], power: 1.9, range: 4.5, aim: [0, -1, 0], cone: [0.8, 0.35], spill: 0.2, soft: 0.2, skin: 0.35 },
  { name: "niche", at: span(8.1, 8.6, 2).map((x) => [x, 1.45, Z0 + 0.09]), color: WARM, power: 0.45, range: 2.2, soft: 0.06, wrap: 0.3 },
  { name: "doorway", at: [[2.3, 2.0, -0.45]], color: [1, 0.72, 0.5], power: 1.1, range: 5, soft: 0.4, wrap: 0.2 },
];
export const AMBIENT = { sky: [0.2, 0.24, 0.28], ground: [0.23, 0.195, 0.16] };
