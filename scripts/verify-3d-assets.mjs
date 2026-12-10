/**
 * The 3D asset gate.
 *
 * `public/assets/open-world/manifest.json` names every model the open world is
 * allowed to draw. This script reads that list and refuses to let a build pass
 * when one of them is missing, truncated, or not a glTF binary at all — because
 * a renderer that quietly substitutes a box for a missing character is a bug
 * nobody sees until the scene looks wrong, and then nobody knows why.
 *
 * It checks, per asset:
 *   - the manifest path stays inside `public/assets/open-world/`;
 *   - the file exists, is a file, and is at least the size the manifest claims;
 *   - the GLB header is the glTF magic (`0x46546C67`), version 2, and its
 *     declared length is not longer than the bytes on disk;
 *   - the first chunk is JSON, parses, and says `asset.version: "2.0"`;
 *   - at least one mesh primitive has a POSITION accessor with a real, non-zero
 *     extent on all three axes (a model that is flat in one axis is a plane,
 *     not the thing the manifest says it is);
 *   - `animated` rows have at least one animation, `skinned` rows at least one
 *     skin — the claims the manifest makes about rigging are checked, not trusted.
 *
 * Usage:  node scripts/verify-3d-assets.mjs
 * Runs from `prebuild`, so every Next build (and every Vercel deploy) is gated.
 */
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = join(ROOT, "public", "assets", "open-world", "manifest.json");
const ALLOWED_PREFIX = "/assets/open-world/";
const GLB_MAGIC = 0x46546c67; // "glTF", little-endian
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const MIN_EXTENT = 0.001;

const failures = [];
const rows = [];

function fail(asset, message) {
  failures.push(`${asset}: ${message}`);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
} catch (error) {
  console.error(`verify-3d-assets: the manifest could not be read — ${error.message}`);
  process.exit(1);
}

const assets = Array.isArray(manifest.assets) ? manifest.assets : [];
if (assets.length === 0) fail("manifest", "lists no assets");

for (const asset of assets) {
  const id = asset.id || asset.path || "(unnamed)";
  const path = String(asset.path || "");

  if (!path.startsWith(ALLOWED_PREFIX)) {
    fail(id, `path "${path}" is outside ${ALLOWED_PREFIX}`);
    continue;
  }
  if (!/\.(glb|gltf)$/i.test(path)) {
    fail(id, `path "${path}" does not name a .glb or .gltf`);
    continue;
  }

  const file = join(ROOT, "public", path);
  let stats;
  try {
    stats = statSync(file);
  } catch {
    fail(id, `missing file public${path}`);
    continue;
  }
  if (!stats.isFile()) {
    fail(id, `public${path} is not a file`);
    continue;
  }
  const minBytes = Number(asset.minBytes) || 1;
  if (stats.size < minBytes) {
    fail(id, `${stats.size} bytes on disk, manifest claims at least ${minBytes}`);
    continue;
  }

  const buffer = readFileSync(file);

  if (/\.gltf$/i.test(path)) {
    // A .gltf is JSON, and its buffers live beside it: the size check above and
    // a parse are all this gate can honestly say about one.
    let gltf;
    try {
      gltf = JSON.parse(buffer.toString("utf8"));
    } catch (error) {
      fail(id, `not valid JSON — ${error.message}`);
      continue;
    }
    if (gltf?.asset?.version !== "2.0") fail(id, `asset.version is ${gltf?.asset?.version}, expected 2.0`);
    rows.push({ id, kind: "gltf", bytes: stats.size, meshes: (gltf?.meshes || []).length, animations: (gltf?.animations || []).length });
    continue;
  }

  if (buffer.length < 20) {
    fail(id, `${buffer.length} bytes is too short for a GLB`);
    continue;
  }
  const magic = buffer.readUInt32LE(0);
  if (magic !== GLB_MAGIC) {
    fail(id, `header is 0x${magic.toString(16)}, not the glTF magic 0x46546c67`);
    continue;
  }
  const version = buffer.readUInt32LE(4);
  if (version !== 2) {
    fail(id, `GLB version ${version}, expected 2`);
    continue;
  }
  const declared = buffer.readUInt32LE(8);
  if (declared > buffer.length) {
    fail(id, `header declares ${declared} bytes, only ${buffer.length} on disk — truncated`);
    continue;
  }

  // A glTF binary begins with one JSON chunk: length, type, then the document.
  const chunkLength = buffer.readUInt32LE(12);
  const chunkType = buffer.readUInt32LE(16);
  if (chunkType !== CHUNK_JSON) {
    fail(id, `first chunk is 0x${chunkType.toString(16)}, not JSON`);
    continue;
  }
  if (20 + chunkLength > buffer.length) {
    fail(id, `JSON chunk runs past the end of the file`);
    continue;
  }

  let gltf;
  try {
    gltf = JSON.parse(buffer.subarray(20, 20 + chunkLength).toString("utf8").trimEnd());
  } catch (error) {
    fail(id, `JSON chunk does not parse — ${error.message}`);
    continue;
  }
  if (gltf?.asset?.version !== "2.0") {
    fail(id, `asset.version is ${gltf?.asset?.version}, expected 2.0`);
    continue;
  }

  // Self-containment, asserted rather than assumed. The mirror ships Kenney and
  // Quaternius models whose materials reference `Textures/colormap.png` *outside*
  // the file — and the mirror does not carry that texture at all. The browser
  // 404s it, the loader rejects, and the world route dies. A model that needs a
  // sibling file is not a usable asset, so this gate refuses it.
  const externalImages = (gltf.images || []).filter((image) => typeof image?.uri === "string" && image.uri.length > 0);
  if (externalImages.length) {
    const uris = [...new Set(externalImages.map((image) => image.uri))].join(", ");
    fail(id, `${externalImages.length} image(s) reference files outside the .glb (${uris}); embed them or run scripts/contain-glb.mjs`);
    continue;
  }

  // The bounding box, read off the POSITION accessors the meshes actually use:
  // this is the same `min`/`max` a loader uses to place the model on the floor,
  // so a model whose box is a point or a plane is caught here rather than in the
  // renderer.
  const accessors = gltf.accessors || [];
  const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  let positions = 0;
  for (const mesh of gltf.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      const index = primitive?.attributes?.POSITION;
      const accessor = Number.isInteger(index) ? accessors[index] : null;
      if (!accessor || !Array.isArray(accessor.min) || !Array.isArray(accessor.max)) continue;
      positions += 1;
      for (let axis = 0; axis < 3; axis += 1) {
        box.min[axis] = Math.min(box.min[axis], Number(accessor.min[axis]));
        box.max[axis] = Math.max(box.max[axis], Number(accessor.max[axis]));
      }
    }
  }
  if (!positions) {
    fail(id, "no mesh primitive carries a POSITION accessor with min/max");
    continue;
  }
  const extent = box.max.map((value, axis) => value - box.min[axis]);
  const flat = extent.map((value, axis) => [value, "xyz"[axis]]).filter(([value]) => !(value > MIN_EXTENT));
  if (flat.length) {
    fail(id, `bounding box has no extent on ${flat.map(([, axis]) => axis).join(", ")} (${extent.map((v) => v.toFixed(3)).join(" × ")})`);
    continue;
  }

  if (asset.animated && !(gltf.animations || []).length) fail(id, "manifest says animated, the file has no animations");
  if (asset.skinned && !(gltf.skins || []).length) fail(id, "manifest says skinned, the file has no skins");

  /* ---------- the bytes are the bytes the manifest names ---------- */
  if (asset.sha256) {
    const digest = createHash("sha256").update(buffer).digest("hex");
    if (digest !== asset.sha256) fail(id, `sha256 ${digest.slice(0, 12)}… does not match the manifest ${String(asset.sha256).slice(0, 12)}…`);
  }

  /* ---------- a material has to be able to draw something ---------- */
  const textures = gltf.textures || [];
  const plain = [];
  for (const material of gltf.materials || []) {
    const pbr = material.pbrMetallicRoughness || {};
    const slot = pbr.baseColorTexture?.index;
    const hasMap = Number.isInteger(slot) && !!textures[slot];
    const factor = pbr.baseColorFactor || material.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseFactor;
    const coloured = Array.isArray(factor) && factor.slice(0, 3).some((value) => value < 0.92);
    if (!hasMap && !coloured) plain.push(material.name || "(unnamed)");
  }
  if (plain.length) {
    fail(id, `${plain.length} material(s) with no baseColorTexture and a white factor would draw flat grey: ${plain.slice(0, 3).join(", ")}`);
  }

  /* ---------- the image count is the upstream count ---------- */
  const fileImages = (gltf.images || []).length;
  const withMime = (gltf.images || []).filter((image) => image.bufferView != null && image.mimeType).length;
  if (fileImages !== withMime) fail(id, `${fileImages - withMime} image(s) are embedded without a mimeType`);
  if (!asset.textureless && fileImages === 0) fail(id, "no image at all: a realistic model needs a texture");
  if (Number.isInteger(asset.images) && asset.images !== fileImages) {
    fail(id, `the manifest says ${asset.images} image(s), the file carries ${fileImages}`);
  }
  if (Number.isInteger(asset.upstreamImages) && asset.upstreamImages !== fileImages) {
    fail(id, `upstream has ${asset.upstreamImages} image(s), the vendored file has ${fileImages}`);
  }

  /* ---------- the triangle count is the measured one ---------- */
  if (Number.isInteger(asset.triangles)) {
    let tris = 0;
    for (const mesh of gltf.meshes || []) {
      for (const primitive of mesh.primitives || []) {
        if ((primitive.mode ?? 4) !== 4) continue;
        const count = primitive.indices != null ? accessors[primitive.indices]?.count : accessors[primitive.attributes?.POSITION]?.count;
        if (Number.isFinite(count)) tris += Math.floor(count / 3);
      }
    }
    const drift = Math.abs(tris - asset.triangles) / Math.max(1, asset.triangles);
    if (drift > 0.01) fail(id, `the manifest says ${asset.triangles} triangles, the file has ${tris}`);
  }

  rows.push({
    id,
    kind: "glb",
    bytes: stats.size,
    meshes: (gltf.meshes || []).length,
    animations: (gltf.animations || []).length,
    skins: (gltf.skins || []).length,
    extent,
    images: fileImages,
    plain: plain.length,
  });
}

/* ---------- the environment maps the light comes from ---------- */
for (const map of manifest.environment?.maps || []) {
  const file = join(ROOT, "public", String(map.path || ""));
  if (!file.startsWith(join(ROOT, "public", "assets", "open-world"))) {
    fail(map.id, "an environment map lives under public/assets/open-world/");
    continue;
  }
  let bytes;
  try {
    bytes = readFileSync(file);
  } catch {
    fail(map.id, `missing ${map.path}`);
    continue;
  }
  if (bytes.subarray(0, 10).toString("latin1") !== "#?RADIANCE") fail(map.id, "not a Radiance .hdr file");
  if (map.sha256 && createHash("sha256").update(bytes).digest("hex") !== map.sha256) fail(map.id, "sha256 does not match the manifest");
  if (!/^CC0/.test(String(map.license || ""))) fail(map.id, "an environment map has to be CC0");
  rows.push({ id: map.id, kind: "hdr", bytes: bytes.length, meshes: 0, animations: 0 });
}

for (const row of rows) {
  const size = `${(row.bytes / 1024).toFixed(0)} kB`;
  const shape = row.extent ? row.extent.map((value) => value.toFixed(2)).join("×") : "—";
  console.log(
    `ok  ${row.id} · ${row.kind} · ${size} · ${row.meshes} mesh(es) · ${row.animations} animation(s)`
      + `${row.skins !== undefined ? ` · ${row.skins} skin(s)` : ""} · ${row.images ?? 0} image(s) · bbox ${shape}`
  );
}

if (failures.length) {
  console.error(`\nverify-3d-assets: ${failures.length} problem(s)`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`\nverify-3d-assets: ${rows.length} asset(s) verified against public/assets/open-world/manifest.json`);
