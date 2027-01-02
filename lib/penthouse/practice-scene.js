import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { coupeGeometry, yardSet } from "./practice-set.js";
import { cityWindows, mapSurface, skyDome } from "./street-look.js";

/* An original harbor yard and the fictional Kestrel R1, built without asset
   loads. R-477: the yard's light is baked; only the car is lit live. The wet
   ground shows the yard and the car once more, upside down. */

/** A soft pool, bright in the middle, for headlamps and the car's shadow. */
function pool() {
  const size = 64, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = Math.max(0, 1 - Math.hypot(x / 31.5 - 1, y / 31.5 - 1)) ** 1.6 * 255; pixels.set([k, k, k, k], 4 * (y * size + x)); }
  const t = new T.DataTexture(pixels, size, size); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

export function mountPracticeScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(58, 1, .1, 520), HAZE = 0x443850;
  scene.background = new T.Color(HAZE); scene.fog = new T.Fog(HAZE, 50, 330);
  scene.add(new T.HemisphereLight(0xa9b8e8, 0x5b4640, 1.9));
  const sodium = new T.DirectionalLight(0xffc68e, 2.5); sodium.position.set(9, 13, 7); scene.add(sodium);

  const below = new T.Group(); below.scale.y = -1; below.renderOrder = -3;
  for (const [surface, pieces] of Object.entries(yardSet().lots)) {
    const wet = surface === "asphalt"; if (surface === "glow") for (const g of pieces) g.deleteAttribute("uv");
    const map = surface === "glow" ? null : surface === "facade" ? cityWindows("harbor-bank") : mapSurface(surface);
    const mesh = new T.Mesh(mergeGeometries(pieces), new T.MeshBasicMaterial({ vertexColors: true, map, transparent: wet, depthWrite: !wet })); for (const g of pieces) g.dispose();
    scene.add(mesh); if (!wet) below.add(new T.Mesh(mesh.geometry, mesh.material));
  }
  const sky = skyDome(HAZE); scene.add(sky);

  const shape = coupeGeometry(), paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .12 });
  // Lamps keep their own colour whatever light falls on them.
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float glow; varying float vGlow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlow;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;");
  };
  const coupe = new T.Group(), ghost = new T.Group(), spun = [];
  for (const g of [coupe, ghost]) {
    g.add(new T.Mesh(shape.body, paint));
    for (const [x, y, z] of shape.wheels) { const hub = new T.Group(), tyre = new T.Mesh(shape.wheel, paint); hub.position.set(x, y, z); hub.add(tyre); g.add(hub); spun.push({ hub, tyre, front: z < 0 }); }
  }
  scene.add(coupe); below.add(ghost); scene.add(below);
  const soft = pool(), patch = (w, d, z, material) => { const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), material); m.position.set(0, .02, z); m.renderOrder = 2; coupe.add(m); return m; };
  patch(2.9, 5.6, 0, new T.MeshBasicMaterial({ map: soft, color: 0x000000, transparent: true, opacity: 1, depthWrite: false, fog: false }));
  for (const x of [-.55, .55]) patch(3.4, 11, -7, new T.MeshBasicMaterial({ map: soft, color: 0x6f6552, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })).position.x = x * 1.5;
  patch(2.6, 2.4, 3, new T.MeshBasicMaterial({ map: soft, color: 0x5a1512, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));

  let ww = 0, hh = 0, last = null, roll = 0, steer = 0;
  function draw(p) {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    if (ww !== w || hh !== h) { ww = w; hh = h; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setPixelRatio(devicePixelRatio || 1); renderer.setSize(w, h, false); }
    const dx = Math.sin(p.heading), dz = -Math.cos(p.heading);
    if (last) {
      // Wheels turn by the ground the car covered, and lean into its turn.
      const gone = (p.x - last.x) * dx + (p.z - last.z) * dz, turned = Math.atan2(Math.sin(p.heading - last.heading), Math.cos(p.heading - last.heading));
      if (Math.abs(gone) < 4) { roll -= gone / .33; if (Math.abs(gone) > 1e-4) steer += (Math.max(-.5, Math.min(.5, turned / gone * 2.66)) - steer) * .2; } else steer = 0;
    }
    last = { x: p.x, z: p.z, heading: p.heading };
    for (const { hub, tyre, front } of spun) { tyre.rotation.x = roll % (Math.PI * 2); if (front) hub.rotation.y = -steer; }
    for (const g of [coupe, ghost]) { g.position.set(p.x, 0, p.z); g.rotation.y = -p.heading; }
    camera.position.set(p.x - dx * 6.8, 2.75, p.z - dz * 6.8); camera.lookAt(p.x + dx * 5, 1.25, p.z + dz * 5);
    sky.position.copy(camera.position); renderer.render(scene, camera);
    canvas.dataset.calls = String(renderer.info.render.calls); canvas.dataset.triangles = String(renderer.info.render.triangles);
  }
  return { draw, dispose() {
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    renderer.dispose();
    if (!canvas.isConnected) renderer.forceContextLoss();
  } };
}
