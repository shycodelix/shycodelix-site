/* ---------------------------------------------------------------------------
   Avante Open World — the modern renderer.

   The district's simulation (movement, collisions, the car, missions) lives in
   `RoomWalk.js` and is renderer-agnostic. This module is the *picture*: a
   Three.js/WebGL2 scene built from the same `MAP` grid and the same `PROPS`
   list, with a real perspective camera, physically-based materials, shadows, a
   sky that follows the district clock, and rain.

   Why a second renderer rather than "better colours on the raycaster": a
   320×200 raycast image is the PSX look by construction — one-pixel columns,
   flat fills, billboard sprites. You cannot grade it into a modern open world.
   So Modern renders here and Low-poly keeps the raycaster exactly as it was.

   Everything is guarded: if `three` cannot load or a WebGL2 context cannot be
   created, `createRenderer` resolves to `null` and the caller keeps drawing the
   2D canvas. A missing GPU is a quality downgrade, not a blank screen.
   --------------------------------------------------------------------------- */

import { createDistrictKit } from "./district3d";
import { generateAround, worldSeed } from "../../packages/avante-engine/src/procgen.js";
import { parseStreamRadius, ringFor, shouldStream } from "./stream";
import { GATES } from "../../packages/avante-engine/src/gates.js";

const CELL = 1;
const WALL_HEIGHT = 2.6;
const TOWER_HEIGHT = 6.4;

/* The same four light states the 2D pipeline uses, in 3D terms. */
const SKY = {
  DAWN: { top: "#1a2b46", mid: "#5a6a86", low: "#d8a274", fog: "#7c8298", sun: "#ffd2a0", density: 0.028, sunY: 0.18, sunI: 1.5, amb: 0.5 },
  DAY: { top: "#1f4f82", mid: "#6ea3cd", low: "#dbeaf5", fog: "#a9c6da", sun: "#fff6e0", density: 0.018, sunY: 0.75, sunI: 2.1, amb: 0.8 },
  DUSK: { top: "#2a1730", mid: "#9b4652", low: "#ffab63", fog: "#8c5a54", density: 0.026, sunY: 0.14, sun: "#ff8f45", sunI: 1.7, amb: 0.45 },
  NIGHT: { top: "#04060e", mid: "#0a1224", low: "#1b2b4a", fog: "#0b1322", density: 0.034, sunY: 0.35, sun: "#9fc0ff", sunI: 0.35, amb: 0.22 },
};

function skyMaterial(THREE, uniforms) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uLow;
      uniform vec3 uSun;
      uniform vec3 uSunDir;
      varying vec3 vWorld;
      void main() {
        vec3 dir = normalize(vWorld);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 colour = mix(uLow, uMid, smoothstep(0.42, 0.6, h));
        colour = mix(colour, uTop, smoothstep(0.58, 0.92, h));
        float glow = pow(max(dot(dir, normalize(uSunDir)), 0.0), 24.0);
        colour += uSun * glow * 0.9;
        gl_FragColor = vec4(colour, 1.0);
      }
    `,
  });
}

function labelTexture(THREE, { text = "AVANTE", bg = "#0a1220", ink = "#7cf0c0", w = 256, h = 128 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ink;
  ctx.font = `700 ${Math.round(h * 0.32)}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.35;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function panelTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#7a6851";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let y = 0; y < 64; y += 16) ctx.fillRect(0, y, 64, 1);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let x = 0; x < 64; x += 32) ctx.fillRect(x, 0, 1, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function facadeTexture(THREE, { base = "#0d1522", lit = "#f2c777", cool = "#7fd8ff", cols = 8, rows = 10, seed = 1 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  const cw = 128 / cols;
  const ch = 128 / rows;
  for (let x = 0; x < cols; x += 1) {
    for (let y = 0; y < rows; y += 1) {
      // Deterministic pseudo-random, so the tower looks the same every reload.
      const on = ((x * 13 + y * 7 + seed * 5) % 11) < 4;
      ctx.fillStyle = on ? (((x + y + seed) % 5) ? lit : cool) : "#151d2a";
      ctx.globalAlpha = on ? 0.85 : 1;
      ctx.fillRect(x * cw + 1.5, y * ch + 1.5, cw - 3, ch - 3);
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A small emissive terminal screen, so props glow instead of being flat. */
function screenTexture(THREE, { title = "SHYCODELIX", accent = "#7cf0c0" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#04070d";
  ctx.fillRect(0, 0, 128, 96);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.18;
  for (let y = 0; y < 96; y += 6) ctx.fillRect(0, y, 128, 1);
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent;
  ctx.font = "700 16px monospace";
  ctx.fillText(title, 8, 24);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = "9px monospace";
  for (let line = 0; line < 5; line += 1) {
    ctx.fillRect(8, 38 + line * 10, 30 + ((line * 37) % 70), 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Build the renderer. Resolves to `null` when WebGL or the three module is not
 * available — the caller then keeps the 2D canvas, which is exactly what the
 * low-poly mode draws anyway.
 */
export async function createRenderer(canvas, { props = [], map = [], seed = "bayshore" } = {}) {
  let THREE;
  try {
    THREE = await import("three");
  } catch {
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  } catch {
    return null;
  }

  const size = () => ({
    width: Math.max(1, canvas.clientWidth || 1280),
    height: Math.max(1, canvas.clientHeight || 720),
  });
  const initial = size();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(initial.width, initial.height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, initial.width / initial.height, 0.04, 140);

  /* ---------- sky, sun, fog ---------- */
  const skyUniforms = {
    uTop: { value: new THREE.Color(SKY.NIGHT.top) },
    uMid: { value: new THREE.Color(SKY.NIGHT.mid) },
    uLow: { value: new THREE.Color(SKY.NIGHT.low) },
    uSun: { value: new THREE.Color(SKY.NIGHT.sun) },
    uSunDir: { value: new THREE.Vector3(0.3, 0.4, 1) },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), skyMaterial(THREE, skyUniforms));
  sky.frustumCulled = false;
  scene.add(sky);

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 16, 12),
    new THREE.MeshBasicMaterial({ color: SKY.NIGHT.sun, transparent: true, opacity: 0.9, fog: false }),
  );
  scene.add(sun);

  scene.fog = new THREE.FogExp2(new THREE.Color(SKY.NIGHT.fog), SKY.NIGHT.density);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(new THREE.Color("#243247"), new THREE.Color("#0a0b10"), 0.6);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(6, 9, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -13;
  key.shadow.camera.right = 13;
  key.shadow.camera.top = 13;
  key.shadow.camera.bottom = -13;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 40;
  key.shadow.bias = -0.0008;
  // The district is centred on the map, not the origin: a light aimed at (0,0,0)
  // would throw its shadow camera at the corner of the room.
  key.target.position.set(8, 0, 6);
  scene.add(key, key.target);

  const warmFill = new THREE.PointLight(0xffc78a, 7, 9, 1.4);
  warmFill.position.set(8, 2.3, 3.4);
  scene.add(warmFill);

  const neonA = new THREE.PointLight(0xff7a1a, 0, 12, 1.5);
  neonA.position.set(3.5, 2, 9.2);
  const neonB = new THREE.PointLight(0x38e1ff, 0, 12, 1.5);
  neonB.position.set(12.2, 2, 9.2);
  scene.add(neonA, neonB);

  /* ---------- materials ---------- */
  const interiorWall = new THREE.MeshStandardMaterial({ map: panelTexture(THREE), color: 0xd8c6a8, roughness: 0.82, metalness: 0.04 });
  const streetWall = new THREE.MeshStandardMaterial({ color: 0x232b38, roughness: 0.72, metalness: 0.18 });
  const glassWall = new THREE.MeshPhysicalMaterial({
    color: 0x0b1626, roughness: 0.12, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1,
    emissive: new THREE.Color(0x0a1c33), emissiveIntensity: 0.9,
  });
  const towerMat = new THREE.MeshStandardMaterial({
    map: facadeTexture(THREE, { seed: 3 }),
    emissiveMap: facadeTexture(THREE, { seed: 3 }),
    emissive: 0xffffff,
    emissiveIntensity: 0.75,
    roughness: 0.55,
    metalness: 0.3,
  });
  const streetFloor = new THREE.MeshPhysicalMaterial({
    color: 0x0a0e15, roughness: 0.34, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.12,
  });
  const interiorFloor = new THREE.MeshStandardMaterial({ color: 0x3a2f26, roughness: 0.55, metalness: 0.08 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x1b1a22, roughness: 0.9, metalness: 0.02 });
  const neonMat = (color) => new THREE.MeshBasicMaterial({ color });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.4, metalness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.7, metalness: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 0.7, metalness: 0.05 });
  const bone = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.6, metalness: 0.05 });

  /* ---------- geometry: floors ---------- */
  const width = (map[0] || "").length || 16;
  const depth = map.length || 12;
  const indoor = new THREE.Mesh(new THREE.PlaneGeometry(width, 7), interiorFloor);
  indoor.rotation.x = -Math.PI / 2;
  indoor.position.set(width / 2, 0, 3.5);
  indoor.receiveShadow = true;
  scene.add(indoor);

  const street = new THREE.Mesh(new THREE.PlaneGeometry(width, Math.max(1, depth - 7)), streetFloor);
  street.rotation.x = -Math.PI / 2;
  street.position.set(width / 2, 0.002, 7 + Math.max(1, depth - 7) / 2);
  street.receiveShadow = true;
  scene.add(street);

  // Lane markings: emissive strips, which is what sells "road" from above.
  for (let x = 0.6; x < width; x += 2.4) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.08), neonMat(0xd7e8ff));
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.01, 9.5);
    scene.add(dash);
  }

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, 7), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(width / 2, WALL_HEIGHT, 3.5);
  scene.add(ceiling);

  // An actual light rig indoors: a fixture that reads, and the fill that stops
  // the penthouse from being a dark box. The raycaster had neither, which is
  // most of why the first modern pass still looked like a night-time PS1 room.
  const ceilingGlow = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.05, 0.14), neonMat(0xffe6bd));
  ceilingGlow.position.set(width / 2, WALL_HEIGHT - 0.06, 3.4);
  scene.add(ceilingGlow);
  const ceilingFill = new THREE.PointLight(0xfff0d8, 7, 11, 1.5);
  ceilingFill.position.set(width / 2, WALL_HEIGHT - 0.18, 3.4);
  scene.add(ceilingFill);

  /* ---------- geometry: walls from the same map ---------- */
  const wallGeo = new THREE.BoxGeometry(CELL, 1, CELL);
  for (let z = 0; z < depth; z += 1) {
    const row = map[z] || "";
    for (let x = 0; x < row.length; x += 1) {
      const cell = row[x];
      if (!cell || cell === "0") continue;
      const isTower = cell === "3";
      const isWindow = cell === "2";
      const height = isTower ? TOWER_HEIGHT : WALL_HEIGHT;
      const material = isTower ? towerMat : isWindow ? glassWall : (z < 7 ? interiorWall : streetWall);
      const mesh = new THREE.Mesh(wallGeo, material);
      mesh.scale.y = height;
      mesh.position.set(x + 0.5, height / 2, z + 0.5);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      if (isTower) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 0.92, 0.05, 0.02),
          neonMat(Math.random() > 0.5 ? 0xff4a6b : 0x38e1ff),
        );
        strip.position.set(x + 0.5, 1.1, z + 0.5 - 0.51);
        scene.add(strip);
      }
    }
  }

  /* ---------- props ---------- */
  const propMeshes = new Map();
  const screenFor = (title, accent) => new THREE.MeshBasicMaterial({ map: screenTexture(THREE, { title, accent }) });

  function buildProp(id) {
    const group = new THREE.Group();
    const add = (geometry, material, position, scale) => {
      const mesh = new THREE.Mesh(geometry, material);
      if (position) mesh.position.set(...position);
      if (scale) mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const box = new THREE.BoxGeometry(1, 1, 1);

    switch (id) {
      case "monitor":
        add(box, wood, [0, 0.62, 0], [0.95, 0.06, 0.55]);
        add(box, metal, [0, 0.42, 0], [0.08, 0.4, 0.08]);
        add(box, dark, [0, 0.9, 0.02], [0.72, 0.44, 0.06]);
        add(new THREE.PlaneGeometry(0.64, 0.36), screenFor("SHYCODELIX", "#7cf0c0"), [0, 0.9, 0.055]);
        break;
      case "tower":
        add(box, dark, [0, 0.35, 0], [0.34, 0.7, 0.34]);
        add(box, neonMat(0x7cf0c0), [0, 0.5, 0.175], [0.22, 0.02, 0.01]);
        add(box, metal, [0, 0.05, 0], [0.4, 0.06, 0.4]);
        break;
      case "deck":
        add(box, dark, [0, 0.55, 0], [0.6, 0.05, 0.4]);
        for (let index = 0; index < 9; index += 1) {
          add(box, neonMat(index % 3 ? 0xffd76a : 0xff4d6d), [-0.22 + (index % 3) * 0.22, 0.585, -0.12 + Math.floor(index / 3) * 0.12], [0.07, 0.012, 0.07]);
        }
        break;
      case "mic":
        add(box, dark, [0, 0.02, 0], [0.2, 0.04, 0.2]);
        add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), metal, [0, 0.28, 0]);
        add(new THREE.SphereGeometry(0.06, 12, 8), metal, [0, 0.55, 0]);
        break;
      case "mug":
        add(new THREE.CylinderGeometry(0.09, 0.08, 0.14, 14), bone, [0, 0.08, 0]);
        add(new THREE.TorusGeometry(0.06, 0.018, 8, 12), bone, [0.1, 0.09, 0], null);
        add(box, neonMat(0x151019), [-0.03, 0.1, 0.085], [0.03, 0.02, 0.005]);
        add(box, neonMat(0x151019), [0.03, 0.1, 0.085], [0.03, 0.02, 0.005]);
        break;
      case "keyboard":
        add(box, dark, [0, 0.03, 0], [0.55, 0.03, 0.22]);
        add(box, neonMat(0x7cf0c0), [0, 0.046, 0], [0.5, 0.004, 0.17]);
        break;
      case "tv":
        add(box, dark, [0, 0.55, 0], [0.95, 0.58, 0.1]);
        add(new THREE.PlaneGeometry(0.86, 0.48), screenFor("SKULLMUG_TV", "#ff4d6d"), [0, 0.55, 0.055]);
        break;
      case "arcade":
        add(box, new THREE.MeshStandardMaterial({ color: 0x1b2233, roughness: 0.6, metalness: 0.3 }), [0, 0.6, 0], [0.55, 1.2, 0.45]);
        add(new THREE.PlaneGeometry(0.42, 0.34), screenFor("WMMTD", "#38e1ff"), [0, 0.86, 0.23]);
        add(box, neonMat(0xff7a1a), [0, 1.16, 0.23], [0.5, 0.03, 0.02]);
        break;
      case "arena":
      case "clash":
        add(box, dark, [0, 0.45, 0], [1.0, 0.9, 0.12]);
        add(new THREE.PlaneGeometry(0.9, 0.8), screenFor(id === "arena" ? "AVANTE ARENA" : "LANE CLASH", id === "arena" ? "#ff7a1a" : "#c48bff"), [0, 0.45, 0.065]);
        break;
      case "coupe":
        const bodyMaterial = new THREE.MeshPhysicalMaterial({ color: 0x2b3448, roughness: 0.25, metalness: 0.7, clearcoat: 1, clearcoatRoughness: 0.08 });
        bodyMaterial.userData.body = true;
        add(box, bodyMaterial, [0, 0.26, 0], [1.9, 0.24, 0.82]);
        const underglow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.0), new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.5 }));
        underglow.rotation.x = -Math.PI / 2;
        underglow.position.y = 0.02;
        group.add(underglow);
        group.userData.underglow = underglow;
        add(box, new THREE.MeshPhysicalMaterial({ color: 0x0d1220, roughness: 0.1, metalness: 0.4, clearcoat: 1 }), [-0.1, 0.42, 0], [0.9, 0.2, 0.7]);
        for (const [wx, wz] of [[-0.62, 0.42], [0.62, 0.42], [-0.62, -0.42], [0.62, -0.42]]) {
          const wheel = add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), dark, [wx, 0.16, wz]);
          wheel.rotation.x = Math.PI / 2;
        }
        add(box, neonMat(0xfff3c4), [0.96, 0.28, 0.26], [0.03, 0.06, 0.12]);
        add(box, neonMat(0xfff3c4), [0.96, 0.28, -0.26], [0.03, 0.06, 0.12]);
        add(box, neonMat(0xff3344), [-0.96, 0.3, 0.26], [0.03, 0.05, 0.12]);
        add(box, neonMat(0xff3344), [-0.96, 0.3, -0.26], [0.03, 0.05, 0.12]);
        break;
      case "lamp":
        add(new THREE.CylinderGeometry(0.035, 0.045, 2.3, 8), metal, [0, 1.15, 0]);
        add(new THREE.SphereGeometry(0.11, 12, 8), neonMat(0xffd7a0), [0, 2.3, 0]);
        break;
      case "sign":
        add(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), metal, [0, 0.8, 0]);
        add(new THREE.PlaneGeometry(0.9, 0.5), screenFor("WMMTD_XYZ", "#ffd76a"), [0, 1.55, 0.03]);
        break;
      case "kiosk":
        add(box, wood, [0, 0.5, 0], [1.0, 1.0, 0.7]);
        add(box, neonMat(0xffd76a), [0, 1.02, 0], [1.1, 0.04, 0.8]);
        add(new THREE.PlaneGeometry(0.6, 0.3), screenFor("AVANTE ARENA", "#ff7a1a"), [0, 0.72, 0.36]);
        break;
      case "chair":
        add(box, bone, [0, 0.22, 0], [0.42, 0.12, 0.42]);
        add(box, bone, [0, 0.36, -0.16], [0.42, 0.3, 0.1]);
        break;
      case "cases":
        for (let index = 0; index < 3; index += 1) {
          add(box, index % 2 ? dark : metal, [0, 0.03 + index * 0.05, 0], [0.3, 0.045, 0.32]);
        }
        break;
      case "shelf":
        add(box, wood, [0, 0.6, 0], [1.0, 1.2, 0.22]);
        for (let index = 0; index < 3; index += 1) {
          add(box, bone, [0, 0.3 + index * 0.36, 0.13], [0.9, 0.03, 0.06]);
        }
        break;
      case "poster":
        add(new THREE.PlaneGeometry(0.9, 1.2), screenFor("AVANTE", "#7cf0c0"), [0, 1.4, 0.02]);
        break;
      case "plant":
        add(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 0.9 }), [0, 0.12, 0]);
        add(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2f7a3f, roughness: 0.85 }), [0, 0.52, 0]);
        break;
      case "bot":
        add(new THREE.CapsuleGeometry(0.16, 0.3, 6, 12), new THREE.MeshStandardMaterial({ color: 0x215e34, roughness: 0.5, metalness: 0.3 }), [0, 0.34, 0]);
        add(box, neonMat(0x39d353), [0, 0.44, 0.14], [0.1, 0.03, 0.02]);
        break;
      case "door":
        add(box, new THREE.MeshStandardMaterial({ color: 0x1a1d26, roughness: 0.5, metalness: 0.5 }), [0, 1.1, 0], [1.0, 2.2, 0.1]);
        add(box, neonMat(0x38e1ff), [0, 2.15, 0.06], [0.9, 0.03, 0.02]);
        break;
      case "ramp": {
        const wedge = add(box, new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.5, metalness: 0.4 }), [0, 0.26, 0], [1.5, 0.12, 1.4]);
        wedge.rotation.x = -0.3;
        add(box, neonMat(0xffb347), [0, 0.46, -0.62], [1.4, 0.03, 0.05]);
        break;
      }
      default: {
        // Anything the engine's asset registry knows is built by the district
        // kit; only an id neither knows becomes a crate (and the tests forbid
        // that from happening silently).
        const built = kit.asset(id);
        if (built) {
          group.add(built);
          break;
        }
        add(box, dark, [0, 0.3, 0], [0.5, 0.6, 0.5]);
        add(box, neonMat(0x9fb0c8), [0, 0.62, 0.26], [0.3, 0.02, 0.01]);
      }
    }
    return group;
  }

  /* ---------- the district outside the room ---------- */
  // Built before the prop loop: `buildProp` falls back to `kit.asset` for every
  // registry id it does not handcraft, and a `const` reached before its own
  // declaration is a temporal dead zone — the room threw on boot.
  const kit = createDistrictKit(THREE);

  for (const prop of props) {
    if (!prop || !prop.id) continue;
    const mesh = buildProp(prop.id);
    mesh.position.set(prop.x, 0, prop.y);
    scene.add(mesh);
    propMeshes.set(prop.id, mesh);
  }

  let seedValue = worldSeed(seed);
  let chunkCenter = generateAround({ seed: seedValue, radius: 1 })[0];
  let ambientTraffic = kit.traffic(chunkCenter);
  scene.add(ambientTraffic);
  let ambientPeds = kit.pedestrians(chunkCenter);
  scene.add(ambientTraffic, ambientPeds);

  /* ---------- the streamed skyline ---------- */
  // The district is not a diorama: the ring of towers is what `generateNear`
  // says is within reach of wherever the visitor actually is, rebuilt only when
  // they travel far enough for a new chunk to matter. Rebuilding costs one
  // chunk query and a few instanced matrices, which is cheap enough to do on
  // the frame it happens rather than deferring it.
  let streamAt = { x: 0, z: 0 };
  let skyline = null;
  // `?stream=28` shrinks the ring for a frame-budget review; the default is
  // the shipped radius, and the override is clamped before it reaches a query.
  const streamRadius = parseStreamRadius(typeof window === "undefined" ? "" : window.location.search);

  function stream(x, z, force = false) {
    if (!force && !shouldStream(streamAt, x, z)) return;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    streamAt = { x, z };
    const next = kit.skyline(ringFor(seedValue, x, z, streamRadius), { center: { x, z }, seed: seedValue });
    if (skyline) {
      scene.remove(skyline);
      skyline.userData.dispose?.();
    }
    skyline = next;
    scene.add(skyline);
  }

  stream(0, 0, true);

  /* ---------- the boulevard hoops ---------- */
  // The geometry of the time-trial contract, drawn where the sim checks it. A
  // hoop is a torus standing across the lane: the car passes through it, so it
  // has no collider and no wall.
  // The hoop's radius is the gate's radius: what is drawn is what is checked.
  // All three are one instanced pass with a per-instance colour, so a cleared
  // hoop costs a colour write rather than a material swap and a draw.
  const gateGeometry = new THREE.TorusGeometry(GATES[0].r, 0.07, 8, 28);
  const gateMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const gateMesh = new THREE.InstancedMesh(gateGeometry, gateMaterial, GATES.length);
  gateMesh.frustumCulled = false;
  const GATE_OFF = new THREE.Color(0xffb347);
  const GATE_ON = new THREE.Color(0x7cf0c0);
  const gateDummy = new THREE.Object3D();
  let gateDone = new Set();
  let gateKey = "";

  function paintGates(done) {
    GATES.forEach((gate, index) => {
      const on = done.has(gate.id);
      gateDummy.position.set(gate.x, 1.5, gate.z);
      gateDummy.rotation.set(0, Math.PI / 2, 0);
      gateDummy.scale.setScalar(on ? 1.08 : 1);
      gateDummy.updateMatrix();
      gateMesh.setMatrixAt(index, gateDummy.matrix);
      gateMesh.setColorAt(index, on ? GATE_ON : GATE_OFF);
    });
    gateMesh.instanceMatrix.needsUpdate = true;
    if (gateMesh.instanceColor) gateMesh.instanceColor.needsUpdate = true;
  }

  paintGates(gateDone);
  scene.add(gateMesh);

  /** Light the hoops the visitor has already passed. */
  function setGates(cleared = []) {
    const list = Array.isArray(cleared) ? cleared : [];
    // The sim calls this once per cleared gate; a repeated call with the same
    // list must not rewrite three matrices and three colours.
    const key = [...list].sort().join(",");
    if (key === gateKey) return;
    gateKey = key;
    const done = new Set(list);
    // Only a hoop that just turned is worth a puff: a reload restoring three
    // cleared hoops should not kick up dust in an empty street.
    const fresh = GATES.filter((gate) => done.has(gate.id) && !gateDone.has(gate.id));
    gateDone = done;
    paintGates(done);
    if (fresh.length) puffAt(fresh[0].x, fresh[0].z);
  }

  /* ---------- the dust a cleared hoop kicks up ---------- */
  const puffCount = 16;
  const puffPositions = new Float32Array(puffCount * 3);
  const puffGeometry = new THREE.BufferGeometry();
  puffGeometry.setAttribute("position", new THREE.BufferAttribute(puffPositions, 3));
  const puffMaterial = new THREE.PointsMaterial({ color: 0xd9e2f0, size: 0.11, transparent: true, opacity: 0, depthWrite: false });
  const puff = new THREE.Points(puffGeometry, puffMaterial);
  puff.visible = false;
  scene.add(puff);
  const puffSeed = Array.from({ length: puffCount }, () => [Math.random() - 0.5, Math.random(), Math.random() - 0.5]);
  let puffLife = 0;
  let puffAtX = 0;
  let puffAtZ = 0;

  function puffAt(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    puffAtX = x;
    puffAtZ = z;
    puffLife = 1;
    puff.visible = true;
    tickPuff(0);
  }

  function tickPuff(dt) {
    if (!puff.visible) return;
    puffLife = Math.max(0, puffLife - dt * 1.5);
    const spread = (1 - puffLife) * 1.5 + 0.05;
    for (let index = 0; index < puffCount; index += 1) {
      puffPositions[index * 3] = puffAtX + puffSeed[index][0] * spread;
      puffPositions[index * 3 + 1] = 0.08 + puffSeed[index][1] * spread * 0.7;
      puffPositions[index * 3 + 2] = puffAtZ + puffSeed[index][2] * spread;
    }
    puffGeometry.getAttribute("position").needsUpdate = true;
    puffMaterial.opacity = puffLife * 0.75;
    if (puffLife === 0) puff.visible = false;
  }

  /* ---------- rain ---------- */
  const rainCount = 1400;
  const rainGeometry = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 3);
  for (let index = 0; index < rainCount; index += 1) {
    rainPositions[index * 3] = Math.random() * 24 - 4;
    rainPositions[index * 3 + 1] = Math.random() * 8;
    rainPositions[index * 3 + 2] = Math.random() * 16 - 2;
  }
  rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
  const rainMaterial = new THREE.PointsMaterial({ color: 0xbcd4ff, size: 0.035, transparent: true, opacity: 0.55, sizeAttenuation: true, depthWrite: false });
  const rain = new THREE.Points(rainGeometry, rainMaterial);
  rain.visible = false;
  scene.add(rain);

  /* ---------- per-frame ---------- */
  let phase = "";
  let rainOn = null;

  function applyPhase(nextPhase, state) {
    const palette = SKY[nextPhase] || SKY.NIGHT;
    skyUniforms.uTop.value.set(palette.top);
    skyUniforms.uMid.value.set(palette.mid);
    skyUniforms.uLow.value.set(palette.low);
    skyUniforms.uSun.value.set(palette.sun);
    scene.fog.color.set(palette.fog);
    scene.fog.density = palette.density;
    const angle = nextPhase === "DAY" ? 0.9 : nextPhase === "DAWN" ? 2.3 : nextPhase === "DUSK" ? 3.9 : 5.2;
    const dir = new THREE.Vector3(Math.cos(angle), palette.sunY, Math.sin(angle)).normalize();
    skyUniforms.uSunDir.value.copy(dir);
    sun.position.copy(dir.clone().multiplyScalar(70));
    sun.material.color.set(palette.sun);
    sun.material.opacity = nextPhase === "NIGHT" ? 0.55 : 0.92;
    key.position.copy(dir).multiplyScalar(18).add(new THREE.Vector3(8, 0, 6));
    key.intensity = palette.sunI;
    key.color.set(palette.sun);
    hemi.intensity = palette.amb;
    neonA.intensity = nextPhase === "NIGHT" ? 18 : nextPhase === "DUSK" ? 12 : 3;
    neonB.intensity = nextPhase === "NIGHT" ? 16 : nextPhase === "DUSK" ? 10 : 2;
    warmFill.intensity = nextPhase === "NIGHT" || nextPhase === "DUSK" ? 9 : 4;
    renderer.toneMappingExposure = nextPhase === "NIGHT" ? 1.25 : 1.05;
    phase = nextPhase;
  }

  /** A new seed rebuilds the skyline and the ambient street, in place. */
  function setWorld(nextSeed) {
    seedValue = worldSeed(nextSeed);
    chunkCenter = generateAround({ seed: seedValue, radius: 1 })[0];
    // The street is pooled, not rebuilt: same cars and walkers, new seed's
    // speeds and shirts. Disposing them would drop a frame and re-upload every
    // geometry for a change the visitor should read as the city changing.
    kit.retune(ambientTraffic, chunkCenter);
    kit.retune(ambientPeds, chunkCenter);
    // Same place, new city: the ring is rebuilt from the last streamed point so
    // a seed change does not teleport the visitor back to the origin.
    stream(streamAt.x, streamAt.z, true);
  }

  // Seconds of underglow pulse left after a respray, so the purchase reads in
  // the world instead of only in the wallet.
  let glowPulse = 0;

  /** A respray or a different body: the coupe is the only car with a body tag. */
  function setVehicle(look) {
    const coupe = propMeshes.get("coupe");
    if (!coupe || !look) return;
    coupe.traverse((object) => {
      if (object.isMesh && object.material?.userData?.body && look.color) {
        object.material.color.set(look.color);
      }
    });
    if (coupe.userData.underglow && look.underglow) {
      coupe.userData.underglow.material.color.set(look.underglow);
      glowPulse = 1.2;
    }
    if (Number.isFinite(look.scale) && look.scale > 0) {
      coupe.scale.set(look.scale, 1, look.scale);
    }
  }

  let lastSize = initial;
  // The adaptive governor owns this: one rung of the scale ladder at a time.
  // It is a multiplier on the pixel ratio, not a resize, so the CSS box and the
  // camera aspect never change when the picture gets cheaper.
  let renderScale = 1;
  const baseRatio = () => Math.min(window.devicePixelRatio || 1, 1.75);

  function setScale(next) {
    if (!Number.isFinite(next)) return;
    renderScale = Math.min(2, Math.max(0.5, next));
    renderer.setPixelRatio(baseRatio() * renderScale);
    const live = size();
    lastSize = live;
    renderer.setSize(live.width, live.height, false);
  }

  function render(state, dt) {
    if (!state) return;
    // The street moves: traffic slides along the lane and pedestrians walk the
    // promenade. Cheap, but an empty street reads as a diorama.
    const step = Math.min(dt, 0.08);
    // A blinker is the cheapest way to make traffic read as traffic: one lamp
    // blinking at the lane's edge says the car is going somewhere on purpose.
    const blinkOn = Math.floor(performance.now() / 460) % 2 === 0;
    for (const car of ambientTraffic.userData.cars || []) {
      car.position.x += car.userData.speed * step;
      if (car.position.x > 18) car.position.x = -2;
      if (car.userData.blinker) car.userData.blinker.visible = blinkOn;
    }
    // A horn within reach stops the pavement and turns the walkers towards it.
    // The sim stamps `hornAt` when the horn actually sounds (sound on), so the
    // reaction can only happen for a horn the visitor heard.
    const sinceHorn = state.hornAt ? (performance.now() - state.hornAt) / 1000 : 99;
    for (const walker of ambientPeds.userData.walkers || []) {
      const near = walker.position.distanceTo(camera.position) < 9;
      if (sinceHorn < 1.4 && near) {
        walker.rotation.y = Math.atan2(camera.position.x - walker.position.x, camera.position.z - walker.position.z);
        walker.position.y = Math.min(0.06, walker.position.y + step * 0.4);
        continue;
      }
      walker.position.y = Math.max(0, walker.position.y - step * 0.6);
      walker.position.z += walker.userData.dir * step * 0.5;
      if (walker.position.z > 11.4 || walker.position.z < 7.2) walker.userData.dir *= -1;
    }
    // The canvas starts hidden (the 2D view draws until a context exists), so
    // its first measured size can be 0. Re-measure on the way in rather than
    // trusting the mount-time dimensions.
    const live = size();
    if (Math.abs(live.width - lastSize.width) > 1 || Math.abs(live.height - lastSize.height) > 1) {
      lastSize = live;
      renderer.setSize(live.width, live.height, false);
      camera.aspect = live.width / live.height;
      camera.updateProjectionMatrix();
    }
    const palettePhase = SKY[state.phase] ? state.phase : "NIGHT";
    if (palettePhase !== phase) applyPhase(palettePhase, state);

    if (rainOn !== Boolean(state.rain)) {
      rainOn = Boolean(state.rain);
      rain.visible = rainOn;
    }
    if (rainOn) {
      const positions = rainGeometry.getAttribute("position");
      const step = Math.min(dt, 0.1) * 9;
      for (let index = 0; index < rainCount; index += 1) {
        let y = positions.array[index * 3 + 1] - step;
        if (y < 0) y += 9;
        positions.array[index * 3 + 1] = y;
      }
      positions.needsUpdate = true;
      rain.position.set(state.x - 8, 0, state.y - 6);
    }

    // Dynamic props: the coupe and ShyBot are moved by the simulation.
    const coupe = propMeshes.get("coupe");
    if (coupe) {
      coupe.position.set(state.car.x, 0, state.car.y);
      coupe.rotation.y = -state.car.dir;
      coupe.visible = !state.car.active;
    }
    const bot = propMeshes.get("bot");
    if (bot) {
      const source = props.find((prop) => prop.id === "bot");
      if (source) bot.position.set(source.x, 0, source.y);
    }

    tickPuff(Math.min(dt, 0.08));

    if (glowPulse > 0 && coupe?.userData.underglow) {
      glowPulse = Math.max(0, glowPulse - Math.min(dt, 0.08));
      const material = coupe.userData.underglow.material;
      material.opacity = glowPulse > 0 ? 0.35 + Math.abs(Math.sin(glowPulse * 16)) * 0.6 : 0.5;
    }

    const driving = Boolean(state.car.active);
    const persona = state.persona === 1 ? 0.09 : 0;
    const eye = (state.crouch ? 1.1 : 1.55 + persona) - (state.up || 0) * 0.18;
    const bob = state.bobOn && !state.reduce ? Math.sin((state.walk || 0) * 6) * 0.012 : 0;

    if (driving) {
      const cameraMode = state.car.camera || 0;
      const dir = state.cam?.dir ?? state.car.dir;
      const originX = state.cam?.x ?? state.car.x;
      const originZ = state.cam?.y ?? state.car.y;
      const back = cameraMode === 0 ? 2.5 : cameraMode === 1 ? 0.18 : 0.5;
      const height = cameraMode === 0 ? 1.2 : cameraMode === 1 ? 0.85 : 0.55;
      camera.position.set(originX - Math.cos(dir) * back, height, originZ - Math.sin(dir) * back);
      const look = cameraMode === 0 ? 3.5 : 4.5;
      camera.lookAt(originX + Math.cos(dir) * look, cameraMode === 0 ? 0.55 : 0.5, originZ + Math.sin(dir) * look);
      camera.fov = cameraMode === 2 ? 74 : 66;
    } else {
      const x = state.x;
      const z = state.y;
      const dir = state.dir;
      camera.position.set(x, eye + bob, z);
      const pitch = state.crouch ? -0.18 : 0;
      camera.lookAt(x + Math.cos(dir) * 3, eye + bob + pitch, z + Math.sin(dir) * 3);
      camera.fov = 68;
    }
    camera.updateProjectionMatrix();

    // The ring follows whichever body the visitor is driving or walking. This
    // is the only per-frame cost of streaming: two subtractions and a hypot,
    // and a rebuild only every three quarters of a chunk.
    if (driving) stream(state.car.x, state.car.y);
    else stream(state.x, state.y);

    renderer.render(scene, camera);
  }

  function resize() {
    const next = size();
    lastSize = next;
    renderer.setSize(next.width, next.height, false);
    camera.aspect = next.width / next.height;
    camera.updateProjectionMatrix();
  }

  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);

  return {
    backend: "webgl",
    render,
    resize,
    setScale,
    setWorld,
    setVehicle,
    setGates,
    dispose() {
      observer?.disconnect();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        const material = object.material;
        if (Array.isArray(material)) material.forEach((entry) => entry.dispose?.());
        else material?.dispose?.();
      });
      renderer.dispose();
    },
  };
}
