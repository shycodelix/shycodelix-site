// Foyer, kitchen and lounge: one open room, lit together and saved as three parts.
// Solid pieces stay inside the collision boxes in lib/penthouse/layout.js. The rest
// is flat, overhead, or closer to a wall than the player can stand.
import { linear } from "../room03/mesher.mjs";
import { M, art, kit, mat } from "./kit.mjs";

const X1 = 1.888, Z1 = 7.98, H = 3.33, DOORS = [-4.8, -0.45, 3.8], GAP = 0.87;
export const PENDANTS = [[-5.3, 2.02], [-3.75, 2.02]], LANTERN = [-4.24, 2.28, -4.71];
const SCONCES = [-6.35, -2.62, 1.68, 5.35], CONSOLE_LAMP = [-8.46, 0.86, 4.98], RADIO_LAMP = [-8.06, 0.91, -1.98], MEDIA_LAMP = [-5.28, 0.5, -7.2];

export function openPlan(sheet) {
  const k = kit(sheet), { box, rod, tube, lathe, picture, pose, cloth, wall, floor, ceiling, puff, pillow, tree, plant, frame, lamp, mug, books, curtain, bowl, tags } = k;
  const edge = linear(0x55524e);
  const room = (name, build) => { tags.part = name; build(); };

  room("entry", foyer); room("kitchen", kitchen); room("lounge", lounge);
  // The oak floor is drawn by the scene. It still has to stop light here.
  tags.part = "hidden"; floor(M.planks, -9, 1.9, -8, 0.2, -0.013);
  return k.tris;

  function partition(z0, z1) {
    // Plaster over a slatted dado, broken at each door.
    const cuts = [z0, ...DOORS.flatMap((z) => [z - GAP, z + GAP]).filter((z) => z > z0 && z < z1), z1];
    const starts = DOORS.some((z) => z0 > z - GAP && z0 < z + GAP) ? 1 : 0;
    for (let i = starts; i + 1 < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1], mid = (a + b) / 2;
      wall(M.wall, [X1, a], [X1, b], 0.94, H, [-1, 0, 0]);
      box(M.dark, X1 - 0.006, 0.47, mid, 0.012, 0.94, b - a, { skip: "XyY" });
      for (let n = Math.round((b - a) / 0.104), j = 0; j < n; j++) box(M.slat, X1 - 0.026, 0.5, a + ((j + 0.5) * (b - a)) / n, 0.03, 0.8, 0.066, { skip: "XyY" });
      box(M.walnut, X1 - 0.032, 0.93, mid, 0.064, 0.035, b - a, { bevel: 0.007, edge: M.worn, skip: "X" }); box(M.dark, X1 - 0.024, 0.055, mid, 0.048, 0.11, b - a, { bevel: 0.007, skip: "Xy" });
      box(M.dark, X1 - 0.02, 3.2, mid, 0.04, 0.14, b - a, { bevel: 0.01, skip: "X" });
    }
    for (const z of DOORS) if (z > z0 && z < z1) { wall(M.wall, [X1, z - GAP], [X1, z + GAP], 2.38, H, [-1, 0, 0]); box(M.dark, X1 - 0.02, 3.2, z, 0.04, 0.14, GAP * 2, { skip: "X" }); }
  }
  function sconce(z) {
    pose({ x: X1, y: 1.86, z }, () => { box(M.brass, -0.012, 0, 0, 0.024, 0.34, 0.09, { bevel: 0.006, skip: "X" }); rod(M.brass, [-0.02, -0.09, 0], [-0.085, -0.09, 0], 0.008); lathe(mat("cloth", 0xffbf80, { glow: 1.05 }), -0.085, -0.1, 0, [[0.05, 0], [0.066, 0.26]], 12); lathe(M.brass, -0.085, -0.115, 0, [[0.0, 0], [0.052, 0.002], [0.05, 0.018]], 12); });
  }
  function beams(z0, z1, list) {
    ceiling(M.ceiling, -9, X1, z0, z1, H);
    for (const z of list) box(M.dark, (X1 - 9) / 2, 3.255, z, X1 + 9, 0.15, 0.2, { bevel: 0.012, skip: "YxX" });
  }
  /** The timber ledge that caps the low wall under the glass. */
  function ledge(axis, at, from, to) {
    const long = to - from, mid = (from + to) / 2, s = Math.sign(at);
    if (axis === "z") { box(M.walnut, mid, 0.365, at - s * 0.1, long, 0.04, 0.24, { bevel: 0.009, edge: M.worn }); box(M.dark, mid, 0.175, at - s * 0.13, long, 0.35, 0.03, { skip: "yY" }); }
    else { box(M.walnut, at - s * 0.1, 0.365, mid, 0.24, 0.04, long, { bevel: 0.009, edge: M.worn }); box(M.dark, at - s * 0.13, 0.175, mid, 0.03, 0.35, long, { skip: "yY" }); }
  }

  function foyer() {
    const S = [0, 0, -1];
    floor(M.slab, -9, 1.9, 4.6, 8); beams(4.6, Z1, [5.05]);
    partition(4.67, Z1); for (const z of SCONCES.slice(3)) sconce(z);
    wall(M.clay, [-9, Z1], [X1, Z1], 0, H, S);
    box(M.dark, -1.1, 0.055, Z1 - 0.012, 5.9, 0.11, 0.024, { bevel: 0.007, skip: "yZ" }); box(M.dark, (X1 - 9) / 2, 3.2, Z1 - 0.02, X1 + 9, 0.14, 0.04, { bevel: 0.01, skip: "Z" });
    ledge("x", -9, 4.45, 7.98);
    // Lift: brushed leaves in a deep steel portal, one amber line overhead.
    const lx = -6.63;
    // The opening and its button follow lib/penthouse/lift-front.js, in reach of the landing.
    for (const s of [-1, 1]) {
      box(M.steel, lx + s * 0.292, 1.06, 7.79, 0.57, 2.1, 0.05, { skip: "yZ" }); for (const y of [0.42, 0.46, 1.72]) box(M.brass, lx + s * 0.292, y, 7.764, 0.52, 0.008, 0.005);
      box(M.brass, lx + s * 0.601, 1.06, 7.765, 0.045, 2.12, 0.09, { bevel: 0.008, skip: "yZ" }); box(M.dark, lx + s * 0.865, 1.1, 7.8, 0.49, 2.2, 0.05, { skip: "yZ" }); for (const x of [0.95, 1.01, 1.07]) box(M.slat, lx + s * x, 1.14, 7.765, 0.034, 2.0, 0.022, { skip: "Z" });
      box(M.dark, lx + s * 1.2, 1.24, 7.87, 0.2, 2.48, 0.22, { bevel: 0.012, edge: M.worn, skip: "yZ" }); box(M.black, lx + s * 0.865, 0.07, 7.765, 0.49, 0.14, 0.03, { bevel: 0.006, skip: "yZ" });
    }
    box(M.black, lx, 1.06, 7.763, 0.01, 2.1, 0.006); box(M.dark, lx, 2.21, 7.79, 2.22, 0.18, 0.09, { bevel: 0.01, edge: M.worn, skip: "Z" }); box(M.strip, lx, 2.117, 7.76, 1.12, 0.008, 0.03);
    box(M.dark, lx, 2.39, 7.87, 2.6, 0.2, 0.22, { bevel: 0.012, edge: M.worn, skip: "Z" }); box(M.gloss, lx, 2.39, 7.757, 0.46, 0.1, 0.008); /* A seven, read by someone facing south: right is -X. */ box(M.led, lx, 2.425, 7.752, 0.056, 0.012, 0.004); box(M.led, lx - 0.014, 2.386, 7.752, 0.012, 0.074, 0.004, { roll: -0.3 });
    box(M.steel, lx, 0.006, 7.66, 1.18, 0.008, 0.2, { skip: "y" });
    const px = lx + 0.72; box(M.brass, px, 1.3, 7.765, 0.168, 0.388, 0.09, { bevel: 0.008, skip: "Z" }); box(M.black, px, 1.3, 7.715, 0.142, 0.362, 0.014, { bevel: 0.004, edge, skip: "Z" });
    for (const s of [-1, 1]) box(M.led, px + s * 0.016, 1.4, 7.706, 0.044, 0.009, 0.006, { roll: s * Math.PI / 4 }); pose({ x: px, y: 1.26, z: 7.708, tilt: -Math.PI / 2 }, () => { lathe(M.brass, 0, 0, 0, [[0.05, 0], [0.05, 0.01], [0.034, 0.012]], 18); lathe(M.led, 0, 0, 0, [[0.034, 0.011], [0.03, 0.015], [0, 0.016]], 18); });

    // Slatted bay behind the bench: a print, brass hooks, things people left.
    const bx = -3.72, bw = 2.5;
    box(M.black, bx, 1.34, 7.965, bw, 2.68, 0.03, { skip: "Zy" }); for (let i = 0; i < 24; i++) box(M.slat, bx - bw / 2 + 0.055 + i * 0.104, 1.34, 7.935, 0.066, 2.62, 0.035, { skip: "Zy" });
    box(M.walnut, bx, 2.7, 7.9, bw + 0.06, 0.04, 0.16, { bevel: 0.008, edge: M.worn }); box(M.strip, bx, 2.676, 7.9, bw - 0.1, 0.008, 0.025);
    frame("hanok", bx - 0.36, 1.78, 7.916, 0.72, 0.96, Math.PI, M.black);
    box(M.walnut, bx + 0.68, 1.8, 7.9, 0.86, 0.09, 0.03, { bevel: 0.007, edge: M.worn }); for (const x of [0.36, 0.68, 1.0]) rod(M.brass, [bx + x, 1.79, 7.89], [bx + x, 1.82, 7.8], 0.009, 0.014, { sides: 7, caps: "b" });
    // A wool coat and a scarf.
    cloth(mat("cloth", 0x59524a, { thin: true, step: 0.16 }), 14, 9, (s, t) => { const u = s * 2 - 1, wide = 0.045 + 0.2 * Math.min(1, t * 3) + 0.05 * t; return [bx + 0.68 + u * wide, 1.81 - t * 1.02 - 0.03 * u * u * (1 - t), 7.88 - 0.085 * (1 - u * u) * (0.4 + 0.6 * Math.sin(Math.min(1, t * 1.6) * 1.57)) - 0.018 * Math.sin(u * 10 + t * 3) * t]; });
    for (const s of [-1, 1]) cloth(mat("cloth", 0x59524a, { thin: true, step: 0.16 }), 3, 5, (a, t) => [bx + 0.68 + s * (0.2 + 0.08 * a + 0.03 * t), 1.65 - t * 0.66, 7.86 - 0.05 * Math.sin(a * Math.PI)]);
    for (const [o, d] of [[-0.03, 0.62], [0.05, 0.5]]) cloth(M.rust, 3, 6, (s, t) => [bx + 0.36 + o + (s - 0.5) * 0.11, 1.82 - t * d, 7.85 - 0.025 * Math.sin(t * 4 + s * 3)]);

    // Bench: tan leather on a walnut frame, inside x −4.78…−2.92, z 6.65…7.43.
    const sx = -3.85, sz = 7.04;
    for (const x of [-0.84, 0.84]) for (const z of [-0.3, 0.3]) rod(M.walnut, [sx + x, 0, sz + z], [sx + x * 0.98, 0.3, sz + z], 0.017, 0.028, { sides: 7 });
    box(M.walnut, sx, 0.31, sz, 1.8, 0.06, 0.72, { bevel: 0.012, edge: M.worn }); for (const s of [-1, 1]) puff(M.leather, sx + s * 0.445, 0.41, sz - 0.02, 0.86, 0.13, 0.66, 0.026);
    box(M.walnut, sx, 0.72, sz + 0.355, 1.8, 0.05, 0.04, { bevel: 0.01, edge: M.worn }); for (const x of [-0.86, -0.3, 0.3, 0.86]) rod(M.walnut, [sx + x, 0.33, sz + 0.34], [sx + x, 0.71, sz + 0.36], 0.014, 0.014, { sides: 7 });
    puff(M.leather, sx, 0.6, sz + 0.285, 1.7, 0.24, 0.08, 0.01, { tilt: 0.12 }); pillow(M.rust, sx + 0.62, 0.65, sz + 0.12, 0.38, 0.36, { tilt: 0.32, yaw: -0.12 });
    // A canvas bag slumped on the seat.
    pose({ x: sx - 0.55, y: 0.475, z: sz - 0.02, yaw: 0.2 }, () => { puff(M.ink, 0, 0.1, 0, 0.34, 0.2, 0.17, 0.02); for (const z of [-0.05, 0.05]) tube(M.tan, Array.from({ length: 8 }, (_, i) => { const t = (i / 7) * Math.PI; return [0.1 * Math.cos(t), 0.19 + 0.12 * Math.sin(t), z]; }), 0.008, 5); });

    // Threshold table: x −8.71…−8.03, z 4.77…5.87, top 0.86.
    const tx = -8.37, tz = 5.32;
    for (const x of [-0.28, 0.28]) for (const z of [-0.49, 0.49]) rod(M.walnut, [tx + x, 0, tz + z], [tx + x, 0.8, tz + z], 0.016, 0.027, { sides: 7 });
    box(M.walnut, tx, 0.75, tz, 0.6, 0.13, 1.02, { bevel: 0.009, edge: M.worn, skip: "Y" }); box(M.stone, tx, 0.842, tz, 0.68, 0.035, 1.1, { bevel: 0.007 }); box(M.walnut, tx, 0.2, tz, 0.56, 0.025, 0.98, { bevel: 0.006, edge: M.worn });
    for (const [z, m] of [[-0.02, M.dark], [0.3, M.linen]]) box(m, tx, 0.31, tz + z, 0.36, 0.19, 0.27, { bevel: 0.012 }); for (const z of [-0.36, -0.27]) puff(M.black, tx + 0.04, 0.25, tz + z, 0.26, 0.07, 0.08, 0.02);
    lamp(...CONSOLE_LAMP, 1.05); bowl(M.glaze, -8.3, 0.86, 5.73, 0.115, 0.05);
    for (const [i, m] of [M.paper, M.red, M.paper].entries()) box(m, -8.52, 0.866 + i * 0.006, 5.43, 0.16, 0.005, 0.23, { yaw: 0.1 - i * 0.24 });
    tree(-8.0, 7.15, 0.35, 1.52, M.darkstone);
    lathe(M.black, -2.28, 0, 7.83, [[0.1, 0], [0.1, 0.44], [0.092, 0.44]], 14); for (const [dx, m] of [[-0.03, M.blue], [0.035, M.black]]) { rod(m, [-2.28 + dx, 0.05, 7.83], [-2.28 + dx * 2.2, 0.72, 7.84], 0.012, 0.03, { sides: 7 }); rod(M.walnut, [-2.28 + dx * 2.2, 0.72, 7.84], [-2.28 + dx * 2.4, 0.88, 7.84], 0.011); }

    // East stretch of the south wall: switch, long low shelf, one tall print.
    box(M.black, -2, 1.28, 7.965, 0.2, 0.29, 0.03, { bevel: 0.006, edge, skip: "Z" }); box(M.led, -2, 1.3, 7.947, 0.1, 0.15, 0.006);
    frame("ridge", 0.05, 1.7, Z1, 1.5, 0.94, Math.PI); box(M.brass, 0.05, 2.33, 7.89, 0.6, 0.028, 0.05, { bevel: 0.008 }); rod(M.brass, [0.05, 2.33, 7.9], [0.05, 2.3, 7.97], 0.009); box(M.strip, 0.05, 2.313, 7.885, 0.54, 0.006, 0.03);
    box(M.walnut, 0.05, 0.62, 7.87, 1.9, 0.04, 0.2, { bevel: 0.008, edge: M.worn, skip: "Z" }); for (const x of [-0.7, 0.8]) box(M.brass, x, 0.57, 7.92, 0.02, 0.08, 0.1);
    books(0.62, 0.641, 7.86, [[M.blue, 0.24, 0.03, 0.16], [M.paper, 0.22, 0.026, 0.15], [M.red, 0.18, 0.022, 0.14]]); lathe(M.ceramic, -0.62, 0.64, 7.87, [[0.04, 0], [0.07, 0.07], [0.03, 0.17], [0.036, 0.21]], 14); for (const s of [-1, 0, 1]) tube(M.dark, [[-0.62, 0.82, 7.87], [-0.62 + s * 0.06, 1.05, 7.86], [-0.62 + s * 0.15, 1.26 - Math.abs(s) * 0.08, 7.88]], 0.004, 4);
    for (const x of [-0.18, 0.02]) pose({ x, y: 0.0, z: 7.84, yaw: Math.PI }, () => { puff(M.tan, 0, 0.055, 0.02, 0.095, 0.07, 0.25, 0.012); puff(M.tan, 0, 0.11, -0.05, 0.09, 0.07, 0.1, 0.01); });
    frame("tide", X1, 1.68, 6.42, 0.62, 0.83, -Math.PI / 2); frame("posterB", X1, 1.6, 7.28, 0.4, 0.6, -Math.PI / 2, M.black);
    floor(art("runner", { step: 0.32 }), -5.22, 0.9, 5.32, 6.48, 0.009);
  }

  function kitchen() {
    floor(M.slab, -9, 1.9, 0.2, 4.6); beams(0.2, 4.6, [2.62]); box(M.brass, (X1 - 9) / 2, 0.003, 0.2, X1 + 9, 0.012, 0.03, { skip: "y" });
    partition(0.42, 2.93); sconce(SCONCES[2]); ledge("x", -9, -8, 0.3);
    wall(M.wall, [X1, 0.2], [X1, 0.42], 2.38, H, [-1, 0, 0]); wall(M.wall, [X1, 2.93], [X1, 4.67], 2.38, H, [-1, 0, 0]); for (const z of [0.31, 3.8]) box(M.dark, X1 - 0.02, 3.2, z, 0.04, 0.14, z < 1 ? 0.22 : 1.74, { skip: "X" });
    frame("print", X1, 1.62, 2.28, 0.9, 0.45, -Math.PI / 2, M.black);

    // Island: x −6.3…−2.8, z 1.48…2.68, top 1.01. Its hinged front is a live piece.
    const ix = -4.55, iz = 2.08;
    box(M.black, ix, 0.05, iz, 3.2, 0.1, 0.94, { skip: "y" }); box(M.dark, ix, 0.52, iz - 0.02, 3.3, 0.84, 1.0, { skip: "yYZ" });
    for (let i = 0; i < 20; i++) if (-6.14 + i * 0.105 < -4.12) box(M.slat, -6.14 + i * 0.105, 0.52, 2.575, 0.07, 0.82, 0.03, { skip: "zyY" }); box(M.dark, -5.16, 0.52, 2.55, 2.1, 0.84, 0.02, { skip: "zyY" }); box(M.dark, -2.93, 0.52, 2.56, 0.06, 0.84, 0.06, { skip: "yY" });
    for (let i = 0; i < 31; i++) box(M.slat, -6.14 + i * 0.106, 0.52, 1.55, 0.07, 0.82, 0.03, { skip: "ZyY" }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) box(M.slat, ix + s * 1.66, 0.52, 1.63 + i * 0.108, 0.03, 0.82, 0.07, { skip: "yY" });
    box(M.stone, ix, 0.98, iz, 3.5, 0.06, 1.2, { bevel: 0.008 }); for (const y of [0.075, 0.905]) box(M.brass, -4.1, y, 2.775, 2.3, 0.014, 0.018);
    // Hob, a pan, a board with the evening's cooking.
    box(M.gloss, -3.72, 1.013, 1.86, 0.78, 0.008, 0.48, { bevel: 0.003, edge }); for (const [x, z, r] of [[-3.9, 1.75, 0.09], [-3.55, 1.75, 0.075], [-3.9, 1.98, 0.075], [-3.55, 1.98, 0.09]]) lathe(mat("plain", 0x3a3634), x, 1.0175, z, [[r, 0], [r * 0.93, 0.0005]], 18);
    bowl(M.black, -3.9, 1.018, 1.75, 0.13, 0.055); rod(M.dark, [-3.98, 1.07, 1.65], [-4.14, 1.09, 1.47], 0.011, 0.014, { sides: 6, caps: "b" });
    box(M.walnut, -3.35, 1.022, 2.4, 0.44, 0.024, 0.27, { bevel: 0.007, edge: M.worn, yaw: 0.12 }); for (const [x, z, m] of [[-3.45, 2.39, M.red], [-3.38, 2.45, M.red], [-3.24, 2.36, mat("plain", 0x55703c)]]) lathe(m, x, 1.034, z, [[0, 0], [0.032, 0.012], [0.036, 0.034], [0.02, 0.055], [0, 0.058]], 10); box(M.chrome, -3.27, 1.037, 2.45, 0.2, 0.003, 0.034, { yaw: 0.6 });
    for (const x of [-5.85]) { box(mat("cloth", 0x7c6a4e), x, 1.0125, 2.42, 0.42, 0.004, 0.3); lathe(art("dish"), x, 1.015, 2.42, [[0.125, 0.012], [0.08, 0.002], [0, 0.002]], 20); bowl(M.glaze, x, 1.018, 2.42, 0.075, 0.055); rod(M.dark, [x + 0.17, 1.018, 2.31], [x + 0.165, 1.018, 2.53], 0.004); rod(M.dark, [x + 0.182, 1.018, 2.31], [x + 0.18, 1.018, 2.53], 0.004); }
    lathe(M.ceramic, -4.62, 1.01, 1.75, [[0.05, 0], [0.066, 0.05], [0.062, 0.15], [0.055, 0.15]], 14); for (const [a, h] of [[0, 0.3], [0.9, 0.27], [2.2, 0.32], [3.6, 0.28], [5, 0.3]]) rod(h > 0.29 ? M.walnut : M.black, [-4.62 + Math.sin(a) * 0.02, 1.05, 1.75 + Math.cos(a) * 0.02], [-4.62 + Math.sin(a) * 0.06, 1.01 + h, 1.75 + Math.cos(a) * 0.06], 0.006, 0.012, { sides: 6, caps: "b" });

    for (const x of [-5.85, -4.84]) stool(x, 3.35);
    // Small dining table, one chair, a place laid at the far end.
    const tx = -3.55, tz = 0.88;
    for (const x of [-0.7, 0.7]) for (const z of [-0.29, 0.29]) rod(M.walnut, [tx + x, 0, tz + z], [tx + x * 0.96, 0.71, tz + z * 0.94], 0.018, 0.03, { sides: 8 });
    box(M.dark, tx, 0.69, tz, 1.42, 0.05, 0.6, { skip: "Y" }); box(M.walnut, tx, 0.75, tz, 1.62, 0.04, 0.78, { bevel: 0.01, edge: M.worn });
    box(M.linen, -4.08, 0.772, tz, 0.4, 0.004, 0.52); bowl(M.ceramic, -4.08, 0.774, tz + 0.02, 0.13, 0.07); for (const [dx, dz] of [[-0.04, 0], [0.04, 0.03], [0.0, -0.04]]) lathe(M.mustard, -4.08 + dx, 0.79, tz + 0.02 + dz, [[0, 0], [0.038, 0.02], [0.036, 0.05], [0, 0.066]], 9);
    chair(-2.36, 0.94, -Math.PI / 2);
    for (const [x, z] of PENDANTS) { rod(M.black, [x, 2.14, z], [x, H, z], 0.005, 0.005, { sides: 5 }); lathe({ ...M.black, tint: linear(0x2c3b38), thin: true }, x, 1.9, z, [[0.24, 0], [0.225, 0.05], [0.12, 0.17], [0.045, 0.22], [0.03, 0.27]], 22); lathe(mat("plain", 0xffc185, { glow: 1.15 }), x, 1.901, z, [[0.234, 0], [0.218, 0.048], [0.11, 0.165]], 22); lathe(M.bulb, x, 1.93, z, [[0, 0], [0.045, 0.035], [0.03, 0.09]], 10); }
  }
  function stool(x, z) {
    // Faces the island (−Z); inside 0.62 × 0.62, 0.93 high.
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(M.black, [x + a * 0.23, 0, z + b * 0.22], [x + a * 0.16, 0.64, z + b * 0.15], 0.012, 0.015, { sides: 6 });
    for (const [a, b] of [[[-0.2, -0.19], [0.2, -0.19]], [[-0.2, 0.19], [0.2, 0.19]], [[-0.2, -0.19], [-0.2, 0.19]], [[0.2, -0.19], [0.2, 0.19]]]) rod(M.brass, [x + a[0], 0.24, z + a[1]], [x + b[0], 0.24, z + b[1]], 0.009, 0.009, { sides: 6 });
    puff(M.leather, x, 0.68, z, 0.42, 0.08, 0.4, 0.018); cloth({ ...M.leather, thin: true }, 9, 3, (s, t) => { const a = (s - 0.5) * 2.1; return [x + Math.sin(a) * 0.235, 0.92 - t * 0.17, z + Math.cos(a) * 0.225]; });
    for (const a of [-0.55, 0.55]) rod(M.black, [x + Math.sin(a) * 0.19, 0.66, z + Math.cos(a) * 0.18], [x + Math.sin(a) * 0.24, 0.9, z + Math.cos(a) * 0.235], 0.009, 0.009, { sides: 6 });
  }
  function chair(x, z, yaw) {
    pose({ x, z, yaw }, () => {
      for (const a of [-1, 1]) { rod(M.walnut, [a * 0.21, 0, 0.21], [a * 0.19, 0.44, 0.19], 0.014, 0.022, { sides: 7 }); rod(M.walnut, [a * 0.21, 0, -0.24], [a * 0.19, 0.9, -0.24], 0.014, 0.02, { sides: 7 }); }
      box(M.walnut, 0, 0.43, 0, 0.42, 0.045, 0.42, { bevel: 0.01, edge: M.worn }); puff(M.moleskin, 0, 0.475, 0, 0.42, 0.055, 0.42, 0.016);
      for (const y of [0.64, 0.78]) cloth({ ...M.walnut, thin: true }, 6, 1, (s, t) => { const u = s * 2 - 1; return [u * 0.2, y + 0.045 - t * 0.09, -0.25 - 0.035 * (1 - u * u)]; });
    });
  }

  function lounge() {
    beams(-8, 0.2, [-1.1, -3.75, -6.4]);
    for (const [a, b] of [[-8, -5.67], [-3.93, -1.32]]) partition(a, b);
    wall(M.wall, [X1, -5.67], [X1, -3.93], 2.38, H, [-1, 0, 0]); wall(M.wall, [X1, -1.32], [X1, 0.2], 2.38, H, [-1, 0, 0]); for (const [z, w] of [[-4.8, 1.74], [-0.56, 1.52]]) box(M.dark, X1 - 0.02, 3.2, z, 0.04, 0.14, w, { skip: "X" });
    sconce(SCONCES[0]); sconce(SCONCES[1]); frame("hanok", X1, 1.68, -3.3, 0.54, 0.72, -Math.PI / 2, M.black); frame("posterA", X1, 1.66, -1.9, 0.4, 0.6, -Math.PI / 2);
    ledge("z", -8, -9, X1);
    for (const [a, b] of [[[-8.82, -7.78], [-8.2, -7.78]], [[1.1, -7.78], [1.8, -7.78]], [[-8.78, -7.7], [-8.78, -7.05]]]) curtain(M.drape, a, b, 3.02, 5); rod(M.black, [-8.9, 3.04, -7.78], [1.86, 3.04, -7.78], 0.012);
    floor(art("carpet", { step: 0.29 }), -7.28, -1.92, -5.72, -1.6, 0.009);

    // Sofa: x −5.97…−2.53, z −3.74…−2.62, back to the kitchen, 1.04 at most.
    const sx = -4.25, sz = -3.18;
    for (const x of [-1.55, 1.55]) for (const z of [-0.42, 0.42]) box(M.walnut, sx + x, 0.055, sz + z, 0.07, 0.11, 0.07, { skip: "y" });
    box(M.walnut, sx, 0.15, sz, 3.38, 0.08, 1.06, { bevel: 0.012, edge: M.worn }); box(M.sofaDark, sx, 0.27, sz, 3.32, 0.17, 1.02, { bevel: 0.03 });
    box(M.sofa, sx, 0.56, sz + 0.43, 3.36, 0.52, 0.2, { bevel: 0.07 }); for (const s of [-1, 1]) puff(M.sofa, sx + s * 1.58, 0.46, sz - 0.03, 0.25, 0.42, 1.0, 0.012);
    for (const i of [-1, 0, 1]) { puff(M.sofa, sx + i * 0.965, 0.41, sz - 0.12, 0.94, 0.17, 0.78, 0.03); puff(M.sofa, sx + i * 0.965, 0.71, sz + 0.27, 0.93, 0.42, 0.18, 0.03, { tilt: 0.17 }); }
    pillow(M.rust, sx - 1.2, 0.72, sz + 0.1, 0.46, 0.44, { tilt: 0.33, yaw: 0.3 }); pillow(M.ink, sx - 0.86, 0.69, sz + 0.05, 0.4, 0.38, { tilt: 0.36, yaw: -0.1 }); pillow(M.linen, sx + 1.18, 0.71, sz + 0.1, 0.46, 0.42, { tilt: 0.33, yaw: -0.28 });
    cloth(M.rust, 9, 16, (s, t) => { const w = 0.62 * (s - 0.5), path = [[0.38, 0.55], [0.86, 0.545], [0.835, 0.4], [0.525, 0.1], [0.52, -0.5], [0.24, -0.545]], f = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), q = f - i; return [sx + 0.72 + w + 0.02 * Math.sin(t * 9), path[i][0] * (1 - q) + path[i + 1][0] * q + 0.012 + 0.006 * Math.sin(s * 19 + t * 5), sz + path[i][1] * (1 - q) + path[i + 1][1] * q + 0.006 * Math.cos(s * 17)]; });

    // Low table: x −5.15…−3.33, z −5.17…−4.25, top 0.47.
    const tx = -4.24, tz = -4.71;
    for (const s of [-1, 1]) box(M.dark, tx + s * 0.58, 0.205, tz, 0.3, 0.41, 0.62, { bevel: 0.012, edge: M.worn, skip: "y" }); box(M.walnut, tx, 0.13, tz, 1.1, 0.03, 0.56, { bevel: 0.007, edge: M.worn }); box(M.stone, tx, 0.44, tz, 1.82, 0.06, 0.92, { bevel: 0.012 });
    books(tx - 0.1, 0.145, tz, [[M.blue, 0.32, 0.03, 0.24], [M.mustard, 0.28, 0.026, 0.22]]); box(M.dark, tx + 0.02, 0.476, tz - 0.12, 0.44, 0.014, 0.3, { bevel: 0.005, edge: M.worn });
    lathe(M.glaze, tx - 0.06, 0.483, tz - 0.12, [[0.04, 0], [0.085, 0.045], [0.075, 0.1], [0.03, 0.115], [0.014, 0.135], [0, 0.138]], 16); rod(M.glaze, [tx + 0.0, 0.53, tz - 0.12], [tx + 0.1, 0.585, tz - 0.12], 0.015, 0.009, { sides: 7 }); tube(M.walnut, Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * Math.PI; return [tx - 0.06 + 0.075 * Math.cos(t), 0.58 + 0.085 * Math.sin(t), tz - 0.12]; }), 0.006, 5);
    for (const [x, z] of [[0.17, -0.18], [0.16, -0.05]]) lathe(M.ceramic, tx + x, 0.483, tz + z, [[0.022, 0], [0.034, 0.03], [0.036, 0.05], [0.031, 0.05], [0.02, 0.01]], 12); mug(-3.98, 0.47, -4.38, M.ceramic);

    // Media unit: x −5.6…−2.7, z −7.43…−6.93. The picture itself is a live quad.
    const mx = -4.15, mz = -7.18;
    box(M.black, mx, 0.05, mz, 2.7, 0.1, 0.4, { skip: "y" }); box(M.walnut, mx, 0.3, mz, 2.9, 0.4, 0.5, { bevel: 0.01, edge: M.worn }); for (let i = 0; i < 26; i++) box(M.slat, mx - 1.38 + i * 0.0715, 0.3, mz + 0.256, 0.045, 0.34, 0.016, { skip: "zyY" }); box(M.gloss, mx + 0.98, 0.3, mz + 0.254, 0.86, 0.3, 0.01); box(M.black, mx + 0.98, 0.25, mz + 0.262, 0.7, 0.07, 0.01, { bevel: 0.003, edge }); box(M.led, mx + 0.7, 0.25, mz + 0.269, 0.012, 0.012, 0.003);
    box(M.black, mx, 1.31, -7.262, 2.66, 0.9, 0.07, { bevel: 0.01, edge }); box(M.steel, mx, 0.68, -7.29, 0.5, 0.4, 0.04); box(M.steel, mx, 0.51, -7.24, 0.8, 0.016, 0.26, { bevel: 0.005 });
    box(M.black, mx + 0.1, 0.545, -7.03, 1.15, 0.075, 0.09, { bevel: 0.012, edge }); lamp(...MEDIA_LAMP, 0.95, M.ceramic); lathe(M.darkstone, -3.05, 0.5, -7.14, [[0.05, 0], [0.095, 0.08], [0.04, 0.2], [0.05, 0.24]], 14); books(-3.42, 0.5, -7.12, [[M.red, 0.26, 0.028, 0.19], [M.paper, 0.24, 0.024, 0.18]]);

    // Reading chair on its own angle, 1.05 square, 1.15 at most.
    pose({ x: -7.1, z: -5.72, yaw: Math.PI / 3 }, () => {
      for (const s of [-1, 1]) { rod(M.walnut, [s * 0.36, 0, 0.36], [s * 0.35, 0.56, 0.3], 0.018, 0.022, { sides: 7 }); rod(M.walnut, [s * 0.36, 0, -0.4], [s * 0.35, 0.56, -0.28], 0.018, 0.022, { sides: 7 }); box(M.walnut, s * 0.355, 0.575, 0.0, 0.06, 0.032, 0.72, { bevel: 0.012, edge: M.worn }); }
      box(M.walnut, 0, 0.27, 0.02, 0.68, 0.05, 0.66, { bevel: 0.01, edge: M.worn }); puff(M.leather, 0, 0.36, 0.04, 0.62, 0.14, 0.66, 0.035); puff(M.leather, 0, 0.72, -0.31, 0.6, 0.6, 0.14, 0.012, { tilt: -0.24 }); puff(M.leather, 0, 0.99, -0.355, 0.5, 0.14, 0.13, 0.02, { tilt: -0.24 });
      pillow(M.linen, 0.05, 0.57, -0.13, 0.4, 0.3, { tilt: -0.35 });
    });
    // Receiver cabinet: x −8.34…−7.76, z −2.1…−0.76, top 0.91. The set on it is live.
    const rx = -8.05, rz = -1.43;
    for (const z of [-0.56, 0.56]) for (const x of [-0.2, 0.2]) rod(M.walnut, [rx + x, 0, rz + z], [rx + x, 0.2, rz + z], 0.015, 0.024, { sides: 7 });
    box(M.walnut, rx, 0.55, rz, 0.56, 0.72, 1.35, { bevel: 0.012, edge: M.worn }); for (const [z, w] of [[-0.44, 0.4], [0.0, 0.42], [0.44, 0.4]]) box(M.slat, rx + 0.283, 0.55, rz + z, 0.014, 0.6, w, { bevel: 0.005, edge: M.worn }); for (const z of [-0.27, 0.16]) box(M.brass, rx + 0.297, 0.6, rz + z, 0.012, 0.16, 0.014);
    for (const z of [-0.86]) pose({ x: -8.03, y: 0.91, z }, () => { box(M.walnut, 0, 0.14, 0, 0.2, 0.28, 0.16, { bevel: 0.007, edge: M.worn }); picture(art("cone"), 0.1015, 0.1, 0, 0.13, 0.13, Math.PI / 2); picture(art("cone"), 0.1015, 0.215, 0, 0.06, 0.06, Math.PI / 2); });
    lamp(...RADIO_LAMP, 1.05, M.darkstone);
    tree(0.8, -6.96, 0.385, 1.78);
    // Paper lantern low over the table.
    const [x, y, z] = LANTERN; rod(M.black, [x, y + 0.2, z], [x, H, z], 0.004, 0.004, { sides: 5 }); lathe(M.lantern, x, y - 0.21, z, Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = t * Math.PI; return [Math.max(0.06, 0.27 * Math.sin(a) ** 0.55) + (i % 2 ? 0.006 : 0), 0.46 * t]; }), 20); lathe(M.black, x, y - 0.215, z, [[0.066, 0], [0.066, 0.012]], 14);
    for (const [px, r] of [[-7.6, 0.07], [-1.05, 0.085]]) { lathe(px < -5 ? M.glaze : M.ceramic, px, 0.385, -7.88, [[r * 0.7, 0], [r, r * 1.5], [r * 0.9, r * 1.55]], 12); plant([px, 0.385 + r * 1.4, -7.88], 8, r * 2.9, 0.55); }
    books(-1.7, 0.385, -7.88, [[M.mustard, 0.24, 0.03, 0.17], [M.ink, 0.22, 0.024, 0.16], [M.paper, 0.2, 0.02, 0.15]]);
  }
}

const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n), WARM = [1, 0.6, 0.3];
const bar = (name, x, z, power) => ({ name, at: span(x - 1, x + 1, 3).map((q) => [q, 3.2, z]), color: [1, 0.66, 0.38], power, range: 6.5, normal: [0, -1, 0], soft: 0.3 });
const shade = (name, [x, y, z], s, power) => ({ name, at: [[x, y + 0.31 * s, z]], color: WARM, power, range: 5, soft: 0.12, wrap: 0.25, skin: 0.19 * s });
/** Every light is a thing in the room: glass on two sides, lamps in the rest. */
export const LIGHTS = [
  { name: "north glass", at: [1.0, 2.3].flatMap((y) => span(-9, 1.8, 7).map((x) => [x, y, -7.99])), color: [0.27, 0.45, 1], power: 20, range: 12, normal: [0, -0.3, 0.95], soft: 0.5, skin: 0.35 },
  { name: "west glass", at: [1.0, 2.3].flatMap((y) => span(-8, 8, 9).map((z) => [-8.99, y, z])), color: [0.27, 0.45, 1], power: 25, range: 12, normal: [0.95, -0.3, 0], soft: 0.5, skin: 0.35 },
  bar("lounge track", -3.5, -4.1, 4.2), bar("kitchen track", -4.8, 2.1, 3.8), bar("foyer track", -3.85, 6.4, 5),
  ...PENDANTS.map(([x, z], i) => ({ name: `pendant ${i}`, at: [[x, 1.93, z]], color: [1, 0.62, 0.32], power: 1.8, range: 5.5, aim: [0, -1, 0], cone: [0.62, 0.3], spill: 0.12, soft: 0.12, skin: 0.1 })),
  { name: "lantern", at: [[LANTERN[0], LANTERN[1] - 0.24, LANTERN[2]], [LANTERN[0] + 0.3, LANTERN[1], LANTERN[2]], [LANTERN[0] - 0.3, LANTERN[1], LANTERN[2]], [LANTERN[0], LANTERN[1], LANTERN[2] + 0.3], [LANTERN[0], LANTERN[1], LANTERN[2] - 0.3]], color: [1, 0.64, 0.34], power: 3.4, range: 7, soft: 0.2, wrap: 0.2 },
  ...SCONCES.map((z, i) => ({ name: `sconce ${i}`, at: [[X1 - 0.09, 2.08, z], [X1 - 0.09, 1.7, z]], color: WARM, power: 1.0, range: 5, soft: 0.08, wrap: 0.3 })),
  shade("console lamp", CONSOLE_LAMP, 1.05, 1.5), shade("radio lamp", RADIO_LAMP, 1.05, 1.5), shade("media lamp", MEDIA_LAMP, 0.95, 1.4),
  { name: "bay strip", at: span(-4.9, -2.55, 4).map((x) => [x, 2.64, 7.86]), color: WARM, power: 1.5, range: 4, soft: 0.1, wrap: 0.2 },
  { name: "picture light", at: [[-0.1, 2.28, 7.87], [0.2, 2.28, 7.87]], color: WARM, power: 0.42, range: 2.6, soft: 0.08, wrap: 0.35 },
  { name: "lift line", at: span(-7.15, -6.1, 3).map((x) => [x, 2.08, 7.68]), color: WARM, power: 0.7, range: 3, soft: 0.1, wrap: 0.25 },
  { name: "counter strip", at: span(0.5, 3.1, 3).map((z) => [-8.1, 1.62, z]), color: [1, 0.68, 0.4], power: 1.2, range: 3.8, soft: 0.12, wrap: 0.2 },
];
export const AMBIENT = { sky: [0.23, 0.245, 0.325], ground: [0.27, 0.21, 0.17] };
