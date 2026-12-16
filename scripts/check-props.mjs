#!/usr/bin/env node
/* check-props — the prop placement contract, measured on the vendored files.
 *
 * A prop that stands in a room has four rules and this gate is where they are
 * kept, because a model eight metres wide or floating 40 cm over the floor is
 * only visible once it is already in the frame:
 *
 *   1. sits on the floor      — bbox.min.y within 2 cm of 0 (the origin is the floor)
 *   2. a believable size      — largest dimension 0.15 m .. 2.2 m after its own scale
 *   3. no ceiling breach      — nothing above 2.5 m, unless the row is `tall: true`
 *   4. a real origin          — the model is not centred on itself in y
 *
 * `tall` is the one escape hatch, and it is per row on purpose: a floor lamp is
 * 3.6 m in the source library, which is wrong for a room and right for the
 * contract to see rather than silently scale.
 */
import { readFileSync } from "node:fs";

globalThis.self ||= globalThis;
if (typeof globalThis.createImageBitmap !== "function") globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });

const THREE = await import("three");
const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");

const manifest = JSON.parse(readFileSync("public/assets/open-world/manifest.json", "utf8"));
const rows = (manifest.assets || []).filter((row) => row.role === "prop" || /^prop-/.test(row.id));
const loader = new GLTFLoader();
const failures = [];
const FLOOR = 0.02;
const MIN = 0.15;
const MAX = 2.2;
const CEILING = 2.5;

for (const row of rows) {
  const file = `public/${String(row.path).replace(/^\//, "")}`;
  let box;
  try {
    const bytes = readFileSync(file);
    const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "/");
    box = new THREE.Box3().setFromObject(gltf.scene);
  } catch (error) {
    failures.push(`${row.id}: cannot measure — ${String(error?.message || error).slice(0, 120)}`);
    continue;
  }
  const dims = box.getSize(new THREE.Vector3());
  const largest = Math.max(dims.x, dims.y, dims.z);
  if (Math.abs(box.min.y) > FLOOR) failures.push(`${row.id}: stands ${box.min.y.toFixed(3)} m off the floor (min.y must be within 2 cm of 0)`);
  if (largest < MIN) failures.push(`${row.id}: ${largest.toFixed(2)} m largest dimension is smaller than ${MIN} m`);
  if (largest > MAX && !row.tall) failures.push(`${row.id}: ${largest.toFixed(2)} m largest dimension is larger than ${MAX} m and the row is not marked tall`);
  if (box.max.y > CEILING && !row.tall) failures.push(`${row.id}: reaches ${box.max.y.toFixed(2)} m, above the ${CEILING} m ceiling, and the row is not marked tall`);
  if (!row.tall) console.log(`ok  ${row.id.padEnd(18)} ${largest.toFixed(2)} m · floor ${box.min.y.toFixed(3)} m · top ${box.max.y.toFixed(2)} m`);
  else console.log(`ok  ${row.id.padEnd(18)} ${largest.toFixed(2)} m · floor ${box.min.y.toFixed(3)} m · top ${box.max.y.toFixed(2)} m · tall`);
}

if (failures.length) {
  console.error(`check-props: ${failures.length} prop(s) break the placement contract`);
  for (const line of failures.slice(0, 20)) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(`check-props: ${rows.length} prop(s) sit on the floor and stay inside the contract`);
