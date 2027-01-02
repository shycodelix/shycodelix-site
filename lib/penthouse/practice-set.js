import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { slotValue } from "../../packages/avante-engine/src/room-session.js";
import { PRACTICE_TRACK } from "../../packages/avante-embedded/src/kanda-practice-drive.js";
import { SURFACES } from "./street-surfaces.js";

/* R-477: the harbor yard and the fictional Kestrel R1 as plain geometry.
   The Engine's track owns every wall the car can hit. Dressing stands on or
   behind those walls, or lies flat on the ground. */

const { bounds: { minX, maxX, minZ, maxZ }, walls } = PRACTICE_TRACK;
const vary = (slot, field) => slotValue("harbor-practice", slot, field);

export function yardSet() {
  const lots = { asphalt: [], plaster: [], metal: [], granite: [], facade: [], glow: [] };
  const island = walls.at(-1), lamps = [];
  for (let i = 0; i < 6; i++) lamps.push([island.min.x + .7, -17.5 - i * 8.6, -1]);
  for (const z of [-78, -56, -34, -12, 8]) lamps.push([minX - 1, z, 1], [maxX + 1, z, -1]);
  const lightAt = (x, y, z) => {
    const out = [.2, .23, .36];
    for (const [lx, lz, way] of lamps) { const k = Math.max(0, 1 - Math.hypot(x - lx - way * 2.4, (y - 6) * .55, z - lz) / 15) ** 2; if (k) { out[0] += 1.35 * k; out[1] += .82 * k; out[2] += .4 * k; } }
    return out;
  };
  function bake(surface, source, colour, { lit = false, dim = 1 } = {}) {
    const g = source.index ? source.toNonIndexed() : source, p = g.attributes.position, n = g.attributes.normal, c = new T.Color(colour), rgb = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2), tile = SURFACES[surface] ?? 1;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], lead = i - i % 3, flat = Math.abs(n.getY(lead)) > .6, side = Math.abs(n.getX(lead)) > Math.abs(n.getZ(lead));
      uv.set([(flat || !side ? x : z) / tile, (flat ? z : y) / tile], i * 2);
      const face = lit ? 1 : (.84 + .16 * n.getY(i) - .1 * Math.abs(n.getZ(i))) * dim, l = lit ? [1, 1, 1] : lightAt(x + n.getX(i) * .2, y, z + n.getZ(i) * .2);
      rgb.set([c.r * l[0] * face, c.g * l[1] * face, c.b * l[2] * face], i * 3);
    }
    g.setAttribute("color", new T.BufferAttribute(rgb, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); lots[surface].push(g);
  }
  const parts = (n, cell) => Math.max(1, Math.min(60, Math.round(n / cell)));
  const slab = (x, y, z, w, h, d, colour, surface = "plaster", { cell = 6, ...how } = {}) => bake(surface, new T.BoxGeometry(w, h, d, parts(w, cell), 1, parts(d, cell)).translate(x, y, z), colour, how);
  const glow = (x, y, z, w, h, d, colour) => slab(x, y, z, w, h, d, colour, "glow", { cell: 999, lit: true });
  const flat = (x, z, w, d, colour, y = .012) => bake("plaster", new T.PlaneGeometry(w, d, parts(w, 5), parts(d, 5)).rotateX(-Math.PI / 2).translate(x, y, z), colour);
  const beam = (a, b, r, colour) => { const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from); bake("plaster", new T.BoxGeometry(r, way.length(), r).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())).translate(...from.addScaledVector(way, .5).toArray()), colour); };

  // Ground and paint.
  bake("asphalt", new T.PlaneGeometry(maxX - minX, maxZ - minZ, 52, 44).rotateX(-Math.PI / 2).translate((minX + maxX) / 2, 0, (minZ + maxZ) / 2), 0x8f8a88);
  for (let i = 0; i < 9; i++) flat(0, 10 - i * 11, .16, 4.4, 0xe3cf9c);
  for (const [x, z, w, d] of [[-9, -33, .12, 92], [7.4, -38, .12, 66], [55, -38, .12, 66], [26, -76, 78, .12], [26, -4, 78, .12]]) flat(x, z, w, d, 0xcfc8ba);
  for (let i = 0; i < 12; i++) flat(-52, -80 + i * 7.6, 16, .14, 0xcfc8ba); flat(-44, -38.2, .14, 83.6, 0xcfc8ba);
  for (let i = 0; i < 5; i++) { flat(-26, -70 + i * 15, .34, 2.6, 0xe0a63c); for (const s of [-1, 1]) bake("plaster", new T.PlaneGeometry(.34, 1.5).rotateX(-Math.PI / 2).rotateY(s * .72).translate(-26 + s * .46, .013, -71 + i * 15), 0xe0a63c); }
  for (let i = 0; i < 10; i++) flat(-3.6 + i * .8, 1.6, .5, 1.5, i % 2 ? 0x2b2a30 : 0xe8e2d4);

  // Walls take hazard paint along the island and a coping everywhere.
  for (const { min, max } of walls) {
    const w = max.x - min.x, d = max.z - min.z, x = (min.x + max.x) / 2, z = (min.z + max.z) / 2;
    slab(x, max.y / 2, z, w, max.y, d, 0x9a948f, "granite", { cell: 4 }); slab(x, max.y + .05, z, w + .1, .1, d + .1, 0xb7aea4, "plaster", { cell: 5 });
  }
  for (let i = 0; i < 24; i++) slab(island.min.x - .03, .42, island.min.z + 1.1 + i * 2.1, .05, .34, 1.05, i % 2 ? 0x25242a : 0xe3a331);
  for (const [x, z, way] of lamps) { slab(x, 4, z, .17, 8, .17, 0x5d6070, "metal"); slab(x + way * 1.2, 7.9, z, 2.5, .12, .12, 0x5d6070); slab(x + way * 2.3, 7.84, z, .7, .16, .34, 0x484a57); glow(x + way * 2.3, 7.74, z, .6, .05, .28, 0xffd08a); }

  // Warehouses on the island: lit doors, ribbed sides, pitched roofs.
  for (let i = 0; i < 4; i++) {
    const x = 22, z = -19.6 - i * 12.4, h = 6 + 1.6 * vary(`shed-${i}`, "tall"), ink = [0x6f8390, 0x9a6a55, 0x6c7f72, 0x8b8490][i];
    slab(x, 1.6 + h / 2, z, 15, h, 10.4, ink, "metal", { cell: 4 }); const roof = new T.CylinderGeometry(5.6, 5.6, 15.5, 4, 1).rotateY(Math.PI / 4).rotateZ(Math.PI / 2).scale(1, .34, 1).translate(x, 1.6 + h, z); bake("metal", roof, 0x4b5060);
    slab(x - 7.55, 3.5, z, .12, 3.8, 5.4, 0x2b2d38); glow(x - 7.62, 3.1, z, .04, 2.9, 4.7, i % 2 ? 0x6b4a2e : 0xcf9148); for (let k = 0; k < 4; k++) slab(x - 7.66, 3.1, z - 1.8 + k * 1.2, .05, 2.9, .09, 0x2b2d38); glow(x - 7.7, 5.62, z, .08, .1, 4.4, 0xffdca4);
  }
  // Containers, stacked where the car never goes.
  const paint = [0x9e4738, 0x2f6f78, 0xb0853a, 0x4f6a48, 0x7b7f8a, 0x35517d];
  const crate = (x, y, z, key) => { const ink = paint[Math.floor(vary(key, "ink") * 6) % 6]; slab(x, y + 1.3, z, 2.45, 2.55, 6.1, ink, "metal", { cell: 3 }); for (const s of [-1, 1]) for (const e of [-1, 1]) slab(x + s * 1.2, y + 1.3, z + e * 3.02, .12, 2.62, .12, ink, "plaster", { dim: .7 }); };
  for (let row = 0; row < 4; row++) for (let k = 0; k < 7; k++) for (let y = 0; y < 1 + Math.floor(vary(`stack-${row}-${k}`, "high") * 3.4); y++) crate(33.5 + row * 2.9, 1.7 + y * 2.62, -18 - k * 6.8, `crate-${row}-${k}-${y}`);
  for (let k = 0; k < 12; k++) for (let y = 0; y < 1 + Math.floor(vary(`east-${k}`, "high") * 4); y++) { crate(72.5, y * 2.62, -86 + k * 8.4, `east-${k}-${y}`); if (k % 3) crate(75.6, y * 2.62, -86 + k * 8.4, `far-${k}-${y}`); }

  // Two ship-to-shore cranes on the west quay, then water and the far bank.
  for (const z of [-66, -22]) {
    const x = -78, ink = 0xb8573c; for (const a of [-6, 6]) for (const b of [-6, 6]) beam([x + a, 0, z + b], [x + a * .8, 30, z + b * .8], .9, ink);
    for (const b of [-6, 6]) { beam([x - 5.6, 11, z + b * .93], [x + 5.6, 11, z + b * .93], .7, ink); beam([x - 5.6, 11, z + b * .93], [x + 5, 29, z + b * .82], .35, ink); beam([x - 30, 31, z + b * .4], [x + 18, 31, z + b * .4], .9, ink); beam([x + 2, 43, z + b * .2], [x + 17, 31.4, z + b * .4], .3, ink); beam([x + 2, 43, z + b * .2], [x - 28, 31.4, z + b * .4], .3, ink); beam([x + 2, 30, z + b * .6], [x + 2, 43, z + b * .2], .7, ink); }
    slab(x - 3, 32.4, z, 5, 2.6, 5, 0xc9c2b8, "metal"); slab(x + 9, 29.4, z, 2.4, 2, 2.4, 0xc9c2b8); glow(x + 9, 29.3, z + 1.22, 1.9, .9, .04, 0xffdfa6); glow(x + 2, 43.5, z, .7, .7, .7, 0xff4a38); for (let k = 0; k < 6; k++) glow(x - 26 + k * 8, 30.4, z, .5, .12, .5, 0xfff0cf);
  }
  const building = (x, z, w, d, h, tint) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed().translate(x, h / 2, z), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = new Float32Array(p.count * 3), ink = new T.Color(tint); for (let i = 0; i < p.count; i++) { const flatTop = Math.abs(n.getY(i)) > .5, k = flatTop ? .2 : .72; uv.setXY(i, flatTop ? .004 : (Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i)) / 34, flatTop ? .004 : p.getY(i) / 34); c.set([ink.r * k, ink.g * k, ink.b * k], i * 3); } g.setAttribute("color", new T.BufferAttribute(c, 3)); lots.facade.push(g); };
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = 165 + 45 * vary(`bank-${i}`, "far"), x = Math.cos(a) * r, z = -35 + Math.sin(a) * r, h = 14 + 52 * vary(`bank-${i}`, "tall") ** 1.6, w = 13 + 15 * vary(`bank-${i}`, "wide"); building(x, z, w, w * .8, h, [0xcfc6d8, 0xe6cfbb, 0xb6c6d8][i % 3]); if (h > 46) glow(x, h + 1, z, .9, 1.4, .9, 0xff4a38); }
  // A cable-stayed bridge closes the view down the long straight.
  const bz = -142; slab(0, 13, bz, 300, 1.5, 7, 0x8f8b95, "plaster", { cell: 30, dim: 1.8 }); for (let i = -14; i <= 14; i++) glow(i * 10, 14.6, bz + 3.6, .5, .35, .3, 0xffc77c);
  for (const s of [-1, 1]) { for (const o of [-3.4, 3.4]) beam([s * 46, 0, bz + o * 1.5], [s * 46, 52, bz + o * .25], 2, 0xb9b4c2); for (let k = 1; k <= 7; k++) for (const e of [-1, 1]) beam([s * 46, 51 - k * 2.4, bz], [s * 46 + e * k * 6.2, 13.6, bz + 3], .16, 0xcac4cf); glow(s * 46, 53, bz, 1, 1, 1, 0xff4a38); }
  return { lots, lamps };
}

/** One merged body, one wheel. Faces -z. The Engine's circle stays the only collider. */
export function coupeGeometry() {
  const pieces = [];
  function piece(g, colour, glow = 0) {
    const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute("uv"); flat.computeVertexNormals(); const c = new T.Color(colour), rgb = new Float32Array(flat.attributes.position.count * 3); for (let i = 0; i < rgb.length; i += 3) rgb.set([c.r, c.g, c.b], i);
    flat.setAttribute("color", new T.BufferAttribute(rgb, 3)); flat.setAttribute("glow", new T.BufferAttribute(new Float32Array(flat.attributes.position.count).fill(glow), 1)); pieces.push(flat);
  }
  const box = (x, y, z, w, h, d, colour, glow) => piece(new T.BoxGeometry(w, h, d).translate(x, y, z), colour, glow);
  /** Skin a list of half sections, nose first, mirrored across the middle. */
  function loft(sections, colour, { caps = true } = {}) {
    const p = [], rings = sections.map(([z, ...half]) => [...half.map(([x, y]) => [x, y, z]), ...half.filter(([x]) => x > 0).reverse().map(([x, y]) => [-x, y, z])]), n = rings[0].length, tri = (...v) => { for (let i = 0; i < v.length; i += 3) p.push(...v[i], ...v[i + 2], ...v[i + 1]); };
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < n; j++) { const a = rings[i - 1][j], b = rings[i - 1][(j + 1) % n], c = rings[i][j], d = rings[i][(j + 1) % n]; if (j * 2 < n) tri(a, b, c, b, d, c); else tri(a, b, d, a, d, c); }
    if (caps) for (const [ring, front] of [[rings[0], true], [rings.at(-1), false]]) { const mid = [0, ring.reduce((s, v) => s + v[1], 0) / n, ring[0][2]]; for (let j = 0; j < n; j++) front ? tri(mid, ring[(j + 1) % n], ring[j]) : tri(mid, ring[j], ring[(j + 1) % n]); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); piece(g, colour);
  }
  const green = 0x2b8a78, dark = 0x15171e;
  // Sections run over the bonnet and down the side: centre top, edge, shoulder, sill.
  loft([[-2.1, [0, .6], [.52, .59], [.66, .5], [.64, .3]], [-1.95, [0, .69], [.66, .67], [.82, .55], [.8, .22]], [-1.35, [0, .78], [.68, .78], [.93, .66], [.9, .2]], [-.72, [0, .87], [.7, .86], [.9, .72], [.87, .2]], [.2, [0, .89], [.72, .88], [.9, .74], [.87, .2]], [1.0, [0, .91], [.72, .9], [.93, .77], [.89, .2]], [1.5, [0, .93], [.7, .92], [.95, .78], [.91, .24]], [1.98, [0, .94], [.68, .93], [.86, .78], [.82, .34]], [2.1, [0, .9], [.66, .89], [.8, .74], [.76, .42]]], green);
  // Cabin: glass all round, then a painted roof and pillars just outside it.
  const glass = [[-.78, [0, .86], [.66, .85], [.7, .84]], [-.1, [0, 1.25], [.5, 1.235], [.7, .87]], [.55, [0, 1.28], [.52, 1.265], [.71, .88]], [1.52, [0, .95], [.6, .94], [.68, .9]]]; loft(glass, 0x1b2a3c, { caps: false });
  loft([[-.13, [0, 1.262], [.5, 1.247], [.535, 1.2]], [.2, [0, 1.3], [.515, 1.283], [.555, 1.215]], [.62, [0, 1.285], [.525, 1.268], [.565, 1.2]], [.78, [0, 1.235], [.53, 1.22], [.572, 1.16]]], green);
  for (const s of [-1, 1]) {
    const bar = (a, b, w) => { const from = new T.Vector3(s * a[0], a[1], a[2]), way = new T.Vector3(s * b[0], b[1], b[2]).sub(from); piece(new T.BoxGeometry(w, way.length(), w).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())).translate(...from.addScaledVector(way, .5).toArray()), green); };
    bar([.69, .85, -.76], [.52, 1.235, -.1], .05); bar([.64, .93, 1.45], [.545, 1.2, .7], .09); bar([.7, .88, .5], [.55, 1.22, .5], .04);
    box(s * .93, .93, -.52, .2, .1, .12, green); box(s * .82, .9, -.5, .1, .03, .05, dark);
    // Lamps, arches, sill, door line and handle.
    box(s * .55, .585, -2.02, .3, .075, .12, 0xf3f8ff, 1); box(s * .5, .76, 2.095, .44, .075, .04, 0xff3a34, 1); box(s * .5, .69, 2.09, .44, .03, .04, 0xffa64a, .7);
    for (const z of [-1.34, 1.32]) { const arch = new T.CylinderGeometry(.405, .405, .1, 18, 1).rotateZ(Math.PI / 2).translate(s * .9, .35, z), p = arch.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(.2, p.getY(i))); piece(arch, dark); }
    box(s * .9, .24, 0, .06, .09, 1.9, dark); box(s * .905, .56, -.62, .012, .5, .018, dark); box(s * .905, .56, .58, .012, .5, .018, dark); box(s * .915, .72, .4, .02, .03, .16, 0xc8ccd2);
    box(s * .34, .33, 2.1, .15, .08, .1, 0xaeb4bd); box(s * .6, 1.0, 1.9, .05, .12, .12, dark);
  }
  box(0, 1.07, 1.93, 1.5, .035, .24, green); box(0, .37, 2.08, 1.3, .2, .1, dark); box(0, .54, 2.1, .46, .12, .03, 0xe9e4d4); box(0, .38, -2.07, 1.05, .14, .1, dark); box(0, .8, 2.093, .5, .03, .03, 0xff3a34, .8);
  const body = mergeGeometries(pieces); for (const g of pieces) g.dispose(); pieces.length = 0;
  const radius = .33; piece(new T.CylinderGeometry(radius, radius, .22, 20).rotateZ(Math.PI / 2), 0x15161b); for (const s of [-1, 1]) { piece(new T.CylinderGeometry(.225, .225, .012, 18).rotateZ(Math.PI / 2).translate(s * .112, 0, 0), 0x2c2f37); for (let i = 0; i < 5; i++) piece(new T.BoxGeometry(.02, .2, .05).translate(s * .118, .11, 0).rotateX(i * Math.PI * .4), 0xc9ced6); piece(new T.CylinderGeometry(.05, .05, .02, 10).rotateZ(Math.PI / 2).translate(s * .122, 0, 0), 0xc9ced6); }
  // The tread is round to within a millimetre, so stand it on its lowest point.
  const wheel = mergeGeometries(pieces); for (const g of pieces) g.dispose();
  return { body, wheel, wheels: [-.85, .85].flatMap((x) => [-1.34, 1.32].map((z) => [x, radius, z])) };
}
