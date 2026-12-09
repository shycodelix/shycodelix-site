#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   contain-glb — make a vendored .glb stand on its own, without lying about it.

   History, because this file caused the bug it is named after: the first
   version "contained" a model by deleting every texture binding and the whole
   image graph, which left Kenney's flat `baseColorFactor` and nothing else. It
   also dropped images that were *already inside* the file as bufferViews, so a
   Vuena hero that shipped two embedded PNGs came out with zero — a model that
   renders as a grey figure while the manifest says it is textured.

   The rules now:
     - an image with a `bufferView` is never touched. It is inside the file
       already; that is the definition of contained;
     - an image with a `data:` uri is moved into the binary chunk;
     - an image with a relative uri is downloaded (or read from disk) once and
       embedded, with its mimeType and a fresh bufferView;
     - only when an image cannot be fetched, and only with `--strip-missing`,
       is the texture binding removed — and every removal is printed.

   Usage: node scripts/contain-glb.mjs <file.glb> [more.glb ...] [--strip-missing]
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

/** Split a .glb into its JSON document and its remaining chunks. */
export function readGlb(buffer) {
  if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) throw new Error("not a glb (missing glTF magic)");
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
  return (json.images || []).filter((image) => typeof image.uri === "string" && image.uri.length > 0);
}

/** The BIN chunk, created when the file has none. */
function binChunk(rest) {
  let bin = rest.find((chunk) => chunk.type === BIN_CHUNK);
  if (!bin) {
    bin = { type: BIN_CHUNK, body: Buffer.alloc(0) };
    rest.push(bin);
  }
  return bin;
}

/** Append bytes to the BIN chunk, 4-byte aligned, and answer a bufferView. */
function appendBufferView(json, rest, bytes) {
  const bin = binChunk(rest);
  const pad = (4 - (bin.body.length % 4)) % 4;
  if (pad) bin.body = Buffer.concat([bin.body, Buffer.alloc(pad, 0)]);
  const offset = bin.body.length;
  bin.body = Buffer.concat([bin.body, bytes]);
  json.bufferViews = json.bufferViews || [];
  json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length });
  json.buffers = json.buffers || [{ byteLength: 0 }];
  json.buffers[0].byteLength = bin.body.length;
  return json.bufferViews.length - 1;
}

const MIME_BY_EXT = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", ktx2: "image/ktx2" };
const mimeOf = (uri, fallback) => {
  if (fallback) return fallback;
  const ext = String(uri).split(".").pop()?.toLowerCase();
  return MIME_BY_EXT[ext] || "application/octet-stream";
};

/**
 * Move every external image into the file. `resolve` gets a uri and answers
 * bytes (or null). Returns the uris that could not be resolved.
 */
export async function embedImages(json, rest, resolve) {
  const failed = [];
  for (const image of json.images || []) {
    if (typeof image.uri !== "string" || !image.uri) continue; // already a bufferView
    let bytes = null;
    let mime = null;
    if (image.uri.startsWith("data:")) {
      const [meta, payload] = image.uri.split(",");
      mime = meta.slice(5).split(";")[0] || "application/octet-stream";
      bytes = Buffer.from(payload, meta.includes(";base64") ? "base64" : "utf8");
    } else {
      try {
        const resolved = await resolve(image.uri);
        if (resolved) {
          bytes = resolved.bytes;
          mime = resolved.mime || mimeOf(image.uri, null);
        }
      } catch {
        bytes = null;
      }
    }
    if (!bytes || !bytes.length) {
      failed.push(image.uri);
      continue;
    }
    const bufferView = appendBufferView(json, rest, bytes);
    delete image.uri;
    image.bufferView = bufferView;
    image.mimeType = mime || mimeOf(image.uri, "image/png");
  }
  return failed;
}

/**
 * Last resort, and only for images that could not be fetched: drop the bindings
 * that point at *those* images and nothing else. Returns the list of bindings
 * removed, so a caller can report exactly what a model lost.
 *
 * The first version of this function deleted every image and texture in the
 * file, which is the bug it was written to avoid: a model with two embedded
 * PNGs and one dead link came out grey. An image that already lives in a
 * bufferView is never a candidate — it cannot fail to arrive, because it is
 * already here.
 */
export function stripExternalTextures(json, missing = []) {
  const removed = [];
  if (!missing.length) return removed;
  const dead = new Set(missing);

  // A texture is dead when the image it sources is one of the failures.
  const deadTextures = new Set();
  (json.textures || []).forEach((texture, index) => {
    const source = texture?.source
      ?? texture?.extensions?.EXT_texture_webp?.source
      ?? texture?.extensions?.KHR_texture_basisu?.source;
    if (!Number.isInteger(source)) return;
    const image = json.images?.[source];
    if (image && typeof image.uri === "string" && dead.has(image.uri)) deadTextures.add(index);
  });

  const dropTextureKeys = (node, trail) => {
    if (!node || typeof node !== "object") return;
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (/Texture$/i.test(key)) {
        const index = value?.index;
        // Only a binding to a dead texture leaves. An embedded one stays.
        if (Number.isInteger(index) && deadTextures.has(index)) {
          removed.push(`${trail}.${key}`);
          delete node[key];
        }
        continue;
      }
      if (value && typeof value === "object") dropTextureKeys(value, `${trail}.${key}`);
    }
  };
  for (const material of json.materials || []) dropTextureKeys(material, material.name || "material");
  return removed;
}

// Exact basename, not `endsWith`: `test-contain-glb.mjs` ends with this file's
// name, so an imported module would run the CLI on the test runner's argv.
if (basename(process.argv[1] || "") === "contain-glb.mjs") {
  const stripMissing = process.argv.includes("--strip-missing");
  const files = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  if (!files.length) {
    console.error("contain-glb — pass at least one .glb");
    process.exit(1);
  }
  for (const file of files) {
    const before = readFileSync(file);
    const { json, rest } = readGlb(before);
    const embeddedBefore = (json.images || []).filter((image) => image.bufferView != null).length;
    const resolve = async (uri) => {
      const local = join(dirname(file), decodeURIComponent(uri));
      if (existsSync(local)) return { bytes: readFileSync(local), mime: mimeOf(uri, null) };
      const url = /^https?:\/\//.test(uri) ? uri : null;
      if (!url) return null;
      const response = await fetch(url);
      if (!response.ok) return null;
      return { bytes: Buffer.from(await response.arrayBuffer()), mime: response.headers.get("content-type")?.split(";")[0] || null };
    };
    const failed = await embedImages(json, rest, resolve);
    let removed = [];
    if (failed.length && stripMissing) removed = stripExternalTextures(json, failed);
    const after = writeGlb(json, rest);
    const embeddedAfter = (json.images || []).filter((image) => image.bufferView != null).length;
    if (!failed.length && after.equals(before)) {
      console.log(`ok   ${file} — already self-contained (${embeddedBefore} embedded image(s))`);
      continue;
    }
    writeFileSync(file, after);
    console.log(
      `fix  ${file} — embedded ${embeddedAfter - embeddedBefore} image(s), ${failed.length} unresolved`
        + `${removed.length ? `, dropped ${removed.length} binding(s)` : ""}; ${before.length} → ${after.length} B`,
    );
    if (failed.length && !stripMissing) {
      console.error(`     still external: ${[...new Set(failed)].join(", ")} — rerun with --strip-missing to accept flat colour`);
      process.exitCode = 1;
    }
  }
}
