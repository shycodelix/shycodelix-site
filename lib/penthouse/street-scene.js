import { mountServices } from "./service-scene.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BLADES, BOARDS, DOOR_H, SHEET, streetSet } from "./street-set.js";
import { cityWindows, mapSurface, skyDome } from "./street-look.js";

/* R-465, R-477: draws the lift, the lobby and the first Seoul block that
   street-set.js lays out. Light is already in the vertex colours, so there are
   no live lamps. The wet road is the old trick: the street is drawn once more
   upside down, and the road lets it show through where water lies. */

const HAZE = 0x4a3a55;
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
    const material = new T.MeshBasicMaterial({ vertexColors: true, map: own(surface === "facade" ? cityWindows() : mapSurface(surface)), transparent: wet, depthWrite: !wet });
    add(pieces, material, { mirror: !flat && surface !== "stone" });
  }
  add(set.signs.map((s) => s.geometry), new T.MeshBasicMaterial({ map: own(signSheet()) }));
  const sky = skyDome(HAZE); scene.add(sky);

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
