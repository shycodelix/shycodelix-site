#!/usr/bin/env node
/**
 * Build the apartment's baked sets: node scripts/asset-authoring/home.mjs [--out dir] [--check] [--only open|bedroom|bath]
 * Original geometry, atlases and light from the files in home/ and room03/. --check
 * rebuilds in memory and compares geometry and light with the committed files.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pack, paint } from "./home/atlas.mjs";
import * as open from "./home/open-plan.mjs";
import { bake } from "./room03/bake.mjs";
import { glb } from "./room03/glb.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url)), RANGE = 4;
/** Model twice: once to learn which swatches a part uses, once with its own sheet. */
function model(make) {
  const used = {};
  for (const t of make()) (used[t.part] ??= new Set()).add(t.mat.cell);
  const sheets = Object.fromEntries(Object.entries(used).map(([part, names]) => [part, pack(names)]));
  return { tris: make((part) => sheets[part]), used, sheets };
}
async function write(name, tris, { used, sheets }, range, plain) {
  const image = await (await paint(used[name], sheets[name])).webp({ quality: 84, effort: 6 }).toBuffer();
  return glb([{ name: `Kanda | ${name}`, tris: tris.filter((t) => t.part === name) }], image, { range }, { range, plain, material: `Afterlight | ${name}`, generator: "scripts/asset-authoring/home.mjs" });
}
const hex = (list, scale) => list.map((x) => Math.round(Math.max(0, Math.min(1, x / scale)) * 255).toString(16).padStart(2, "0")).join("");

/** Light on the oak floor, and in the air at chest height, as two small grids. */
function grids(shine) {
  const floor = { x: [-9, 2], z: [-8, 0.2], cols: 34, rows: 26, scale: 1.6 }, air = { x: [-8.75, 1.65], z: [-7.75, 7.75], cols: 14, rows: 20, scale: 1.6 };
  const at = (g, i, j) => [g.x[0] + ((g.x[1] - g.x[0]) * i) / (g.cols - 1), g.z[0] + ((g.z[1] - g.z[0]) * j) / (g.rows - 1)], each = (g, f) => { const out = []; for (let j = 0; j < g.rows; j++) for (let i = 0; i < g.cols; i++) out.push(...f(...at(g, i, j))); return hex(out, g.scale); };
  const inside = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  floor.light = each(floor, (x, z) => shine([inside(x, -8.8, 1.8), 0.0, inside(z, -7.8, 0.2)], [0, 1, 0]));
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
  air.light = each(air, (x, z) => { const all = dirs.map((n) => shine([x, 1.25, z], n)); return [0, 1, 2].map((k) => all.reduce((s, c) => s + c[k], 0) / dirs.length); });
  return { floor, air };
}

export async function build(only) {
  const files = {}, stats = {}, keep = (name, { bytes, stats: s }) => { files[`public/assets/skyhouse/${name}.glb`] = bytes; stats[name] = { ...Object.values(s)[0], bytes: bytes.length }; };
  if (!only || only === "open") {
    const set = model(open.openPlan), shine = bake(set.tris, open.LIGHTS, open.AMBIENT);
    for (const name of ["entry", "kitchen", "lounge"]) keep(name, await write(name, set.tris, set, RANGE));
    files["lib/penthouse/home-light.json"] = Buffer.from(JSON.stringify(grids(shine)) + "\n");
  }
  for (const [name, range, plain] of [["bedroom", 1, true], ["bath", RANGE, false]]) if (!only || only === name) {
    const source = await import(`./home/${name}.mjs`), set = model(source[name]);
    bake(set.tris, source.LIGHTS, source.AMBIENT); keep(name, await write(name, set.tris, set, range, plain));
  }
  return { files, stats };
}
/** Everything before the image: encoders differ between machines, geometry does not. */
export const geometry = (bytes) => { if (bytes[0] === 0x7b) return bytes; const size = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + size)), end = json.bufferViews[json.images[0].bufferView].byteOffset; return bytes.subarray(28 + size, 28 + size + end); };

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), value = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined), began = Date.now();
  const { files, stats } = await build(value("--only")), base = value("--out") || root;
  for (const [path, bytes] of Object.entries(files)) {
    if (!args.includes("--check")) writeFileSync(join(base, path), bytes);
    else if (!geometry(readFileSync(join(root, path))).equals(geometry(bytes))) { console.error(`${path} does not match its source. Run without --check.`); process.exitCode = 1; }
  }
  console.log(JSON.stringify({ ...stats, seconds: (Date.now() - began) / 1000 }));
}
