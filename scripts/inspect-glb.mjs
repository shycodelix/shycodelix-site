#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   inspect-glb — what a .glb actually contains, in one line.

   The asset table and the build gate both need the same three numbers: how
   many triangles a model costs, how many images it carries, and which materials
   end up with neither a texture nor a colour. Reading them from the JSON chunk
   is cheap and does not need three.js, which is why this can run on a phone-
   sized CI box.

   Usage: node scripts/inspect-glb.mjs <file.glb> [more.glb ...]
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";

const JSON_CHUNK = 0x4e4f534a;

/** The glTF JSON document inside a .glb, or null when the bytes are not one. */
export function glbJson(buffer) {
  if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) return null;
  const total = buffer.readUInt32LE(8);
  let offset = 12;
  while (offset + 8 <= total && offset < buffer.length) {
    const length = buffer.readUInt32LE(offset);
    const type = buffer.readUInt32LE(offset + 4);
    if (type === JSON_CHUNK) {
      const body = buffer.subarray(offset + 8, offset + 8 + length).toString("utf8");
      try {
        return JSON.parse(body.trim());
      } catch {
        return null;
      }
    }
    offset += 8 + length;
  }
  return null;
}

/** Triangles in the scene: primitives with mode 4 count on their indices. */
export function trianglesOf(json) {
  const accessors = json?.accessors || [];
  let total = 0;
  for (const mesh of json?.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      const mode = primitive.mode ?? 4;
      if (mode !== 4) continue;
      const count = primitive.indices != null ? accessors[primitive.indices]?.count : accessors[primitive.attributes?.POSITION]?.count;
      if (Number.isFinite(count)) total += Math.floor(count / 3);
    }
  }
  return total;
}

/**
 * Materials that would draw a grey blob: no baseColorTexture, and either no
 * baseColorFactor or a white one. These are the rows the old strip left behind.
 */
export function plainMaterials(json) {
  const textures = json?.textures || [];
  const plain = [];
  for (const material of json?.materials || []) {
    const pbr = material.pbrMetallicRoughness || {};
    const hasMap = (pbr.baseColorTexture?.index ?? -1) >= 0 && textures[pbr.baseColorTexture.index];
    const factor = pbr.baseColorFactor || material.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseFactor;
    const coloured = Array.isArray(factor) && factor.slice(0, 3).some((v) => v < 0.92);
    if (!hasMap && !coloured) plain.push(material.name || "(unnamed)");
  }
  return plain;
}

/** The scene's bounding box, from the POSITION accessors the meshes use. */
export function bboxOf(json) {
  const accessors = json?.accessors || [];
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of json?.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      const accessor = accessors[primitive.attributes?.POSITION];
      if (!accessor?.min || !accessor?.max) continue;
      for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis], Number(accessor.min[axis]));
        max[axis] = Math.max(max[axis], Number(accessor.max[axis]));
      }
    }
  }
  if (!Number.isFinite(min[0])) return null;
  return { min, max, size: max.map((value, axis) => value - min[axis]) };
}

/** The images this file can draw: embedded bufferViews plus external uris. */
export function imageReport(json) {
  const images = json?.images || [];
  const embedded = images.filter((image) => image.bufferView != null).length;
  const external = images.filter((image) => image.uri).map((image) => image.uri);
  const dataUris = images.filter((image) => String(image.uri || "").startsWith("data:")).length;
  return { total: images.length, embedded, external, dataUris };
}

/** One summary for a file on disk. Returns null when the bytes are not glTF. */
export function inspect(buffer) {
  const json = glbJson(buffer);
  if (!json) return null;
  return {
    bytes: buffer.length,
    triangles: trianglesOf(json),
    images: imageReport(json),
    materials: (json.materials || []).length,
    plain: plainMaterials(json),
    animations: (json.animations || []).length,
    skins: (json.skins || []).length,
    bbox: bboxOf(json),
  };
}

if (process.argv[1]?.endsWith("inspect-glb.mjs")) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error("inspect-glb — pass at least one .glb");
    process.exit(1);
  }
  for (const file of files) {
    const report = inspect(readFileSync(file));
    if (!report) {
      console.log(`bad  ${file} — not a glb`);
      continue;
    }
    const kb = Math.round(report.bytes / 1024);
    console.log(
      `${file} · ${report.triangles} tris · ${kb} kB · images ${report.images.total} (embedded ${report.images.embedded}, external ${report.images.external.length}) · materials ${report.materials} · plain ${report.plain.length} · anims ${report.animations} · skins ${report.skins}`,
    );
  }
}
