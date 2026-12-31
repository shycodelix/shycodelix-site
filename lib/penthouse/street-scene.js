import { mountServices } from "./service-scene.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { slotValue } from "../../packages/avante-engine/src/room-session.js";

/* R-465: the lift, the lobby and the first Seoul block, drawn from the engine's
   own layout. Light is baked into vertex colours once, so the whole street is a
   handful of draw calls with no live lamps. Everything here is original
   geometry and lettering; it adds nothing a walker can bump into. */

const LOBBY_H = 3.4, DOOR_H = 2.35;
const NIGHT = [0.31, 0.34, 0.5], LAMP = [1.15, 0.78, 0.46];
const SHOPS = [["모퉁이 가게", "CORNER STORE"], ["구름 다방", "CLOUD CAFE"], ["새벽 청과", "DAWN PRODUCE"], ["한밤 인쇄", "MIDNIGHT PRINT"], ["달빛 전자", "MOONLIGHT REPAIR"], ["종이 창고", "PAPER STORE"]];
const cm = (bounds) => bounds.map((n) => n / 100);
const vary = (slot, field) => slotValue("seoul-first-street", slot, field);

function windowsTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#4b4a5a"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
    const lit = vary(`window-${x}-${y}`, "lit");
    g.fillStyle = lit > 0.72 ? "#ffd999" : lit > 0.6 ? "#9fc4d8" : "#1d2233";
    g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18);
    g.fillStyle = "#33333f"; g.fillRect(x * 32 + 15, y * 32 + 7, 2, 18);
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** One atlas for every sign: Korean first, the English small beneath it. */
function signAtlas(rows) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 128 * rows.length;
  const g = c.getContext("2d");
  g.textAlign = "center"; g.textBaseline = "middle";
  rows.forEach(({ ko, en, ink, paper }, i) => {
    g.fillStyle = paper; g.fillRect(0, i * 128, 1024, 128);
    g.fillStyle = ink;
    g.font = '700 66px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif'; g.fillText(ko, 512, i * 128 + 48, 980);
    g.font = "600 28px system-ui,sans-serif"; g.fillText(en, 512, i * 128 + 103, 980);
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function streetScene(canvas, block, { onContextLost, onContextRestored } = {}) {
  const { layout, plan, room, state } = block;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(64, 1, 0.05, 420);
  scene.background = new T.Color(0x29253f); scene.fog = new T.Fog(0x3a3049, 45, 260);
  const [x0, z0, x1, z1] = layout.region, tower = layout.tower, lobby = layout.lobby, front = layout.doors.street, lift = layout.doors.lift;
  const midX = (front[0] + front[2]) / 2;

  // Lamps hang from walls the layout already has, never from posts in the way.
  const lamps = [];
  for (let x = x0 + 8; x < x1; x += 16) lamps.push([x, z0, 0, 1], [x, z1, 0, -1]);
  for (let z = z0 + 8; z < z1; z += 16) lamps.push([x0, z, 1, 0], [x1, z, -1, 0]);
  for (const d of [-15, -6, 6, 15]) lamps.push([midX + d, tower[3], 0, 1]);
  const indoors = (x, y, z) => y < LOBBY_H + 0.05 && x > lobby[0] - 0.05 && x < lobby[2] + 0.05 && z > layout.cab.bounds[1] - 0.05 && z < front[3] - 0.02;
  const lightAt = (x, y, z) => {
    if (indoors(x, y, z)) return [1, 0.92, 0.8];
    const out = [...NIGHT];
    for (const [lx, lz, nx, nz] of [...lamps, [midX, tower[3], 0, 1]]) {
      const d = Math.hypot(x - lx - nx * 1.4, (y - 4) * 0.7, z - lz - nz * 1.4), k = Math.max(0, 1 - d / 11) ** 2;
      if (k) for (let i = 0; i < 3; i += 1) out[i] += LAMP[i] * k;
    }
    return out;
  };

  const lots = { solid: [], glow: [], glass: [] };
  function bake(geometry, colour, { lit = false } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, n = g.attributes.normal, c = new T.Color(colour), out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 1) {
      const face = lit ? 1 : 0.82 + 0.18 * n.getY(i) - 0.08 * Math.abs(n.getX(i));
      const l = lit ? [1, 1, 1] : lightAt(p.getX(i) + n.getX(i) * 0.1, p.getY(i), p.getZ(i) + n.getZ(i) * 0.1);
      out.set([c.r * l[0] * face, c.g * l[1] * face, c.b * l[2] * face], i * 3);
    }
    g.setAttribute("color", new T.BufferAttribute(out, 3)); g.deleteAttribute("uv");
    return g;
  }
  const slab = ([ax, az, bx, bz], from, to, colour, { lot = "solid", cell = 3, ...how } = {}) => {
    const w = bx - ax, d = bz - az, parts = (n) => Math.max(1, Math.min(60, Math.round(n / cell)));
    lots[lot].push(bake(new T.BoxGeometry(w, to - from, d, parts(w), 1, parts(d)).translate(ax + w / 2, (from + to) / 2, az + d / 2), colour, how));
  };
  const floor = ([ax, az, bx, bz], y, colour, cell = 2) => {
    const w = bx - ax, d = bz - az;
    lots.solid.push(bake(new T.PlaneGeometry(w, d, Math.max(1, Math.round(w / cell)), Math.max(1, Math.round(d / cell))).rotateX(-Math.PI / 2).translate(ax + w / 2, y, az + d / 2), colour));
  };

  // Ground: paving, the lane loop, its centre line and the crossing at the tower.
  floor([x0, z0, x1, z1], 0, 0x77727c);
  for (let x = x0 + 4; x < x1; x += 4) floor([x - 0.03, z0, x + 0.03, z1], 0.003, 0x55525d, 4);
  for (let z = z0 + 4; z < z1; z += 4) floor([x0, z - 0.03, x1, z + 0.03], 0.003, 0x55525d, 4);
  for (const e of plan.graph.edges.filter((edge) => edge.kind === "vehicle-lane" && edge.id.startsWith("lane:inner"))) for (let i = 1; i < e.points.length; i += 1) {
    const [a, b] = [cm(e.points[i - 1]), cm(e.points[i])], half = e.widthCm / 200;
    const road = [Math.max(x0, Math.min(a[0], b[0]) - half), Math.max(z0, Math.min(a[1], b[1]) - half), Math.min(x1, Math.max(a[0], b[0]) + half), Math.min(z1, Math.max(a[1], b[1]) + half)];
    floor(road, 0.006, 0x3d3d49);
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    for (let s = 6; s < long - 6; s += 6) {
      const x = a[0] + (b[0] - a[0]) * s / long, z = a[1] + (b[1] - a[1]) * s / long;
      if (Math.abs(x - midX) > 4 || !alongX) floor(alongX ? [x - 1.2, z - 0.07, x + 1.2, z + 0.07] : [x - 0.07, z - 1.2, x + 0.07, z + 1.2], 0.012, 0xd8c79a);
    }
  }
  const crossing = plan.graph.edges.find((e) => e.id.startsWith("crossing:")), lane = plan.graph.edges.find((e) => e.id === crossing.crossesId);
  if (lane) {
    const z = cm(lane.points[0])[1], half = lane.widthCm / 200;
    for (let x = midX - 1.9; x < midX + 1.9; x += 0.9) floor([x, z - half + 0.4, x + 0.5, z + half - 0.4], 0.014, 0xe6e2d8);
  }

  // Everything a walker can touch comes from the layout, at the layout's size.
  floor([lobby[0], layout.cab.bounds[1], lobby[2], front[3]], 0.01, 0xa98f74, 1);
  for (const s of layout.solids) {
    if (s.id.startsWith("service-")) continue;
    if (s.id.startsWith("edge-")) slab(s.bounds, 0, s.height, 0x6e6470);
    else if (["reception", "wayfinder", "bench"].includes(s.id)) slab(s.bounds, 0, s.height, s.id === "bench" ? 0x83553b : 0x40596a, { cell: 1 });
    else slab(s.bounds, 0, LOBBY_H, s.id.startsWith("cab") ? 0xb7a68f : 0x9a8d86, { cell: 1.5 });
  }
  slab([lobby[0], layout.cab.bounds[1], lobby[2], front[3]], LOBBY_H - 0.1, LOBBY_H, 0xc9bba4);
  for (let z = lobby[1] + 1.5; z < lobby[3]; z += 1.5) floor([lobby[0], z - 0.015, lobby[2], z + 0.015], 0.013, 0x7d6852);
  for (const [a, b] of [[lobby[0], front[0]], [front[2], lobby[2]]]) { slab([a, lobby[3] - 0.04, b, lobby[3]], 0, 0.22, 0x3c302b); slab([a, lobby[3] - 0.03, b, lobby[3]], 1.05, 1.11, 0xd6a868); }
  for (const x of [lobby[0], lobby[2] - 0.04]) { slab([x, lobby[1], x + 0.04, lobby[3]], 0, 0.22, 0x3c302b); slab([x, lobby[1], x + 0.04, lobby[3]], 1.05, 1.11, 0xd6a868); }
  slab(lift, DOOR_H, LOBBY_H, 0x8d7c6a, { cell: 1 }); slab(front, DOOR_H, LOBBY_H, 0x8d7c6a, { cell: 1 });
  for (const z of [173, 176, 179].map((n) => n - 171 + lobby[1])) slab([midX - 4, z - 0.08, midX + 4, z + 0.08], LOBBY_H - 0.15, LOBBY_H - 0.1, 0xffe9c2, { lot: "glow", lit: true });
  slab([midX - 0.6, layout.cab.z - 0.6, midX + 0.6, layout.cab.z + 0.6], LOBBY_H - 0.14, LOBBY_H - 0.1, 0xffe9c2, { lot: "glow", lit: true });
  for (const [x, z, nx, nz] of lamps) {
    slab([x - 0.05 + Math.min(0, nx), z - 0.05 + Math.min(0, nz), x + 0.05 + Math.max(0, nx), z + 0.05 + Math.max(0, nz)], 4.3, 4.4, 0x2b2b34);
    slab([x + nx - 0.22, z + nz - 0.22, x + nx + 0.22, z + nz + 0.22], 4.08, 4.3, 0xffcf8c, { lot: "glow", lit: true });
  }

  // Buildings: the plan's own parcels, then a skyline nobody can reach.
  const towers = [], hill = plan.parcels.find((p) => p.kind === "hill");
  const building = ([ax, az, bx, bz], base, top) => {
    const g = new T.BoxGeometry(bx - ax, top - base, bz - az).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = new Float32Array(p.count * 3);
    g.translate((ax + bx) / 2, (base + top) / 2, (az + bz) / 2);
    for (let i = 0; i < p.count; i += 1) {
      const flat = Math.abs(n.getY(i)) > 0.5;
      uv.setXY(i, flat ? 0.01 : (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 26, flat ? 0.01 : p.getY(i) / 26);
      c.fill(flat ? 0.3 : 0.62 + 0.2 * Math.abs(n.getZ(i)), i * 3, i * 3 + 3);
    }
    g.setAttribute("color", new T.BufferAttribute(c, 3)); towers.push(g);
  };
  building(tower, LOBBY_H, 78);
  for (const p of plan.parcels) if (!["tower", "hill", "stream"].includes(p.kind)) building(cm(p.bounds), 0, 11 + Math.round(vary(p.slug, "floors") * 4) * 3.25);
  for (let i = 0; i < 44; i += 1) {
    const a = i / 44 * Math.PI * 2, r = 118 + vary(`sky-${i}`, "far") * 70, x = midX + Math.cos(a) * r, z = (z0 + z1) / 2 + Math.sin(a) * r, w = 9 + vary(`sky-${i}`, "wide") * 9;
    if (Math.sin(a) < 0.72) building([x - w, z - w, x + w, z + w], 0, 18 + vary(`sky-${i}`, "tall") * 46);
  }
  if (hill) {
    const [ax, az, bx, bz] = cm(hill.bounds);
    for (const [dx, h, r] of [[-34, 26, 46], [0, 40, 54], [36, 30, 48]]) lots.solid.push(bake(new T.ConeGeometry(r, h, 9, 1).translate((ax + bx) / 2 + dx, h / 2 - 1, bz + 34), 0x33404a));
    // A retaining wall in stone courses, with the closed park's pines above it.
    for (let k = 0; k < 5; k += 1) slab([ax, az - (k === 4 ? 0.12 : 0.03), bx, az + 1], k * 0.86, k * 0.86 + 0.82, k === 4 ? 0x8a8488 : 0x6f6a72);
    for (let k = 0; k < 15; k += 1) {
      const x = ax + 2 + k * (bx - ax - 4) / 14, h = 3.4 + vary(`pine-${k}`, "tall") * 3.4, z = az + 2.5 + vary(`pine-${k}`, "back") * 4;
      for (let t = 0; t < 3; t += 1) lots.solid.push(bake(new T.ConeGeometry(1.7 - t * 0.42, h * 0.5, 7, 1).translate(x, 4 + h * (0.25 + t * 0.26), z), 0x4c7a62));
    }
  }

  // Closed shops say so. A shutter and a notice, never a door that lies.
  const rows = [{ ko: "중앙 타워", en: "CENTRAL TOWER", ink: "#fff1d4", paper: "#3a2733" }, { ko: "영업 종료", en: "CLOSED", ink: "#f7ead2", paper: "#7c2f2a" }, { ko: "안내", en: "ASK THE WAY", ink: "#fff1d4", paper: "#24485a" }, { ko: "승강기", en: "LIFT", ink: "#fff1d4", paper: "#4a3b30" }, { ko: "언덕 공원 · 야간 폐장", en: "HILL PARK · CLOSED AT NIGHT", ink: "#e8f3df", paper: "#2f5144" },
    ...SHOPS.map(([ko, en], i) => ({ ko:block.venues?"영업 종료":ko, en:block.venues?"CLOSED":en, ink: "#fff3da", paper: ["#8a3d2c", "#2f5a5c", "#50642f", "#5b3a66", "#2d4d78", "#7a5527"][i] }))];
  const signs = [];
  const sign = (row, x, y, z, w, turn) => {
    const g = new T.PlaneGeometry(w, w / 8), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / rows.length);
    signs.push(g.rotateY(turn).translate(x, y, z));
  };
  let shop = 0;
  for (const f of layout.frontage) {
    if (f.kind !== "parcel" || f.to - f.from < 6 || f.parcelId === `${hill?.id}`) continue;
    const alongX = f.side === "north" || f.side === "south", at = { north: z0, south: z1, west: x0, east: x1 }[f.side], inward = f.side === "north" || f.side === "west" ? 1 : -1;
    const turn = { north: 0, south: Math.PI, west: Math.PI / 2, east: -Math.PI / 2 }[f.side];
    for (let s = f.from + 5; s < f.to - 3; s += 8, shop += 1) {
      const strip = (from, to, low, high, deep, colour) => { const near = Math.min(at, at + inward * deep), far = Math.max(at, at + inward * deep); slab(alongX ? [from, near, to, far] : [near, from, far, to], low, high, colour, { cell: 1.5 }); };
      for (let k = 0; k < 6; k += 1) strip(s - 2.4, s + 2.4, 0.1 + k * 0.36, 0.42 + k * 0.36, 0.05, k % 2 ? 0x8b8d95 : 0x7c7e88);
      strip(s - 2.7, s + 2.7, 2.62, 2.74, 0.9, 0x70402f);
      const put = (row, y, w, off) => sign(row, alongX ? s : at + inward * off, y, alongX ? at + inward * off : s, w, turn);
      put(5 + shop % SHOPS.length, 3.2, 4.6, 0.12); if (shop % 2) put(5 + (shop + 3) % SHOPS.length, 6.1, 3.4, 0.12); put(1, 1.45, 1.5, 0.07);
    }
  }
  sign(0, midX, 3.9, tower[3] + 0.06, 8, 0); sign(3, midX, 2.8, lift[3] + 0.02, 1.9, 0);
  if (hill) for (const d of [-13, 0, 13]) sign(4, midX + d, 2.5, z1 - 0.06, 5.2, Math.PI);
  const guide = layout.solids.find((s) => s.id === "wayfinder").bounds;
  sign(2, guide[0] - 0.02, 1.2, (guide[1] + guide[3]) / 2, 0.8, -Math.PI / 2);

  const paint = new T.MeshBasicMaterial({ vertexColors: true }), windows = windowsTexture(), atlas = signAtlas(rows);
  const add = (geometries, material) => { const m = new T.Mesh(mergeGeometries(geometries), material); for (const g of geometries) g.dispose(); m.matrixAutoUpdate = false; scene.add(m); return m; };
  add(lots.solid, paint); add(lots.glow, paint);
  add(towers, new T.MeshBasicMaterial({ vertexColors: true, map: windows })); add(signs, new T.MeshBasicMaterial({ map: atlas }));

  // Two leaves each, slid by the engine's own door values.
  const leafGeometry = new T.BoxGeometry(1, 1, 1), steel = new T.MeshBasicMaterial({ color: 0x9d8c78 }), glass = new T.MeshBasicMaterial({ color: 0x9fc9d6, transparent: true, opacity: 0.38, depthWrite: false });
  const leaves = [[lift, steel, () => state.lift.door, lift[3] - 0.12], [front, glass, () => state.street, (front[1] + front[3]) / 2]].flatMap(([b, material, open, z]) => [-1, 1].map((side) => {
    const width = (b[2] - b[0]) / 2, leaf = new T.Mesh(leafGeometry, material);
    leaf.scale.set(width, DOOR_H, 0.07); leaf.position.set(0, DOOR_H / 2, z); scene.add(leaf);
    return () => { leaf.position.x = midX + side * width * (0.5 + open() * 0.97); };
  }));

  scene.add(camera);
  const refresh = block.venues && mountServices(scene,block.venues,block.service,camera,block.layout);
  const lost = (event) => { event.preventDefault(); onContextLost?.(); }, restored = () => onContextRestored?.();
  canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", restored);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
  }
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  return {
    draw() {
      const p = room.player;
      for (const move of leaves) move();
      refresh?.();
      camera.position.set(p.x, block.service?.seated ? 1.12 : p.eye + (p.bob || 0), p.z); camera.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
      renderer.render(scene, camera);
      canvas.dataset.calls = String(renderer.info.render.calls); canvas.dataset.triangles = String(renderer.info.render.triangles);
    },
    dispose() {
      observer.disconnect(); canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", restored);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); windows.dispose(); atlas.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
