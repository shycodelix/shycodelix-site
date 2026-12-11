/* ---------------------------------------------------------------------------
   Avante Open World — the district's geometric kit.

   `render3d.js` owns the camera, the sky and the room. This file owns the city:
   one builder per asset id in the engine's registry, a procedural skyline made
   from the engine's chunk data, and the ambient traffic and pedestrians that
   make a street read as lived-in rather than dressed.

   Everything is built from boxes, cylinders and emissive panels on purpose: the
   whole district has to fit in one chunk of JavaScript and still draw at 144 Hz,
   and a low-poly silhouette with the right emissive sign beats a detailed mesh
   nobody can afford to instance.
   --------------------------------------------------------------------------- */

import { CHUNK_SIZE } from "../../packages/avante-engine/src/procgen.js";
import { LOD_DETAIL, detailDistance } from "../../packages/avante-engine/src/population.js";
import { chunkProps } from "../../packages/avante-engine/src/assets.js";
import { detailAt, manifestById } from "../../lib/openworld/manifest.js";

/** The palm's own LOD bands, from the validated manifest. A missing entry (a
 *  manifest that failed to validate) draws every part, because a validation
 *  failure must not make the district emptier than the registry says it is. */
const PALM = manifestById("palm");

/** Below this share of parts a distant palm loses its crown: at 40 metres a
 *  cone the size of a hand is a pixel, and one instanced pass is cheaper than
 *  the lighting it costs. */
const CROWN_DETAIL = 0.55;

const ZONE_TINT = { beach: 0xff8fb1, downtown: 0x38e1ff, port: 0xffb347, keys: 0x7cf0c0 };

// How far the procedural district stretches per chunk unit. The ring is built
// from chunks the renderer streams in, so this is a camera-scale choice: big
// enough to read as a city behind the room, small enough to stay inside the fog
// and the far plane.
export const SKYLINE_SCALE = 1.7;

// Nothing this close to the viewer is built: the room and the boulevard live
// there, and a tower grown through the penthouse floor is not a skyline.
const SKYLINE_HOLE = 30;

/**
 * Write `R = Rx(lean) · Ry(yaw) · Rz(roll)` (Three's default XYZ order), a
 * uniform scale and a translation straight into a column-major instance matrix
 * array. The crowd composes seven of these per walker per frame, so the
 * trigonometry is done once per part and nothing is allocated: no `Object3D`,
 * no `Matrix4`, no temporary quaternion, and the source of truth for the draw
 * is the packed array itself. Exported because the view's maths is worth an
 * exact test against `Object3D.updateMatrix` rather than a screenshot.
 */
export function writeInstanceMatrix(out, offset, x, y, z, yaw, scale, lean = 0, roll = 0) {
  const cb = Math.cos(yaw);
  const sb = Math.sin(yaw);
  const ca = Math.cos(lean);
  const sa = Math.sin(lean);
  const cc = Math.cos(roll);
  const sc = Math.sin(roll);
  out[offset] = cb * cc * scale;
  out[offset + 1] = (sa * sb * cc + ca * sc) * scale;
  out[offset + 2] = (-ca * sb * cc + sa * sc) * scale;
  out[offset + 3] = 0;
  out[offset + 4] = -cb * sc * scale;
  out[offset + 5] = (-sa * sb * sc + ca * cc) * scale;
  out[offset + 6] = (ca * sb * sc + sa * cc) * scale;
  out[offset + 7] = 0;
  out[offset + 8] = sb * scale;
  out[offset + 9] = -sa * cb * scale;
  out[offset + 10] = ca * cb * scale;
  out[offset + 11] = 0;
  out[offset + 12] = x;
  out[offset + 13] = y;
  out[offset + 14] = z;
  out[offset + 15] = 1;
}

export function createDistrictKit(THREE) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mat = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.18, ...options });
  const glow = (color) => new THREE.MeshBasicMaterial({ color });

  const palette = {
    concrete: mat(0x6a6f78, { roughness: 0.9 }),
    steel: mat(0x2a2f3a, { roughness: 0.42, metalness: 0.72 }),
    dark: mat(0x14161d, { roughness: 0.72, metalness: 0.3 }),
    wood: mat(0x5a4330, { roughness: 0.78 }),
    canvas: mat(0xe8e2d4, { roughness: 0.85 }),
    sand: mat(0xd9c2a8, { roughness: 0.95 }),
    green: mat(0x2f7a3f, { roughness: 0.85 }),
    glass: mat(0x0b1626, { roughness: 0.12, metalness: 0.4, emissive: new THREE.Color(0x0a1c33), emissiveIntensity: 0.8 }),
    water: mat(0x0d3a52, { roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.86 }),
  };

  const neon = {
    pink: glow(0xff5d8f),
    cyan: glow(0x38e1ff),
    amber: glow(0xffb347),
    mint: glow(0x7cf0c0),
    white: glow(0xfff3c4),
    red: glow(0xff4a6b),
  };

  function group() {
    const node = new THREE.Group();
    return node;
  }

  function add(parent, geometry, material, position, scale) {
    const mesh = new THREE.Mesh(geometry, material);
    if (position) mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** One asset, by registry id. Returns null when the id has no builder. */
  function asset(id) {
    const node = group();
    switch (id) {
      case "palm":
        add(node, new THREE.CylinderGeometry(0.06, 0.1, 2.2, 7), palette.wood, [0, 1.1, 0]);
        for (let index = 0; index < 6; index += 1) {
          const leaf = add(node, box, palette.green, [0, 2.2, 0], [0.9, 0.03, 0.22]);
          leaf.rotation.y = (index / 6) * Math.PI * 2;
          leaf.rotation.z = -0.22;
        }
        break;
      case "planter":
        add(node, new THREE.CylinderGeometry(0.34, 0.28, 0.4, 10), palette.concrete, [0, 0.2, 0]);
        add(node, new THREE.SphereGeometry(0.28, 10, 8), palette.green, [0, 0.62, 0]);
        break;
      case "bench":
        add(node, box, palette.wood, [0, 0.42, 0], [1.4, 0.06, 0.42]);
        add(node, box, palette.wood, [0, 0.62, -0.18], [1.4, 0.28, 0.05]);
        add(node, box, palette.steel, [-0.55, 0.2, 0], [0.06, 0.4, 0.36]);
        add(node, box, palette.steel, [0.55, 0.2, 0], [0.06, 0.4, 0.36]);
        break;
      case "hydrant":
        add(node, new THREE.CylinderGeometry(0.1, 0.12, 0.5, 8), neon.red, [0, 0.25, 0]);
        add(node, new THREE.SphereGeometry(0.1, 8, 6), neon.red, [0, 0.52, 0]);
        add(node, box, neon.red, [0, 0.34, 0], [0.3, 0.06, 0.06]);
        break;
      case "bollard":
        add(node, new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), palette.steel, [0, 0.45, 0]);
        add(node, box, neon.amber, [0, 0.86, 0], [0.16, 0.04, 0.16]);
        break;
      case "cone":
        add(node, new THREE.ConeGeometry(0.16, 0.42, 8), neon.amber, [0, 0.21, 0]);
        add(node, box, palette.dark, [0, 0.02, 0], [0.3, 0.03, 0.3]);
        break;
      case "dumpster":
        add(node, box, palette.steel, [0, 0.42, 0], [1.3, 0.7, 0.8]);
        add(node, box, palette.dark, [0, 0.8, 0], [1.34, 0.06, 0.84]);
        add(node, box, neon.mint, [0, 0.52, 0.42], [0.4, 0.06, 0.02]);
        break;
      case "busstop":
        add(node, box, palette.glass, [0, 1.1, -0.5], [2.2, 1.5, 0.05]);
        add(node, box, palette.steel, [0, 2.05, -0.5], [2.3, 0.08, 0.7]);
        add(node, box, palette.steel, [-1.05, 0.9, -0.1], [0.07, 1.8, 0.7]);
        add(node, box, glow(0xfff3c4), [0.6, 1.3, -0.45], [0.5, 0.7, 0.02]);
        break;
      case "trafficlight":
        add(node, new THREE.CylinderGeometry(0.07, 0.09, 2.4, 8), palette.steel, [0, 1.2, 0]);
        add(node, box, palette.dark, [0, 2.5, 0], [0.24, 0.66, 0.22]);
        add(node, new THREE.SphereGeometry(0.07, 8, 6), neon.red, [0, 2.68, 0.13]);
        add(node, new THREE.SphereGeometry(0.07, 8, 6), neon.amber, [0, 2.5, 0.13]);
        add(node, new THREE.SphereGeometry(0.07, 8, 6), neon.mint, [0, 2.32, 0.13]);
        break;
      case "streetlamp":
        add(node, new THREE.CylinderGeometry(0.05, 0.07, 2.6, 8), palette.steel, [0, 1.3, 0]);
        add(node, box, palette.steel, [0.3, 2.58, 0], [0.6, 0.06, 0.08]);
        add(node, new THREE.SphereGeometry(0.11, 10, 8), neon.white, [0.58, 2.52, 0]);
        break;
      case "parkingmeter":
        add(node, new THREE.CylinderGeometry(0.04, 0.05, 1.1, 6), palette.steel, [0, 0.55, 0]);
        add(node, box, palette.dark, [0, 1.2, 0], [0.18, 0.24, 0.14]);
        add(node, box, neon.cyan, [0, 1.24, 0.08], [0.1, 0.06, 0.01]);
        break;
      case "barrier":
        add(node, box, palette.concrete, [0, 0.35, 0], [1.6, 0.7, 0.4]);
        add(node, box, neon.amber, [0, 0.62, 0], [1.5, 0.1, 0.06]);
        break;
      case "awning":
        add(node, box, palette.canvas, [0, 0.94, 0], [1.8, 0.06, 0.8]);
        add(node, box, neon.pink, [0, 0.9, 0.42], [1.8, 0.04, 0.04]);
        break;
      case "billboard":
        add(node, box, palette.steel, [0, 1.4, 0], [0.14, 2.8, 0.14]);
        add(node, box, palette.dark, [0, 2.6, 0], [1.8, 1.0, 0.1]);
        add(node, box, neon.pink, [0, 2.6, 0.07], [1.6, 0.8, 0.02]);
        break;
      case "atm":
        add(node, box, palette.dark, [0, 0.7, 0], [0.7, 1.4, 0.4]);
        add(node, box, neon.mint, [0, 1.05, 0.22], [0.4, 0.28, 0.02]);
        add(node, box, neon.white, [0, 0.55, 0.22], [0.3, 0.06, 0.02]);
        break;
      case "vending":
        add(node, box, palette.dark, [0, 0.85, 0], [0.8, 1.7, 0.5]);
        add(node, box, neon.amber, [0, 1.1, 0.26], [0.6, 0.8, 0.02]);
        add(node, box, neon.white, [0, 1.75, 0], [0.86, 0.06, 0.56]);
        break;
      case "payphone":
        add(node, box, palette.steel, [0, 0.9, 0], [0.3, 1.8, 0.3]);
        add(node, box, palette.dark, [0, 1.35, 0.18], [0.34, 0.42, 0.1]);
        add(node, box, neon.cyan, [0, 0.4, 0.18], [0.24, 0.16, 0.04]);
        break;
      case "modbay":
        add(node, box, palette.steel, [0, 1.5, -1.0], [3.4, 0.2, 0.3]);
        add(node, box, palette.steel, [-1.6, 0.9, -1.0], [0.2, 1.8, 0.3]);
        add(node, box, palette.steel, [1.6, 0.9, -1.0], [0.2, 1.8, 0.3]);
        add(node, box, neon.cyan, [0, 1.62, -0.86], [3.2, 0.06, 0.04]);
        add(node, box, palette.concrete, [0, 0.02, 0], [3.2, 0.04, 2.4]);
        break;
      case "charging":
        add(node, box, palette.dark, [0, 0.6, 0], [0.4, 1.2, 0.3]);
        add(node, box, neon.mint, [0, 1.1, 0.17], [0.24, 0.3, 0.02]);
        add(node, new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), palette.steel, [0, 1.4, 0]);
        break;
      case "container":
        add(node, box, mat(0xb4462f, { roughness: 0.7, metalness: 0.35 }), [0, 1.15, 0], [3.2, 2.3, 1.4]);
        add(node, box, palette.dark, [0, 1.15, 0.72], [3.0, 2.0, 0.04]);
        break;
      case "crane":
        add(node, box, palette.steel, [0, 3.2, 0], [0.5, 6.4, 0.5]);
        add(node, box, palette.steel, [2.4, 6.2, 0], [5.2, 0.4, 0.4]);
        add(node, box, neon.amber, [4.7, 5.9, 0], [0.3, 0.3, 0.3]);
        break;
      case "cabana":
        add(node, box, palette.canvas, [0, 1.6, 0], [2.2, 0.1, 2.2]);
        for (const [x, z] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
          add(node, new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), palette.wood, [x, 0.8, z]);
        }
        add(node, box, neon.pink, [0, 1.54, 0], [2.2, 0.06, 0.06]);
        break;
      case "lifeguard":
        add(node, box, palette.wood, [0, 0.5, 0], [1.6, 0.12, 1.6]);
        for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
          add(node, box, palette.wood, [x, 0.25, z], [0.1, 0.5, 0.1]);
        }
        add(node, box, palette.canvas, [0, 1.1, 0], [1.6, 1.0, 1.2]);
        add(node, box, neon.red, [0, 1.62, 0], [1.7, 0.06, 1.3]);
        break;
      case "jetty":
        add(node, box, palette.wood, [0, 0.1, 0], [3.4, 0.12, 1.2]);
        for (const x of [-1.4, -0.4, 0.6, 1.6]) {
          add(node, new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), palette.wood, [x, 0.4, 0.5]);
        }
        break;
      case "boat":
        add(node, box, palette.canvas, [0, 0.35, 0], [2.4, 0.4, 0.9]);
        add(node, box, palette.glass, [-0.2, 0.62, 0], [0.9, 0.3, 0.7]);
        add(node, box, neon.cyan, [1.15, 0.4, 0], [0.1, 0.1, 0.5]);
        break;
      case "fountain":
        add(node, new THREE.CylinderGeometry(1.2, 1.3, 0.3, 16), palette.concrete, [0, 0.15, 0]);
        add(node, new THREE.CylinderGeometry(1.05, 1.05, 0.06, 16), palette.water, [0, 0.28, 0]);
        add(node, new THREE.CylinderGeometry(0.16, 0.2, 0.8, 8), palette.concrete, [0, 0.6, 0]);
        add(node, new THREE.SphereGeometry(0.18, 10, 8), neon.cyan, [0, 1.02, 0]);
        break;
      case "helipad":
        add(node, new THREE.CylinderGeometry(2.6, 2.6, 0.12, 20), palette.concrete, [0, 0.06, 0]);
        add(node, new THREE.TorusGeometry(2.2, 0.08, 8, 24), neon.amber, [0, 0.13, 0]);
        add(node, box, neon.white, [0, 0.14, 0], [0.9, 0.02, 0.24]);
        break;
      case "skybridge":
        add(node, box, palette.glass, [0, 3.2, 0], [4.2, 1.0, 1.0]);
        add(node, box, neon.cyan, [0, 3.2, 0.52], [4.2, 0.08, 0.04]);
        break;
      case "storefront":
        add(node, box, palette.dark, [0, 1.2, 0], [3.0, 2.4, 1.2]);
        add(node, box, neon.amber, [0, 2.1, 0.62], [2.6, 0.3, 0.04]);
        add(node, box, palette.glass, [0, 0.9, 0.61], [2.2, 1.2, 0.03]);
        break;
      default:
        return null;
    }
    return node;
  }

  /**
   * The procedural skyline, instanced.
   *
   * Two facts drive the shape of this: a ring around the car is a few hundred
   * towers, and two meshes per tower is two draw calls per tower. So every
   * facade is one `InstancedMesh`, and the roof strips are one per zone tint —
   * zone tint is a material, and a material is a draw call, so four zones is the
   * most this can ever cost.
   *
   * Positions are absolute: chunk index × `SKYLINE_SCALE`, block offset inside
   * it. Streaming a new chunk in therefore never shifts the towers already on
   * screen; it only adds and removes the ones at the edge of the ring.
   *
   * `center` is the point the hole is cut around, so the room is never grown
   * through. Returns a group whose `userData` carries the counts and its own
   * `dispose`, because instanced meshes share a geometry and a disposal that
   * walked children would free it once per instance.
   */
  function skyline(chunks, { center = { x: 0, z: 0 }, scale = SKYLINE_SCALE, seed = 0, palmCap = 60 } = {}) {
    const node = group();

    /* Buildings are real geometry now: `town/*.glb` instanced by
       `instanceTown()` from the chunk blocks. The block towers that used to be
       drawn here are gone on purpose — a primitive skyline standing in for
       architecture was the thing this district was not allowed to ship. */

    // One unit box, instanced for every planter in the ring.
    const planterGeometry = new THREE.BoxGeometry(1, 1, 1);
    const dummy = new THREE.Object3D();
    /* Flora: the palms a chunk already placed, and the planters the asset
       scatter put there. Both lists are the same lists the rest of the engine
       reads, so what is drawn is what is placed — not a second opinion. */
    const palms = [];
    let culled = 0;
    const planters = [];
    for (const chunk of chunks) {
      for (const palm of chunk.palms) {
        const x = (palm.x - CHUNK_SIZE / 2) * scale;
        const z = (palm.z - CHUNK_SIZE / 2) * scale;
        const distance = Math.hypot(x - center.x, z - center.z);
        if (distance < SKYLINE_HOLE) continue;
        // Past the last band a palm is inside the fog, and drawing it is a
        // matrix upload nothing can see. `detailAt` is what the manifest says
        // this category is worth at this distance.
        const detail = PALM ? detailAt(PALM, distance) : 1;
        if (detail === 0) {
          culled += 1;
          continue;
        }
        palms.push({ x, z, scale: palm.scale || 1, crown: detail >= CROWN_DETAIL });
      }
      for (const prop of chunkProps({ seed, chunk })) {
        if (prop.kind !== "planter") continue;
        const x = (prop.x - CHUNK_SIZE / 2) * scale;
        const z = (prop.z - CHUNK_SIZE / 2) * scale;
        if (Math.hypot(x - center.x, z - center.z) < SKYLINE_HOLE) continue;
        planters.push({ x, z });
      }
    }
    // Distant flora is silhouette, not detail: keep the nearest palms so the
    // two instanced passes stay bounded however wide the streamed ring gets.
    if (palms.length > palmCap) {
      palms.sort((a, b) => Math.hypot(a.x - center.x, a.z - center.z) - Math.hypot(b.x - center.x, b.z - center.z));
      palms.length = palmCap;
    }

    const crowned = palms.filter((palm) => palm.crown);
    const trunkGeometry = new THREE.CylinderGeometry(0.07, 0.11, 2.4, 5);
    const crownGeometry = new THREE.ConeGeometry(0.72, 0.5, 5);
    const trunkMaterial = palette.wood;
    const crownMaterial = palette.green;
    const trunkMesh = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, Math.max(1, palms.length));
    const crownMesh = new THREE.InstancedMesh(crownGeometry, crownMaterial, Math.max(1, crowned.length));
    trunkMesh.count = palms.length;
    crownMesh.count = crowned.length;
    trunkMesh.frustumCulled = false;
    crownMesh.frustumCulled = false;
    palms.forEach((palm, index) => {
      dummy.position.set(palm.x, 1.2 * palm.scale, palm.z);
      dummy.scale.set(palm.scale, palm.scale, palm.scale);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(index, dummy.matrix);
    });
    // Crowns are the detail tier: a far palm keeps its trunk and loses its
    // leaves, which is exactly what a distance-based LOD is for.
    crowned.forEach((palm, index) => {
      dummy.position.set(palm.x, 2.45 * palm.scale, palm.z);
      dummy.scale.set(palm.scale, palm.scale, palm.scale);
      dummy.updateMatrix();
      crownMesh.setMatrixAt(index, dummy.matrix);
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    crownMesh.instanceMatrix.needsUpdate = true;
    if (palms.length) node.add(trunkMesh);
    if (crowned.length) node.add(crownMesh);

    const planterMesh = new THREE.InstancedMesh(planterGeometry, palette.concrete, Math.max(1, planters.length));
    planterMesh.count = planters.length;
    planterMesh.frustumCulled = false;
    planters.forEach((planter, index) => {
      dummy.position.set(planter.x, 0.25, planter.z);
      dummy.scale.set(0.7, 0.5, 0.7);
      dummy.updateMatrix();
      planterMesh.setMatrixAt(index, dummy.matrix);
    });
    planterMesh.instanceMatrix.needsUpdate = true;
    if (planters.length) node.add(planterMesh);

    node.userData = {
      chunks: chunks.length,
      towers: 0,
      palms: palms.length,
      planters: planters.length,
      // What the LOD did, in numbers a review can check: how many palms were
      // kept at full detail, how many kept a trunk only, and how many were
      // dropped into the fog outright.
      lod: { trunks: palms.length, crowns: crowned.length, culled },
      // What this skyline actually costs: the facades, one strip pass per zone
      // tint present, and the flora passes (trunk, plus crown when any palm is
      // near enough to earn one) plus planters.
      draws: (palms.length ? 1 : 0) + (crowned.length ? 1 : 0) + (planters.length ? 1 : 0),
      // Nothing here is procedural tower geometry any more: the flora owns its
      // two geometries, and the town disposes its own materials.
      dispose() {
        trunkGeometry?.dispose();
        crownGeometry?.dispose();
        planterGeometry.dispose();
      },
    };
    return node;
  }

  /** Ambient traffic: three cars sliding along the street lane. */
  function traffic(chunk) {
    const node = group();
    const cars = [];
    const colors = [0xc8d2e0, 0x2b3448, 0xffd76a];
    chunk.traffic.slice(0, 3).forEach((entry, index) => {
      const car = group();
      add(car, box, mat(colors[index % colors.length], { roughness: 0.3, metalness: 0.6 }), [0, 0.26, 0], [1.9, 0.24, 0.82]);
      add(car, box, palette.glass, [-0.1, 0.42, 0], [0.9, 0.18, 0.7]);
      add(car, box, neon.white, [0.96, 0.28, 0.26], [0.03, 0.06, 0.12]);
      add(car, box, neon.white, [0.96, 0.28, -0.26], [0.03, 0.06, 0.12]);
      // Tail lamps: without them a car sliding along the lane reads as sliding
      // sideways, because nothing says which end leads.
      add(car, box, neon.red, [-0.96, 0.28, 0.26], [0.03, 0.05, 0.1]);
      add(car, box, neon.red, [-0.96, 0.28, -0.26], [0.03, 0.05, 0.1]);
      car.userData.blinker = add(car, box, neon.amber, [-0.4, 0.4, 0.42], [0.05, 0.05, 0.05]);
      car.position.set(2 + index * 5, 0, 9.6 + (index % 2) * 0.9);
      car.userData.speed = entry.speed / 6;
      node.add(car);
      cars.push(car);
    });
    node.userData.cars = cars;
    node.userData.kind = "traffic";
    return node;
  }

  /** Pedestrians: capsules that walk the promenade and turn at the end. */
  function pedestrians(chunk) {
    const node = group();
    const walkers = [];
    for (let index = 0; index < Math.min(6, chunk.peds.length); index += 1) {
      const walker = group();
      const color = chunk.peds[index].shirt || "#38e1ff";
      add(walker, new THREE.CapsuleGeometry(0.14, 0.34, 5, 10), mat(new THREE.Color(color).getHex(), { roughness: 0.8 }), [0, 0.42, 0]);
      add(walker, new THREE.SphereGeometry(0.11, 10, 8), palette.canvas, [0, 0.74, 0]);
      walker.position.set(1 + index * 2.3, 0, 7.6 + (index % 3) * 0.8);
      walker.userData.dir = index % 2 ? 1 : -1;
      walker.userData.phase = index * 0.9;
      node.add(walker);
      walkers.push(walker);
    }
    node.userData.walkers = walkers;
    node.userData.kind = "pedestrians";
    return node;
  }

  /**
   * Re-seed a street node without rebuilding it. A pool of cars and walkers that
   * outlives a seed change is the difference between "the city changed" and
   * "the city was disposed and re-created while you were looking at it".
   */
  function retune(node, chunk) {
    if (node.userData.kind === "traffic") {
      (node.userData.cars || []).forEach((car, index) => {
        const lane = chunk.traffic[index] || chunk.traffic[0];
        car.userData.speed = lane ? lane.speed / 6 : 8 / 6;
        car.visible = Boolean(lane);
      });
    } else if (node.userData.kind === "pedestrians") {
      (node.userData.walkers || []).forEach((walker, index) => {
        const ped = chunk.peds[index] || chunk.peds[0];
        walker.visible = Boolean(ped);
        const shirt = walker.children[0]?.material;
        if (ped && ped.shirt && shirt) shirt.color.set(ped.shirt);
      });
    }
    return node;
  }

  /* -------------------------------------------------------------------------
     The living layer.

     `traffic` and `pedestrians` above are the room's own promenade: three cars
     and six walkers hand-placed for the street outside the penthouse. This is
     the district: every sector the engine's population generated, drawn in
     instanced passes so a hundred people cost the same handful of draw calls as
     one.

     Each body is four instanced meshes (torso, head, hair, two legs) with a
     per-instance colour, and the walk is a matrix update rather than a skeleton:
     a hip swing, a shoulder bob and two legs out of phase is enough silhouette
     at street distance, and it keeps the crowd on one skin per material instead
     of one skinned mesh per person.
     ------------------------------------------------------------------------- */

  const CROWD_CAP = 180;
  const CAR_CAP = 64;
  const PROP_CAP = 160;

  /** A white standard material an instance colour can tint. `owned` marks the
   *  ones the crowd built, so a rebuild disposes those and not the shared
   *  palette materials the rest of the kit still points at. */
  const tintable = (roughness = 0.8, metalness = 0.03) => {
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness, metalness });
    material.userData.owned = true;
    return material;
  };

  /* -------------------------------------------------------------------------
     The crowd, rigged.

     A person is a skinned mesh with a mixer, not a set of limb parts: a street
     of people has to read as people, and the rig is the only thing that makes a
     walk look like a walk. That costs draw calls and animation time, so the
     cost is bounded in two places — a hard cap on how many rigs stand in the
     ring, and an LOD that animates the walkers near the camera while distant
     ones hold their pose. `crowdFallback` below is the old instanced silhouette
     and is reached only when the manifest's characters did not load; it is named
     that way so `stats()` can tell a review which one is standing in the street.
     ------------------------------------------------------------------------- */
  const RIGGED_CAP = 48;
  const RIG_DETAIL = 42;   // metres: inside this a walker's mixer runs
  const WALK_FADE = 0.18;  // seconds — the cross-fade the brief asks for

  /** A cloned material with a per-walker hue and brightness. */
  function tintMaterial(THREE_, material, hue, brightness) {
    if (!material) return material;
    const clone = material.clone();
    if (clone.color) {
      clone.color.multiplyScalar(brightness);
      clone.color.offsetHSL(hue, 0, 0);
    }
    clone.userData = { ...(clone.userData || {}), owned: true };
    return clone;
  }

  function crowd(npcs, { cap = CROWD_CAP, lod = 2, rigs = null, cloneSkeleton = null, clear = null } = {}) {
    // The loader hands back `{ row, gltf }`; the kit wants `{ scene, animations }`.
    // Accepting both here is what stops a silent mismatch building a crowd of
    // zero walkers while every layer reports the rigged path (that happened).
    const sources = (Array.isArray(rigs) ? rigs : [])
      .map((entry) => {
        if (entry?.gltf?.scene) return { scene: entry.gltf.scene, animations: entry.gltf.animations || [] };
        if (entry?.scene) return { scene: entry.scene, animations: entry.animations || [] };
        return null;
      })
      .filter(Boolean);
    if (!sources.length || typeof cloneSkeleton !== "function") {
      return crowdFallback(npcs, { cap, lod });
    }
    const node = group();
    const list = (npcs || []).slice(0, Math.min(cap, RIGGED_CAP));
    const walkers = [];
    node.userData = { kind: "crowd", count: 0, rigged: true, rigs: sources.length, walkers, update() {}, dispose() {} };
    if (!list.length) return node;

    const bounds = new THREE.Box3();
    const size = new THREE.Vector3();
    // Deterministic per-walker look: one seed, one crowd, reproducible frames.
    let state = 0x9e3779b9;
    const random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    };

    let heldBack = 0;
    for (let index = 0; index < list.length; index += 1) {
      const npc = list[index];
      const rig = sources[index % sources.length];
      if (!rig?.scene) continue;
      // A walker standing on the spawn is a wall of skin in the first frame: the
      // capture camera sits at eye height, so a body half a metre away fills it.
      // The roster keeps its walker; the street just does not draw it there.
      if (clear && Math.hypot(npc.x - clear.x, npc.z - clear.z) < clear.radius) { heldBack += 1; continue; }
      const body = cloneSkeleton(rig.scene);
      // Height and soles: the clone keeps its rig's proportions, so only the
      // wrapper is scaled and lifted until min.y sits exactly on the pavement.
      bounds.setFromObject(body);
      bounds.getSize(size);
      if (!(size.y > 0)) continue;
      const wanted = 1.7 * (npc.appearance?.scale || 1);
      body.scale.multiplyScalar(wanted / size.y);
      body.updateMatrixWorld(true);
      bounds.setFromObject(body);
      body.position.y -= bounds.min.y;

      const hue = random() * 0.14 - 0.07;
      const brightness = 0.86 + random() * 0.28;
      body.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        object.material = Array.isArray(object.material)
          ? object.material.map((material) => tintMaterial(THREE, material, hue, brightness))
          : tintMaterial(THREE, object.material, hue, brightness);
      });

      const holder = new THREE.Group();
      holder.add(body);
      holder.position.set(npc.x, 0, npc.z);
      holder.rotation.y = Number.isFinite(npc.yaw) ? npc.yaw : 0;
      node.add(holder);

      const mixer = new THREE.AnimationMixer(body);
      const clips = rig.animations || [];
      const pick = (pattern, fallbackIndex) => clips.find((clip) => pattern.test(clip.name || "")) || clips[fallbackIndex];
      const idleClip = pick(/idle/i, 0);
      // Not every CC0 body ships a walk cycle: the toon-shooter set has Idle and
      // Run but no Walk at all. Retiming Run to 0.6x is a walking pace, and it
      // beats standing still or skipping the body — the clip is the fallback,
      // the skeleton is not.
      const walkClip = clips.find((clip) => /walk(?!jump)/i.test(clip.name || ""));
      const runClip = clips.find((clip) => /run/i.test(clip.name || ""));
      const motionClip = walkClip || runClip || idleClip;
      const idle = idleClip ? mixer.clipAction(idleClip) : null;
      if (idle) { idle.play(); idle.setEffectiveWeight(1); }
      const walk = motionClip && motionClip !== idleClip ? mixer.clipAction(motionClip) : null;
      if (walk) {
        // Retime only the borrowed clip: a real Walk plays at its authored speed.
        if (!walkClip && runClip) walk.timeScale = 0.6;
        walk.play();
        walk.setEffectiveWeight(0);
      }

      walkers.push({
        holder, mixer, idle, walk,
        anchorX: npc.x, anchorZ: npc.z,
        yaw: Number.isFinite(npc.yaw) ? npc.yaw : 0,
        speed: Math.max(0, Number(npc.speed) || 0),
        span: Math.max(0.6, Number(npc.span) || 2),
        phase: index * 1.7,
        moving: false,
        near: true,
      });
    }

    node.userData.count = walkers.length;
    node.userData.heldBack = heldBack;
    // The nearest drawn walker to a point, so a gate can assert the spawn is not
    // occupied instead of trusting that the roster changed.
    node.userData.nearestTo = (x, z) => walkers.reduce(
      (min, walker) => Math.min(min, Math.hypot((walker.anchorX ?? walker.holder.position.x) - x, (walker.anchorZ ?? walker.holder.position.z) - z)),
      Infinity,
    );
    node.userData.dispose = () => {
      for (const walker of walkers) {
        walker.mixer.stopAllAction();
        walker.holder.traverse((object) => {
          if (!object.isMesh) return;
          object.geometry?.dispose?.();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material?.dispose?.());
        });
      }
    };

    function update(dt, now, camera) {
      const time = Number.isFinite(now) ? now : 0;
      const eye = camera?.position || null;
      for (const walker of walkers) {
        const distance = eye ? Math.hypot(walker.anchorX - eye.x, walker.anchorZ - eye.z) : 0;
        const near = distance < RIG_DETAIL;
        const moving = walker.speed > 0.05;
        const travel = moving ? Math.sin(time * (0.5 + (walker.speed / 1.4) * 0.9) + walker.phase) * walker.span : 0;
        walker.holder.position.set(
          walker.anchorX + Math.sin(walker.yaw) * travel,
          0,
          walker.anchorZ + Math.cos(walker.yaw) * travel,
        );
        if (moving !== walker.moving) {
          // One 0.18 s cross-fade per transition, and only when the walker
          // actually changes state: fading every frame is a mixer that never
          // settles, which looks like a limp.
          if (walker.walk && walker.idle) {
            if (moving) { walker.walk.reset().fadeIn(WALK_FADE).play(); walker.idle.fadeOut(WALK_FADE); }
            else { walker.idle.reset().fadeIn(WALK_FADE).play(); walker.walk.fadeOut(WALK_FADE); }
          }
          walker.moving = moving;
        }
        // LOD: past the detail band the pose is held and the mixer is skipped,
        // so the animation budget goes to the people the visitor can read.
        walker.near = near;
        if (near) walker.mixer.update(dt);
      }
    }

    node.userData.update = update;
    update(0, 0);
    return node;
  }

  /**
   * The instanced silhouette, kept as the named fallback: a pig-dressed head, a
   * torso and out-of-phase limbs. Used only when no rigged character loaded.
   * `update(dt, now)` walks them: a ping-pong patrol along their facing keeps
   * everyone inside their own sector, so a walker never wanders into a wall the
   * streamer has already dropped.
   */
  function crowdFallback(npcs, { cap = CROWD_CAP, lod = 2 } = {}) {
    const node = group();
    const npcLod = lod;
    const list = (npcs || []).slice(0, cap);
    const count = list.length;
    node.userData = { kind: "crowd", count, update() {} };
    if (!count) return node;

    const torsoGeo = new THREE.CapsuleGeometry(0.17, 0.34, 4, 8);
    const headGeo = new THREE.SphereGeometry(0.115, 10, 8);
    const hairGeo = new THREE.SphereGeometry(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const legGeo = new THREE.BoxGeometry(0.09, 0.42, 0.1);
    const armGeo = new THREE.BoxGeometry(0.07, 0.34, 0.08);
    const torso = new THREE.InstancedMesh(torsoGeo, tintable(0.78), count);
    const head = new THREE.InstancedMesh(headGeo, tintable(0.62, 0.02), count);
    const hair = new THREE.InstancedMesh(hairGeo, tintable(0.9), count);
    const legs = new THREE.InstancedMesh(legGeo, tintable(0.86), count * 2);
    // Arms are the same box as a leg in a different colour: at street distance
    // the swing is the whole read, not the elbow.
    const arms = new THREE.InstancedMesh(armGeo, tintable(0.8), count * 2);
    const meshes = [torso, head, hair, legs, arms];
    for (const mesh of meshes) {
      // One mesh spans the ring, so culling it as a unit would only ever remove
      // the crowd while the visitor is looking at it.
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      node.add(mesh);
    }

    /**
     * The walk state, struct-of-arrays. One packed attribute per field means the
     * draw loop reads a `Float32Array` index rather than chasing a property per
     * walker per part, and the whole set is laid out the way it is consumed.
     */
    const anchorX = new Float32Array(count);
    const anchorZ = new Float32Array(count);
    const yaws = new Float32Array(count);
    const speeds = new Float32Array(count);
    const spans = new Float32Array(count);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let index = 0; index < count; index += 1) {
      const npc = list[index];
      anchorX[index] = npc.x;
      anchorZ[index] = npc.z;
      yaws[index] = Number.isFinite(npc.yaw) ? npc.yaw : 0;
      speeds[index] = Math.max(0, Number(npc.speed) || 0);
      spans[index] = Math.max(0.6, Number(npc.span) || 2);
      scales[index] = npc.appearance?.scale || 1;
      phases[index] = index * 1.7;
    }

    const colour = new THREE.Color();
    for (let index = 0; index < count; index += 1) {
      const look = list[index].appearance || {};
      torso.setColorAt(index, colour.set(look.topTone || "#38e1ff"));
      head.setColorAt(index, colour.set(look.skinTone || "#c99a72"));
      hair.setColorAt(index, colour.set(look.hairTone || "#14100d"));
      legs.setColorAt(index * 2, colour.set(look.bottomTone || "#1b2230"));
      legs.setColorAt(index * 2 + 1, colour.set(look.bottomTone || "#1b2230"));
      arms.setColorAt(index * 2, colour.set(look.topTone || "#38e1ff"));
      arms.setColorAt(index * 2 + 1, colour.set(look.topTone || "#38e1ff"));
    }
    for (const mesh of meshes) {
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    // The instance matrices themselves are the draw's write target: the loop
    // composes into these arrays directly instead of setting through a Matrix4.
    const torsoOut = torso.instanceMatrix.array;
    const headOut = head.instanceMatrix.array;
    const hairOut = hair.instanceMatrix.array;
    const legsOut = legs.instanceMatrix.array;
    const armsOut = arms.instanceMatrix.array;

    // Detail bands, in world units, from the engine's own budgets rather than
    // from numbers tuned here: past the hair band a head is a dot with a dot on
    // top, and past the limb band the walk is a slide anyway. Hiding is a zero
    // scale, so it costs nothing but the matrix write it already made.
    const HAIR_DISTANCE = LOD_DETAIL.hair;
    const LEG_DISTANCE = detailDistance("limbs", npcLod);
    // Detail leaves over a few metres rather than snapping off at the band: a
    // crowd that pops out of its limbs in unison reads as a bug, and a fade
    // costs the same matrix write it was already making.
    const HAIR_FADE = 4;
    const LEG_FADE = 6;

    function update(dt, now, camera) {
      const time = Number.isFinite(now) ? now : 0;
      const eye = camera?.position || null;
      for (let index = 0; index < count; index += 1) {
        const distance = eye ? Math.hypot(anchorX[index] - eye.x, anchorZ[index] - eye.z) : 0;
        const hairFade = Math.max(0, Math.min(1, (HAIR_DISTANCE + HAIR_FADE - distance) / HAIR_FADE));
        const limbFade = Math.max(0, Math.min(1, (LEG_DISTANCE + LEG_FADE - distance) / LEG_FADE));
        const speed = speeds[index];
        const yaw = yaws[index];
        const phase = phases[index];
        const s = scales[index];
        const hairScale = s * hairFade;
        const limbScale = s * limbFade;
        const moving = speed > 0.05;
        const stride = moving ? speed / 1.4 : 0;
        // A walker standing still still breathes; one patrolling swings between
        // its anchor and the end of its span.
        const swing = Math.sin(time * (0.5 + stride * 0.9) + phase);
        const travel = moving ? swing * spans[index] : 0;
        const x = anchorX[index] + Math.sin(yaw) * travel;
        const z = anchorZ[index] + Math.cos(yaw) * travel;
        const bob = 0.014 + Math.abs(Math.sin(time * 3.4 + phase)) * 0.018;
        const lean = Math.min(0.12, stride * 0.06);
        const cos = Math.cos(yaw);
        const sin = Math.sin(yaw);

        const torsoAt = index * 16;
        writeInstanceMatrix(torsoOut, torsoAt, x, (0.42 + bob) * s, z, yaw, s, lean);
        writeInstanceMatrix(headOut, torsoAt, x, (1.13 + bob) * s, z, yaw, s);
        writeInstanceMatrix(hairOut, torsoAt, x, (1.15 + bob) * s, z, yaw, hairScale);

        const step = Math.sin(time * (3 + stride * 5) + phase) * (0.18 + stride * 0.34);
        for (let side = 0; side < 2; side += 1) {
          const at = (index * 2 + side) * 16;
          const sign = side === 0 ? 1 : -1;
          const offset = 0.09 * sign;
          writeInstanceMatrix(legsOut, at, x + cos * offset, (0.21 + bob * 0.5) * s, z - sin * offset, yaw, limbScale, step * sign);
          // An arm swings against the leg on the same side: that opposition is
          // what makes a walk read as a walk from behind.
          const shoulder = 0.26 * -sign;
          writeInstanceMatrix(armsOut, at, x + cos * shoulder, (0.94 + bob) * s, z - sin * shoulder, yaw, limbScale, -step * 0.8 * sign, 0.08 * sign);
        }
      }
      torso.instanceMatrix.needsUpdate = true;
      head.instanceMatrix.needsUpdate = true;
      hair.instanceMatrix.needsUpdate = true;
      legs.instanceMatrix.needsUpdate = true;
      arms.instanceMatrix.needsUpdate = true;
    }

    node.userData.update = update;
    update(0, 0);
    return node;
  }

  /** Parts of the street car, measured once.
   *
   *  Every mesh of a loaded model, with its transform relative to the car's own
   *  root, so one `InstancedMesh` per part can place the whole street. The model
   *  is *cloned*: the car the coupe is wearing stays exactly where it was, and a
   *  rebuild costs a walk of the scene, not a second download. The fitted
   *  transform travels with every part — scale, ride height and centring were
   *  decided once, by the fitter. A scene with no meshes is no model at all, and
   *  the caller keeps the boxes.
   */
  function carParts(source) {
    if (!source || typeof source.clone !== "function") return null;
    const root = source.clone(true);
    root.updateMatrixWorld(true);
    const parts = [];
    root.traverse((object) => {
      if (!object.isMesh || !object.geometry) return;
      parts.push({ mesh: null, geometry: object.geometry, material: object.material, local: object.matrixWorld.clone() });
    });
    return parts.length ? parts : null;
  }

  /**
   * Vehicles, from population data: body, cabin, headlights, tail lamps.
   *
   * The body is the manifest's CC0 car when one arrived: each of its parts
   * becomes one `InstancedMesh` for the whole street, so the traffic costs the
   * model's own draw calls — which is the only reason it was ever boxes. A
   * street with no model keeps the boxes; a load failure is a downgrade rather
   * than an empty lane.
   *
   * A cruising car patrols its lane; a parked one is a matrix set once per frame
   * with zero speed, which is the same cost and one less branch.
   */
  function trafficField(cars, { cap = CAR_CAP, model = null } = {}) {
    const node = group();
    const list = (cars || []).slice(0, cap);
    const count = list.length;
    const parts = count ? carParts(model?.gltf?.scene) : null;
    node.userData = {
      kind: "trafficField",
      count,
      // Which body the street is drawn with, so a review can see it without a
      // screenshot: "model" or "boxes".
      body: parts ? "model" : "boxes",
      parts: parts ? parts.length : 0,
      draws: 0,
      update() {},
    };
    if (!count) return node;

    // The model carries its own wheels, glass and bodywork, so the street's own
    // lamps and the driver's capsule are all it still builds by hand.
    const lampGeo = new THREE.BoxGeometry(0.09, 0.08, 0.16);
    const head = new THREE.InstancedMesh(lampGeo, neon.white, count * 2);
    const tail = new THREE.InstancedMesh(lampGeo, neon.red, count * 2);

    const bodies = [];
    if (parts) {
      const paint = new THREE.Color();
      for (const part of parts) {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, count);
        // Shared geometry and materials: a traffic rebuild disposes the instance
        // buffers, never the model the coupe is still wearing.
        mesh.userData.shared = true;
        for (let index = 0; index < count; index += 1) {
          mesh.setColorAt(index, paint.set(list[index].paint || "#c8d2e0"));
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        node.add(mesh);
        bodies.push(mesh);
        part.mesh = mesh;
        // The buffer the per-frame compose writes into, resolved once rather
        // than property-walked per car per frame.
        part.out = mesh.instanceMatrix.array;
      }
    } else {
      const bodyGeo = new THREE.BoxGeometry(1.9, 0.52, 0.9);
      const cabinGeo = new THREE.BoxGeometry(1.05, 0.36, 0.8);
      const body = new THREE.InstancedMesh(bodyGeo, tintable(0.32, 0.55), count);
      const cabin = new THREE.InstancedMesh(cabinGeo, palette.glass, count);
      const colour = new THREE.Color();
      for (let index = 0; index < count; index += 1) {
        body.setColorAt(index, colour.set(list[index].paint || "#c8d2e0"));
      }
      if (body.instanceColor) body.instanceColor.needsUpdate = true;
      for (const mesh of [body, cabin]) {
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        node.add(mesh);
        bodies.push(mesh);
      }
    }

    // Occupants: a torso and a head in the driver's seat. A cruising car with an
    // empty cabin is the tell that traffic is scenery, and it is visible from the
    // pavement long before the car itself is.
    const occupantGeo = new THREE.CapsuleGeometry(0.15, 0.3, 3, 8);
    const occupants = new THREE.InstancedMesh(occupantGeo, tintable(0.7), count);
    occupants.frustumCulled = false;
    occupants.castShadow = false;
    occupants.receiveShadow = false;
    const occupantColour = new THREE.Color();
    for (let index = 0; index < count; index += 1) {
      occupants.setColorAt(index, occupantColour.set(list[index].driver ? "#3b2a22" : "#20242c"));
    }
    if (occupants.instanceColor) occupants.instanceColor.needsUpdate = true;
    for (const mesh of [head, tail, occupants]) {
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      node.add(mesh);
    }

    // Same struct-of-arrays layout as the crowd: one packed attribute per field,
    // so the per-frame loop indexes arrays instead of chasing per-car objects.
    const anchorX = new Float32Array(count);
    const anchorZ = new Float32Array(count);
    const yaws = new Float32Array(count);
    const speeds = new Float32Array(count);
    const spans = new Float32Array(count);
    const phases = new Float32Array(count);
    const seated = new Uint8Array(count);
    for (let index = 0; index < count; index += 1) {
      const car = list[index];
      anchorX[index] = car.x;
      anchorZ[index] = car.z;
      yaws[index] = Number.isFinite(car.yaw) ? car.yaw : 0;
      speeds[index] = Math.max(0, Number(car.speed) || 0);
      spans[index] = 6 + (index % 4) * 2.4;
      phases[index] = index * 2.1;
      seated[index] = car.driver ? 1 : 0;
    }

    // Direct instance-buffer writes, the same path the crowd takes. The box body
    // and cabin only exist on the fallback, so their arrays only exist there too.
    const bodyOut = parts ? null : bodies[0].instanceMatrix.array;
    const cabinOut = parts ? null : bodies[1].instanceMatrix.array;
    const headOut = head.instanceMatrix.array;
    const tailOut = tail.instanceMatrix.array;
    const occupantsOut = occupants.instanceMatrix.array;
    // A model part's matrix is its own place inside the car, so placing the
    // street is one compose per part per car. Both scratch matrices are allocated
    // here rather than in the frame.
    const carMatrix = new THREE.Matrix4();
    const placed = new THREE.Matrix4();
    /** Turn the fitted car onto the direction it travels: its nose is +X and the
     *  lane's forward is (sin yaw, cos yaw), so +X maps onto that at yaw − π/2. */
    const heading = (yaw) => yaw - Math.PI / 2;

    function update(dt, now) {
      const time = Number.isFinite(now) ? now : 0;
      for (let index = 0; index < count; index += 1) {
        const yaw = yaws[index];
        const speed = speeds[index];
        const moving = speed > 0.2;
        const travel = moving ? Math.sin(time * (0.18 + speed / 42) + phases[index]) * spans[index] : 0;
        const sin = Math.sin(yaw);
        const cos = Math.cos(yaw);
        const x = anchorX[index] + sin * travel;
        const z = anchorZ[index] + cos * travel;
        const at = index * 16;
        if (parts) {
          carMatrix.makeRotationY(heading(yaw));
          carMatrix.setPosition(x, 0, z);
          for (const part of parts) {
            placed.multiplyMatrices(carMatrix, part.local);
            // Straight into the part's instance buffer, the same path the crowd
            // and the box body take: `setMatrixAt` per part per car is the copy
            // `check:craft` exists to refuse.
            placed.toArray(part.out, at);
          }
        } else {
          writeInstanceMatrix(bodyOut, at, x, 0.34, z, yaw, 1);
          writeInstanceMatrix(cabinOut, at, x, 0.72, z, yaw, 1);
        }

        // The seat is the prefab's own offset, rotated into the car's frame —
        // the same numbers the DataModel seats its driver with. An empty car
        // parks its occupant below the road rather than drawing a ghost driver.
        if (seated[index]) {
          writeInstanceMatrix(occupantsOut, at, x - 0.34 * cos + 0.08 * sin, 0.98, z + 0.34 * sin + 0.08 * cos, yaw, 1);
        } else {
          writeInstanceMatrix(occupantsOut, at, x, -4, z, yaw, 1);
        }
        for (let side = 0; side < 2; side += 1) {
          const offset = side === 0 ? 0.27 : -0.27;
          const lampAt = (index * 2 + side) * 16;
          writeInstanceMatrix(headOut, lampAt, x + sin * 0.92, 0.36, z + cos * offset, yaw, 1);
          writeInstanceMatrix(tailOut, lampAt, x - sin * 0.92, 0.36, z + cos * offset, yaw, 1);
        }
      }
      for (const mesh of bodies) mesh.instanceMatrix.needsUpdate = true;
      head.instanceMatrix.needsUpdate = true;
      tail.instanceMatrix.needsUpdate = true;
      occupants.instanceMatrix.needsUpdate = true;
    }

    node.userData.draws = node.children.filter((child) => child.isInstancedMesh).length;
    node.userData.update = update;
    update(0, 0);
    return node;
  }

  /** Per-kind silhouettes: [width, height, depth], so one box pass is a bench, a
   *  container and a bus shelter without a builder per prop. */
  const STREET_BOX = {
    bench: [1.4, 0.44, 0.46],
    busstop: [2.2, 2.1, 0.9],
    container: [2.6, 2.5, 2.4],
    barrier: [1.6, 0.72, 0.42],
    dumpster: [1.3, 0.9, 0.82],
    vending: [0.9, 1.9, 0.62],
  };

  const STREET_POST = {
    streetlamp: [2.9, 0.07],
    trafficlight: [2.5, 0.08],
    parkingmeter: [1.25, 0.05],
    hydrant: [0.55, 0.11],
    bollard: [0.9, 0.08],
  };

  /**
   * Street furniture, instanced by silhouette family: plants, posts, boxes and
   * cones. Eight draw calls for every bench, lamp, container and palm in the
   * ring, which is the only reason a district this dense is affordable.
   */
  function streetProps(props, { cap = PROP_CAP } = {}) {
    const node = group();
    const list = (props || []).slice(0, cap);
    node.userData = { kind: "streetProps", count: list.length };
    if (!list.length) return node;

    const plants = list.filter((prop) => prop.kind === "palm" || prop.kind === "planter");
    const posts = list.filter((prop) => STREET_POST[prop.kind]);
    const boxes = list.filter((prop) => STREET_BOX[prop.kind]);
    const cones = list.filter((prop) => prop.kind === "cone");
    const dummy = new THREE.Object3D();

    function instance(geometry, material, entries, place) {
      if (!entries.length) return null;
      const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      entries.forEach((entry, index) => {
        place(dummy, entry, index);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      node.add(mesh);
      return mesh;
    }

    // Palms: trunk plus a crown of six blades drawn as one flattened cone ring.
    instance(new THREE.CylinderGeometry(0.06, 0.1, 2.2, 7), palette.wood, plants, (dummy2, prop) => {
      dummy2.position.set(prop.x, 1.1 * (prop.scale || 1), prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.setScalar(prop.scale || 1);
    });
    instance(new THREE.ConeGeometry(0.95, 0.55, 7), palette.green, plants, (dummy2, prop) => {
      dummy2.position.set(prop.x, 2.32 * (prop.scale || 1), prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.set(prop.scale || 1, (prop.scale || 1) * 0.8, prop.scale || 1);
    });

    instance(new THREE.CylinderGeometry(0.05, 0.07, 1, 6), palette.steel, posts, (dummy2, prop) => {
      const [height, radius] = STREET_POST[prop.kind];
      dummy2.position.set(prop.x, (height / 2) * (prop.scale || 1), prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.set(radius / 0.05, height * (prop.scale || 1), radius / 0.05);
    });
    instance(new THREE.SphereGeometry(0.12, 8, 6), neon.white, posts, (dummy2, prop) => {
      const [height] = STREET_POST[prop.kind];
      dummy2.position.set(prop.x, (height + 0.05) * (prop.scale || 1), prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.setScalar(prop.kind === "hydrant" ? 1.2 : 0.9);
    });

    instance(box, palette.concrete, boxes, (dummy2, prop) => {
      const [w, h, d] = STREET_BOX[prop.kind];
      const s = prop.scale || 1;
      dummy2.position.set(prop.x, (h / 2) * s, prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.set(w * s, h * s, d * s);
    });
    instance(box, palette.steel, boxes, (dummy2, prop) => {
      const [w, h, d] = STREET_BOX[prop.kind];
      const s = prop.scale || 1;
      dummy2.position.set(prop.x, (h + 0.03) * s, prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.set(w * 1.02 * s, 0.06 * s, d * 1.02 * s);
    });

    instance(new THREE.ConeGeometry(0.16, 0.42, 8), neon.amber, cones, (dummy2, prop) => {
      dummy2.position.set(prop.x, 0.21, prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.setScalar(prop.scale || 1);
    });
    instance(box, palette.dark, cones, (dummy2, prop) => {
      dummy2.position.set(prop.x, 0.015, prop.z);
      dummy2.rotation.set(0, prop.yaw || 0, 0);
      dummy2.scale.set(0.3, 0.03, 0.3);
    });

    return node;
  }

  /**
   * The real town: `town/*.glb` buildings instanced from the chunk blocks.
   *
   * One `InstancedMesh` per (building model, mesh inside it), so a hundred
   * commercial blocks cost a handful of draw calls and still carry the kit's own
   * PBR materials. Slope comes from the block, the model and its yaw come from a
   * hash of `(worldSeed, sectorX, sectorZ, slotIndex)` — same seed, same street.
   */
  function instanceTown(models, chunks, { center = { x: 0, z: 0 }, scale = SKYLINE_SCALE, seed = 0 } = {}) {
    const node = group();
    const usable = (models || []).filter((model) => model?.gltf?.scene);
    if (!usable.length) {
      node.userData = { kind: "town", buildings: 0, slots: 0, draws: 0, dispose() {} };
      return node;
    }
    const slots = [];
    for (const chunk of chunks) {
      for (const block of chunk.blocks) {
        const x = (block.x + block.w / 2 - CHUNK_SIZE / 2) * scale;
        const z = (block.z + block.d / 2 - CHUNK_SIZE / 2) * scale;
        if (Math.hypot(x - center.x, z - center.z) < SKYLINE_HOLE) continue;
        // Deterministic from the world seed and the block's own position: the
        // same coordinates always give the same building, always the same way up.
        const hash = ((block.x * 73856093) ^ (block.z * 19349663) ^ seed) >>> 0;
        slots.push({ x, z, wanted: Math.max(3, block.height * 1.6), yaw: ((hash % 628) / 100) * Math.PI * 0.5, model: hash % usable.length });
      }
    }
    if (!slots.length) {
      node.userData = { kind: "town", buildings: 0, slots: 0, draws: 0, dispose() {} };
      return node;
    }

    const matrix = new THREE.Matrix4();
    const local = new THREE.Matrix4();
    const dummy = new THREE.Object3D();
    const owned = [];
    let draws = 0;
    usable.forEach((model, modelIndex) => {
      const mine = slots.filter((slot) => slot.model === modelIndex);
      if (!mine.length) return;
      model.gltf.scene.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model.gltf.scene);
      const size = new THREE.Vector3();
      bounds.getSize(size);
      const height = size.y || 1;
      const meshes = [];
      model.gltf.scene.traverse((object) => {
        if (object.isMesh && object.geometry) meshes.push(object);
      });
      for (const object of meshes) {
        const instanced = new THREE.InstancedMesh(object.geometry, object.material, mine.length);
        instanced.castShadow = false;
        instanced.receiveShadow = false;
        // One mesh spans the whole ring, so culling it as a unit would only ever
        // remove the town while the visitor is looking at it.
        instanced.frustumCulled = false;
        mine.forEach((slot, index) => {
          const s = slot.wanted / height;
          dummy.position.set(slot.x, bounds.min.y * s, slot.z);
          dummy.rotation.set(0, slot.yaw, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          // The mesh's own place inside the model, then the slot's place in the
          // world: the kit is a scene of parts, not a single centred blob.
          local.copy(object.matrixWorld);
          matrix.multiplyMatrices(dummy.matrix, local);
          instanced.setMatrixAt(index, matrix);
        });
        instanced.instanceMatrix.needsUpdate = true;
        node.add(instanced);
        owned.push(instanced);
        draws += 1;
      }
    });

    node.userData = {
      kind: "town",
      buildings: usable.length,
      slots: slots.length,
      draws,
      dispose() {
        owned.forEach((mesh) => mesh.dispose?.());
      },
    };
    return node;
  }

  return {
    asset,
    skyline,
    traffic,
    pedestrians,
    retune,
    crowd,
    crowdFallback,
    instanceTown,
    trafficField,
    streetProps,
    palette,
    neon,
    SKYLINE_SCALE,
  };
}
