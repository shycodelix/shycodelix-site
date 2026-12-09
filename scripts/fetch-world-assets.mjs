#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   fetch-world-assets — put the realistic CC0 set in place, and prove it.

   The open world used to draw Kenney / Quaternius low-poly kits: ~690 triangles
   a person, flat colours, a texture path the mirror never had. This script
   replaces that pack with CC0 models that carry PBR textures inside the file,
   and writes every fact the build needs back into the manifest:

     id, role, path, sha256, bytes, triangles, images

   Rules it enforces while it works:
     - only grab3d.com and polyhaven.com (both CC0 1.0) are fetched;
     - a downloaded file must be a glb with at least one embedded image;
     - a file is simplified / resized only through gltf-transform, and the
       manifest records that the vendored bytes are the modified ones;
     - the hash in the manifest is of the bytes that ship, never of the download.

   Usage:
     node scripts/fetch-world-assets.mjs              # everything
     node scripts/fetch-world-assets.mjs --only id    # one row
     node scripts/fetch-world-assets.mjs --dry        # print, fetch nothing
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inspect } from "./inspect-glb.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = join(ROOT, ".cache", "world-assets");
const MANIFEST = join(ROOT, "public", "assets", "open-world", "manifest.json");

/**
 * The set. `slug` is grab3d's own name; `light` picks its game-ready tier.
 * `simplify` (0-1) and `resize` (px) run through gltf-transform before the file
 * is vendored; both are recorded as a modification of the CC0 original.
 */
export const SOURCES = [
  // ---- people. The avatar and the near crowd: one material, PBR, real metres.
  { id: "character-hero", slug: "man-base-character", rigged: true, role: "character", target: "characters/hero.glb", resize: 1024, simplify: 0.18 },
  { id: "character-runner-female", slug: "woman-base-character", rigged: true, role: "character", target: "characters/runner-female.glb", resize: 1024, simplify: 0.18 },
  { id: "character-casual-male", slug: "business-woman", rigged: true, role: "character", target: "characters/casual-male.glb", resize: 1024, simplify: 0.18 },
  { id: "character-worker-male", slug: "mechanic", rigged: true, role: "character", target: "characters/worker-male.glb", resize: 1024, simplify: 0.18 },
  { id: "character-runner-male", slug: "man-in-t-shirt", rigged: true, role: "character", target: "characters/runner-male.glb", resize: 1024, simplify: 0.18 },
  { id: "character-cowboy-male", slug: "hiker", rigged: true, role: "character", target: "characters/cowboy-male.glb", resize: 1024, simplify: 0.18 },
  { id: "character-robot", slug: "android", rigged: true, role: "character", target: "characters/RobotExpressive.glb", resize: 1024, simplify: 0.18 },

  // ---- cars. Light tier is 10-30k triangles with a painted, textured body.
  { id: "vehicle-toy-car", slug: "passenger-car", role: "vehicle", resize: 1024, target: "vehicles/ToyCar.glb" },
  { id: "vehicle-city-car", slug: "1990s-taxi", role: "vehicle", resize: 1024, target: "vehicles/CityCar.glb" },
  { id: "vehicle-sedan", slug: "1990s-sedan", role: "vehicle", resize: 1024, target: "vehicles/sedan.glb" },
  { id: "vehicle-box", slug: "1990s-delivery-van", role: "vehicle", resize: 1024, target: "vehicles/box.glb" },
  { id: "vehicle-ambulance", slug: "1990s-suv", role: "vehicle", resize: 1024, target: "vehicles/ambulance.glb" },

  // ---- the town. Facades with windows, sills and clutter baked into the mesh.
  { id: "town-commercial-a", slug: "city-block-filler", role: "building", resize: 1024, target: "town/commercial-a.glb" },
  { id: "town-commercial-c", slug: "cinema", role: "building", resize: 1024, target: "town/commercial-c.glb" },
  { id: "town-commercial-f", slug: "general-store", role: "building", resize: 1024, target: "town/commercial-f.glb" },
  { id: "town-skyscraper-a", slug: "university-building", role: "building", resize: 1024, target: "town/skyscraper-a.glb" },
  { id: "town-skyscraper-c", slug: "bank", role: "building", resize: 1024, target: "town/skyscraper-c.glb" },
  { id: "town-suburban-a", slug: "duplex-house", role: "building", resize: 1024, target: "town/suburban-a.glb" },
  { id: "town-suburban-d", slug: "bungalow", role: "building", resize: 1024, target: "town/suburban-d.glb" },
  { id: "town-suburban-f", slug: "garage", role: "building", resize: 1024, target: "town/suburban-f.glb" },

  // ---- street furniture, the penthouse and the props you walk past.
  { id: "prop-desk", slug: "kitchen-counter", role: "prop", resize: 1024, target: "props/desk.glb" },
  { id: "prop-chair", slug: "wingback-chair", role: "prop", resize: 1024, target: "props/chair.glb" },
  { id: "prop-bookcase", slug: "grocery-shelf", role: "prop", resize: 1024, target: "props/bookcase.glb" },
  { id: "prop-lamp", slug: "harbor-lamp-post", role: "prop", resize: 1024, target: "props/lamp.glb" },
  { id: "prop-screen", slug: "television", role: "prop", resize: 1024, target: "props/screen.glb" },
  { id: "prop-bench", slug: "park-bench", role: "prop", resize: 1024, target: "props/bench.glb" },
  { id: "prop-dumpster", slug: "dumpster", role: "prop", resize: 1024, target: "props/dumpster.glb" },
  { id: "prop-hydrant", slug: "fire-hydrant", role: "prop", resize: 1024, target: "props/hydrant.glb" },
  { id: "prop-mailbox", slug: "mailbox", role: "prop", resize: 1024, target: "props/mailbox.glb" },
  { id: "prop-vending", slug: "vending-machine-snack", role: "prop", resize: 1024, target: "props/vending.glb" },
  { id: "prop-bench-plaza", slug: "park-bench", role: "prop", resize: 1024, target: "props/bench-plaza.glb" },
  { id: "prop-hydrant-two", slug: "fire-hydrant", role: "prop", resize: 1024, target: "props/hydrant-two.glb" },
];

/** The crowd reuses the six people; each mini id names the one it draws. */
const CROWD = [
  ["character-mini-male-a", "character-hero"],
  ["character-mini-male-b", "character-worker-male"],
  ["character-mini-male-c", "character-casual-male"],
  ["character-mini-male-d", "character-runner-male"],
  ["character-mini-male-e", "character-cowboy-male"],
  ["character-mini-male-f", "character-hero"],
  ["character-mini-female-a", "character-runner-female"],
  ["character-mini-female-b", "character-casual-male"],
  ["character-mini-female-c", "character-runner-female"],
  ["character-mini-female-d", "character-worker-male"],
  ["character-mini-female-e", "character-runner-female"],
  ["character-mini-female-f", "character-casual-male"],
];

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const kb = (bytes) => Math.round(bytes / 1024);

function log(...parts) {
  console.log(...parts);
}

async function download(url, destination) {
  if (existsSync(destination) && statSync(destination).size > 1024) return destination;
  mkdirSync(dirname(destination), { recursive: true });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(destination, buffer);
  return destination;
}

function transformGlb(input, output, row) {
  const run = (args, from, to) => execFileSync("npx", ["--yes", "@gltf-transform/cli@4", ...args, from, to], { cwd: ROOT, stdio: "ignore" });
  let from = input;
  let to = `${output}.a.glb`;
  if (row.resize) {
    run(["resize", "--width", String(row.resize), "--height", String(row.resize)], from, to);
    from = to;
    to = `${output}.b.glb`;
  }
  if (row.simplify) {
    run(["simplify", "--ratio", String(row.simplify), "--error", "0.02"], from, to);
    from = to;
  }
  copyFileSync(from, output);
}

async function one(row) {
  // Not every model has a game-ready `-light` twin; the plain file is the same
  // CC0 model with more triangles, which the simplify step then brings down.
  const candidates = [
    ...(row.rigged ? [{ stem: `${row.slug}-rigged`, url: `https://grab3d.com/dl/${row.slug}-rigged/${row.slug}-rigged.glb` }] : []),
    { stem: `${row.slug}-light`, url: `https://grab3d.com/dl/${row.slug}/${row.slug}-light.glb` },
    { stem: row.slug, url: `https://grab3d.com/dl/${row.slug}/${row.slug}.glb` },
  ];
  let cached = null;
  for (const candidate of candidates) {
    const file = join(CACHE, `${candidate.stem}.glb`);
    try {
      cached = await download(candidate.url, file);
      break;
    } catch {
      cached = null;
    }
  }
  if (!cached) throw new Error(`no light or plain download for ${row.slug}`);
  let bytes = readFileSync(cached);
  const upstream = inspect(bytes);
  if (!upstream) throw new Error(`${row.slug}: the download is not a glb`);
  let modified = null;
  if (row.simplify || row.resize) {
    const work = join(CACHE, `${row.slug}-vendored.glb`);
    transformGlb(cached, work, row);
    bytes = readFileSync(work);
    modified = `${row.simplify ? `simplified ×${row.simplify}` : ""}${row.simplify && row.resize ? ", " : ""}${row.resize ? `textures ${row.resize}px` : ""}`;
  }
  const report = inspect(bytes);
  if (!report) throw new Error(`${row.slug}: the download is not a glb`);
  if (report.images.total === 0) throw new Error(`${row.slug}: no image in the file, it would draw flat`);
  if (report.plain.length) throw new Error(`${row.slug}: ${report.plain.length} material(s) with no texture and no colour`);
  const target = join(ROOT, "public", "assets", "open-world", row.target);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
  return {
    ...row,
    source: candidates.find((candidate) => cached.endsWith(`${candidate.stem}.glb`))?.url || cached,
    license: "CC0-1.0",
    attribution: "Grab3D, CC0 1.0 (public domain dedication) — no attribution required, credited here anyway.",
    sha256: sha256(bytes),
    bytes: bytes.length,
    triangles: report.triangles,
    images: report.images.total,
    upstreamImages: upstream.images.total,
    modified,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes("--dry");
  const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;

  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  const byPath = new Map(manifest.assets.map((asset) => [asset.path.replace("/assets/open-world/", ""), asset]));

  // Write each model onto the path its manifest row already owns: the runtime
  // maps assets by id and path, so a new filename would be an orphan file and
  // the world would keep drawing the old pack.
  const ownerPath = new Map(manifest.assets.map((asset) => [asset.id, asset.path.replace("/assets/open-world/", "")]));
  const rows = (only ? SOURCES.filter((row) => row.id === only) : SOURCES).map((row) => ({
    ...row,
    target: ownerPath.get(row.id) || row.target,
  }));
  for (const row of rows) byPath.set(row.target, byPath.get(row.target) || null);
  if (dry) {
    for (const row of rows) log(`${row.id} ← https://grab3d.com/dl/${row.slug}/${row.slug}-light.glb → ${row.target}`);
    return;
  }

  const done = [];
  for (const row of rows) {
    try {
      const asset = await one(row);
      done.push(asset);
      log(`ok   ${asset.id.padEnd(22)} ${String(asset.triangles).padStart(7)} tris ${String(kb(asset.bytes)).padStart(5)} kB  images ${asset.images}${asset.modified ? `  (${asset.modified})` : ""}`);
    } catch (error) {
      log(`fail ${row.id}: ${error.message}`);
      process.exitCode = 1;
    }
  }

  // Rewrite the manifest rows that these assets own, and add the crowd aliases.
  const next = manifest.assets.map((asset) => {
    const relative = asset.path.replace("/assets/open-world/", "");
    const fresh = done.find((row) => row.target === relative);
    if (fresh) {
      return {
        ...asset,
        minBytes: Math.max(1024, Math.floor(fresh.bytes * 0.9)),
        license: fresh.license,
        attribution: fresh.attribution,
        source: `https://grab3d.com/models/${fresh.slug}/`,
        file: fresh.source,
        sha256: fresh.sha256,
        bytes: fresh.bytes,
        triangles: fresh.triangles,
        images: fresh.images,
        upstreamImages: fresh.upstreamImages,
        modified: fresh.modified || undefined,
      };
    }
    return asset;
  });

  // Every asset row now carries the facts the gate checks.
  for (const asset of next) {
    const relative = asset.path.replace("/assets/open-world/", "");
    if (asset.sha256) continue;
    const file = join(ROOT, "public", "assets", "open-world", relative);
    if (!existsSync(file)) continue;
    const bytes = readFileSync(file);
    const report = inspect(bytes);
    if (!report) continue;
    asset.sha256 = sha256(bytes);
    asset.bytes = bytes.length;
    asset.triangles = report.triangles;
    asset.images = report.images.total;
    asset.minBytes = asset.minBytes || Math.max(1024, Math.floor(bytes.length * 0.9));
  }

  // The crowd: one row per mini id, pointing at a vendored person.
  const traded = Object.fromEntries(next.map((asset) => [asset.id, asset]));
  for (const [id, sourceId] of CROWD) {
    const source = traded[sourceId];
    if (!source) continue;
    const mini = next.find((asset) => asset.id === id);
    if (!mini) continue;
    mini.path = source.path;
    mini.sha256 = source.sha256;
    mini.bytes = source.bytes;
    mini.triangles = source.triangles;
    mini.images = source.images;
    mini.license = source.license;
    mini.attribution = source.attribution;
    mini.source = source.source;
    mini.file = source.file;
    mini.minBytes = source.minBytes;
    mini.aliasOf = source.id;
  }

  manifest.assets = next;
  manifest.retrieved = new Date().toISOString().slice(0, 10);
  manifest.upstream = "https://grab3d.com/free-gltf-models (CC0 1.0)";
  manifest.pack = "Grab3D realistic CC0 — light tier, PBR textures embedded";
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  log(`\nmanifest: ${next.length} rows, ${next.filter((a) => a.triangles).length} with a measured triangle count`);
}

if (process.argv[1]?.endsWith("fetch-world-assets.mjs")) {
  await main();
}
