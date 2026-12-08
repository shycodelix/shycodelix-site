#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   contain-glb — make a vendored .glb stand on its own.

   The asset mirror ships Kenney/Quaternius models whose materials point at
   `Textures/colormap.png` *outside* the file. The mirror does not contain that
   texture at any path, so those models are not usable as shipped: the browser
   requests a 404 for the texture, and a loader that propagates the failure takes
   the whole world route down with it (that is exactly what happened).

   This strips the external image/sampler/texture graph out of the JSON chunk and
   drops every `*Texture` binding from the materials, which leaves each material's
   own `baseColorFactor` — flat colour, real geometry, real skin, real clips. The
   BIN chunk is untouched, so meshes and animations are unchanged.

   Usage: node scripts/contain-glb.mjs <file.glb> [more.glb ...]
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync } from "node:fs";

const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

/** Split a .glb into its JSON document and its remaining chunks. */
export function readGlb(buffer) {
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error("not a glb (missing glTF magic)");
  const total = buffer.readUInt32LE(8);
  let offset = 12;
  let json = null;
  const rest = [];
  while (offset + 8 <= total && offset < buffer.length) {
    const length = buffer.readUInt32LE(offset);
    const type = buffer.readUInt32LE(offset + 4);
    const body = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === JSON_CHUNK) json = JSON.parse(body.toString("utf8").trim());
    else rest.push({ type, body });
    offset += 8 + length;
  }
  if (!json) throw new Error("glb has no JSON chunk");
  return { json, rest };
}

/** Rebuild a .glb from a JSON document and the untouched chunks. */
export function writeGlb(json, rest) {
  const jsonBytes = Buffer.from(JSON.stringify(json), "utf8");
  const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
  const paddedJson = Buffer.concat([jsonBytes, Buffer.alloc(jsonPad, 0x20)]);
  const chunks = [{ type: JSON_CHUNK, body: paddedJson }, ...rest];
  const length = 12 + chunks.reduce((sum, chunk) => sum + 8 + chunk.body.length, 0);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(length, 8);
  const parts = [header];
  for (const chunk of chunks) {
    const head = Buffer.alloc(8);
    head.writeUInt32LE(chunk.body.length, 0);
    head.writeUInt32LE(chunk.type, 4);
    parts.push(head, chunk.body);
  }
  return Buffer.concat(parts);
}

/** Every image uri this model needs from outside its own bytes. */
export function externalImages(json) {
  return (json.images || []).filter((image) => image.uri);
}

/**
 * Drop the external texture graph. Returns the list of bindings removed, so a
 * caller can report exactly what a model lost instead of mutating it silently.
 */
export function stripExternalTextures(json) {
  const removed = [];
  // Deep, not just the material's own keys: a Kenney material keeps its map in
  // `pbrMetallicRoughness.baseColorTexture`, so deleting only top-level keys left
  // a reference to a texture index that no longer existed and every rewritten
  // model failed to parse ("Cannot read properties of undefined"). Walk the whole
  // material object graph.
  const dropTextureKeys = (node, trail) => {
    if (!node || typeof node !== "object") return;
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (/Texture$/i.test(key)) {
        removed.push(`${trail}.${key}`);
        delete node[key];
        continue;
      }
      if (value && typeof value === "object") dropTextureKeys(value, `${trail}.${key}`);
    }
  };
  for (const material of json.materials || []) {
    dropTextureKeys(material, material.name || "material");
  }
  if (json.images?.length || json.textures?.length || json.samplers?.length) {
    delete json.images;
    delete json.textures;
    delete json.samplers;
  }
  return removed;
}

if (process.argv[1]?.endsWith("contain-glb.mjs")) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error("contain-glb — pass at least one .glb");
    process.exit(1);
  }
  for (const file of files) {
    const before = readFileSync(file);
    const { json, rest } = readGlb(before);
    const external = externalImages(json);
    const removed = stripExternalTextures(json);
    if (!external.length && !removed.length) {
      console.log(`ok   ${file} — already self-contained`);
      continue;
    }
    const after = writeGlb(json, rest);
    writeFileSync(file, after);
    console.log(`fix  ${file} — dropped ${external.length} external image(s), ${removed.length} texture binding(s); ${before.length} → ${after.length} B`);
  }
}
