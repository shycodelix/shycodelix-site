import { mountServices } from "./service-scene.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { slotValue } from "../../packages/avante-engine/src/room-session.js";
import { BLADES, BOARDS, DOOR_H, SHEET, streetSet } from "./street-set.js";
import { streetSurface } from "./street-surfaces.js";

/* R-465, R-477: draws the lift, the lobby and the first Seoul block that
   street-set.js lays out. Light is already in the vertex colours, so there are
   no live lamps. The wet road is the old trick: the street is drawn once more
   upside down, and the road lets it show through where water lies. */

const HAZE = 0x4a3a55;
const vary = (slot, field) => slotValue("seoul-first-street", slot, field);

/** Eight floors of windows: blinds, half-lit rooms, a few cold screens. */
function windowsTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#57525e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y += 1) {
    g.fillStyle = "#6a636c"; g.fillRect(0, y * 64, 512, 7); g.fillStyle = "#3d3a46"; g.fillRect(0, y * 64 + 7, 512, 3);
    for (let x = 0; x < 8; x += 1) {
      const key = `window-${x}-${y}`, lit = vary(key, "lit"), left = x * 64 + 9, top = y * 64 + 15, room = lit > .66 ? ["#ffdf9f", "#b9793f"] : lit > .54 ? ["#a9cbd8", "#4b6b80"] : ["#2a3148", "#171b2b"];
      const fill = g.createLinearGradient(0, top, 0, top + 40); fill.addColorStop(0, room[0]); fill.addColorStop(1, room[1]); g.fillStyle = fill; g.fillRect(left, top, 46, 40);
      if (lit > .54) { g.fillStyle = "#4b372c99"; const drop = 6 + 26 * vary(key, "blind"); if (vary(key, "side") > .5) g.fillRect(left, top, 46, drop); else g.fillRect(left + 30, top, 16, 40); g.fillRect(left + 6, top + 28, 14, 12); }
      g.fillStyle = "#37343f"; g.fillRect(left + 22, top, 3, 40); g.fillRect(left, top + 12, 46, 2); g.fillStyle = "#7d757b"; g.fillRect(left - 2, top + 40, 50, 3);
    }
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** One sheet for every sign: Korean first, the English small beneath it. */
function signSheet() {
  const c = document.createElement("canvas"); c.width = SHEET.width; c.height = SHEET.row * BOARDS.length + SHEET.blade;
  const g = c.getContext("2d"), hangul = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  g.textAlign = "center"; g.textBaseline = "middle";
  const panel = (x, y, w, h, { ink, paper }) => { g.fillStyle = paper; g.fillRect(x, y, w, h); const shine = g.createLinearGradient(0, y, 0, y + h); shine.addColorStop(0, "#ffffff30"); shine.addColorStop(.5, "#ffffff08"); shine.addColorStop(1, "#00000038"); g.fillStyle = shine; g.fillRect(x, y, w, h); g.strokeStyle = ink + "88"; g.lineWidth = 3; g.strokeRect(x + 7, y + 7, w - 14, h - 14); g.fillStyle = ink; };
  BOARDS.forEach((b, i) => { const y = i * SHEET.row; panel(0, y, SHEET.width, SHEET.row, b); g.font = `700 62px ${hangul}`; g.fillText(b.ko, 512, y + 50, 960); g.font = "600 26px system-ui,sans-serif"; g.fillText(b.en, 512, y + 99, 960); });
  BLADES.forEach((b, i) => { const x = i * 128, y = BOARDS.length * SHEET.row, letters = [...b.ko], step = SHEET.blade / (letters.length + .4); panel(x, y, 128, SHEET.blade, { ...b, ink: b.ink.length === 4 ? "#ffffff" : b.ink }); g.font = `700 92px ${hangul}`; letters.forEach((letter, k) => g.fillText(letter, x + 64, y + step * (k + .7), 108)); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function surfaceMap(kind) {
  const { pixels, size } = streetSurface(kind), t = new T.DataTexture(pixels, size, size);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** City glow on the horizon, deep blue overhead, a little broken cloud. */
function skyDome() {
  const g = new T.SphereGeometry(390, 32, 20), p = g.attributes.position, c = new Float32Array(p.count * 3), low = new T.Color(HAZE), mid = new T.Color(0x2c2b4c), high = new T.Color(0x11152d), ink = new T.Color();
  for (let i = 0; i < p.count; i += 1) {
    const up = Math.abs(p.getY(i)) / 390, a = Math.atan2(p.getZ(i), p.getX(i)), cloud = .5 + .5 * Math.sin(3 * a + 9 * up) * Math.sin(5 * a - 14 * up);
    ink.copy(low).lerp(mid, Math.min(1, up / .28)).lerp(high, Math.max(0, Math.min(1, (up - .22) / .6))).lerp(low, .22 * cloud * Math.max(0, 1 - up * 2)); ink.toArray(c, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
}

export function streetScene(canvas, block, { onContextLost, onContextRestored } = {}) {
  const { layout, room, state } = block;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(64, 1, 0.05, 420);
  scene.background = new T.Color(HAZE); scene.fog = new T.Fog(HAZE, 40, 300);
  const front = layout.doors.street, lift = layout.doors.lift;
  const midX = (front[0] + front[2]) / 2;

  const set = streetSet(block), maps = [], mirrored = [];
  const own = (map) => { maps.push(map); return map; };
  const add = (geometries, material, { mirror = true } = {}) => {
    const m = new T.Mesh(mergeGeometries(geometries), material); for (const g of geometries) g.dispose();
    m.matrixAutoUpdate = false; scene.add(m); if (mirror) mirrored.push(m); return m;
  };
  for (const [surface, pieces] of Object.entries(set.lots)) {
    if (!pieces.length) continue;
    if (surface === "glow") { for (const g of pieces) g.deleteAttribute("uv"); add(pieces, new T.MeshBasicMaterial({ vertexColors: true })); continue; }
    const wet = surface === "asphalt", flat = wet || surface === "paver";
    const material = new T.MeshBasicMaterial({ vertexColors: true, map: own(surface === "facade" ? windowsTexture() : surfaceMap(surface)), transparent: wet, depthWrite: !wet });
    add(pieces, material, { mirror: !flat && surface !== "stone" });
  }
  add(set.signs.map((s) => s.geometry), new T.MeshBasicMaterial({ map: own(signSheet()) }));
  const sky = skyDome(); scene.add(sky);

  // Two leaves each, slid by the engine's own door values.
  const leafGeometry = new T.BoxGeometry(1, 1, 1), steel = new T.MeshBasicMaterial({ color: 0x9d8c78 }), glass = new T.MeshBasicMaterial({ color: 0x9fc9d6, transparent: true, opacity: 0.17, depthWrite: false });
  const leaves = [[lift, steel, () => state.lift.door, lift[3] - 0.12], [front, glass, () => state.street, (front[1] + front[3]) / 2]].flatMap(([b, material, open, z]) => [-1, 1].map((side) => {
    const width = (b[2] - b[0]) / 2, leaf = new T.Mesh(leafGeometry, material);
    leaf.scale.set(width, DOOR_H, 0.07); leaf.position.set(0, DOOR_H / 2, z); scene.add(leaf);
    return () => { leaf.position.x = midX + side * width * (0.5 + open() * 0.97); };
  }));

  scene.add(camera);
  const before = new Set(scene.children), refresh = block.venues && mountServices(scene,block.venues,block.service,camera,block.layout);
  // The puddles' upside-down street. It shares every geometry and material.
  const below = new T.Group(); below.scale.y = -1; below.name = "wet reflection"; below.renderOrder = -3;
  for (const m of [...mirrored, ...scene.children.filter((o) => o.isMesh && !before.has(o))]) { const copy = new T.Mesh(m.geometry, m.material); copy.matrixAutoUpdate = false; below.add(copy); }
  scene.add(below);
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
      const indoors = p.z < front[1]; below.visible = !indoors || state.street > 0;
      camera.position.set(p.x, block.service?.seated ? 1.12 : p.eye + (p.bob || 0), p.z); camera.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
      sky.position.copy(camera.position); renderer.render(scene, camera);
      canvas.dataset.calls = String(renderer.info.render.calls); canvas.dataset.triangles = String(renderer.info.render.triangles);
      canvas.dataset.textures = String(renderer.info.memory.textures); canvas.dataset.pose = [p.x, p.eye, p.z, p.yaw].map((n) => n.toFixed(3)).join(" ");
    },
    dispose() {
      observer.disconnect(); canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", restored);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); for (const map of maps) map.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
