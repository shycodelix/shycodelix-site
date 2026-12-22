/* ---------------------------------------------------------------------------
   R-213: merge static Kanda street meshes by material with mergeGeometries.
   Flat matte (MeshStandard, roughness .73, no map) and flat glow (MeshBasic,
   no map) materials differ only by colour, so their vertex colour is baked and
   they collapse to one mesh each. Textured materials merge only with meshes
   that already share the exact material. Dynamic objects, the bench fallback
   and the camera's drink are skipped; no transform or animation changes.
   --------------------------------------------------------------------------- */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const isFlatMatte = (material) => Boolean(
  material?.isMeshStandardMaterial
  && !material.map
  && !material.alphaMap
  && !material.transparent
  && !material.vertexColors
  && Math.abs((material.roughness ?? 1) - 0.73) < 1e-6
  && Number(material.metalness || 0) === 0,
);

const isFlatGlow = (material) => Boolean(
  material?.isMeshBasicMaterial
  && !material.map
  && !material.transparent
  && !material.vertexColors
  && material.blending === THREE.NormalBlending,
);

function normalPart(geometry, matrix, color, keepVertexColor = false) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const sourceColor = keepVertexColor && part.attributes.color ? part.attributes.color : null;
  part.applyMatrix4(matrix);
  for (const name of Object.keys(part.attributes)) {
    if (!["position", "normal", "uv"].includes(name)) part.deleteAttribute(name);
  }
  if (!part.attributes.normal) part.computeVertexNormals();
  if (!part.attributes.uv) {
    part.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(part.attributes.position.count * 2), 2));
  }
  if (color) {
    const count = part.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const linear = new THREE.Color(color);
    for (let i = 0; i < count; i += 1) {
      const rgb = sourceColor
        ? [linear.r * sourceColor.getX(i), linear.g * sourceColor.getY(i), linear.b * sourceColor.getZ(i)]
        : [linear.r, linear.g, linear.b];
      colors[i * 3] = rgb[0];
      colors[i * 3 + 1] = rgb[1];
      colors[i * 3 + 2] = rgb[2];
    }
    part.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  return part;
}

function collect(scene, skipped) {
  scene.updateMatrixWorld(true);
  const flatMatte = [];
  const flatGlow = [];
  const byMaterial = new Map();
  const instance = new THREE.Matrix4();
  for (const child of [...scene.children]) {
    if (skipped.has(child)) continue;
    if (!child.isMesh) continue;
    if (Array.isArray(child.material)) continue;
    if (child.userData?.dynamic) continue;
    const material = child.material;
    if (!material || !child.geometry?.attributes?.position) continue;
    const parts = [];
    if (child.isInstancedMesh) {
      child.updateMatrixWorld(true);
      for (let i = 0; i < child.count; i += 1) {
        child.getMatrixAt(i, instance);
        parts.push({ geometry: child.geometry, matrix: new THREE.Matrix4().multiplyMatrices(child.matrixWorld, instance), material });
      }
    } else {
      parts.push({ geometry: child.geometry, matrix: child.matrixWorld.clone(), material });
    }
    if (isFlatMatte(material)) {
      flatMatte.push(...parts);
    } else if (isFlatGlow(material)) {
      flatGlow.push(...parts);
    } else {
      const key = material.uuid;
      if (!byMaterial.has(key)) byMaterial.set(key, { material, parts: [], sources: [] });
      const bucket = byMaterial.get(key);
      bucket.parts.push(...parts);
      bucket.sources.push(child);
    }
  }
  return { flatMatte, flatGlow, byMaterial };
}

function build(parts, material, colorize) {
  const geometries = parts.map((part) => normalPart(part.geometry, part.matrix, colorize ? part.material.color : null));
  const geometry = mergeGeometries(geometries, false);
  for (const part of geometries) part.dispose();
  if (!geometry) return null;
  return new THREE.Mesh(geometry, material);
}

function countScene(scene) {
  let calls = 0;
  let triangles = 0;
  scene.traverse((object) => {
    if (object.isLight) return;
    if (object.isMesh) {
      if (object.material?.visible === false) return;
      calls += Array.isArray(object.material) ? object.material.length : 1;
      const geometry = object.geometry;
      const size = geometry.index ? geometry.index.count : geometry.attributes.position.count;
      triangles += (size / 3) * (object.isInstancedMesh ? object.count : 1);
    } else if (object.isSprite) {
      calls += 1;
      triangles += 2;
    } else if (object.isLine || object.isLineSegments || object.isPoints) {
      calls += 1;
    }
  });
  return { calls, triangles: Math.round(triangles) };
}

/**
 * Merge static direct children of the Kanda street scene. Returns the merged
 * matte mesh so R-212 kit props can join that same draw call later.
 */
export function mergeStreetScene(scene, { skip = [] } = {}) {
  const skipped = new Set(skip);
  const { flatMatte, flatGlow, byMaterial } = collect(scene, skipped);
  const before = countScene(scene);
  const summary = { callsBefore: 0, callsAfter: 0, trianglesBefore: 0, trianglesAfter: 0, groups: [] };
  let matteMesh = null;
  const flatSources = [...scene.children].filter((child) => child.isMesh && !skipped.has(child) && !child.userData?.dynamic && (isFlatMatte(child.material) || isFlatGlow(child.material)));
  if (flatMatte.length > 1) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.73 });
    matteMesh = build(flatMatte, material, true);
    if (matteMesh) {
      matteMesh.name = "street-merged-matte";
      matteMesh.userData.streetMerged = "matte";
      scene.add(matteMesh);
      summary.groups.push({ kind: "matte", parts: flatMatte.length, material: material.uuid });
    }
  }
  if (flatGlow.length > 1) {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true });
    const glowMesh = build(flatGlow, material, true);
    if (glowMesh) {
      glowMesh.name = "street-merged-glow";
      glowMesh.userData.streetMerged = "glow";
      scene.add(glowMesh);
      summary.groups.push({ kind: "glow", parts: flatGlow.length, material: material.uuid });
    }
  }
  for (const child of flatSources) scene.remove(child);
  for (const bucket of byMaterial.values()) {
    if (bucket.parts.length < 2) continue;
    const mesh = build(bucket.parts, bucket.material, false);
    if (!mesh) continue;
    mesh.name = `street-merged-${bucket.material.uuid.slice(0, 8)}`;
    mesh.userData.streetMerged = "material";
    scene.add(mesh);
    for (const source of bucket.sources) scene.remove(source);
    summary.groups.push({ kind: "material", parts: bucket.parts.length, material: bucket.material.uuid });
  }
  const after = countScene(scene);
  summary.callsBefore = before.calls;
  summary.callsAfter = after.calls;
  summary.trianglesBefore = before.triangles;
  summary.trianglesAfter = after.triangles;
  return { matteMesh, summary };
}

/** Append one loaded GLB scene to the merged matte mesh; no new draw call. */
export function appendPropToMergedMesh(mesh, object, { position = [0, 0, 0], rotationY = 0, scale = 1 } = {}) {
  if (!mesh || !object) return 0;
  const placement = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotationY, 0)),
    new THREE.Vector3(scale, scale, scale),
  );
  object.updateMatrixWorld(true);
  const parts = [];
  object.traverse((item) => {
    if (!item.isMesh || !item.geometry?.attributes?.position) return;
    const matrix = new THREE.Matrix4().multiplyMatrices(placement, item.matrixWorld);
    parts.push(normalPart(item.geometry, matrix, item.material?.color || 0xffffff, true));
  });
  if (!parts.length) return 0;
  const geometry = mergeGeometries([mesh.geometry, ...parts], false);
  const triangles = parts.reduce((sum, part) => sum + part.attributes.position.count / 3, 0);
  for (const part of parts) part.dispose();
  if (!geometry) return 0;
  const old = mesh.geometry;
  mesh.geometry = geometry;
  old?.dispose?.();
  return triangles;
}
