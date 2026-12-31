// Static geometry batching for the penthouse. Fixed meshes are merged into one
// buffer per material and attribute layout, so the scene graph does not pay one
// draw call for every shelf, wall block or console. Moving roots are passed in
// `dynamic` and are never touched.
import * as THREE from "three";
import { bakedPlainMaterial } from "./static-bake.js";

function plainGeometry(geometry, matrix) {
  const g = geometry.clone();
  g.applyMatrix4(matrix);
  for (const name of Object.keys(g.attributes)) {
    const attr = g.attributes[name];
    if (!attr.isInterleavedBufferAttribute) continue;
    const values = new Float32Array(attr.count * attr.itemSize);
    for (let i = 0; i < attr.count; i += 1) {
      for (let c = 0; c < attr.itemSize; c += 1) values[i * attr.itemSize + c] = attr.getComponent(i, c);
    }
    g.setAttribute(name, new THREE.Float32BufferAttribute(values, attr.itemSize, attr.normalized));
  }
  return g;
}

function attributeSignature(geometry) {
  const attrs = Object.keys(geometry.attributes || {}).sort()
    .map((name) => {
      const a = geometry.attributes[name];
      return `${name}:${a.itemSize}:${a.normalized ? 1 : 0}:${a.array.constructor.name}`;
    });
  return `${geometry.index ? "indexed" : "plain"}|${attrs.join(",")}`;
}

function isKept(object, dynamic) {
  if (!dynamic || !dynamic.size) return false;
  for (let at = object; at; at = at.parent) {
    if (dynamic.has(at)) return true;
  }
  return false;
}

/** A mesh can join a static batch only when it has one material and plain
    static attributes. Instanced, skinned, point, line and shader meshes keep
    their own draw path. */
export function isBatchable(mesh, dynamic) {
  if (!mesh?.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || mesh.isPoints || mesh.isLine || mesh.isSprite) return false;
  if (Array.isArray(mesh.material) || !mesh.material) return false;
  if (mesh.material.isShaderMaterial || mesh.material.visible === false) return false;
  if (mesh.userData?.dynamic || isKept(mesh, dynamic)) return false;
  const geometry = mesh.geometry;
  if (!geometry?.attributes?.position) return false;
  if (geometry.morphAttributes && Object.keys(geometry.morphAttributes).length) return false;
  if (geometry.attributes.skinIndex || geometry.attributes.skinWeight) return false;
  return true;
}

function mergeParts(parts) {
  const first = parts[0];
  const indexed = Boolean(first.index);
  const geometry = new THREE.BufferGeometry();
  for (const name of Object.keys(first.attributes)) {
    const proto = first.attributes[name];
    const total = parts.reduce((sum, part) => sum + part.attributes[name].array.length, 0);
    const array = new proto.array.constructor(total);
    let offset = 0;
    for (const part of parts) {
      const source = part.attributes[name].array;
      array.set(source, offset);
      offset += source.length;
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(array, proto.itemSize, proto.normalized));
  }
  if (indexed) {
    const total = parts.reduce((sum, part) => sum + part.index.count, 0);
    const array = total > 65535 ? new Uint32Array(total) : new Uint16Array(total);
    let offset = 0;
    let base = 0;
    for (const part of parts) {
      const index = part.index.array;
      for (let i = 0; i < part.index.count; i += 1) array[offset + i] = index[i] + base;
      offset += part.index.count;
      base += part.attributes.position.count;
    }
    geometry.setIndex(new THREE.BufferAttribute(array, 1));
  }
  return geometry;
}

function mergeInto(root, meshes, { localRoot = null } = {}) {
  const rootInverse = localRoot ? localRoot.matrixWorld.clone().invert() : null;
  const buckets = new Map();
  for (const mesh of meshes) {
    const matrix = rootInverse
      ? new THREE.Matrix4().multiplyMatrices(rootInverse, mesh.matrixWorld)
      : mesh.matrixWorld;
    const geometry = plainGeometry(mesh.geometry, matrix);
    const signature = attributeSignature(geometry);
    // Keep the two lighting recipes separate until their colours are baked.
    // Then restore the original furniture bounds for frustum culling.
    const recipe = mesh.userData.bakeMode ?? "lit";
    const mode = recipe === "furniture" && mesh.material.isMeshBasicMaterial ? "uniform" : recipe;
    const key = `${mesh.material.uuid}|${signature}|${mode}`;
    if (!buckets.has(key)) buckets.set(key, { material: mesh.material, parts: [], mode });
    buckets.get(key).parts.push(geometry);
  }

  const merged = [];
  let failed = 0;
  for (const bucket of buckets.values()) {
    let geometry = null;
    try {
      geometry = bucket.parts.length === 1 ? bucket.parts[0] : mergeParts(bucket.parts);
    } catch (error) {
      failed += bucket.parts.length;
      if (typeof console !== "undefined") console.error("static batch merge failed:", error?.message || String(error));
      for (const part of bucket.parts) part.dispose();
      continue;
    }
    if (!geometry) {
      failed += bucket.parts.length;
      for (const part of bucket.parts) part.dispose();
      continue;
    }
    if (bucket.parts.length > 1) for (const part of bucket.parts) part.dispose();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, bucket.material);
    mesh.name = `static-batch-${merged.length}`;
    mesh.userData.bakeMode = bucket.mode;
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = true;
    merged.push(mesh);
  }
  for (const mesh of meshes) mesh.parent?.remove(mesh);
  for (const mesh of merged) root.add(mesh);
  return { merged: merged.length, failed };
}

/** Merge every static mesh under `root` into one buffer per material. Returns
    the draw-call and triangle counts before and after, so tests can guard the
    win. `dynamic` may hold any moving object; its whole subtree is skipped. */
/** Merge the child meshes of a fixed-relative group into one buffer per
    material, keeping the group transform. Instanced furniture and the moving
    home parts use this so equal materials share a draw instead of one per
    shape, without changing their real-time shaded material. */
export function mergeGroupByMaterial(group, { uniformBake = true } = {}) {
  group.updateMatrixWorld(true);
  const toLocal = group.matrixWorld.clone().invert();
  const meshes = [];
  const buckets = new Map();
  const folded = new Map();
  const canFold = (m, geometry) => (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial) &&
    !m.vertexColors && !geometry.attributes.color && !m.transparent && m.opacity === 1 && m.depthWrite &&
    !(m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b)) &&
    !Object.keys(m).some((key) => m[key]?.isTexture);
  const foldKey = (m) => {
    const base = [m.type, m.side, m.flatShading, m.toneMapped, m.fog, m.alphaTest, m.envMapIntensity];
    if (m.isMeshLambertMaterial) return `l:${base.join("|")}`;
    if (m.isMeshPhysicalMaterial) {
      const spec = m.specularColor ? m.specularColor.getHexString() : "-";
      const sheen = m.sheenColor ? m.sheenColor.getHexString() : "-";
      const atten = m.attenuationColor ? m.attenuationColor.getHexString() : "-";
      return `p:${[...base, m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.reflectivity, m.ior,
        m.specularIntensity, spec, m.sheen, m.sheenRoughness, sheen, m.transmission, m.thickness,
        m.attenuationDistance, atten, m.iridescence, m.iridescenceIOR, m.anisotropy, m.dispersion].join("|")}`;
    }
    return `s:${[...base, m.roughness, m.metalness].join("|")}`;
  };
  const foldedMaterial = (m, key) => {
    if (folded.has(key)) return folded.get(key);
    const common = { color: 0xffffff, side: m.side, flatShading: m.flatShading, toneMapped: m.toneMapped, fog: m.fog, vertexColors: true };
    let shared;
    if (m.isMeshLambertMaterial) shared = new THREE.MeshLambertMaterial(common);
    else if (m.isMeshPhysicalMaterial) shared = new THREE.MeshPhysicalMaterial({ ...common, roughness: m.roughness,
      metalness: m.metalness, clearcoat: m.clearcoat, clearcoatRoughness: m.clearcoatRoughness,
      reflectivity: m.reflectivity, ior: m.ior, specularIntensity: m.specularIntensity,
      specularColor: m.specularColor, sheen: m.sheen, sheenRoughness: m.sheenRoughness,
      sheenColor: m.sheenColor, transmission: m.transmission, thickness: m.thickness,
      attenuationDistance: m.attenuationDistance, attenuationColor: m.attenuationColor,
      iridescence: m.iridescence, iridescenceIOR: m.iridescenceIOR, anisotropy: m.anisotropy,
      dispersion: m.dispersion, envMapIntensity: m.envMapIntensity });
    else shared = new THREE.MeshStandardMaterial({ ...common, roughness: m.roughness, metalness: m.metalness, envMapIntensity: m.envMapIntensity });
    folded.set(key, shared);
    return shared;
  };
  group.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.userData?.dynamic) return;
    const m = mesh.material;
    if (Array.isArray(m) || !m || m.isShaderMaterial) return;
    meshes.push(mesh);
    const local = new THREE.Matrix4().multiplyMatrices(toLocal, mesh.matrixWorld);
    const geometry = plainGeometry(mesh.geometry, local);
    let material = m;
    let props = null;
    if (canFold(m, geometry)) {
      // Untextured prop materials differ only by base colour. Fold that colour
      // into vertex colours so one shared material covers the whole group; the
      // material stays live-lit, so conditional lights still reach it.
      props = foldKey(m);
      material = foldedMaterial(m, props);
      const count = geometry.attributes.position.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        colors[i * 3] = m.color.r;
        colors[i * 3 + 1] = m.color.g;
        colors[i * 3 + 2] = m.color.b;
      }
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    }
    const materialKey = props ? `fold:${props}` : [m.type, m.color?.getHexString(), m.map?.uuid, m.normalMap?.uuid,
      m.roughnessMap?.uuid, m.roughness, m.metalness, m.opacity, m.transparent, m.depthWrite,
      m.emissive?.getHexString(), m.emissiveIntensity].join("|");
    const key = `${materialKey}|${attributeSignature(geometry)}`;
    if (!buckets.has(key)) buckets.set(key, { material, parts: [] });
    buckets.get(key).parts.push(geometry);
  });
  if (meshes.length < 2) {
    for (const bucket of buckets.values()) for (const part of bucket.parts) part.dispose();
    return { before: meshes.length, after: meshes.length };
  }
  for (const mesh of meshes) mesh.parent?.remove(mesh);
  let after = 0;
  for (const bucket of buckets.values()) {
    let geometry = null;
    try {
      geometry = bucket.parts.length === 1 ? bucket.parts[0] : mergeParts(bucket.parts);
    } catch {
      for (const part of bucket.parts) part.dispose();
      continue;
    }
    if (bucket.parts.length > 1) for (const part of bucket.parts) part.dispose();
    if (!geometry) continue;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, bucket.material);
    mesh.matrixAutoUpdate = false;
    // Moving groups need stable colour. Fixed furniture can bake world-space light once.
    mesh.userData.bakeMode = uniformBake ? "uniform" : "furniture";
    group.add(mesh);
    after += 1;
  }
  return { before: meshes.length, after };
}

/** Expand opaque static InstancedMeshes into world-space meshes so the
    post-bake merge can fold them into shared material buffers. Transparent
    instances (contact shadows) and per-frame driven instances are skipped. */
export function collapseStaticInstances(root, { dynamic = new Set(), bakedCache = new Map() } = {}) {
  root.updateMatrixWorld(true);
  const list = [];
  root.traverse((mesh) => {
    if (!mesh.isInstancedMesh) return;
    if (isKept(mesh, dynamic)) return;
    const m = mesh.material;
    if (!m || Array.isArray(m) || m.transparent || m.isShaderMaterial) return;
    if (mesh.userData?.dynamic || mesh.frustumCulled === false) return;
    list.push(mesh);
  });
  let before = 0;
  let instances = 0;
  for (const mesh of list) {
    const instanceCount = mesh.count;
    before += 1;
    instances += instanceCount;
    const parts = [];
    const local = new THREE.Matrix4();
    const world = new THREE.Matrix4();
    const instanceColor = mesh.instanceColor;
    for (let i = 0; i < instanceCount; i += 1) {
      mesh.getMatrixAt(i, local);
      world.multiplyMatrices(mesh.matrixWorld, local);
      const part = plainGeometry(mesh.geometry, world);
      if (instanceColor) {
        const total = part.attributes.position.count;
        const tint = new Float32Array(total * 3);
        const r = instanceColor.getX(i);
        const g = instanceColor.getY(i);
        const b = instanceColor.getZ(i);
        for (let v = 0; v < total; v += 1) {
          tint[v * 3] = r;
          tint[v * 3 + 1] = g;
          tint[v * 3 + 2] = b;
        }
        part.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
      }
      parts.push(part);
    }
    let geometry = null;
    try {
      geometry = parts.length === 1 ? parts[0] : mergeParts(parts);
    } catch {
      for (const part of parts) part.dispose();
      continue;
    }
    if (parts.length > 1) for (const part of parts) part.dispose();
    let material = mesh.material;
    if (material.isMeshBasicMaterial && !material.map && !material.transparent) {
      const vertexCount = geometry.attributes.position.count;
      const source = geometry.attributes.color;
      const colors = new Float32Array(vertexCount * 3);
      const c = material.color;
      for (let i = 0; i < vertexCount; i += 1) {
        colors[i * 3] = c.r * (source ? source.getX(i) : 1);
        colors[i * 3 + 1] = c.g * (source ? source.getY(i) : 1);
        colors[i * 3 + 2] = c.b * (source ? source.getZ(i) : 1);
      }
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      for (const name of ["normal", "tangent", "uv", "uv1", "uv2", "uv3"]) {
        if (geometry.attributes[name]) geometry.deleteAttribute(name);
      }
      material = bakedPlainMaterial(bakedCache, { side: material.side });
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const expanded = new THREE.Mesh(geometry, material);
    expanded.matrixAutoUpdate = false;
    expanded.frustumCulled = true;
    mesh.parent?.remove(mesh);
    root.add(expanded);
  }
  return { before, instances };
}

export function mergeStaticScene(root, { dynamic = new Set() } = {}) {
  root.updateMatrixWorld(true);
  const meshes = [];
  let trianglesBefore = 0;
  root.traverse((object) => {
    if (!isBatchable(object, dynamic)) return;
    const g = object.geometry;
    const count = g.index ? g.index.count : g.attributes.position.count;
    trianglesBefore += count / 3;
    meshes.push(object);
  });
  const before = meshes.length;
  const { merged, failed } = mergeInto(root, meshes);
  let trianglesAfter = 0;
  root.traverse((object) => {
    if (!object.isMesh || object.isInstancedMesh) return;
    const g = object.geometry;
    const count = g.index ? g.index.count : g.attributes.position.count;
    trianglesAfter += count / 3;
  });
  return { before, after: merged, merged, failed, trianglesBefore, trianglesAfter };
}

/** Merge the static child meshes of one loaded prop/glTF into its own root,
    keeping the root transform, so an async prop pays one draw per material
    instead of one per node. */
export function mergeStaticObject(root) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((object) => {
    if (object === root) return;
    if (!isBatchable(object, null)) return;
    meshes.push(object);
  });
  if (meshes.length < 2) return { before: meshes.length, after: meshes.length, merged: 0, failed: 0 };
  const before = meshes.length;
  const { merged, failed } = mergeInto(root, meshes, { localRoot: root });
  return { before, after: before - failed, merged, failed };
}
