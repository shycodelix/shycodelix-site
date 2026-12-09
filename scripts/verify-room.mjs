#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The creator room gate.

   Four things the brief asks to be checked, not eyeballed:
     - the locked table (4.2 × 3.6 × 2.7, eye 1.65, door 0.9 × 2.1, desk 0.75,
       shelf 1.8, bed 2.0 × 1.4 × 0.5);
     - every prop's base within 2 cm of the surface it stands on;
     - five props, five destinations;
     - every asset on the allowed licence list and every credits row naming one.
   Plus the one thing that keeps the room from going back to boxes: the scene
   must load a real model for every model prop.
   --------------------------------------------------------------------------- */

import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const layout = await import("../components/creator-room/layout.js");
const { ROOM, PROPS, DESTINATIONS, INTERACTIVES, CREDITS, colliders } = layout;

const ALLOWED = new Set(["CC0-1.0", "CC-BY-4.0", "CC-BY-3.0", "MIT", "ISC", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0", "Zlib", "MPL-2.0", "OFL-1.1", "Original work"]);
const problems = [];
const check = (ok, message) => {
  if (!ok) problems.push(message);
};

/* ---------- the table ---------- */
const table = [
  ["room width", ROOM.width, 4.2],
  ["room depth", ROOM.depth, 3.6],
  ["ceiling", ROOM.height, 2.7],
  ["eye height", ROOM.eye, 1.65],
  ["door width", ROOM.door.width, 0.9],
  ["door height", ROOM.door.height, 2.1],
  ["desk height", ROOM.desk.height, 0.75],
  ["shelf height", ROOM.shelf.height, 1.8],
  ["bed length", ROOM.bed.length, 2.0],
  ["bed width", ROOM.bed.width, 1.4],
  ["bed height", ROOM.bed.height, 0.5],
];
for (const [name, actual, expected] of table) check(Math.abs(actual - expected) < 1e-9, `${name} is ${actual}, the table says ${expected}`);

/* ---------- grounding ---------- */
const surfaceTop = (x, z) => {
  let top = 0;
  for (const b of colliders()) {
    if (x < b.min[0] || x > b.max[0] || z < b.min[2] || z > b.max[2]) continue;
    if (b.name === "floor" || b.name === "ceiling" || b.name.startsWith("wall")) continue;
    if (b.max[1] > top) top = b.max[1];
  }
  return top;
};

for (const prop of PROPS) {
  const baseY = prop.kind === "model" ? prop.base[1] : prop.position[1] - prop.size[1] / 2;
  const x = prop.kind === "model" ? prop.base[0] : prop.position[0];
  const z = prop.kind === "model" ? prop.base[2] : prop.position[2];
  // A prop on a prop (the monitor on the desk) is held to the desk, not the floor.
  // A prop on a prop (the monitor on the desk) is held to the desk, not the floor.
  const expected = baseY > 0.01 ? surfaceTop(x, z) : 0;
  check(Math.abs(baseY - expected) <= 0.02, `${prop.id} base y ${baseY.toFixed(3)} is not within 2 cm of ${expected.toFixed(3)}`);
}

/* ---------- five props, five destinations ---------- */
check(DESTINATIONS.length === 5, `there are ${DESTINATIONS.length} destinations, the brief asks for five`);
check(new Set(DESTINATIONS.map((d) => d.prop)).size === 5, "two destinations share a prop");
check(new Set(DESTINATIONS.map((d) => d.href)).size === 5, "two destinations share a link");
for (const item of INTERACTIVES) check(DESTINATIONS.some((d) => d.prop === item.id), `${item.id} is interactive but opens nothing`);

/* ---------- licences ---------- */
const manifest = JSON.parse(readFileSync(join(ROOT, "public/assets/open-world/manifest.json"), "utf8"));
for (const prop of PROPS.filter((p) => p.kind === "model")) {
  check(existsSync(join(ROOT, "public", prop.model)), `${prop.model} does not exist`);
  const row = manifest.assets.find((a) => a.path === prop.model);
  check(row, `${prop.model} is not in the world manifest, so it has no licence`);
  if (row) check(ALLOWED.has(row.license), `${prop.model} is ${row.license}, which is not on the allowed list`);
}
for (const row of CREDITS) check(ALLOWED.has(row.licence), `credits row "${row.asset}" is ${row.licence}`);

/* ---------- no primitive fallback ---------- */
const scene = readFileSync(join(ROOT, "components/creator-room/scene.js"), "utf8");
check(scene.includes("GLTFLoader"), "the room must load real models, not only boxes");
check(scene.includes("PROPS.filter") && scene.includes("loader.load("), "scene.js does not load the model props from the layout");
check(PROPS.filter((p) => p.kind === "model").length >= 2, "the room must wear at least two real models");
check(!/Placeholder|fallbackBox/.test(scene), "the room must not fall back to a placeholder block");

/* ---------- the two things you can only see ---------- */
// The screen faces the room. A plane at monitorZ + 0.012 faces +Z, which is
// behind its own bezel: the monitor reads as a black slab with a glow.
check(/screenMesh\.rotation\.y = Math\.PI/.test(scene), "the monitor screen must turn to face the room (-Z)");
check(/monitorZ - 0\.012/.test(scene), "the monitor screen must sit in front of its bezel");
check(!/screenMesh\.position\.set\(monitorX, monitorY, monitorZ \+/.test(scene), "the monitor screen is behind its bezel again");
// The skyline is closer and busier than one dark band: at least three ranks.
check(scene.includes("const ranks = [") && (scene.match(/colour: 0x/g) || []).length >= 3, "the window needs three ranks of buildings");
check(scene.includes("pushQuad"), "the window's lit windows must be built as merged quads, not one mesh per light");

if (problems.length) {
  for (const problem of problems) console.error(`room: ${problem}`);
  console.error(`verify-room: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`verify-room: ${PROPS.length} props grounded, ${DESTINATIONS.length} destinations, ${CREDITS.length} credits rows, table matched`);
