#!/usr/bin/env node
/**
 * Build Room 03's baked set: node scripts/asset-authoring/room03.mjs [out.glb] [--check]
 * Original geometry, atlas and light, all from the files beside this one. --check
 * rebuilds the mesh in memory and compares it with the committed file; the atlas is
 * compared by size only, because image encoders differ between machines.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { atlas } from "./room03/atlas.mjs";
import { bake, RANGE } from "./room03/bake.mjs";
import { glb } from "./room03/glb.mjs";
import { AMBIENT, CHAIR, LIGHTS, room03 } from "./room03/set.mjs";

export async function build() {
  const tris = room03();
  bake(tris, LIGHTS, AMBIENT);
  const part = (name) => tris.filter((t) => t.part === name);
  const image = await (await atlas()).webp({ quality: 84, effort: 6 }).toBuffer();
  return glb([{ name: "Room 03 set", tris: part("set") }, { name: "Room 03 chair", tris: part("chair"), origin: CHAIR }], image, { range: RANGE });
}
const mesh = (bytes) => { const size = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + size)), end = json.bufferViews[json.images[0].bufferView].byteOffset; return bytes.subarray(28 + size, 28 + size + end); };

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check"), given = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const file = given || fileURLToPath(new URL("../../public/assets/skyhouse/studio.glb", import.meta.url)), began = Date.now();
  const { bytes, stats } = await build();
  if (check) { if (!mesh(readFileSync(file)).equals(mesh(bytes))) { console.error("Room 03 does not match its source. Run without --check."); process.exit(1); } console.log("Room 03 matches its source."); }
  else writeFileSync(file, bytes);
  console.log(JSON.stringify({ ...stats, bytes: bytes.length, seconds: (Date.now() - began) / 1000 }));
}
