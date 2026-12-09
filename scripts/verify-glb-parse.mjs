#!/usr/bin/env node
/* verify-glb-parse — every vendored model must actually parse.
 *
 * `verify-3d-assets` checks the bytes: magic, version, chunk bounds, bounding box,
 * self-containment. All of that passed on 23 models whose materials still pointed
 * at texture indices that no longer existed, so every one of them threw
 * "Cannot read properties of undefined" inside GLTFLoader at runtime while the
 * manifest showed 38 verified assets. The only check that catches a well-formed
 * document with a dangling reference is the loader itself.
 */
import { readFileSync } from "node:fs";

/* three's loaders reach for `self` and for the browser's image decoders. Node
 * has neither, and a model that carries real textures now takes that path — the
 * stripped Kenney files never did, which is why this went unnoticed. The two
 * shims below let the loader build the scene graph and the texture records in
 * Node; pixels are not decoded, which is exactly the part this gate is not
 * testing. */
globalThis.self ||= globalThis;
if (typeof globalThis.createImageBitmap !== "function") globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const manifest = JSON.parse(readFileSync("public/assets/open-world/manifest.json", "utf8"));
const rows = Array.isArray(manifest?.assets) ? manifest.assets : [];
const parser = new GLTFLoader();
const failures = [];
let parsed = 0;

for (const row of rows) {
  if (!row?.path || !/\.glb$/i.test(row.path)) continue;
  const file = `public/${row.path.replace(/^\//, "")}`;
  let buffer;
  try {
    buffer = readFileSync(file);
  } catch {
    failures.push(`${row.id}: cannot read ${file}`);
    continue;
  }
  const base = row.path.slice(0, row.path.lastIndexOf("/") + 1);
  try {
    const gltf = await parser.parseAsync(
      buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
      base,
    );
    let meshes = 0;
    gltf.scene.traverse((object) => {
      if (object.isMesh) meshes += 1;
    });
    if (!meshes) failures.push(`${row.id}: parsed but contains no mesh`);
    parsed += 1;
  } catch (error) {
    failures.push(`${row.id}: ${error?.name || "Error"} — ${String(error?.message || error).slice(0, 160)}`);
  }
}

if (failures.length) {
  console.error(`verify-glb-parse: ${failures.length} model(s) do not parse`);
  for (const line of failures.slice(0, 12)) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(`verify-glb-parse: ${parsed} model(s) parse through GLTFLoader`);
