#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:room — a prop you cannot walk to is a dead control, and that is exactly
   what happened to the arena and lane cabinets when the map grew a south wall.
   This reads `components/RoomWalk.js` as text, pulls the MAP rows and the PROPS
   coordinates, and refuses any prop standing in a wall.

   Text parsing is the honest tool here: the room is a JSX component and its map
   is a literal. Importing it would mean standing up React to read two arrays.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import { ASSETS } from "../packages/avante-engine/src/assets.js";

const FILE = "components/RoomWalk.js";
const source = readFileSync(FILE, "utf8");

const mapMatch = source.match(/const MAP = \[([\s\S]*?)\];/);
if (!mapMatch) {
  console.error(`check:room — no MAP literal in ${FILE}`);
  process.exit(1);
}
const rows = [...mapMatch[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);

const propsBlock = source.match(/const PROPS = \[([\s\S]*?)\n\];/);
if (!propsBlock) {
  console.error(`check:room — no PROPS array in ${FILE}`);
  process.exit(1);
}

const props = [...propsBlock[1].matchAll(/\{\s*id:\s*"([a-z]+)",\s*x:\s*([\d.]+),\s*y:\s*([\d.]+)/g)].map(
  (match) => ({ id: match[1], x: Number(match[2]), y: Number(match[3]) }),
);

if (!props.length) {
  console.error("check:room — PROPS parsed as empty; the shape of the entries changed");
  process.exit(1);
}

const problems = [];
const width = Math.max(...rows.map((row) => row.length));

for (const prop of props) {
  const column = Math.floor(prop.x);
  const row = Math.floor(prop.y);
  if (!rows[row]) {
    problems.push(`${prop.id} is at (${prop.x}, ${prop.y}) — outside the map (${rows.length} rows)`);
    continue;
  }
  if (column < 0 || column >= width) {
    problems.push(`${prop.id} is at x=${prop.x}, outside the ${width}-column map`);
    continue;
  }
  if (rows[row][column] !== "0") {
    problems.push(`${prop.id} is at (${prop.x}, ${prop.y}), cell "${rows[row][column]}" — that is a wall, not floor`);
  }
}

// The visitor must start on floor too, or the room begins inside a wall.
const start = source.match(/x:\s*([\d.]+),\s*y:\s*([\d.]+),\s*dir:/);
if (start) {
  const row = Math.floor(Number(start[2]));
  const column = Math.floor(Number(start[1]));
  const cell = rows[row] ? rows[row][column] : undefined;
  if (cell !== "0") problems.push(`the visitor starts at (${start[1]}, ${start[2]}) on cell "${cell ?? "void"}"`);
}

// The browser playtest had to route from the studio, through the east doorway,
// to the coupe. A prop that is on floor but walled off is just as dead, so the
// map is searched rather than trusted: four-neighbour BFS from the start.
const coupe = props.find((prop) => prop.id === "coupe");
if (start && coupe) {
  const from = [Math.floor(Number(start[1])), Math.floor(Number(start[2]))];
  const goal = `${Math.floor(coupe.x)},${Math.floor(coupe.y)}`;
  const seen = new Set([`${from[0]},${from[1]}`]);
  const queue = [from];
  let reached = false;
  while (queue.length) {
    const [x, y] = queue.shift();
    if (`${x},${y}` === goal) { reached = true; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || ny >= rows.length || nx >= width) continue;
      if (rows[ny][nx] !== "0") continue;
      const key = `${nx},${ny}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push([nx, ny]);
    }
  }
  if (!reached) problems.push("the coupe is on floor but unreachable on foot from the visitor's start");
}

// Every prop must have geometry: either a handcrafted case in the 3D kit or an id
// in the engine's street registry. Without this, a typo in a prop id quietly
// becomes a crate in the corner and nobody notices.
const renderSource = readFileSync("components/openworld/render3d.js", "utf8");
const handcrafted = new Set([...renderSource.matchAll(/case\s+"([a-z]+)"/g)].map((match) => match[1]));
const registered = new Set(ASSETS.map((asset) => asset.id));
for (const prop of props) {
  if (!handcrafted.has(prop.id) && !registered.has(prop.id)) {
    problems.push(`${prop.id} has no builder: not in render3d's switch and not in the engine asset registry`);
  }
}

// Every interactive prop must have a branch in `act`, and every prop without one
// must at least have lines to say. A label with neither is a dead control with a
// nice sprite.
const handled = new Set([...source.matchAll(/prop\.action === "([a-z]+)"/g)].map((match) => match[1]));
// Actions the world answers without `act`: the ramp launches when it is driven
// over, so asking for [E] on it would be the wrong control.
const physical = new Set(["ramp"]);
const entries = [...propsBlock[1].matchAll(/\{[^\n]*id:\s*"([a-z]+)"[^\n]*\}/g)].map((match) => match[0]);
for (const entry of entries) {
  const id = entry.match(/id:\s*"([a-z]+)"/)[1];
  const action = entry.match(/action:\s*"([a-z]+)"/)?.[1];
  if (action && !handled.has(action) && !physical.has(action)) problems.push(`${id} offers "${action}" but act() has no branch for it`);
  if (!action && !/lines:/.test(entry)) problems.push(`${id} is decorative: no action and no lines`);
}

if (problems.length) {
  console.error(`check:room — ${problems.length} unreachable prop${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

console.log(`check:room ok: ${props.length} props on ${rows.length}×${width} floor, visitor starts on floor`);
