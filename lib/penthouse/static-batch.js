// Static geometry batching for the penthouse. Fixed meshes are merged into one
// buffer per material and attribute layout, so the scene graph does not pay one
// draw call for every shelf, wall block or console. Moving roots are passed in
// `dynamic` and are never touched.
import * as THREE from "three";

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
    const key = `${mesh.material.uuid}|${signature}`;
    if (!buckets.has(key)) buckets.set(key, { material: mesh.material, parts: [] });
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
