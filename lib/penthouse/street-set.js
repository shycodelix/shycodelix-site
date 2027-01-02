import * as T from "three";
import { slotValue } from "../../packages/avante-engine/src/room-session.js";
import { SURFACES } from "./street-surfaces.js";

/* R-465, R-477: the lift, the lobby and the first Seoul block as plain
   geometry, drawn from the engine's own layout. Light is baked into vertex
   colours once. Everything is original geometry and lettering. Nothing here
   may stand where a walker can walk: dressing sits on a solid the layout
   already has, lies flat on the ground, or hangs above head height. */

export const LOBBY_H = 3.4, DOOR_H = 2.35;
const NIGHT = [.25, .28, .44], LAMP = [1.25, .8, .44];
const vary = (slot, field) => slotValue("seoul-first-street", slot, field);
const cm = (bounds) => bounds.map((n) => n / 100);
const SHOPS = [["모퉁이 가게", "CORNER STORE"], ["구름 다방", "CLOUD CAFE"], ["새벽 청과", "DAWN PRODUCE"], ["한밤 인쇄", "MIDNIGHT PRINT"], ["달빛 전자", "MOONLIGHT REPAIR"], ["종이 창고", "PAPER STORE"]];
const UPSTAIRS = [["노래방", "#ffd9e6", "#7a2450"], ["치과", "#eafcff", "#1f5f78"], ["당구장", "#eaffd9", "#27583a"], ["만화방", "#fff3c9", "#8a4a1e"], ["미용실", "#fff", "#a33b46"], ["세탁소", "#e8f0ff", "#2b4787"], ["책방", "#fff0cf", "#54402e"], ["약국", "#f2fff2", "#1f7a4b"]];

/** One lettering sheet: wide boards in rows, then a row of tall blade signs. */
export const SHEET = { width: 1024, row: 128, blade: 512 };
export const BOARDS = [
  { ko: "중앙 타워", en: "CENTRAL TOWER", ink: "#fff1d4", paper: "#3a2733" }, { ko: "영업 종료", en: "CLOSED", ink: "#f7ead2", paper: "#7c2f2a" },
  { ko: "안내", en: "ASK THE WAY", ink: "#fff1d4", paper: "#24485a" }, { ko: "승강기", en: "LIFT", ink: "#fff1d4", paper: "#4a3b30" },
  { ko: "언덕 공원 · 야간 폐장", en: "HILL PARK · CLOSED AT NIGHT", ink: "#e8f3df", paper: "#2f5144" }, { ko: "시원한 음료", en: "COLD DRINKS", ink: "#f3ffff", paper: "#1f6c8c" },
  ...SHOPS.map(([ko, en], i) => ({ ko, en, ink: "#fff3da", paper: ["#8a3d2c", "#2f5a5c", "#50642f", "#5b3a66", "#2d4d78", "#7a5527"][i] })),
];
export const BLADES = UPSTAIRS.map(([ko, ink, paper]) => ({ ko, ink, paper }));

export function streetSet({ layout, plan, venues = [] }) {
  const [x0, z0, x1, z1] = layout.region, { tower, lobby } = layout, { street: front, lift } = layout.doors, cab = layout.cab.bounds;
  const midX = (front[0] + front[2]) / 2, hill = plan.parcels.find((p) => p.kind === "hill");
  const lots = { ...Object.fromEntries(Object.keys(SURFACES).map((k) => [k, []])), glow: [], facade: [] }, signs = [], poles = [], cables = [];

  // ---- light -------------------------------------------------------------
  const lamps = [];
  for (let x = x0 + 8; x < x1; x += 16) lamps.push([x, z0, 0, 1], [x, z1, 0, -1]);
  for (let z = z0 + 8; z < z1; z += 16) lamps.push([x0, z, 1, 0], [x1, z, -1, 0]);
  for (const d of [-15, -6, 6, 15]) lamps.push([midX + d, tower[3], 0, 1]);
  const warmth = { store: [.62, 1.1, .92], cafe: [1.5, .78, .36], kiosk: [.62, .84, 1.3] };
  const outdoors = [...lamps.map(([x, z, nx, nz]) => [x + nx * 1.4, 4, z + nz * 1.4, LAMP, 11]), [midX, 2.9, tower[3] + 1.6, [1.5, 1.05, .62], 9],
    ...venues.map((v) => [v.x, 2, v.z - .9, warmth[v.id] ?? LAMP, 8]), ...[-20, 20].map((d) => [midX + d, 1.3, z1 - .8, [.35, .95, 1.3], 4.5])];
  // Each picture has its own small light, and the corners are left to go dark.
  const art = [lobby[0], lobby[2]].flatMap((x, side) => [2.6, 5.6, 8.6].map((d) => [x + (side ? -.5 : .5), 2.5, lobby[1] + d, [.66, .45, .24], 1.9]));
  const strips = [lobby[1] + 2, lobby[1] + 5, lobby[1] + 8];
  const indoors = [...art, ...strips.flatMap((z) => [[midX - 2.6, 3.1, z, [.66, .52, .34], 4.5], [midX + 2.6, 3.1, z, [.66, .52, .34], 4.5]]), [layout.cab.x, 3, layout.cab.z, [.66, .56, .42], 4], [155.7, 1.7, 173.5, [.5, .32, .14], 2.6]];
  const within = (x, y, z) => y < LOBBY_H + .05 && x > lobby[0] - .05 && x < lobby[2] + .05 && z > cab[1] - .05 && z < front[3] - .02;
  function lightAt(x, y, z) {
    const room = within(x, y, z), out = room ? (y > 3.2 ? [.13, .11, .1] : [.23, .19, .17]) : [...NIGHT];
    for (const [lx, ly, lz, ink, reach] of room ? indoors : outdoors) {
      const k = Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * (room ? .8 : .7), z - lz) / reach) ** 2;
      if (k) for (let i = 0; i < 3; i++) out[i] += ink[i] * k;
    }
    return out;
  }
  /** Ground darkens where it meets a wall; walls darken where they meet the ground. */
  const contact = (x, y, z, up) => {
    if (up < .5) return y < .9 ? .68 + .32 * Math.max(0, y) / .9 : 1;
    if (y > .2) return 1;
    let near = .9;
    for (const { bounds: [a, b, c, d] } of layout.solids) near = Math.min(near, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)));
    return .5 + .5 * near / .9;
  };

  // ---- pieces ------------------------------------------------------------
  function bake(surface, geometry, colour, { lit = false, dim = 1 } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, n = g.attributes.normal, c = new T.Color(colour);
    const out = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2), tile = SURFACES[surface] ?? 1;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z, nx, ny, nz] = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], lead = i - i % 3, flat = Math.abs(n.getY(lead)) > .6, side = Math.abs(n.getX(lead)) > Math.abs(n.getZ(lead));
      uv.set([(flat || !side ? x : z) / tile, (flat ? z : y) / tile], i * 2);
      const face = lit ? 1 : (.84 + .16 * ny - .1 * Math.abs(nx)) * contact(x + nx * .02, y, z + nz * .02, ny) * dim, l = lit ? [1, 1, 1] : lightAt(x + nx * .1, y, z + nz * .1);
      out.set([c.r * l[0] * face, c.g * l[1] * face, c.b * l[2] * face], i * 3);
    }
    g.setAttribute("color", new T.BufferAttribute(out, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    lots[surface].push(g);
  }
  const parts = (length, cell) => Math.max(1, Math.min(40, Math.round(length / cell)));
  const slab = ([ax, az, bx, bz], from, to, colour, surface = "plaster", { cell = 2, ...how } = {}) =>
    bake(surface, new T.BoxGeometry(bx - ax, to - from, bz - az, parts(bx - ax, cell), parts(to - from, cell), parts(bz - az, cell)).translate((ax + bx) / 2, (from + to) / 2, (az + bz) / 2), colour, how);
  const sheet = ([ax, az, bx, bz], y, colour, surface, cell = 1, how) =>
    bake(surface, new T.PlaneGeometry(bx - ax, bz - az, parts(bx - ax, cell), parts(bz - az, cell)).rotateX(-Math.PI / 2).translate((ax + bx) / 2, y, (az + bz) / 2), colour, how);
  const glow = (bounds, from, to, colour) => slab(bounds, from, to, colour, "glow", { cell: 99, lit: true });
  const tube = (a, b, r, colour, sides = 5) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), way = to.clone().sub(from);
    bake("plaster", new T.CylinderGeometry(r, r, way.length(), sides, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())).translate(...from.add(to).multiplyScalar(.5).toArray()), colour);
  };
  const rowsTotal = BOARDS.length * SHEET.row + SHEET.blade;
  function plate(name, at, facing, w, h, [u0, v0, u1, v1]) {
    const g = new T.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + uv.getX(i) * (u1 - u0)) / SHEET.width, 1 - (v1 - uv.getY(i) * (v1 - v0)) / rowsTotal);
    signs.push({ name, at, facing, geometry: g.rotateY(Math.atan2(facing[0], facing[2])).translate(...at) });
  }
  const board = (row, at, facing, w) => plate(`${BOARDS[row].en} ${at.map((n) => n.toFixed(1))}`, at, facing, w, w / 8, [0, row * SHEET.row, SHEET.width, (row + 1) * SHEET.row]);
  const blade = (i, at, facing, h) => plate(`${BLADES[i].ko} ${at.map((n) => n.toFixed(1))}`, at, facing, h / 4, h, [i * 128, BOARDS.length * SHEET.row, (i + 1) * 128, rowsTotal]);

  // ---- ground ------------------------------------------------------------
  const roads = [], dashes = [];
  for (const e of plan.graph.edges.filter((edge) => edge.kind === "vehicle-lane" && edge.id.startsWith("lane:inner"))) for (let i = 1; i < e.points.length; i++) {
    const a = cm(e.points[i - 1]), b = cm(e.points[i]), half = e.widthCm / 200, long = Math.hypot(b[0] - a[0], b[1] - a[1]), alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    roads.push([Math.max(x0, Math.min(a[0], b[0]) - half), Math.max(z0, Math.min(a[1], b[1]) - half), Math.min(x1, Math.max(a[0], b[0]) + half), Math.min(z1, Math.max(a[1], b[1]) + half)]);
    for (let s = 6; s < long - 6; s += 6) {
      const x = a[0] + (b[0] - a[0]) * s / long, z = a[1] + (b[1] - a[1]) * s / long;
      if (Math.abs(x - midX) > 4 || !alongX) dashes.push(alongX ? [x - 1.2, z - .07, x + 1.2, z + .07] : [x - .07, z - 1.2, x + .07, z + 1.2]);
    }
  }
  const steps = (from, to, fine, cuts) => {
    const out = new Set([from, to, ...cuts.filter((n) => n > from && n < to)]);
    for (let n = from; n < to; n += n >= fine[0] && n < fine[1] ? .8 : 2) out.add(+n.toFixed(3));
    return [...out].sort((a, b) => a - b).filter((n, i, all) => !i || n - all[i - 1] > .001);
  };
  const keep = [lobby[0], cab[1], lobby[2], front[3]];
  const xs = steps(x0, x1, [136, 184], [...roads.flatMap((r) => [r[0], r[2]]), keep[0], keep[2]]), zs = steps(z0, z1, [180, 216], [...roads.flatMap((r) => [r[1], r[3]]), keep[1], keep[3]]);
  const ground = { paver: [], asphalt: [] };
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
    const cell = [xs[i - 1], zs[j - 1], xs[i], zs[j]], x = (cell[0] + cell[2]) / 2, z = (cell[1] + cell[3]) / 2, on = ([a, b, c, d]) => x > a && x < c && z > b && z < d;
    if (on(keep) || on([tower[0] + 2, tower[1] + 2, tower[2] - 2, tower[3] - 1])) continue;
    ground[roads.some(on) ? "asphalt" : "paver"].push(cell);
  }
  for (const [surface, cells] of Object.entries(ground)) {
    const p = new Float32Array(cells.length * 18), n = new Float32Array(cells.length * 18);
    cells.forEach(([a, b, c, d], i) => { p.set([a, 0, b, a, 0, d, c, 0, b, c, 0, b, a, 0, d, c, 0, d], i * 18); for (let k = 0; k < 6; k++) n[i * 18 + k * 3 + 1] = 1; });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(n, 3));
    bake(surface, g, surface === "asphalt" ? 0x67636c : 0xa39c9c);
  }
  // Kerbs, a gutter line and yellow guide blocks on the way to the crossing.
  const ring = [Math.min(...roads.map((r) => r[0])), Math.min(...roads.map((r) => r[1])), Math.max(...roads.map((r) => r[2])), Math.max(...roads.map((r) => r[3]))];
  const core = [Math.min(...roads.map((r) => r[2])), Math.min(...roads.map((r) => r[3])), Math.max(...roads.map((r) => r[0])), Math.max(...roads.map((r) => r[1]))];
  for (const [[a, b, c, d], out] of [[ring, 1], [core, -1]]) {
    const k = .2 * out, edge = (r, line) => { slab([Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])], 0, .045, 0xbcb6b0, "granite", { cell: 2.6 }); sheet(line, .007, 0xc7ad62, "plaster", 3); };
    edge([a - k, b - k, c + k, b], [a + 1, out > 0 ? b + .3 : b - .4, c - 1, out > 0 ? b + .4 : b - .3]);
    edge([a - k, d, c + k, d + k], [a + 1, out > 0 ? d - .4 : d + .3, c - 1, out > 0 ? d - .3 : d + .4]);
    edge([a - k, b, a, d], [out > 0 ? a + .3 : a - .4, b + 1, out > 0 ? a + .4 : a - .3, d - 1]);
    edge([c, b, c + k, d], [out > 0 ? c - .4 : c + .3, b + 1, out > 0 ? c - .3 : c + .4, d - 1]);
  }
  for (const d of dashes) sheet(d, .012, 0xe0d2ac, "plaster", 3);
  const crossing = plan.graph.edges.find((e) => e.id.startsWith("crossing:")), lane = plan.graph.edges.find((e) => e.id === crossing?.crossesId);
  if (lane) {
    const z = cm(lane.points[0])[1], half = lane.widthCm / 200;
    for (let x = midX - 1.9; x < midX + 1.9; x += .9) sheet([x, z - half + .4, x + .5, z + half - .4], .014, 0xece8de, "plaster", 1.4);
    for (const [a, b] of [[z - half - .9, z - half - .3], [z + half + .3, z + half + .9]]) for (let x = midX - 2.1; x < midX + 2; x += .6) for (let k = a; k < b - .1; k += .6) sheet([x, k, x + .58, k + .58], .012, 0xe2a92f, "metal", 2);
    sheet([midX - .3, tower[3] + 1, midX + .3, z - half - .9], .012, 0xe2a92f, "metal", 1);
  }
  for (const [x, z] of [[midX + 7, 205.5], [midX - 9, 194], [148, 199], [176, 201.5]]) bake("metal", new T.CylinderGeometry(.34, .34, .014, 14).translate(x, .008, z), 0x6a6870);

  // ---- lobby and lift ----------------------------------------------------
  const walnut = 0xa06b44, brass = 0xe0aa62, dark = 0x3a302e, cream = 0xe2d3ba;
  sheet([lobby[0], lobby[1], lobby[2], front[3]], .004, 0xc9b395, "stone", .8); sheet([cab[0], cab[1], cab[2], lobby[1]], .004, 0x8c7263, "stone", .6);
  sheet([midX - 1.35, lobby[1] + .6, midX + 1.35, lobby[3] - .6], .009, 0x7c3a36, "plaster", .7);
  for (const s of [-1, 1]) sheet([midX + s * 1.25 - .05, lobby[1] + .6, midX + s * 1.25 + .05, lobby[3] - .6], .012, brass, "plaster", 1);
  for (const s of layout.solids) {
    const b = s.bounds;
    if (s.id.startsWith("service-")) continue;
    if (s.id.startsWith("edge-")) slab(b, 0, s.height, 0xa08f8c, "granite", { cell: 2.6 });
    else if (s.id === "reception") {
      slab([b[0], b[1], b[2], b[3]], .1, 1.04, walnut, "slat", { cell: .5 }); slab([b[0] + .06, b[1] + .06, b[2] - .06, b[3] - .06], 0, .1, dark);
      slab([b[0] - .05, b[1] - .05, b[2] + .05, b[3] + .05], 1.04, 1.1, 0xf0e4d0, "stone", { cell: .6 }); glow([b[0], b[3], b[2], b[3] + .015], .1, .125, 0xffc27a);
      slab([b[0] + .5, b[1] + .3, b[0] + 1, b[1] + .36], 1.12, 1.46, 0x26262c); bake("plaster", new T.CylinderGeometry(.07, .1, .05, 10).translate(b[2] - .5, 1.125, b[1] + .5), brass); tube([b[2] - .5, 1.14, b[1] + .5], [b[2] - .5, 1.42, b[1] + .5], .012, brass);
      bake("glow", new T.CylinderGeometry(.09, .16, .16, 12, 1, false).translate(b[2] - .5, 1.48, b[1] + .5), 0xffd59a, { lit: true });
    } else if (s.id === "wayfinder") {
      slab(b, .1, s.height - .05, walnut, "slat", { cell: .5 }); slab(b, 0, .1, dark); slab([b[0] - .03, b[1] - .03, b[2] + .03, b[3] + .03], s.height - .05, s.height, 0xf0e4d0, "stone");
      slab([b[0] - .015, b[1] + .01, b[0], b[3] - .01], .5, 1.36, 0x24485a, "plaster"); glow([b[0] - .018, b[1] + .08, b[0] - .015, b[3] - .08], .6, 1.02, 0xd9c79a); for (let k = 0; k < 4; k++) glow([b[0] - .021, b[1] + .14 + k * .14, b[0] - .018, b[1] + .22 + k * .14], .68 + k % 2 * .14, .8 + k % 2 * .14, 0x8a4a34);
    }
    else if (s.id === "bench") { slab([b[0], b[1], b[2], b[3]], .4, .48, walnut, "slat", { cell: .6 }); for (const x of [b[0] + .25, b[2] - .35]) slab([x, b[1] + .08, x + .1, b[3] - .08], 0, .4, dark); }
    else if (s.id.startsWith("tower-") || s.id.startsWith("front-")) slab(b, 0, LOBBY_H, 0xb9a695, "granite", { cell: 2 });
    else slab(b, 0, LOBBY_H, s.id.startsWith("cab") ? 0xa77551 : cream, s.id.startsWith("cab") ? "slat" : "plaster", { cell: .6 });
  }
  slab([lobby[0], cab[1], lobby[2], front[3]], LOBBY_H - .1, LOBBY_H, 0xd9cdb8, "plaster", { cell: 1.2 });
  // Side walls: a slatted dado, a brass line and framed panels with a picture light.
  for (const [x, s] of [[lobby[0], 1], [lobby[2], -1]]) {
    const on = (from, to, za, zb) => [Math.min(x + s * from, x + s * to), za, Math.max(x + s * from, x + s * to), zb];
    slab(on(0, .05, lobby[1], lobby[3]), .12, 1.08, walnut, "slat", { cell: 1 }); slab(on(0, .07, lobby[1], lobby[3]), 0, .12, dark); slab(on(0, .075, lobby[1], lobby[3]), 1.08, 1.12, brass);
    for (const [k, z] of [lobby[1] + 2.6, lobby[1] + 5.6, lobby[1] + 8.6].entries()) {
      slab(on(0, .05, z - .8, z + .8), 1.4, 2.7, dark); slab(on(.05, .055, z - .74, z + .74), 1.46, 2.64, [0xcdbd9c, 0xd8b98a, 0xbcb8ac][k], "plaster", { cell: .7 });
      const kind = (k + (s < 0 ? 1 : 0)) % 3, put = (g, ink, dim = 1.2, out = .057) => bake("plaster", g.rotateY(s * Math.PI / 2).translate(x + s * out, 0, z), ink, { dim });
      if (kind === 1) {
        // A white moon jar on a low table.
        put(new T.CircleGeometry(.36, 26).scale(1, .94, 1).translate(0, 2.06, 0), 0xf1e8d6, 1.3); put(new T.PlaneGeometry(.3, .09).translate(0, 2.38, 0), 0xe4d8c2, 1.3, .058); put(new T.PlaneGeometry(1.48, .28).translate(0, 1.6, 0), 0x5f4634, 1.1); put(new T.CircleGeometry(.3, 20, 3.6, 2.2).translate(.03, 2.02, 0), 0xcdbfa6, 1.2, .059);
      } else if (kind === 2) {
        // Persimmons on a bare branch.
        for (const [a, h, w, tilt] of [[-.22, 2.38, 1.05, -.32], [.24, 2.14, .74, -.62], [.1, 2.34, .5, .5]]) put(new T.PlaneGeometry(w, .03).rotateZ(tilt).translate(a, h, 0), 0x35271f);
        for (const [a, h] of [[-.42, 2.2], [-.06, 2.04], [.2, 1.94], [.44, 1.78], [.3, 2.28]]) { put(new T.CircleGeometry(.105, 16).translate(a, h, 0), 0xd9682c, 1.3, .058); put(new T.PlaneGeometry(.08, .03).translate(a, h + .1, 0), 0x3d4a33, 1.2, .059); }
      } else {
      // Ink ridges, each fainter than the one in front, under a low sun.
      const ridge = (layer, ink) => { const shape = new T.Shape(), top = (t) => .78 - layer * .22 + .13 * Math.sin(t * (5 + k) + layer * 2 + k) + .05 * Math.sin(t * 17 + k); shape.moveTo(-.74, 0); for (let i = 0; i <= 14; i++) shape.lineTo(-.74 + i * .74 / 7, top(i / 7)); shape.lineTo(.74, 0); bake("plaster", new T.ShapeGeometry(shape).rotateY(s * Math.PI / 2).translate(x + s * (.057 + layer * .002), 1.46, z), ink); };
      bake("plaster", new T.CircleGeometry(.13, 18).rotateY(s * Math.PI / 2).translate(x + s * .056, 2.34, z + (k - 1) * .36), 0xe2633c, { dim: 1.3 }); [[0x8fa59a, 0x4f7069, 0x23393a], [0xa8714f, 0x77432f, 0x43241d], [0x7d8aa2, 0x4b5876, 0x252c49]][k].forEach((ink, layer) => ridge(layer, ink));
      }
      glow(on(.02, .16, z - .3, z + .3), 2.8, 2.84, 0xffdca6);
    }
  }
  for (const [a, b] of [[lobby[0], lift[0]], [lift[2], lobby[2]]]) { slab([a, lobby[1], b, lobby[1] + .05], .12, 2.5, walnut, "slat", { cell: 1 }); slab([a, lobby[1], b, lobby[1] + .07], 0, .12, dark); slab([a, lobby[1], b, lobby[1] + .07], 2.5, 2.55, brass); }
  for (const [a, b] of [[lobby[0], front[0]], [front[2], lobby[2]]]) { slab([a, lobby[3] - .05, b, lobby[3]], 0, .12, dark); slab([a, lobby[3] - .06, b, lobby[3]], 1.05, 1.11, brass); }
  for (const x of [lift[0] - .12, lift[2]]) slab([x, lobby[1], x + .12, lobby[1] + .09], 0, DOOR_H + .12, brass, "plaster", { cell: 1 });
  slab([lift[0] - .12, lobby[1], lift[2] + .12, lobby[1] + .09], DOOR_H, DOOR_H + .12, brass); slab(lift, DOOR_H, LOBBY_H, 0xa08a72); slab(front, DOOR_H, LOBBY_H, 0xa08a72, "granite");
  slab([lift[2] + .28, lobby[1] + .05, lift[2] + .4, lobby[1] + .07], 1, 1.3, brass); glow([lift[2] + .315, lobby[1] + .07, lift[2] + .365, lobby[1] + .078], 1.18, 1.23, 0xffb45e);
  for (const z of strips) for (const s of [-1, 1]) { const b = [midX + s * 2.7 - 1.7, z - .09, midX + s * 2.7 + 1.7, z + .09]; slab([b[0] - .06, b[1] - .06, b[2] + .06, b[3] + .06], LOBBY_H - .14, LOBBY_H - .1, dark); glow(b, LOBBY_H - .155, LOBBY_H - .135, 0xffe3b4); }
  for (const [x, s] of [[lift[0], 1], [lift[2], -1]]) slab([Math.min(x, x + s * .03), cab[3] - .02, Math.max(x, x + s * .03), lobby[1]], 0, DOOR_H, 0xb79a72, "plaster", { cell: .6 });
  for (const [a, b] of [[cab[0], lift[0]], [lift[2], cab[2]]]) slab([a, cab[3] - .04, b, cab[3]], .14, LOBBY_H - .16, 0xa77551, "slat", { cell: 1 });
  // The cab: rail, button plate, lit ceiling tray.
  for (const s of [-1, 1]) { const x = s < 0 ? cab[0] : cab[2]; tube([x - s * .07, .95, cab[1] + .25], [x - s * .07, .95, lobby[1] - .25], .022, brass, 8); slab([Math.min(x, x - s * .03), cab[1], Math.max(x, x - s * .03), lobby[1]], 0, .14, dark); }
  tube([cab[0] + .25, .95, cab[1] + .07], [cab[2] - .25, .95, cab[1] + .07], .022, brass, 8);
  slab([cab[2] - .03, 169.1, cab[2], 169.4], .98, 1.62, brass); for (let k = 0; k < 7; k++) glow([cab[2] - .036, 169.16 + (k % 2) * .12, cab[2] - .03, 169.22 + (k % 2) * .12], 1.06 + (k >> 1) * .13, 1.12 + (k >> 1) * .13, k ? 0xffe7bd : 0xff9d4a);
  slab([cab[0] + .2, cab[1] + .2, cab[2] - .2, lobby[1] - .2], LOBBY_H - .16, LOBBY_H - .1, dark); glow([cab[0] + .32, cab[1] + .32, cab[2] - .32, lobby[1] - .32], LOBBY_H - .175, LOBBY_H - .155, 0xffe6bd);

  // ---- buildings ---------------------------------------------------------
  function building([ax, az, bx, bz], base, top, tint = 0xffffff, dim = 1) {
    const g = new T.BoxGeometry(bx - ax, top - base, bz - az, 1, 3, 1).toNonIndexed().translate((ax + bx) / 2, (base + top) / 2, (az + bz) / 2), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = new Float32Array(p.count * 3), ink = new T.Color(tint), shift = Math.floor(vary(`face-${ax.toFixed()}-${az.toFixed()}`, "shift") * 8) / 8;
    for (let i = 0; i < p.count; i++) {
      const flat = Math.abs(n.getY(i)) > .5, low = 1 - Math.min(1, Math.max(0, p.getY(i) - 2) / 40), k = flat ? .2 : (.62 + .24 * Math.abs(n.getZ(i)) + .2 * low) * dim;
      uv.setXY(i, flat ? .004 : shift + (Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i)) / 26, flat ? .004 : p.getY(i) / 26);
      c.set([ink.r * k, ink.g * k, ink.b * k], i * 3);
    }
    g.setAttribute("color", new T.BufferAttribute(c, 3)); lots.facade.push(g);
  }
  const roof = ([ax, az, bx, bz], top, key) => {
    slab([ax - .15, az - .15, bx + .15, bz + .15], top, top + .5, 0x6d6670, "plaster", { cell: 30 });
    const x = ax + (bx - ax) * (.25 + .4 * vary(key, "tank")), z = (az + bz) / 2; bake("plaster", new T.CylinderGeometry(1.1, 1.1, 1.9, 9).translate(x, top + 1.9, z), 0x7f8ea6); slab([x - 1, z - 1, x + 1, z + 1], top + .5, top + .95, 0x4c4a52);
  };
  building(tower, LOBBY_H + .9, 78, 0xe8dccd); slab([tower[0] - .1, tower[1] - .1, tower[2] + .1, tower[3] + .1], LOBBY_H, LOBBY_H + .9, 0x9c8878, "granite", { cell: 3 });
  for (let x = tower[0] + .3; x < tower[2]; x += 5.7) if (Math.abs(x - midX) > 4.4) slab([x - .22, tower[3], x + .22, tower[3] + .32], LOBBY_H + .9, 60, 0xa3907f, "granite", { cell: 9 });
  // Ground floor windows along the tower, set on the wall it already has.
  for (let x = tower[0] + 2.6; x < tower[2] - 2; x += 3.8) if (Math.abs(x - midX) > 3.4) {
    slab([x - 1.5, tower[3], x + 1.5, tower[3] + .1], .5, 2.95, dark, "metal", { cell: 3 }); const warm = vary(`vitrine-${x.toFixed()}`, "warm");
    for (const s of [-1, 1]) glow([x + s * .72 - .66, tower[3] + .1, x + s * .72 + .66, tower[3] + .112], .6, 2.85, warm > .4 ? 0x9a6a3c : 0x2c3c50);
    if (warm > .4) for (let k = 0; k < 5; k++) { const a = x - 1.2 + k * .55, h = .3 + .9 * vary(`goods-${x.toFixed()}-${k}`, "tall"); glow([a, tower[3] + .112, a + .3, tower[3] + .118], .6, .6 + h, [0x5d3320, 0x3c4636, 0x704a2a][k % 3]); }
  }
  // The entrance canopy, high enough to walk under.
  slab([midX - 4, tower[3], midX + 4, tower[3] + 3], 2.98, 3.24, 0x4a3a34, "metal", { cell: 1.5 }); glow([midX - 3.6, tower[3] + .3, midX + 3.6, tower[3] + 2.7], 2.955, 2.98, 0xffd596); slab([midX - 4.05, tower[3] + 3, midX + 4.05, tower[3] + 3.06], 2.95, 3.3, brass);
  for (const s of [-1, 1]) tube([midX + s * 3.7, 3.24, tower[3] + 2.8], [midX + s * 3.7, 4.2, tower[3] + .1], .025, brass);
  for (const p of plan.parcels) if (!["tower", "hill", "stream"].includes(p.kind)) { const b = cm(p.bounds), top = 11 + Math.round(vary(p.slug, "floors") * 4) * 3.25; building(b, 0, top, 0xffeadd); roof(b, top, p.slug); }
  // Low villas with an alley between them close the view past the park wall.
  for (const [k, [ax, bx, floors, tint]] of [[103, 111, 4, 0xc78b6e], [113.5, 121, 3, 0xb9aaa0], [123, 132.5, 5, 0xa9765f], [187.5, 197, 4, 0xb2826a], [199, 206.5, 5, 0xbdb2a8], [209, 217, 3, 0xc98f70]].entries()) {
    const b = [ax, z1 + 2.2, bx, z1 + 13], top = 1 + floors * 2.9; slab(b, 0, top, tint, "brick", { cell: 3 }); roof(b, top, `villa-${k}`);
    for (let f = 1; f < floors; f++) for (let x = ax + 1.5; x < bx - 1; x += 2.4) {
      const lit = vary(`villa-${k}-${f}-${x.toFixed(1)}`, "lit"), y = f * 2.9 + 1.6; slab([x - .68, b[1] - .05, x + .68, b[1]], y - .72, y + .72, 0xd8d0c6, "plaster", { cell: 3 });
      (lit > .5 ? glow : (r, a, c) => slab(r, a, c, 0x222b3d, "plaster", { cell: 3 }))([x - .6, b[1] - .06, x + .6, b[1] - .05], y - .64, y + .64, lit > .8 ? 0x8fb7c9 : 0xe9b06c); if (lit < .25) slab([x - .45, b[1] - .42, x + .45, b[1] - .05], y - 1.25, y - .78, 0xc9c6c0, "metal", { cell: 3 });
    }
    blade(k, [ax + .5, 6.3, b[1] - .07], [0, 0, -1], 3);
  }
  const skyline = [];
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * Math.PI * 2, r = 118 + vary(`sky-${i}`, "far") * 70, x = midX + Math.cos(a) * r, z = (z0 + z1) / 2 + Math.sin(a) * r, w = 9 + vary(`sky-${i}`, "wide") * 9, h = 18 + vary(`sky-${i}`, "tall") * 46;
    if (Math.sin(a) < .72) { building([x - w, z - w, x + w, z + w], 0, h, [0xcfc6d8, 0xe2cfc0, 0xb9c6d6][i % 3], .8); skyline.push([x, h, z]); if (h > 44) { building([x - w * .5, z - w * .5, x + w * .5, z + w * .5], h, h + 7, 0xcfc6d8, .7); tube([x, h + 7, z], [x, h + 16, z], .25, 0x8a8a98); glow([x - .4, z - .4, x + .4, z + .4], h + 16, h + 16.8, 0xff4a3a); } }
  }
  if (hill) {
    const [ax, az, bx] = cm(hill.bounds), cx = (ax + bx) / 2, back = z1 + 88;
    for (const [dx, h, r] of [[-46, 27, 58], [4, 43, 66], [58, 31, 56]]) { const g = new T.ConeGeometry(r, h, 18, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i) / h, a = Math.atan2(p.getZ(i), p.getX(i)), bump = 1 + .16 * Math.sin(3 * a + dx) * t + .07 * Math.sin(7 * a); p.setXYZ(i, p.getX(i) * bump, h * (Math.sqrt(1 - t * .999) * .55 + (1 - t) * .45 - .5), p.getZ(i) * bump); } g.computeVertexNormals(); bake("plaster", g.translate(cx + dx, h / 2 - 2, back), 0x465264, { dim: .8 }); }
    // A broadcast tower of our own design on the crest, lit from below.
    // Two legs lean together and carry a stack of square lantern rooms.
    const [tx, ty, tz] = [cx + 4, 40, back], room = (r0, r1, from, to, ink) => bake("plaster", new T.CylinderGeometry(r1, r0, to - from, 4).rotateY(Math.PI / 4).translate(tx, ty + (from + to) / 2, tz), ink, { dim: 2.1 });
    for (const side of [-1, 1]) { const from = new T.Vector3(tx + side * 4.6, ty - 2, tz), to = new T.Vector3(tx + side * .9, ty + 19, tz), way = to.clone().sub(from); bake("plaster", new T.CylinderGeometry(.6, 1, way.length(), 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())).translate((from.x + to.x) / 2, (from.y + to.y) / 2, tz), 0xb9b3c4, { dim: 2.1 }); }
    room(1.6, 1.6, 8, 8.8, 0xb9b3c4); room(2, 3.1, 18, 19, 0xcfc7cf); room(3.3, 2.9, 22.6, 23.4, 0xcfc7cf); room(2.4, 2, 26.2, 27, 0xcfc7cf); room(.3, .1, 27, 35, 0xd6cfd6);
    for (const [r, from, to] of [[2.3, 19, 22.6], [1.7, 23.4, 26.2]]) bake("glow", new T.CylinderGeometry(r, r, to - from, 4, 1, true).rotateY(Math.PI / 4).translate(tx, ty + (from + to) / 2, tz), 0xffc271, { lit: true });
    glow([tx - .4, tz - .4, tx + .4, tz + .4], ty + 35, ty + 35.8, 0xff4a3a);
    slab([ax, az - .03, bx, az + 1], 3, 4.26, 0x9b908c, "granite", { cell: 2.6 }); slab([ax, az - .12, bx, az + 1.05], 4.26, 4.42, 0xb4aaa4, "granite", { cell: 2.6 });
    // Red pines: a leaning trunk and flat clouds of needles.
    for (let k = 0; k < 15; k++) {
      const key = `pine-${k}`, x = ax + 2 + k * (bx - ax - 4) / 14, z = az + 3.4 + vary(key, "back") * 4, h = 4.2 + vary(key, "tall") * 3.2, lean = (vary(key, "lean") - .5) * 1.6, knee = [x + lean, 4 + h * .5, z], head = [x + lean * .35, 4 + h, z];
      tube([x, 3.9, z], knee, .17, 0x8a5238, 6); tube(knee, head, .12, 0x8a5238, 6);
      for (let c = 0; c < 5; c++) { const a = c * 2.4 + k, out = c === 4 ? 0 : .9 + .35 * vary(key, `c${c}`), g = new T.IcosahedronGeometry(1, 1).scale(1.35 - c * .1, .42, 1.2 - c * .1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + .35 * Math.sin(5 * p.getX(i) + 3 * p.getZ(i)))); bake("plaster", g.translate(head[0] + Math.cos(a) * out, 4 + h * (.62 + c * .1), z + Math.sin(a) * out * .8), c % 2 ? 0x527a5e : 0x446b58); }
    }
  }

  // ---- shopfronts --------------------------------------------------------
  let shop = 0;
  for (const f of layout.frontage) {
    if (f.kind !== "parcel" || f.to - f.from < 6 || f.parcelId === `${hill?.id}`) continue;
    const alongX = f.side === "north" || f.side === "south", at = { north: z0, south: z1, west: x0, east: x1 }[f.side], inward = f.side === "north" || f.side === "west" ? 1 : -1, facing = alongX ? [0, 0, inward] : [inward, 0, 0];
    const span = (from, to, near, far) => { const a = at + inward * near, b = at + inward * far; return alongX ? [from, Math.min(a, b), to, Math.max(a, b)] : [Math.min(a, b), from, Math.max(a, b), to]; }, spot = (s, y, off) => alongX ? [s, y, at + inward * off] : [at + inward * off, y, s];
    for (let s = f.from + 5; s < f.to - 3; s += 8, shop++) {
      const key = `shop-${shop}`, rise = [3.9, 4.6, 3.6, 5.2][shop % 4], skin = [["brick", 0xb87a5e], ["plaster", 0xb5aaa0], ["slat", 0x8f6a50], ["brick", 0x8f8a90]][shop % 4];
      slab(span(s - 3.5, s + 3.5, 0, .05), 0, rise, skin[1], skin[0], { cell: 1.6 }); slab(span(s - 3.55, s + 3.55, 0, .12), rise, rise + .16, 0x8d8580);
      slab(span(s - 2.4, s + 2.4, .05, .09), .06, 2.4, [0xa9adb8, 0x8fa7a5, 0xb3a58f][shop % 3], "metal", { cell: 1.2 }); for (const q of [-2.5, 2.4]) slab(span(s + q, s + q + .1, .05, .14), 0, 2.5, dark);
      const cloth = [0x9c4634, 0x3f6f68, 0x8b7a3c, 0x4b5a86][shop % 4];
      for (let k = 0; k < 9; k++) { const a = s - 2.7 + k * .6; for (const turn of [0, Math.PI]) bake("plaster", new T.PlaneGeometry(.6, 1.05).rotateX(turn - 1.05).rotateY(Math.atan2(facing[0], facing[2])).translate(...spot(a + .3, 2.72, .54)), k % 2 ? 0xd8ccb4 : cloth, { dim: turn ? .8 : 1.15 }); }
      board(6 + shop % SHOPS.length, spot(s, 3.28, .2), facing, 4.5); slab(span(s - 2.3, s + 2.3, .05, .19), 2.98, 3.58, dark, "metal"); board(1, spot(s, 1.45, .1), facing, 1.5); glow(span(s - 2, s + 2, .2, .26), 3.62, 3.66, 0xffdca0);
      if (shop % 2) { slab(span(s + 3.02, s + 3.58, .05, .24), 4.2 + shop % 3 * .3, 6.7 + shop % 3 * .3, dark, "metal"); blade(shop % BLADES.length, spot(s + 3.3, 5.45 + shop % 3 * .3, .25), facing, 2.3); }
      for (const q of [-2.4, 0, 2.4]) { const lit = vary(key, `up${q}`); if (rise < 5) slab(span(s + q - .8, s + q + .8, .05, .1), 5.3, 6.9, 0xcfc6ba, "plaster", { cell: 3 }); if (rise < 5) glow(span(s + q - .7, s + q + .7, .1, .11), 5.4, 6.8, lit > .55 ? 0xdba566 : 0x1f2a3c); }
    }
  }
  // Every open shop has a building over it, each a different height.
  for (const v of venues) {
    const b = [v.x - 3, v.z + .1, v.x + 3, v.z + 4.9], y = 3.24;
    if (v.id === "kiosk") {
      // A small tiled roof with lifted corners.
      const g = new T.BufferGeometry(), p = [], rows = 5, across = 12, point = (i, j, s) => { const u = i / across * 2 - 1, t = j / rows; return [v.x + u * (3.9 - t * .5), y + .2 + 1.5 * t ** .75 + .34 * Math.abs(u) ** 3 * (1 - t), v.z + 2.4 + s * (3.1 * (1 - t))]; };
      for (const s of [-1, 1]) for (let i = 0; i < across; i++) for (let j = 0; j < rows; j++) { const [q, r, w, e] = [point(i, j, s), point(i + 1, j, s), point(i, j + 1, s), point(i + 1, j + 1, s)]; p.push(...(s < 0 ? [q, w, r, r, w, e] : [q, r, w, r, e, w]).flat()); }
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const under = g.clone(), up = under.attributes.position; for (let i = 0; i < up.count; i += 3) { const a = [up.getX(i), up.getY(i), up.getZ(i)]; up.setXYZ(i, up.getX(i + 1), up.getY(i + 1) - .07, up.getZ(i + 1)); up.setXYZ(i + 1, a[0], a[1] - .07, a[2]); up.setY(i + 2, up.getY(i + 2) - .07); } under.computeVertexNormals();
      bake("metal", g, 0x5d6672, { dim: 1.3 }); bake("slat", under, 0x8a5438, { dim: 1.5 }); slab([v.x - 3.4, v.z + 2.2, v.x + 3.4, v.z + 2.6], y + 1.62, y + 1.86, 0x6a727c); slab([v.x - 2.9, v.z + .5, v.x + 2.9, v.z + 4.3], y, y + .4, 0xa5664a, "slat");
    } else {
      const floors = v.id === "store" ? 3 : 1, top = y + floors * 2.9; slab(b, y, top, v.id === "store" ? 0xb9b0a8 : 0xb8705a, v.id === "store" ? "plaster" : "brick", { cell: 1.6 }); slab([b[0] - .12, b[1] - .12, b[2] + .12, b[3] + .12], top, top + .35, 0x8b8078);
      for (let f = 0; f < floors; f++) for (const q of [-1.75, 0, 1.75]) { const c = y + f * 2.9 + 1.5, lit = vary(`${v.id}-${f}-${q}`, "lit") > .35; slab([v.x + q - .7, b[1] - .07, v.x + q + .7, b[1]], c - .8, c + .8, 0xe0d5c6, "plaster", { cell: 3 }); glow([v.x + q - .61, b[1] - .08, v.x + q + .61, b[1] - .07], c - .71, c + .71, lit ? 0xdc9f5c : 0x223044); slab([v.x + q - .03, b[1] - .095, v.x + q + .03, b[1] - .08], c - .71, c + .71, 0xe0d5c6, "plaster", { cell: 3 }); slab([v.x + q - .8, b[1] - .16, v.x + q + .8, b[1]], c - .9, c - .8, 0xcabfb2, "plaster", { cell: 3 }); }
      const s = v.id === "store" ? 1 : -1, tall = v.id === "store" ? 3.2 : 2.3, mid = y + tall / 2 + .2; slab([v.x + s * 3.34 - .32 * tall / 2.3, b[1] - .32, v.x + s * 3.34 + .32 * tall / 2.3, b[1] - .1], mid - tall / 2 - .08, mid + tall / 2 + .08, dark, "metal"); blade(v.id === "store" ? 7 : 6, [v.x + s * 3.34, mid, b[1] - .33], [0, 0, -1], tall);
      if (v.id === "store") roof([b[0] + .6, b[1] + .6, b[2] - .6, b[3] - .6], top + .1, v.id);
    }
  }

  // Drinks machines let into the park wall, and a notice board between them.
  for (const d of [-20, 20]) for (const k of [-.55, .55]) {
    const x = midX + d + k; slab([x - .5, z1 - .12, x + .5, z1], 0, 1.95, k > 0 ? 0x2c6f9c : 0xa8382f, "metal", { cell: 2 }); glow([x - .42, z1 - .135, x + .42, z1 - .12], .78, 1.8, 0xd9f3ff);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) glow([x - .37 + c * .125, z1 - .15, x - .29 + c * .125, z1 - .135], .86 + r * .31, 1.06 + r * .31, [0xc2372d, 0x2d7a46, 0xe0a526, 0x2d4f9a, 0xd8d8d8, 0x7c3d8e][(c + r * 2 + (k > 0 ? 3 : 0)) % 6]); slab([x - .3, z1 - .15, x + .3, z1 - .12], .2, .42, dark);
  }
  for (const d of [-20, 20]) { slab([midX + d - 1.1, z1 - .14, midX + d + 1.1, z1], 1.98, 2.3, dark, "metal"); board(5, [midX + d, 2.14, z1 - .15], [0, 0, -1], 2.1); }

  // Poles stand in the boundary walls. Their cables sag over the lane.
  const pole = (x, z) => { tube([x, 2.9, z], [x, 9.2, z], .14, 0x9a938e, 8); for (const y of [8.1, 8.8]) slab([x - .95, z - .06, x + .95, z + .06], y, y + .1, 0x6b625d); bake("plaster", new T.CylinderGeometry(.27, .27, .8, 9).translate(x + .42, 7.3, z), 0x8c9299); poles.push([x, 8.5, z]); };
  const south = [106, 122, 139.5, 153, 167, 180.5, 198, 214], north = [110, 130, 150, 170, 190, 210]; for (const x of south) pole(x, z1 + .6); for (const x of north) pole(x, z0 - .6);
  const wire = (a, b, sag) => { const line = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }); for (let i = 1; i < 9; i++) tube(line[i - 1], line[i], .022, 0x17151d, 3); cables.push(line); };
  for (const [row, z] of [[south, z1 + .6], [north, z0 - .6]]) for (let i = 1; i < row.length; i++) for (const [y, o, sag] of [[8.9, -.7, .5], [8.9, .7, .62], [8.2, 0, .85], [7.6, .1, 1.05]]) wire([row[i - 1] + o * .2, y, z + o * .5], [row[i] + o * .2, y, z + o * .5], sag);
  // Paper lanterns over the gaps between the shops.
  for (const [a, b] of [[149.1, 156.9], [163.1, 170.9]]) for (const z of [212.2, 214.2]) { const at = (t) => [a + (b - a) * t, 3.5 - .32 * 4 * t * (1 - t), z]; for (let i = 0; i < 6; i++) tube(at(i / 6), at((i + 1) / 6), .012, 0x17151d, 3); for (let i = 1; i < 6; i++) { const [x, y] = at(i / 6); bake("glow", new T.SphereGeometry(.15, 8, 6).scale(1, .86, 1).translate(x, y - .17, z), i % 2 ? 0xffbf72 : 0xff8f5a, { lit: true }); } }
  for (const [x, z, nx, nz] of lamps) { slab([x - .04 + Math.min(0, nx), z - .04 + Math.min(0, nz), x + .04 + Math.max(0, nx), z + .04 + Math.max(0, nz)], 4.3, 4.38, 0x3a3a44, "metal"); bake("metal", new T.CylinderGeometry(.1, .34, .2, 12, 1).translate(x + nx, 4.24, z + nz), 0x4b4b55); bake("glow", new T.CylinderGeometry(.27, .27, .04, 12).translate(x + nx, 4.13, z + nz), 0xffd9a0, { lit: true }); }

  // ---- lettering ---------------------------------------------------------
  slab([midX - 3.1, tower[3] + 2.9, midX + 3.1, tower[3] + 3.04], 3.3, 4.04, dark, "metal"); board(0, [midX, 3.67, tower[3] + 3.065], [0, 0, 1], 5.6); board(3, [midX, 2.84, lift[3] + .02], [0, 0, 1], 1.9);
  if (hill) for (const d of [-13, 13]) { slab([midX + d - 2.6, z1 - .1, midX + d + 2.6, z1], 2.36, 3.06, dark, "metal"); board(4, [midX + d, 2.71, z1 - .11], [0, 0, -1], 5); }
  const guide = layout.solids.find((s) => s.id === "wayfinder").bounds; board(2, [guide[0] - .02, 1.2, (guide[1] + guide[3]) / 2], [-1, 0, 0], .76);
  return { lots, signs, poles, cables, lamps, roads, midX, lightAt };
}
