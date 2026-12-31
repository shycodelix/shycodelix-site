// Bake the apartment's fixed lighting into vertex colour and draw static
// surfaces with MeshBasicMaterial. Moving pieces keep their real-time
// materials and the conditional lights they need (fridge, oven, lamps, TV).
// The light set is read once at mount; nothing here runs in the frame loop.
import * as THREE from "three";

const INV_PI = 1 / Math.PI;

function isKept(object, dynamic) {
  if (!dynamic || !dynamic.size) return false;
  for (let at = object; at; at = at.parent) if (dynamic.has(at)) return true;
  return false;
}

function addLight(color, scale, out) {
  out[0] += color.r * scale;
  out[1] += color.g * scale;
  out[2] += color.b * scale;
}

function pointAttenuation(light, distance) {
  if (light.distance <= 0) return 1 / Math.max(1e-4, Math.pow(distance, light.decay));
  if (distance >= light.distance) return 0;
  const cut = Math.max(0, 1 - Math.pow(distance / light.distance, 4));
  return Math.pow(cut, 2) / Math.max(1e-4, Math.pow(distance, light.decay));
}

function lightAt(position, normal, lights) {
  const out = [0, 0, 0];
  for (const light of lights) {
    if (!light.visible || light.intensity <= 0) continue;
    if (light.isHemisphereLight) {
      const w = 0.5 + 0.5 * normal.y;
      addLight(light.color, light.intensity * w * INV_PI, out);
      addLight(light.groundColor, light.intensity * (1 - w) * INV_PI, out);
      continue;
    }
    let dx;
    let dy;
    let dz;
    let scale;
    if (light.isDirectionalLight) {
      dx = light.position.x;
      dy = light.position.y;
      dz = light.position.z;
      if (light.target) {
        dx -= light.target.position.x;
        dy -= light.target.position.y;
        dz -= light.target.position.z;
      }
      const len = Math.hypot(dx, dy, dz) || 1;
      const dot = Math.max(0, (normal.x * dx + normal.y * dy + normal.z * dz) / len);
      // The fill follows the camera; a fixed forward bias keeps its softness.
      addLight(light.color, light.intensity * dot * INV_PI, out);
      continue;
    }
    if (light.isPointLight) {
      dx = light.position.x - position.x;
      dy = light.position.y - position.y;
      dz = light.position.z - position.z;
      const dist = Math.hypot(dx, dy, dz) || 1e-4;
      const dot = Math.max(0, (normal.x * dx + normal.y * dy + normal.z * dz) / dist);
      scale = light.intensity * pointAttenuation(light, dist) * dot * INV_PI;
      addLight(light.color, scale, out);
      continue;
    }
  }
  // A small cool environment term stands in for the RoomEnvironment PMREM
  // diffuse contribution so unlit walls do not go flat. Downward-facing
  // ceiling surfaces also get the warm floor bounce the old fill light gave.
  out[0] += 0.14;
  out[1] += 0.16;
  out[2] += 0.21;
  if (normal.y < 0) {
    const down = -normal.y;
    out[0] += 0.34 * down;
    out[1] += 0.27 * down;
    out[2] += 0.22 * down;
  }
  return out;
}

function bakeGeometry(mesh, lights, existingColor) {
  const geometry = mesh.geometry;
  const pos = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const base = mesh.material.color;
  const existing = existingColor && geometry.attributes.color ? geometry.attributes.color : null;
  const colors = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const e = mesh.matrixWorld;
  for (let i = 0; i < pos.count; i += 1) {
    p.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(e);
    if (normal) {
      n.set(normal.getX(i), normal.getY(i), normal.getZ(i));
      n.transformDirection(e);
    } else n.set(0, 1, 0);
    const light = lightAt(p, n, lights);
    let r = base.r * light[0];
    let g = base.g * light[1];
    let b = base.b * light[2];
    if (existing) {
      r *= existing.getX(i);
      g *= existing.getY(i);
      b *= existing.getZ(i);
    }
    if (mesh.material.emissive && !mesh.material.map) {
      const k = mesh.material.emissiveIntensity ?? 1;
      r += mesh.material.emissive.r * k;
      g += mesh.material.emissive.g * k;
      b += mesh.material.emissive.b * k;
    }
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  if (geometry.attributes.normal) geometry.deleteAttribute("normal");
  if (geometry.attributes.tangent) geometry.deleteAttribute("tangent");
  // Unmapped static surfaces do not need UVs; dropping them lets every plain
  // surface share one material and one merged buffer after the bake.
  if (!mesh.material.map) {
    for (const name of ["uv", "uv1", "uv2", "uv3"]) {
      if (geometry.attributes[name]) geometry.deleteAttribute(name);
    }
  }
}

function basicFor(material, lights, cache, baked) {
  const base = material.color || new THREE.Color(0xffffff);
  const key = baked
    ? ["baked", material.map?.uuid || "-", material.transparent, material.opacity, material.depthWrite,
        material.depthTest, material.side, material.blending, material.toneMapped, material.fog, material.alphaTest || 0].join("|")
    : ["plain", base.getHexString(), material.map?.uuid || "-", material.transparent, material.opacity,
        material.depthWrite, material.depthTest, material.side, material.blending, material.toneMapped, material.fog,
        material.alphaTest || 0].join("|");
  if (cache?.has(key)) return cache.get(key);
  const out = new THREE.MeshBasicMaterial({
    color: baked ? 0xffffff : new THREE.Color(base.r, base.g, base.b),
    map: material.map || null,
    alphaMap: material.alphaMap || null,
    transparent: material.transparent,
    opacity: material.opacity,
    depthWrite: material.depthWrite,
    depthTest: material.depthTest,
    side: material.side,
    blending: material.blending,
    toneMapped: material.toneMapped,
    fog: material.fog,
    vertexColors: baked,
  });
  if (!baked) {
    const light = lightAt(new THREE.Vector3(0, 1, -3), new THREE.Vector3(0, 1, 0), lights);
    out.color.setRGB(base.r * light[0], base.g * light[1], base.b * light[2]);
    if (material.emissive) out.color.add(material.emissive.clone().multiplyScalar(material.emissiveIntensity ?? 1));
  }
  cache?.set(key, out);
  return out;
}

/** Shared white vertex-colour material for plain baked surfaces, so expanded
    static instances and collapsed batches join the same single buffer. */
export function bakedPlainMaterial(cache, { side = THREE.FrontSide } = {}) {
  return basicFor({ map: null, transparent: false, opacity: 1, depthWrite: true, depthTest: true,
    side, blending: THREE.NormalBlending, toneMapped: true, fog: true, alphaTest: 0 }, [], cache, true);
}

/** Bake all static lit meshes under `root`. Returns how many regular meshes
    were converted and how many lights remain visible for moving pieces.
    `bakedCache` shares the baked materials across the room and async props. */
export function bakeStaticLight(root, { dynamic = new Set(), bakedCache = new Map() } = {}) {
  const lights = [];
  root.traverse((object) => { if (object.isLight && object.visible) lights.push(object); });
  let baked = 0;
  let instanced = 0;
  root.traverse((object) => {
    if (object.isInstancedMesh) {
      if (isKept(object, dynamic)) return;
      if (object.material?.isMeshBasicMaterial || object.material?.isShaderMaterial) return;
      object.material = basicFor(object.material, lights, bakedCache, false);
      instanced += 1;
      return;
    }
    if (!object.isMesh || object.isSkinnedMesh || object.isPoints || object.isLine) return;
    if (isKept(object, dynamic)) return;
    const material = object.material;
    if (!material || Array.isArray(material) || material.isMeshBasicMaterial || material.isShaderMaterial) return;
    if (object.userData.bakeMode === "uniform") {
      const base = material.color;
      const light = lightAt(new THREE.Vector3(0, 1, -3), new THREE.Vector3(0, 1, 0), lights);
      const r = base.r * light[0] + (material.emissive?.r || 0) * (material.emissiveIntensity ?? 1);
      const g = base.g * light[1] + (material.emissive?.g || 0) * (material.emissiveIntensity ?? 1);
      const b = base.b * light[2] + (material.emissive?.b || 0) * (material.emissiveIntensity ?? 1);
      const geometry = object.geometry;
      const count = geometry.attributes.position.count;
      const existing = geometry.attributes.color;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        const kx = existing ? existing.getX(i) : 1;
        const ky = existing ? existing.getY(i) : 1;
        const kz = existing ? existing.getZ(i) : 1;
        colors[i * 3] = r * kx; colors[i * 3 + 1] = g * ky; colors[i * 3 + 2] = b * kz;
      }
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      for (const name of ["normal", "tangent", ...(material.map ? [] : ["uv", "uv1", "uv2", "uv3"])]) {
        if (geometry.attributes[name]) geometry.deleteAttribute(name);
      }
      object.material = basicFor(material, lights, bakedCache, true);
      baked += 1;
      return;
    }
    const hasColor = Boolean(object.geometry.attributes.color);
    bakeGeometry(object, lights, material.vertexColors && hasColor);
    object.material = basicFor(material, lights, bakedCache, true);
    baked += 1;
  });
  return { baked, instanced };
}
