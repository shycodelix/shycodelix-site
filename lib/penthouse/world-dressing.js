import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { SimplifyModifier } from "three/addons/modifiers/SimplifyModifier.js";
import { KANDA_REUSED } from "./kanda-assets.js";
import { mergeStaticScene } from "./static-batch.js";
import { bakeStaticLight } from "./static-bake.js";

/* Kanda Afterlight exterior set dressing (R-148).
   Licensed source models are kept whole beside their PROVENANCE.md and CC0
   text under public/assets/kanda/polyhaven, or reused from the CC0 open-world
   catalogue already listed in the absorb ledger. The pines and rooftop neon
   are original game geometry; no clock or random is read at runtime. */

const QUAY_Y = -4.66;
const TERRACE_Y = -0.62;
const QUAY_ROAD = { x: -3.2, z: -13.4, w: 25, d: 3.0, h: 0.12 };
const QUAY_WALK = { x: -3.2, z: -11.75, w: 25, d: 1.1, h: 0.16 };

const LICENSED = [
  {
    url: "/assets/kanda/polyhaven/WetFloorSign_01/WetFloorSign_01_1k.gltf",
    height: 0.86,
    copies: [{ x: 0.9, y: TERRACE_Y, z: -9.3, rot: 0.35 }],
  },
  {
    url: "/assets/open-world/vehicles/ToyCar.glb",
    height: 1.36,
    copies: [{ x: -4.9, y: TERRACE_Y, z: -10.4, rot: Math.PI / 2 }],
  },
  ...KANDA_REUSED.map(({ url, height, copies }) => ({ url, height, copies })),
];

const simplifier = new SimplifyModifier();
// Outdoor scan-like props are seen through the lounge glazing and are small
// on screen. Keep a fifth of their vertices; the silhouette stays, the
// interior triangles that never affect it go.
const OUTDOOR_TRI_RATIO = 0.08;
async function simplifyOutdoorModel(root) {
  const meshes = [];
  root.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.geometry) return;
    const geometry = mesh.geometry;
    const indexCount = geometry.index ? geometry.index.count : geometry.attributes.position.count;
    if (indexCount / 3 < 600) return;
    meshes.push(mesh);
  });
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    const vertexCount = geometry.attributes.position.count;
    const remove = Math.floor(vertexCount * (1 - OUTDOOR_TRI_RATIO));
    if (remove < 1) continue;
    try {
      const simplified = await simplifier.modify(geometry, remove);
      if (simplified?.attributes?.position?.count > 0) mesh.geometry = simplified;
    } catch { /* keep the original mesh if simplification is unavailable */ }
  }
}

function placeModel(scene, source, { x, y, z, height, rot = 0, name, onPlaced, dedupe }) {
  const object = source.clone(true);
  object.name = name || source.name || "dressing";
  object.rotation.y = rot;
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = height && size.y > 0.0001 ? height / size.y : 1;
  object.scale.setScalar(scale);
  object.updateMatrixWorld(true);
  bounds.setFromObject(object);
  const center = bounds.getCenter(new THREE.Vector3());
  object.position.x += x - center.x;
  object.position.z += z - center.z;
  object.position.y += y - bounds.min.y;
  object.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = false;
    node.receiveShadow = false;
    for (const material of [].concat(node.material || [])) {
      if ("envMapIntensity" in material) material.envMapIntensity = 0.7;
    }
  });
  dedupe?.(object);
  scene.add(object);
  if (onPlaced) onPlaced(x, y, z, size.x * scale, size.z * scale);
  return object;
}

function buildQuay(scene) {
  const group = new THREE.Group();
  const roadMat = new THREE.MeshPhysicalMaterial({ color: 0x171a22, roughness: 0.24, metalness: 0.22, clearcoat: 0.78, clearcoatRoughness: 0.18, envMapIntensity: 1.15 });
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x5c5960, roughness: 0.72, envMapIntensity: 0.85 });
  const laneMat = new THREE.MeshStandardMaterial({ color: 0xcaa56a, roughness: 0.55, emissive: 0x4a3518, emissiveIntensity: 0.3 });
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const road = new THREE.Mesh(cube, roadMat);
  road.position.set(QUAY_ROAD.x, QUAY_Y, QUAY_ROAD.z);
  road.scale.set(QUAY_ROAD.w, QUAY_ROAD.h, QUAY_ROAD.d);
  const walk = new THREE.Mesh(cube, walkMat);
  walk.position.set(QUAY_WALK.x, QUAY_Y + 0.02, QUAY_WALK.z);
  walk.scale.set(QUAY_WALK.w, QUAY_WALK.h, QUAY_WALK.d);
  group.add(road, walk);
  const laneGeo = new THREE.BoxGeometry(1.35, 0.015, 0.09);
  const lanes = new THREE.InstancedMesh(laneGeo, laneMat, 9);
  const marker = new THREE.Object3D();
  for (let i = 0; i < 9; i += 1) {
    marker.position.set(-14.2 + i * 2.75, QUAY_Y + 0.068, QUAY_ROAD.z);
    marker.updateMatrix();
    lanes.setMatrixAt(i, marker.matrix);
  }
  group.add(lanes);
  // Low-poly street lamps and barriers keep the quay readable without the
  // 30k–60k triangle scan meshes on every phone frame.
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x24252d, roughness: 0.42, metalness: 0.65 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd49a, toneMapped: false, fog: false });
  const poleGeo = new THREE.CylinderGeometry(0.035, 0.055, 4.4, 6);
  const bulbGeo = new THREE.SphereGeometry(0.13, 8, 6);
  const lampCount = 4;
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCount);
  for (let i = 0; i < lampCount; i += 1) {
    const x = -10.5 + i * 5.1;
    marker.position.set(x, QUAY_Y + 2.28, QUAY_WALK.z - 0.15);
    marker.scale.set(1, 1, 1);
    marker.updateMatrix();
    poles.setMatrixAt(i, marker.matrix);
    marker.position.set(x, QUAY_Y + 4.54, QUAY_WALK.z - 0.15);
    marker.updateMatrix();
    bulbs.setMatrixAt(i, marker.matrix);
  }
  marker.scale.set(1, 1, 1);
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.9 });
  const barriers = new THREE.InstancedMesh(cube, barrierMat, 3);
  for (let i = 0; i < 3; i += 1) {
    marker.position.set(-8 + i * 5.4, QUAY_Y + 0.42, -12.35);
    marker.rotation.set(0, 0.02 * (i - 1), 0);
    marker.scale.set(1.6, 0.66, 0.34);
    marker.updateMatrix();
    barriers.setMatrixAt(i, marker.matrix);
  }
  group.add(poles, bulbs, barriers);
  // Wet-road puddles catch the skyline and moonlight without adding a light.
  const puddleMat = new THREE.MeshPhysicalMaterial({ color: 0x141824, roughness: 0.06, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 1.35 });
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), puddleMat, 7);
  const puddle = new THREE.Object3D();
  [[-9.2, -14.1, 1.2, 0.32], [-4.8, -12.8, 0.8, 0.24], [-1.2, -14.3, 1.5, 0.35], [2.1, -12.9, 0.9, 0.2], [5.6, -13.8, 1.25, 0.28], [8.2, -12.9, 0.65, 0.18], [-12.3, -13.1, 0.9, 0.22]].forEach(([x, z, w, d], i) => {
    puddle.position.set(x, QUAY_Y + 0.064, z);
    puddle.rotation.set(0, i * 0.7, 0);
    puddle.scale.set(w, 1, d);
    puddle.updateMatrix();
    puddles.setMatrixAt(i, puddle.matrix);
  });
  group.add(puddles);
  scene.add(group);
  return group;
}

/** Rooftop terrace in front of the panorama glass keeps the added exterior set
    visible from the spawn view instead of hiding it far below the sill. */
function buildTerrace(scene) {
  const group = new THREE.Group();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const deckMat = new THREE.MeshPhysicalMaterial({ color: 0x4a3b3a, roughness: 0.38, metalness: 0.12, clearcoat: 0.5, clearcoatRoughness: 0.28, envMapIntensity: 0.95 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d1b23, roughness: 0.36, metalness: 0.55, envMapIntensity: 1.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9db3c4, roughness: 0.05, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.06, envMapIntensity: 1.2, transparent: true, opacity: 0.18, depthWrite: false });
  const deck = new THREE.Mesh(cube, deckMat);
  deck.position.set(-3.4, TERRACE_Y - 0.07, -10.45);
  deck.scale.set(13.2, 0.14, 4.3);
  const fascia = new THREE.Mesh(cube, trimMat);
  fascia.position.set(-3.4, TERRACE_Y - 0.16, -12.61);
  fascia.scale.set(13.2, 0.18, 0.08);
  const balustrade = new THREE.Mesh(cube, glassMat);
  balustrade.position.set(-3.4, TERRACE_Y + 0.26, -12.6);
  balustrade.scale.set(13.2, 0.52, 0.03);
  group.add(deck, fascia, balustrade);
  const planterMat = new THREE.MeshStandardMaterial({ color: 0x25222a, roughness: 0.68, envMapIntensity: 0.75 });
  for (const x of [-8.2, -5.5, 1.5]) {
    const planter = new THREE.Mesh(cube, planterMat);
    planter.position.set(x, TERRACE_Y + 0.28, -11.95);
    planter.scale.set(1.35, 0.56, 0.9);
    group.add(planter);
  }
  // Standing neon blades and a warm string of bulbs: original geometry, two
  // instanced draws, no textures.
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1b1c22, roughness: 0.4, metalness: 0.6 });
  const neonA = new THREE.MeshBasicMaterial({ color: 0xff5f8f, toneMapped: false, fog: false });
  const neonB = new THREE.MeshBasicMaterial({ color: 0x58d8ff, toneMapped: false, fog: false });
  const blade = new THREE.BoxGeometry(0.06, 1.28, 0.06);
  for (const [x, mat] of [[-8.9, neonA], [-2.4, neonB]]) {
    const post = new THREE.Mesh(blade, postMat);
    post.position.set(x, TERRACE_Y + 0.64, -12.35);
    group.add(post);
    const tube = new THREE.Mesh(blade, mat);
    tube.position.set(x, TERRACE_Y + 1.36, -12.35);
    tube.scale.set(1.4, 1.05, 1.4);
    group.add(tube);
  }
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd49a, toneMapped: false, fog: false });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 5), bulbMat, 9);
  const o = new THREE.Object3D();
  for (let i = 0; i < 9; i += 1) {
    o.position.set(-8.2 + i * 1.25, TERRACE_Y + 1.2 - Math.abs(i - 4) * 0.06, -11.7);
    o.updateMatrix();
    bulbs.setMatrixAt(i, o.matrix);
  }
  group.add(bulbs);
  scene.add(group);
  return group;
}

const PINES = [
  { x: -8.2, z: -11.95, h: 2.5, lean: 0.12, y: TERRACE_Y + 0.56 },
  { x: -5.5, z: -11.95, h: 2.2, lean: -0.1, y: TERRACE_Y + 0.56 },
  { x: 1.5, z: -11.95, h: 2.6, lean: -0.14, y: TERRACE_Y + 0.56 },
  { x: -11.2, z: -13.6, h: 4.4, lean: 0.08, y: QUAY_Y },
  { x: 4.6, z: -13.7, h: 4.7, lean: -0.06, y: QUAY_Y },
];

/** Red pines: one instanced trunk draw, one draw for the flat pads of needles. */
export function buildPines(scene) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4434, roughness: 0.9 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2c5545, roughness: 0.82, flatShading: true });
  const trunkGeo = new THREE.CylinderGeometry(0.05, 0.11, 1, 7, 1);
  // Pivot at the contact shadow. The upper cap is at local (0, 1, 0).
  trunkGeo.translate(0, 0.5, 0);
  // A pad hangs on its own branch, which starts at the local origin.
  const clump = new THREE.IcosahedronGeometry(0.56, 1).scale(1.12, 0.3, 0.9).translate(0.62, 0.24, 0).deleteAttribute("uv");
  const p = clump.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setY(i, p.getY(i) + 0.05 * Math.sin(p.getX(i) * 9 + p.getZ(i) * 7));
  const branch = new THREE.ConeGeometry(0.035, 0.7, 4, 1, true).translate(0, 0.35, 0).rotateZ(-1.19).toNonIndexed().deleteAttribute("uv");
  const padGeo = mergeGeometries([clump, branch]); padGeo.computeVertexNormals();
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, PINES.length);
  const pads = new THREE.InstancedMesh(padGeo, padMat, PINES.length * 7);
  const o = new THREE.Object3D(), joint = new THREE.Vector3();
  let next = 0;
  PINES.forEach((pine, index) => {
    o.position.set(pine.x, pine.y, pine.z); o.rotation.set(0, 0, pine.lean); o.scale.set(pine.h / 3, pine.h, pine.h / 3); o.updateMatrix();
    trunks.setMatrixAt(index, o.matrix);
    const trunk = o.matrix.clone();
    for (let k = 0; k < 7; k += 1) {
      o.position.copy(joint.set(0, [1, 0.97, 0.94, 0.8, 0.77, 0.6, 0.57][k], 0).applyMatrix4(trunk));
      o.rotation.set(0, k * 2.4 + index, k < 3 ? 0.22 : 0.02, "YXZ"); o.scale.setScalar((0.74 + (k % 3) * 0.13) * (0.5 + pine.h / 6)); o.updateMatrix();
      pads.setMatrixAt(next++, o.matrix);
    }
  });
  scene.add(trunks, pads);
  return { trunks, pads };
}

function contactShadowBatch(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#09070ce8");
  gradient.addColorStop(0.58, "#0d0a1280");
  gradient.addColorStop(1, "#0d0a1200");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0.82 }),
    64,
  );
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const o = new THREE.Object3D();
  return (x, groundY, z, w, d) => {
    if (mesh.count >= 64) return;
    o.position.set(x, groundY + 0.014, z);
    o.rotation.set(0, 0, 0);
    o.scale.set(Math.max(0.4, w * 1.35 + 0.3), 1, Math.max(0.4, d * 1.35 + 0.3));
    o.updateMatrix();
    mesh.setMatrixAt(mesh.count++, o.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** Add the licensed quay props and load their glTF models in the background. */
export function dressKandaWorld(scene, { disposed = () => false, dedupe = null, dynamic = new Set(), bakedCache = new Map() } = {}) {
  buildTerrace(scene);
  buildQuay(scene);
  buildPines(scene);
  const addShadow = contactShadowBatch(scene);
  for (const x of [-8.2, -5.5, 1.5]) addShadow(x, TERRACE_Y, -11.95, 1.35, 0.9);
  for (const { x, y, z, h } of PINES) if (y === QUAY_Y) addShadow(x, y, z, h * 0.34, h * 0.26);
  const loader = new GLTFLoader();
  let pending = LICENSED.length;
  const done = () => {
    pending -= 1;
    if (pending > 0) return;
    if (disposed()) { scene.userData.dressingReady = true; return; }
    // One bake and one merge after the last async prop lands, instead of
    // re-walking the whole scene for each model. Models then join the static
    // batches by shared baked material, so the exterior costs a few draws.
    scene.updateMatrixWorld(true);
    bakeStaticLight(scene, { dynamic, bakedCache });
    mergeStaticScene(scene, { dynamic });
    scene.userData.dressingReady = true;
  };
  for (const entry of LICENSED) {
    const name = entry.id || entry.url.split("/").pop().replace(/\.[a-z0-9]+$/i, "");
    loader.load(
      entry.url,
      (gltf) => {
        (async () => {
          if (disposed()) { done(); return; }
          await simplifyOutdoorModel(gltf.scene);
          if (disposed()) { done(); return; }
          for (const copy of entry.copies) {
            placeModel(scene, gltf.scene, {
              ...copy,
              name,
              y: copy.y ?? QUAY_Y,
              height: entry.height,
              dedupe,
              onPlaced: (x, groundY, z, w, d) => addShadow(x, groundY, z, w, d),
            });
          }
          done();
        })();
      },
      undefined,
      () => { done(); /* an absent dressing model never blocks the room */ },
    );
  }
}
