// Room 03, modelled in the apartment's world metres. +Z is south, the desk wall.
// Solid pieces stay inside the collision boxes in lib/penthouse/layout.js; the
// rest is flat, overhead, or closer to a wall than the player can stand.
import { mesher, linear } from "./mesher.mjs";

const mat = (cell, tint, extra = {}) => ({ cell, tint: linear(tint), ...extra });
const M = {
  floor: mat("planks", 0x8a6246, { step: 0.36 }), rug: mat("rug", 0xffffff, { step: 0.29 }),
  wall: mat("plaster", 0x9c8b7b, { step: 0.45 }), deep: mat("plaster", 0x47565a, { step: 0.55 }), ceiling: mat("plaster", 0x6d625b, { step: 0.7 }),
  walnut: mat("walnut", 0x9a6a47, { step: 0.6 }), dark: mat("walnut", 0x593b2a, { step: 1.1 }), slat: mat("walnut", 0x8a5b3c, { step: 0.8 }), worn: linear(0xd6a679),
  steel: mat("metal", 0x3a3b3f, { step: 0.5 }), chrome: mat("metal", 0xa8a39a), brass: mat("metal", 0xb98f55), cream: mat("metal", 0xb7a98f), rubber: mat("leather", 0x232326), black: mat("metal", 0x1b1b1f),
  chairCloth: mat("cloth", 0x6d756f, { step: 0.12 }), sofa: mat("cloth", 0x6c6a4c, { step: 0.2 }), sofaDark: mat("cloth", 0x4d4b38, { step: 0.2 }), rust: mat("cloth", 0xa9563a, { step: 0.14, thin: true }), linen: mat("cloth", 0xcdbd9e, { step: 0.14 }),
  curtain: mat("cloth", 0x8d8b86, { step: 0.5, thin: true }), hood: mat("cloth", 0x55606b, { thin: true }), ceramic: mat("plain", 0xb9a68a), glaze: mat("plain", 0x4d6d68), soil: mat("plain", 0x2b1d15), plastic: mat("plain", 0x8f8674), shell: mat("plain", 0x5d5a56),
  leaf: mat("leaf", 0x9dc48e, { thin: true }), paper: mat("plain", 0xd8cbb0), red: mat("plain", 0xa2432f), blue: mat("plain", 0x35505f), mustard: mat("plain", 0xb8893f), cable: mat("plain", 0x141417),
  vent: mat("vent", 0x55524e), cone: mat("cone", 0xffffff),
  lampGlow: mat("plain", 0xffc487, { glow: 2.6 }), shade: mat("plain", 0x2f4f49), strip: mat("plain", 0xffb877, { glow: 1.35 }), neon: mat("plain", 0xff6a45, { glow: 1.7 }), neonCore: mat("plain", 0xffb99b, { glow: 2.2 }), led: mat("plain", 0xffa24c, { glow: 1.6 }), teal: mat("plain", 0x58d8c0, { glow: 0.9 }), sky: mat("plain", 0x7ea6ff, { glow: 0.6 }),
};
const art = (cell, tint = 0xffffff, extra) => mat(cell, tint, extra);
export const CHAIR = [6.7, 0, 5.17], IDLE_TURN = 0.62;
export const DISPLAY = { x: 6.97, y: 1.085, z: 6.583, width: 0.87, height: 0.365 };
export const TUBE = { x: 7.77, y: 0.985, z: 6.33, width: 0.29, height: 0.215, yaw: 0.24 };
export const WINDOW = { z: [4.72, 7.48], y: [0.92, 2.62] };
export const LAMP = [6.62, 1.655, 6.25];

export function room03() {
  const k = mesher(), { box, rod, tube, lathe, sheet, quad, picture, pose } = k;
  const X0 = 2.112, X1 = 8.98, Z0 = 1.4, Z1 = 7.98, H = 3.33;
  const wall = (m, a, b, y0, y1, n) => quad([[a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]], [a[0], y0, a[1]]], m, { normals: Array(4).fill(n) });

  // Shell. The liner sits two centimetres inside the structural walls.
  quad([[X0 - 0.03, 0.004, Z0], [9, 0.004, Z0], [9, 0.004, 8], [X0 - 0.03, 0.004, 8]], M.floor, { normals: Array(4).fill([0, 1, 0]) });
  quad([[X0, H, Z0], [X1, H, Z0], [X1, H, Z1], [X0, H, Z1]], M.ceiling, { normals: Array(4).fill([0, -1, 0]) });
  wall(M.wall, [X0, Z0], [X1, Z0], 0, H, [0, 0, 1]);
  wall(M.wall, [X0, Z0], [X0, 2.93], 0, H, [1, 0, 0]); wall(M.wall, [X0, 4.67], [X0, Z1], 0, H, [1, 0, 0]); wall(M.wall, [X0, 2.93], [X0, 4.67], 2.38, H, [1, 0, 0]);
  wall(M.deep, [X0, Z1], [X1, Z1], 0, H, [0, 0, -1]);
  const [w0, w1] = WINDOW.z, [s0, s1] = WINDOW.y, east = [-1, 0, 0];
  wall(M.wall, [X1, Z0], [X1, w0], 0, H, east); wall(M.wall, [X1, w1], [X1, Z1], 0, H, east); wall(M.wall, [X1, w0], [X1, w1], 0, s0, east); wall(M.wall, [X1, w0], [X1, w1], s1, H, east);
  for (const [x, z, w, d] of [[(X0 + X1) / 2, Z0 + 0.012, X1 - X0, 0.024], [(X0 + X1) / 2, Z1 - 0.012, X1 - X0, 0.024], [X1 - 0.012, (Z0 + Z1) / 2, 0.024, Z1 - Z0], [X0 + 0.012, 6.33, 0.024, 3.3], [X0 + 0.012, 2.16, 0.024, 1.5]]) box(M.dark, x, 0.06, z, w, 0.12, d, { skip: "y", bevel: 0.008 });
  // Two ceiling beams. The south one boxes in the apartment's bright strip.
  for (const z of [2.5, 5.1]) box(M.dark, (X0 + X1) / 2, 3.25, z, X1 - X0, 0.17, 0.26, { bevel: 0.014, skip: "YxX" });
  rod(M.black, [4.3, 3.13, 5.1], [8.4, 3.13, 5.1], 0.013);
  for (const [x, dx] of [[5.0, -0.05], [6.6, 0.03], [8.0, 0.07]]) { rod(M.black, [x, 3.13, 5.1], [x, 3.05, 5.1], 0.011); rod(M.black, [x, 3.07, 5.06], [x + dx, 2.93, 5.2], 0.04, 0.05, { sides: 10, caps: "a" }); }

  // Window: deep walnut sill, dark frame with one off-centre mullion, plain curtains.
  const zc = (w0 + w1) / 2, yc = (s0 + s1) / 2;
  for (const z of [w0, w1]) box(M.wall, 9.09, yc, z + (z === w0 ? -0.01 : 0.01), 0.24, s1 - s0, 0.02);
  box(M.wall, 9.09, s1 + 0.01, zc, 0.24, 0.02, w1 - w0);
  box(M.walnut, 8.985, s0 - 0.018, zc, 0.36, 0.036, w1 - w0 + 0.16, { bevel: 0.007, edge: M.worn });
  for (const [y, z, h, d] of [[s0 + 0.03, zc, 0.06, w1 - w0], [s1 - 0.03, zc, 0.06, w1 - w0], [yc, w0 + 0.03, s1 - s0, 0.06], [yc, w1 - 0.03, s1 - s0, 0.06], [yc, 6.42, s1 - s0, 0.045], [2.14, 5.55, 0.035, 1.7]]) box(M.black, 9.1, y, z, 0.07, h, d, { bevel: 0.006, edge: linear(0x55585e) });
  rod(M.black, [8.9, 2.78, 4.3], [8.9, 2.78, 7.9], 0.012);
  for (const [a, b, f] of [[4.32, 4.78, 9], [7.4, 7.86, 9]]) sheet(M.curtain, 20, 3, (s, t) => [8.89 + 0.034 * Math.sin(s * f * 6.283) * (0.7 + 0.3 * t), 2.78 - t * 2.74, a + (b - a) * s + 0.01 * Math.sin(t * 5 + s * 9)], { uv: undefined });
  for (const [z, r] of [[4.98, 0.055], [7.18, 0.07]]) { lathe(z < 6 ? M.ceramic : M.glaze, 8.93, s0, z, [[r * 0.7, 0], [r, r * 1.5], [r * 0.9, r * 1.55]], 10); plant([8.93, s0 + r * 1.4, z], 6, r * 2.6, 0.5); }
  for (const [y, c] of [[0.928, M.red], [0.942, M.paper], [0.955, M.blue]]) box(c, 8.9, y + 0.006, 5.42, 0.11, 0.013, 0.16, { yaw: y * 9 });

  // Rug, worn flat, and the floor lead that crosses it.
  quad([[4.45, 0.0085, 3.0], [7.95, 0.0085, 3.0], [7.95, 0.0085, 5.62], [4.45, 0.0085, 5.62]], M.rug, { normals: Array(4).fill([0, 1, 0]) });

  desk();
  shelf();
  sofa();
  walls();
  pot();
  k.tags.part = "chair"; k.tags.shade = false; chair(); k.tags.part = "set"; k.tags.shade = true;
  return k.tris;

  function plant([x, y, z], count, length, spread, wide = 0.42) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + 0.4, lift = 0.35 + 0.6 * ((i * 0.618) % 1), len = length * (0.75 + 0.35 * ((i * 0.41) % 1)), dx = Math.sin(a), dz = Math.cos(a);
      sheet(M.leaf, 3, 2, (s, t) => { const u = (t - 0.5) * wide * len * Math.sin(Math.PI * Math.min(1, s * 0.92 + 0.06)), out = s * len * spread * 1.4; return [x + dx * out + dz * u, y + len * lift * s * 1.5 - len * 0.55 * s * s + Math.abs(t - 0.5) * 0.12 * len, z + dz * out - dx * u]; });
    }
  }
  function speaker(x, y, z, s, yaw = 0) {
    pose({ x, y, z, yaw }, () => {
      box(M.black, 0, 0.14 * s, 0, 0.17 * s, 0.28 * s, 0.19 * s, { bevel: 0.009, edge: linear(0x47443f), skip: "y" });
      picture(M.cone, 0, 0.1 * s, -0.0965 * s, 0.135 * s, 0.135 * s, Math.PI); picture(M.cone, 0, 0.215 * s, -0.0965 * s, 0.062 * s, 0.062 * s, Math.PI);
    });
  }

  function desk() {
    const C0 = 5.27, C1 = 6.36, F = 5.915, B = 6.86, mid = (C0 + C1) / 2, dz = (F + B) / 2;
    // Outboard cabinet: its top is the 1.34 m surface the camera and dropped props rest on.
    for (const x of [C0 + 0.016, C1 - 0.016]) box(M.walnut, x, 0.68, dz, 0.032, 1.24, B - F, { bevel: 0.006, edge: M.worn, skip: "y" });
    box(M.walnut, mid, 1.322, dz, C1 - C0 + 0.02, 0.036, B - F, { bevel: 0.007, edge: M.worn });
    for (const y of [0.075, 0.395, 0.815]) box(M.dark, mid, y, dz + 0.02, C1 - C0 - 0.06, 0.026, B - F - 0.06);
    box(M.black, mid, 0.69, B - 0.02, C1 - C0 - 0.06, 1.22, 0.012);
    for (const x of [C0 + 0.05, C1 - 0.05]) for (const z of [F + 0.05, B - 0.05]) box(M.steel, x, 0.03, z, 0.05, 0.06, 0.05);
    const rows = [["rackA", 1.222], ["rackB", 1.072], ["rackC", 0.935]];
    for (const [cell, y] of rows) box(M.black, mid, y, F + 0.2, 1.0, 0.132, 0.36, { bevel: 0.005, edge: linear(0x7a746a), art: { on: "z", mat: art(cell) } });
    for (const x of [C0 + 0.055, C1 - 0.055]) box(M.chrome, x, 1.075, F + 0.035, 0.022, 0.46, 0.02);
    box(art("records"), mid - 0.16, 0.565, F + 0.21, 0.66, 0.31, 0.3, { art: { on: "z", mat: art("records") } });
    box(M.blue, mid + 0.25, 0.56, F + 0.2, 0.016, 0.305, 0.3, { roll: -0.17 }); box(M.mustard, mid + 0.31, 0.553, F + 0.21, 0.014, 0.305, 0.3, { roll: -0.24 });
    box(M.walnut, mid, 0.235, F + 0.018, 1.0, 0.27, 0.03, { bevel: 0.008, edge: M.worn }); rod(M.brass, [mid - 0.14, 0.275, F - 0.022], [mid + 0.14, 0.275, F - 0.022], 0.008);
    for (const x of [-0.14, 0.14]) rod(M.brass, [mid + x, 0.275, F - 0.022], [mid + x, 0.275, F + 0.01], 0.006, 0.006, { sides: 5 });
    speaker(5.92, 1.34, 6.7, 1.05, -0.3);
    // Tapes beside the lamp foot.
    for (const [i, c] of [M.paper, M.red, M.black].entries()) box(c, 6.21, 1.349 + i * 0.018, 6.43, 0.11, 0.016, 0.07, { yaw: 0.2 - i * 0.22 });

    // Desk: one thick worn slab between the cabinet and a steel frame.
    const D1 = 8.27, top = 0.738, dx = (C1 + D1) / 2;
    box(M.walnut, dx, top - 0.02, dz, D1 - C1, 0.04, B - F, { bevel: 0.009, edge: M.worn });
    for (const z of [F + 0.07, B - 0.07]) box(M.steel, D1 - 0.07, 0.35, z, 0.045, 0.7, 0.045, { bevel: 0.006, edge: linear(0x6a6660) });
    for (const y of [0.05, 0.66]) box(M.steel, D1 - 0.07, y, dz, 0.04, 0.04, B - F - 0.18);
    box(M.steel, dx, 0.655, B - 0.07, D1 - C1 - 0.1, 0.045, 0.03); box(M.vent, dx - 0.15, 0.56, B - 0.12, 1.3, 0.07, 0.12);
    box(M.rubber, 6.97, top + 0.002, 6.13, 0.98, 0.005, 0.35);

    // Main display. Its picture is a live quad; this is the case, arm and back.
    const { x, y, z, width, height } = DISPLAY;
    box(M.black, x, y, z + 0.03, width + 0.036, height + 0.044, 0.05, { bevel: 0.008, edge: linear(0x4c4a49) });
    box(M.black, x, y - 0.02, z + 0.07, 0.36, 0.24, 0.05, { bevel: 0.02, art: { on: "Z", mat: art("vent", 0x55524e), uv: [0, 0, 1, 1] } });
    box(M.steel, x, 0.87, z + 0.105, 0.07, 0.3, 0.03); box(M.steel, x, top + 0.008, z + 0.06, 0.3, 0.014, 0.2, { bevel: 0.005 });
    box(M.led, x + width / 2 - 0.03, y - height / 2 - 0.012, z + 0.003, 0.014, 0.004, 0.004);
    // A chunky colour tube on a home console, turned to the chair.
    pose({ x: TUBE.x, z: TUBE.z, yaw: TUBE.yaw }, () => {
      const c = TUBE.y, w = 0.4, h = 0.335;
      box(M.plastic, 0, top + 0.036, 0.13, 0.36, 0.066, 0.27, { bevel: 0.01, edge: linear(0xb9af9c) }); box(M.black, 0.02, top + 0.074, 0.12, 0.15, 0.006, 0.03); box(M.led, -0.14, top + 0.03, -0.007, 0.016, 0.006, 0.004); for (const s of [0.06, 0.12]) box(M.black, s, top + 0.028, -0.007, 0.04, 0.018, 0.004);
      for (const [px, py, pw, ph] of [[0, c + h / 2 - 0.03, w, 0.06], [0, c - h / 2 + 0.03, w, 0.06], [-w / 2 + 0.028, c, 0.056, h - 0.12], [w / 2 - 0.028, c, 0.056, h - 0.12]]) box(M.plastic, px, py, 0.05, pw, ph, 0.13, { bevel: 0.009, edge: linear(0xc2b8a4) });
      rod(M.shell, [0, c - 0.005, 0.11], [0, c - 0.02, 0.42], 0.235, 0.12, { sides: 4, caps: "b" });
      for (const s of [0.1, 0.13, 0.16]) box(M.shell, s, c - h / 2 + 0.026, -0.018, 0.016, 0.016, 0.01);
      box(M.black, -0.12, c - h / 2 + 0.026, -0.016, 0.07, 0.012, 0.004);
    });
    speaker(8.13, top, 6.68, 1, 0.42);
    // Hands-on things, each a little off square.
    pose({ x: 6.9, y: top + 0.018, z: 6.13, yaw: Math.PI + 0.03, tilt: 0.06 }, () => { box(M.black, 0, -0.002, 0, 0.385, 0.022, 0.142, { bevel: 0.006, edge: linear(0x58564f), skip: "y" }); quad([[-0.185, 0.0102, -0.064], [0.185, 0.0102, -0.064], [0.185, 0.0102, 0.064], [-0.185, 0.0102, 0.064]], art("keys"), { normals: Array(4).fill([0, 1, 0]) }); });
    lathe(M.black, 7.24, top + 0.005, 6.12, [[0.03, 0], [0.034, 0.012], [0.026, 0.027], [0.0, 0.032]], 10, 1.6);
    mug(6.47, top, 6.42, M.glaze); mug(8.05, top, 6.03, M.ceramic);
    pose({ x: 7.66, y: top, z: 6.06, yaw: 0.35 }, () => { box(M.shell, 0, 0.024, 0, 0.1, 0.026, 0.056, { bevel: 0.01, edge: linear(0x8d877d) }); for (const s of [-1, 1]) { rod(M.shell, [s * 0.044, 0.026, 0.004], [s * 0.062, 0.018, -0.062], 0.024, 0.015, { sides: 7, caps: "ab" }); rod(M.black, [s * 0.026, 0.036, -0.012], [s * 0.026, 0.05, -0.012], 0.009, 0.011, { sides: 7, caps: "b" }); } box(M.red, 0.036, 0.04, 0.012, 0.012, 0.006, 0.012); });
    box(M.paper, 7.96, top + 0.009, 6.27, 0.15, 0.017, 0.21, { yaw: -0.3 }); box(M.blue, 7.96, top + 0.02, 6.27, 0.154, 0.004, 0.214, { yaw: -0.3 }); rod(M.brass, [7.9, top + 0.027, 6.22], [8.0, top + 0.027, 6.33], 0.004, 0.004, { sides: 5 });
    picture(art("notes"), 6.355 + 0.006, 1.2, 6.15, 0.17, 0.085, Math.PI / 2);
    // Headphones hang on the cabinet side, where the seated camera sees them.
    const ring = (t) => [6.43, 1.0 + 0.085 * Math.sin(t), 6.36 + 0.08 * Math.cos(t)];
    rod(M.brass, [6.36, 1.085, 6.36], [6.45, 1.092, 6.36], 0.008); tube(M.rubber, Array.from({ length: 10 }, (_, i) => ring((i / 9) * Math.PI)), 0.011, 6);
    for (const s of [-1, 1]) rod(M.rubber, [6.43, 0.965, 6.36 + s * 0.065], [6.43, 0.965, 6.36 + s * 0.108], 0.045, 0.038, { sides: 10, caps: "ab" });

    // Articulated lamp: the practical that lights the desk and the player's face.
    const [lx, ly, lz] = LAMP, elbow = [6.2, 1.86, 6.62], head = [lx - 0.05, ly + 0.15, lz + 0.05];
    lathe(M.shade, 6.26, 1.34, 6.72, [[0.085, 0], [0.085, 0.014], [0.03, 0.026], [0.014, 0.05]], 14);
    for (const o of [-0.012, 0.012]) { rod(M.brass, [6.26 + o, 1.385, 6.72], [elbow[0] + o, elbow[1], elbow[2]], 0.006, 0.006, { sides: 6 }); rod(M.brass, [elbow[0], elbow[1] + o, elbow[2]], [head[0], head[1] + o, head[2]], 0.006, 0.006, { sides: 6 }); }
    rod(M.brass, [elbow[0], elbow[1], elbow[2] - 0.022], [elbow[0], elbow[1], elbow[2] + 0.022], 0.018, 0.018, { sides: 8, caps: "ab" });
    pose({ x: lx, y: ly, z: lz, tilt: 0.24, roll: -0.12 }, () => { lathe({ ...M.shade, thin: true }, 0, 0, 0, [[0.098, 0], [0.086, 0.045], [0.05, 0.1], [0.026, 0.13], [0, 0.136]], 16); lathe(M.lampGlow, 0, 0.012, 0, [[0.0, -0.004], [0.03, 0], [0.04, 0.03], [0.02, 0.06]], 10); lathe(mat("plain", 0xffca92, { glow: 1.3 }), 0, 0.001, 0, [[0.095, 0], [0.083, 0.045], [0.047, 0.098]], 16); });

    // Tower and the honest mess behind the desk.
    box(M.black, 8.05, 0.265, 6.4, 0.2, 0.46, 0.46, { bevel: 0.008, edge: linear(0x4b4946), art: { on: "z", mat: art("tower") } }); box(M.led, 8.05, 0.47, 6.167, 0.12, 0.005, 0.004);
    const drop = (a, b, sag, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * t]; });
    for (const [a, b, s, r] of [[[6.97, 0.98, 6.7], [7.05, 0.6, 6.76], 0.08, 0.006], [[7.67, 0.9, 6.74], [7.3, 0.6, 6.78], 0.12, 0.007], [[8.13, 0.82, 6.79], [7.6, 0.6, 6.78], 0.13, 0.005], [[5.92, 1.42, 6.82], [5.9, 0.04, 6.95], 0, 0.005], [[6.6, 0.56, 6.8], [6.5, 0.03, 6.98], 0.04, 0.007], [[6.5, 0.02, 6.98], [5.6, 0.02, 7.5], 0, 0.007], [[5.6, 0.02, 7.5], [4.72, 0.02, 7.9], 0, 0.007], [[8.05, 0.12, 6.63], [7.2, 0.03, 6.97], 0.06, 0.007]]) tube(M.cable, drop(a, b, s), r, 5);
    box(M.paper, 6.85, 0.024, 6.99, 0.42, 0.04, 0.06, { bevel: 0.006, yaw: 0.12 }); box(M.led, 7.02, 0.046, 6.97, 0.02, 0.006, 0.02);
  }
  function mug(x, y, z, m) {
    lathe(m, x, y, z, [[0.034, 0], [0.04, 0.008], [0.041, 0.092], [0.035, 0.092], [0.034, 0.02]], 12); lathe(M.soil, x, y + 0.072, z, [[0, 0], [0.035, 0]], 10);
    tube(m, Array.from({ length: 6 }, (_, i) => { const t = -1.3 + (i / 5) * 2.6; return [x + 0.038 + 0.028 * Math.cos(t), y + 0.048 + 0.03 * Math.sin(t), z]; }), 0.006, 5);
  }

  function chair() {
    const [cx, , cz] = CHAIR;
    pose({ x: cx, z: cz }, () => {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, s = Math.sin(a), c = Math.cos(a); rod(M.black, [s * 0.03, 0.115, c * 0.03], [s * 0.29, 0.075, c * 0.29], 0.026, 0.017, { sides: 6, caps: "b" }); rod(M.rubber, [s * 0.29 - c * 0.018, 0.03, c * 0.29 + s * 0.018], [s * 0.29 + c * 0.018, 0.03, c * 0.29 - s * 0.018], 0.029, 0.029, { sides: 8, caps: "ab" }); }
      rod(M.black, [0, 0.1, 0], [0, 0.26, 0], 0.036); rod(M.chrome, [0, 0.25, 0], [0, 0.41, 0], 0.02); box(M.black, 0, 0.42, 0, 0.26, 0.035, 0.24, { bevel: 0.01 });
      // A soft pad with a rolled front edge.
      const pad = (s, t) => { const u = s * 2 - 1, w = t * 2 - 1, r = 1 - 0.16 * Math.abs(u * w) ** 1.5; return [u * 0.25 * r, 0.5 - 0.03 * (u * u) ** 2 - (w > 0.6 ? 0.05 * ((w - 0.6) / 0.4) ** 2 : 0) - 0.008 * Math.cos(u * 3) * Math.cos(w * 3), w * 0.24 * r + 0.01]; };
      sheet(M.chairCloth, 7, 7, pad, { uv: undefined });
      const rim = Array.from({ length: 24 }, (_, i) => { const q = i / 6, f = q % 1; return q < 1 ? [f, 0] : q < 2 ? [1, f] : q < 3 ? [1 - f, 1] : [0, 1 - f]; });
      for (let i = 0; i < 24; i++) { const a = pad(...rim[i]), b = pad(...rim[(i + 1) % 24]), n = (p) => { const l = Math.hypot(p[0], p[2]); return [p[0] / l, 0, p[2] / l]; }; quad([a, b, [b[0] * 0.92, 0.435, b[2] * 0.92], [a[0] * 0.92, 0.435, a[2] * 0.92]], M.chairCloth, { normals: [n(a), n(b), n(b), n(a)] }); }
      // A curved back: cloth inside, shell outside, one spine.
      const back = (off) => (s, t) => { const u = s * 2 - 1, wide = 0.225 - 0.045 * t * t; return [u * wide, 0.57 + t * 0.52, -0.215 - off - 0.09 * t + 0.06 * u * u + 0.03 * Math.sin(t * 3.1)]; };
      sheet({ ...M.chairCloth, thin: true }, 6, 6, back(0)); sheet({ ...M.black, tint: linear(0x34343a), thin: true }, 6, 5, (s, t) => back(0.04)(1 - s, t));
      const edge = [...Array.from({ length: 7 }, (_, i) => [0, i / 6]), ...Array.from({ length: 6 }, (_, i) => [(i + 1) / 6, 1]), ...Array.from({ length: 6 }, (_, i) => [1, 1 - (i + 1) / 6])];
      tube({ ...M.black, tint: linear(0x3f3e3f) }, edge.map(([s, t]) => { const p = back(0.02)(s, t); return p; }), 0.021, 6);
      tube(M.black, [[0, 0.42, -0.08], [0, 0.43, -0.24], [0, 0.6, -0.29], [0, 0.86, -0.3]], 0.024, 6);
      for (const s of [-1, 1]) { tube(M.black, [[s * 0.12, 0.42, 0], [s * 0.285, 0.44, -0.02], [s * 0.3, 0.64, -0.03]], 0.016, 6); box(M.rubber, s * 0.3, 0.652, 0.0, 0.062, 0.028, 0.24, { bevel: 0.012, edge: linear(0x48464a) }); }
    });
  }

  function shelf() {
    // Black steel uprights, walnut boards. Inside x 8.075–8.765, z 2.365–4.235.
    const x0 = 8.1, x1 = 8.74, z0 = 2.39, z1 = 4.21, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, f = x0 + 0.02, levels = [0.1, 0.52, 0.94, 1.36, 1.76, 2.11];
    for (const x of [x0 + 0.02, x1 - 0.02]) for (const z of [z0 + 0.02, zm, z1 - 0.02]) box(M.black, x, 1.07, z, 0.034, 2.14, 0.034, { bevel: 0.004, edge: linear(0x5a5753), skip: "y" });
    for (const y of levels) box(M.walnut, xm, y, zm, x1 - x0, 0.032, z1 - z0, { bevel: 0.006, edge: M.worn });
    const row = (cell, y, z, w, h, uv, d = 0.24) => box(M.dark, f + 0.05 + d / 2, y + 0.016 + h / 2, z, d, h, w, { skip: "yX", art: { on: "x", mat: art(cell), uv } });
    for (const z of [2.62, 3.05]) box(M.mustard, f + 0.22, 0.27, z, 0.38, 0.29, 0.37, { bevel: 0.008, skip: "y", art: { on: "x", mat: art("crate") } });
    row("records", 0.1, 3.75, 0.72, 0.31, [0, 0, 0.8, 1], 0.3);
    row("games", 0.52, 2.66, 0.44, 0.2, [0, 0, 0.6, 1]); row("games", 0.52, 3.12, 0.3, 0.2, [0.55, 0, 1, 1]); row("books", 0.52, 3.58, 0.36, 0.27, [0, 0, 0.6, 1]); box(M.red, f + 0.18, 0.66, 3.82, 0.2, 0.25, 0.03, { tilt: 0.2 }); box(M.shell, f + 0.18, 0.57, 4.03, 0.24, 0.07, 0.2, { bevel: 0.01 });
    // The cabinet screen that names this shelf's machine, with two pads in front.
    pose({ x: f + 0.17, y: 0.956, z: 3.02 }, () => { box(M.plastic, 0.04, 0.165, 0, 0.3, 0.33, 0.42, { bevel: 0.018, edge: linear(0xc4b9a3) }); box(M.black, -0.105, 0.18, 0.03, 0.02, 0.235, 0.3, { bevel: 0.01 }); picture(M.teal, -0.118, 0.18, 0.03, 0.25, 0.185, -Math.PI / 2); for (const y of [0.1, 0.15, 0.25]) box(M.black, -0.115, y, -0.165, 0.014, 0.026, 0.026); });
    row("games", 0.94, 2.57, 0.3, 0.2, [0.2, 0, 0.62, 1]); row("games", 0.94, 3.56, 0.46, 0.2, [0, 0, 0.64, 1]); lathe(M.brass, f + 0.17, 0.956, 3.98, [[0.05, 0], [0.05, 0.02], [0.012, 0.035], [0.012, 0.09], [0.05, 0.13], [0.062, 0.2]], 10);
    row("books", 1.36, 2.68, 0.5, 0.27, [0.3, 0, 1, 1]); row("books", 1.36, 3.3, 0.34, 0.25, [0, 0, 0.5, 1]); for (const [i, c] of [M.blue, M.paper, M.red].entries()) box(c, f + 0.18, 1.392 + i * 0.032, 3.68, 0.22, 0.03, 0.29 - i * 0.03, { yaw: 0.1 * i }); lathe(M.glaze, f + 0.18, 1.376, 4.02, [[0.05, 0], [0.075, 0.07], [0.04, 0.14], [0.048, 0.18]], 12);
    row("records", 1.76, 3.86, 0.52, 0.27, [0.1, 0, 0.7, 1]); box(M.shell, f + 0.2, 1.84, 3.36, 0.28, 0.12, 0.34, { bevel: 0.012 }); for (const s of [-0.08, 0.08]) picture(M.cone, f + 0.058, 1.84, 3.36 + s, 0.09, 0.09, -Math.PI / 2);
    // Shelf lamp, the second warm practical.
    lathe(M.brass, f + 0.17, 1.776, 2.72, [[0.055, 0], [0.055, 0.012], [0.01, 0.02], [0.01, 0.12]], 12); lathe(mat("cloth", 0xffc183, { glow: 1.15 }), f + 0.17, 1.875, 2.72, [[0.105, 0], [0.07, 0.15]], 14); lathe(M.lampGlow, f + 0.17, 1.9, 2.72, [[0, 0], [0.03, 0.02], [0, 0.06]], 8);
    for (const [z, w, c] of [[2.75, 0.5, M.linen], [3.35, 0.42, M.blue]]) box(c, xm, 2.126 + 0.09, z, 0.4, 0.18, w, { bevel: 0.012 });
    lathe(M.ceramic, xm - 0.05, 2.126, 3.92, [[0.06, 0], [0.09, 0.13], [0.08, 0.14]], 12); for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.42, L = 0.34 + 0.2 * ((i * 0.618) % 1); sheet(M.leaf, 4, 1, (s, t) => [xm - 0.05 + Math.sin(a) * (0.08 + 0.17 * Math.sin(s * 2.2)), 2.27 + 0.08 * Math.sin(s * 3) - L * s * s, 3.92 + Math.cos(a) * (0.08 + 0.17 * Math.sin(s * 2.2)) + (t - 0.5) * 0.085 * Math.sin(Math.PI * (s * 0.9 + 0.08))]); }
  }

  function sofa() {
    // Two worn cushions, low arms. Inside x 5.875–7.525, z 2.01–2.69.
    const xc = 6.7, puff = (m, x, y, z, w, h, d, lift, tilt = 0) => pose({ x, y, z, tilt }, () => {
      const g = (s, t) => { const u = s * 2 - 1, v = t * 2 - 1; return [(u * w) / 2, h / 2 + lift * (1 - u * u) * (1 - v * v), (v * d) / 2]; };
      box(m, 0, 0, 0, w, h, d, { bevel: 0.035, skip: "y" }); sheet(m, 5, 4, (s, t) => { const p = g(s, t); return [p[0] * 0.9, p[1] + 0.001, p[2] * 0.88]; });
    });
    for (const x of [-0.72, 0.72]) for (const z of [2.09, 2.6]) rod(M.walnut, [xc + x, 0, z], [xc + x, 0.13, z], 0.016, 0.026, { sides: 7 });
    box(M.sofaDark, xc, 0.21, 2.35, 1.6, 0.17, 0.66, { bevel: 0.03 });
    box(M.sofa, xc, 0.56, 2.075, 1.56, 0.62, 0.13, { bevel: 0.05, tilt: -0.05 });
    for (const s of [-1, 1]) { box(M.sofa, xc + s * 0.755, 0.39, 2.36, 0.14, 0.42, 0.64, { bevel: 0.05 }); puff(M.sofa, xc + s * 0.345, 0.36, 2.41, 0.67, 0.15, 0.53, 0.028); puff(M.sofa, xc + s * 0.345, 0.635, 2.21, 0.66, 0.36, 0.13, 0.02, -0.2); }
    puff(M.linen, xc + 0.5, 0.6, 2.33, 0.38, 0.3, 0.1, 0.02, -0.42);
    sheet(M.rust, 8, 9, (s, t) => { const w = 0.42 * (s - 0.5), y = t < 0.36 ? 0.84 - 0.05 * Math.abs(t - 0.18) : 0; const p = t < 0.3 ? [0, 0.42 + t * 1.55, 2.0 - 0.012] : t < 0.42 ? [0, 0.895 - y * 0, 2.0 + (t - 0.3) * 1.35] : t < 0.7 ? [0, 0.89 - (t - 0.42) * 1.45, 2.17 + (t - 0.42) * 0.42] : [0, 0.482 - (t - 0.7) * 0.08, 2.29 + (t - 0.7) * 1.2]; return [xc - 0.42 + w + 0.02 * Math.sin(t * 7), p[1] + 0.008 * Math.sin(s * 19 + t * 5) + 0.008, Math.max(1.985, p[2]) + 0.006 * Math.cos(s * 17)]; });
  }

  function walls() {
    // South: walnut slats behind the desk, one long shelf, the room's number.
    box(M.black, 6.75, 1.72, 7.955, 3.3, 2.1, 0.03, { skip: "Z" });
    for (let i = 0; i < 30; i++) box(M.slat, 5.15 + i * 0.1105, 1.72, 7.922, 0.072, 2.08, 0.04, { skip: "ZyY" });
    // The long shelf hangs clear of the player's head: the floor behind the desk is walkable.
    pose({ y: 0.16 }, () => {
    box(M.walnut, 6.75, 1.78, 7.82, 3.42, 0.036, 0.25, { bevel: 0.007, edge: M.worn }); box(M.strip, 6.75, 1.757, 7.885, 3.2, 0.008, 0.02);
    for (const x of [5.3, 6.75, 8.2]) box(M.brass, x, 1.72, 7.9, 0.02, 0.1, 0.1);
    const spine = (cell, x, w, h, uv) => box(M.dark, x, 1.798 + h / 2, 7.83, w, h, 0.17, { skip: "yZ", art: { on: "z", mat: art(cell), uv } });
    spine("books", 5.42, 0.48, 0.25, [0, 0, 0.7, 1]); spine("records", 7.98, 0.5, 0.3, [0.2, 0, 0.8, 1]); box(M.blue, 7.67, 1.94, 7.85, 0.29, 0.29, 0.012, { tilt: 0.12, art: { on: "z", mat: art("posterB"), uv: [0.05, 0.12, 0.95, 0.75] } });
    for (const [i, c] of [M.linen, M.red].entries()) box(c, 5.86, 1.826 + i * 0.05, 7.82, 0.26 - i * 0.05, 0.048, 0.18, { bevel: 0.006, yaw: i * 0.15 });
    lathe(M.brass, 6.18, 1.798, 7.82, [[0.055, 0], [0.055, 0.025], [0.014, 0.05], [0.014, 0.085], [0.055, 0.13], [0.07, 0.23], [0.064, 0.23]], 14); tube(M.brass, [[6.245, 1.99, 7.82], [6.3, 1.98, 7.82], [6.28, 1.92, 7.82], [6.225, 1.9, 7.82]], 0.007, 5); tube(M.brass, [[6.115, 1.99, 7.82], [6.06, 1.98, 7.82], [6.08, 1.92, 7.82], [6.135, 1.9, 7.82]], 0.007, 5);
    lathe(M.glaze, 7.32, 1.798, 7.82, [[0.05, 0], [0.075, 0.1], [0.066, 0.11]], 12); plant([7.32, 1.89, 7.82], 9, 0.22, 0.62, 0.34);
    });
    // The number is bent tube on stand-offs, read from inside the room.
    const strokes = { 0: Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return [0.105 * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.7, 0.18 * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.8]; }), 3: [[-0.1, 0.14], [-0.055, 0.18], [0.04, 0.18], [0.095, 0.13], [0.095, 0.06], [0.045, 0.012], [-0.03, 0.008], [0.045, 0.004], [0.1, -0.05], [0.1, -0.13], [0.045, -0.18], [-0.055, -0.18], [-0.105, -0.14]] };
    for (const [d, x] of [["0", 6.95], ["3", 6.61]]) { const p = strokes[d].map(([a, b]) => [x - a, 2.42 + b, 7.855]); tube(M.neon, p, 0.013, 6); tube(M.cable, p.map(([a, b]) => [a, b, 7.885]), 0.011, 4); }
    const frame = (cell, x, y, z, w, h, yaw, c = M.dark) => pose({ x, y, z, yaw }, () => { box(c, 0, 0, 0.012, w + 0.05, h + 0.05, 0.024, { bevel: 0.006, edge: M.worn, skip: "z" }); picture(art(cell, 0xffffff, { step: 0.3 }), 0, 0, 0.0255, w, h); });
    frame("posterA", 4.42, 1.72, 7.955, 0.52, 0.78, Math.PI); frame("posterB", 3.72, 1.6, 7.955, 0.36, 0.54, Math.PI, M.black);
    // North, over the sofa.
    frame("print", 6.55, 1.72, 1.41, 1.1, 0.55, 0); frame("posterB", 7.62, 1.66, 1.41, 0.32, 0.48, 0, M.black);
    lathe(M.paper, 5.42, 1.9, 1.43, [[0, 0]], 3); pose({ x: 5.4, y: 1.9, z: 1.425, tilt: Math.PI / 2 }, () => { lathe(M.black, 0, 0, 0, [[0.15, -0.01], [0.15, 0.03], [0.132, 0.03]], 22); lathe(M.paper, 0, 0.012, 0, [[0.134, 0], [0, 0.0001]], 22); }); box(M.black, 5.38, 1.93, 1.445, 0.008, 0.08, 0.004, { roll: 0.6 }); box(M.black, 5.43, 1.915, 1.445, 0.006, 0.1, 0.004, { roll: -1.2 });
    box(M.black, 2.121, 2.62, 3.8, 0.024, 0.21, 0.57, { skip: "x", bevel: 0.004 });
    // Hooks and a hoodie by the door, then the cork board.
    box(M.walnut, 3.1, 1.78, 1.42, 0.9, 0.09, 0.03, { bevel: 0.006, edge: M.worn }); for (const x of [2.8, 3.1, 3.4]) rod(M.brass, [x, 1.77, 1.43], [x, 1.79, 1.51], 0.009, 0.013, { sides: 7, caps: "b" });
    sheet(M.hood, 12, 9, (s, t) => { const u = s * 2 - 1, wide = 0.05 + 0.2 * Math.min(1, t * 2.6) + 0.03 * t; return [3.1 + u * wide, 1.8 - t * 0.78 - 0.03 * u * u * (1 - t), 1.44 + 0.075 * (1 - u * u) * (0.45 + 0.6 * Math.sin(Math.min(1, t * 1.6) * 1.57)) + 0.016 * Math.sin(u * 9 + t * 3) * t]; });
    for (const s of [-1, 1]) sheet(M.hood, 3, 5, (a, t) => [3.1 + s * (0.2 + 0.07 * a + 0.04 * t), 1.62 - t * 0.62, 1.44 + 0.05 * Math.sin(a * Math.PI) + 0.012]);
    pose({ x: X0 + 0.004, y: 1.62, z: 5.75, yaw: Math.PI / 2 }, () => { box(M.dark, 0, 0, 0.012, 1.24, 0.66, 0.024, { bevel: 0.006, edge: M.worn, skip: "z" }); picture(art("board", 0xffffff, { step: 0.3 }), 0, 0, 0.026, 1.18, 0.59); });
    box(M.paper, X0 + 0.008, 1.24, 4.86, 0.014, 0.12, 0.08, { bevel: 0.003 }); box(M.led, X0 + 0.017, 1.21, 4.86, 0.003, 0.004, 0.014);
  }

  function pot() {
    // Rubber plant on a turned stand, inside its own 0.48 × 0.58 m box.
    const x = 4.1, z = 7.1;
    for (const a of [0.5, 2.6, 4.7]) rod(M.walnut, [x + Math.sin(a) * 0.2, 0, z + Math.cos(a) * 0.2], [x + Math.sin(a) * 0.13, 0.24, z + Math.cos(a) * 0.13], 0.013, 0.018, { sides: 6 });
    lathe(M.ceramic, x, 0.22, z, [[0.12, 0], [0.165, 0.05], [0.18, 0.26], [0.165, 0.27], [0.155, 0.23]], 16); lathe(M.soil, x, 0.45, z, [[0, 0.01], [0.16, 0]], 14);
    for (const [i, [dx, dz, h]] of [[-0.03, 0.02, 0.92], [0.05, -0.04, 0.72], [0.0, 0.06, 0.56]].entries()) {
      const at = (t) => [x + dx * (1 + 2.4 * t), 0.45 + h * t, z + dz * (1 + 2 * t)]; tube(M.dark, [at(0), at(0.5), at(1)], 0.011, 5);
      for (let j = 0; j < 7 - i; j++) { const t = 0.3 + (0.7 * j) / (6 - i), [px, py, pz] = at(t), a = j * 2.4 + i * 1.3, L = 0.2 + 0.05 * Math.sin(j * 2.1), sx = Math.sin(a), cz = Math.cos(a); sheet(M.leaf, 4, 2, (s, q) => { const w = (q - 0.5) * 0.115 * Math.sin(Math.PI * Math.min(1, s * 0.93 + 0.05)), o = s * L; return [px + sx * o + cz * w, py + 0.16 * s - 0.2 * s * s + Math.abs(q - 0.5) * 0.05, pz + cz * o - sx * w]; }); }
    }
  }
}

const [lx, ly, lz] = LAMP, grid = (a, b, n, f) => Array.from({ length: n }, (_, i) => f(a + ((b - a) * (i + 0.5)) / n));
/** Every light is a thing in the room. Warm on the desk side, cool from the glass. */
export const LIGHTS = [
  { name: "desk lamp", at: [[lx, ly - 0.03, lz], [lx + 0.03, ly - 0.03, lz - 0.02]], color: [1, 0.6, 0.29], power: 1.9, range: 6.5, aim: [-0.05, -0.96, -0.27], cone: [0.72, 0.3], spill: 0.3, soft: 0.1, skin: 0.03 },
  { name: "desk bounce", at: [[6.95, 0.95, 6.05]], color: [1, 0.55, 0.28], power: 0.6, range: 5.5, soft: 0.3, wrap: 0.3 },
  { name: "display", at: grid(6.6, 7.34, 3, (x) => [x, 1.09, 6.56]), color: [0.5, 0.78, 1], power: 0.34, range: 3.2, normal: [0, 0, -1], soft: 0.12 },
  { name: "window", at: [0.3, 0.75].flatMap((v) => grid(WINDOW.z[0], WINDOW.z[1], 5, (z) => [9.02, WINDOW.y[0] + (WINDOW.y[1] - WINDOW.y[0]) * v, z])), color: [0.27, 0.47, 1], power: 9.5, range: 10, normal: [-0.94, -0.34, 0], soft: 0.3 },
  { name: "shelf lamp", at: [[8.27, 1.93, 2.72]], color: [1, 0.58, 0.27], power: 0.85, range: 4.6, soft: 0.16, wrap: 0.25 },
  { name: "shelf strip", at: grid(5.3, 8.2, 5, (x) => [x, 1.895, 7.86]), color: [1, 0.6, 0.3], power: 0.34, range: 1.9, soft: 0.12, wrap: 0.25 },
  { name: "number", at: [[6.95, 2.42, 7.8], [6.61, 2.42, 7.8]], color: [1, 0.24, 0.12], power: 0.3, range: 3.2, soft: 0.14, wrap: 0.2 },
  { name: "shelf screen", at: [[8.08, 1.14, 3.05]], color: [0.2, 0.9, 0.75], power: 0.07, range: 1.8, soft: 0.1 },
  { name: "doorway", at: [[2.3, 2.1, 3.8]], color: [1, 0.72, 0.5], power: 0.9, range: 5.5, soft: 0.4, wrap: 0.2 },
];
export const AMBIENT = { sky: [0.17, 0.2, 0.29], ground: [0.2, 0.15, 0.125] };
