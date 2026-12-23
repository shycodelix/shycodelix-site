// Share one material per surface type and one texture per image. The scene
// builds the same plaster, brass, linen and glass many times; deduping keeps
// the material and texture upload sets from growing with the draw count.
const TEXTURE_PROPS = ["map", "alphaMap", "normalMap", "roughnessMap", "metalnessMap", "bumpMap", "aoMap", "emissiveMap", "envMap", "displacementMap", "lightMap", "specularMap"];

function hashArray(data) {
  let h = 2166136261;
  for (let i = 0; i < data.length; i += 1) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function imageKey(image) {
  if (!image) return "none";
  if (typeof HTMLCanvasElement !== "undefined" && image instanceof HTMLCanvasElement) {
    try { return `canvas:${hashString(image.toDataURL())}`; } catch { return null; }
  }
  if (image.data && typeof image.width === "number" && typeof image.height === "number") {
    return `data:${image.width}x${image.height}:${image.data.constructor.name}:${hashArray(image.data)}`;
  }
  const src = image.currentSrc || image.src;
  if (src) return `src:${src}`;
  return null;
}

function textureSignature(texture) {
  if (!texture) return "-";
  const image = imageKey(texture.image);
  if (!image) return `uuid:${texture.uuid}`;
  return [
    image,
    texture.wrapS, texture.wrapT, texture.magFilter, texture.minFilter,
    texture.repeat?.x ?? 1, texture.repeat?.y ?? 1,
    texture.offset?.x ?? 0, texture.offset?.y ?? 0,
    texture.rotation ?? 0, texture.center?.x ?? 0, texture.center?.y ?? 0,
    texture.colorSpace || "", texture.flipY, texture.channel ?? 0,
    texture.format ?? "", texture.internalFormat ?? "", texture.type ?? "",
    texture.generateMipmaps, texture.premultiplyAlpha, texture.anisotropy,
  ].join("|");
}

function valueKey(value) {
  if (value && typeof value === "object") {
    if (typeof value.getHexString === "function") return value.getHexString();
    if (Array.isArray(value)) return value.join(",");
    return JSON.stringify(value);
  }
  return value;
}

function materialSignature(material) {
  const props = [
    "type", "color", "roughness", "metalness", "opacity", "transparent", "depthWrite", "depthTest",
    "side", "vertexColors", "emissive", "emissiveIntensity", "flatShading", "toneMapped", "fog",
    "alphaTest", "blending", "premultipliedAlpha", "clearcoat", "clearcoatRoughness", "envMapIntensity",
    "ior", "reflectivity", "transmission", "thickness", "attenuationColor", "attenuationDistance",
    "sheen", "sheenRoughness", "sheenColor", "specularIntensity", "specularColor", "wireframe",
  ];
  const base = props.map((key) => `${key}:${valueKey(material[key])}`).join("|");
  const maps = TEXTURE_PROPS.map((key) => textureSignature(material[key])).join("|");
  return `${base}|${maps}`;
}

export function createMaterialDeduper() {
  const materials = new Map();
  const textures = new Map();
  const stats = { materialsSeen: 0, materialsKept: 0, texturesSeen: 0, texturesKept: 0, replaced: 0 };
  const seenMaterials = new Set();
  const seenTextures = new Set();

  function dedupeTexture(texture) {
    if (!texture) return texture;
    if (!seenTextures.has(texture)) { seenTextures.add(texture); stats.texturesSeen += 1; }
    const key = textureSignature(texture);
    if (!key.startsWith("uuid:")) {
      if (textures.has(key)) return textures.get(key);
      textures.set(key, texture);
    }
    return texture;
  }

  function dedupeMaterial(material) {
    if (!material || Array.isArray(material) || material.isShaderMaterial) return material;
    if (!seenMaterials.has(material)) { seenMaterials.add(material); stats.materialsSeen += 1; }
    for (const key of TEXTURE_PROPS) {
      if (material[key]) material[key] = dedupeTexture(material[key]);
    }
    const key = materialSignature(material);
    if (materials.has(key)) { stats.replaced += 1; return materials.get(key); }
    materials.set(key, material);
    return material;
  }

  function dedupe(root) {
    root.traverse((object) => {
      if (!object.material) return;
      if (Array.isArray(object.material)) object.material = object.material.map(dedupeMaterial);
      else object.material = dedupeMaterial(object.material);
    });
    stats.materialsKept = materials.size;
    stats.texturesKept = new Set([...materials.values()].flatMap((m) => TEXTURE_PROPS.map((k) => m[k]).filter(Boolean))).size;
    return { ...stats };
  }
  return { dedupe, stats };
}
