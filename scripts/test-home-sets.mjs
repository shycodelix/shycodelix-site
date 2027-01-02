// R-477: the five rooms carried over to Room 03's baked look. Sets, stand-ins and light.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { createPenthouse } from "../lib/penthouse/runtime.js";
import { mountInteriors } from "../lib/penthouse/prep.js";
import { airLight, oakLight } from "../lib/penthouse/home-light.js";
import { openPlan } from "./asset-authoring/home/open-plan.mjs";
import { bedroom } from "./asset-authoring/home/bedroom.mjs";
import { bath } from "./asset-authoring/home/bath.mjs";

const tris = [...openPlan(), ...bedroom(), ...bath()], SETS = ["entry", "kitchen", "lounge", "bedroom", "bath"];
const LIMITS = { entry: [-9, 2, 4, 8], kitchen: [-9, 2, -8, 8], lounge: [-9, 2.12, -8, 0.4], bedroom: [2, 9, -8, -2.2], bath: [2, 9, -2.2, 1.3] };

test("every baked set matches its source and stays inside its size budget", () => {
  for (const name of SETS) {
    const file = readFileSync(new URL(`../public/assets/skyhouse/${name}.glb`, import.meta.url)), json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
    const drawn = json.meshes.reduce((n, m) => n + json.accessors[m.primitives[0].indices].count / 3, 0);
    assert.equal(drawn, tris.filter((t) => t.part === name).length, `${name}: run scripts/asset-authoring/home.mjs`);
    assert.equal(json.materials.length, 1); assert.equal(json.images.length, 1); assert.equal(json.asset.extras.range, name === "bedroom" ? 1 : 4);
    assert.ok(file.length < 700_000 && drawn < 16_000, `${name} is ${file.length} bytes, ${drawn} triangles`);
  }
});

test("the sets stay in their rooms and out of the walking space", () => {
  const solids = createPenthouse("entry").room.boxes.filter((b) => b.solid), stray = new Map();
  const near = ([x, , z]) => solids.some((b) => x > b.min[0] - .31 && x < b.max[0] + .31 && z > b.min[2] - .31 && z < b.max[2] + .31);
  for (const { p, part, mat } of tris) {
    if (!LIMITS[part]) continue;
    const [x0, x1, z0, z1] = LIMITS[part];
    for (const at of p) {
      assert.ok(at[0] > x0 - .2 && at[0] < x1 + .2 && at[2] > z0 - .2 && at[2] < z1 + .2 && at[1] > -.03 && at[1] < 3.4, `${part} ${mat.cell} leaves the room at ${at}`);
      if (at[1] > .06 && at[1] < 1.9 && !near(at)) stray.set(`${part} ${mat.cell} ${at.map((v) => v.toFixed(1))}`, 1);
    }
  }
  assert.deepEqual([...stray.keys()], [], "pieces a player would walk through");
});

test("each room keeps its plain furniture until its set arrives, and for good if it never does", () => {
  for (const name of SETS) for (const ok of [true, false]) {
    const world = createPenthouse("entry"), stands = Object.fromEntries(SETS.map((id) => [id, [new THREE.Group()]])), pending = {}, room = { bedroom: { x: 5, z: -5 }, bath: { x: 5, z: 0 } }[name] ?? { x: -4, z: 4 };
    const sets = mountInteriors(new THREE.Scene(), new Set(), world.doors, new THREE.Group(), { load: (url, good, _, bad) => { pending[url] = [good, bad]; } }, undefined, stands), url = `/assets/skyhouse/${name}.glb`;
    // Two downloads at a time: let the others finish until this one is asked for.
    for (let i = 0; i < 8 && !pending[url]; i++) { sets.update(room, name); for (const key of Object.keys(pending)) if (key !== url) { pending[key][0]({ scene: new THREE.Group() }); delete pending[key]; } }
    assert.ok(pending[url], `${name} was requested`); assert.equal(stands[name][0].visible, true);
    const material = new THREE.MeshBasicMaterial(), root = new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(), material));
    if (ok) pending[url][0]({ scene: root, asset: { extras: { range: 4 } } }); else pending[url][1](new Error("offline"));
    sets.update(room, name); assert.equal(stands[name][0].visible, !ok, `${name} ${ok ? "arrived" : "failed"}`); assert.equal(material.color.r, ok ? 4 : 1); sets.dispose();
  }
});

test("light grids are finite, bounded and continuous through the private doors", () => {
  for (let x = -9; x <= 9; x += .25) for (let z = -8; z <= 8; z += .25) {
    const air = [...airLight(x, z)], oak = oakLight(x, z);
    for (const n of [...air, ...oak]) assert.ok(Number.isFinite(n) && n > 0 && n <= 1.7, `${x},${z}: ${n}`);
  }
  for (const z of [-4.8, -.45]) for (let x = 1.5; x < 2.8; x += .05) { const a = [...airLight(x, z)], b = [...airLight(x + .05, z)]; a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) < .12, `a jump in the doorway at ${x},${z}`)); }
});
