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
import { PROPS } from "../lib/penthouse/layout.js";
import { BASIN, WC } from "../lib/penthouse/furnishings.js";
import { PLATE, TRAY_TOP } from "../lib/penthouse/shower.js";
import { buildLiftFront } from "../lib/penthouse/lift-front.js";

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

/** One plain mesh of a baked part, so a test can ask what a ray meets. */
function solid(part) {
  const own = tris.filter((t) => t.part === part), geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(own.flatMap((t) => t.p.flat()), 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  return (from, way, far = 5) => { const [hit] = new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...way), 0, far).intersectObject(mesh); return hit && { ...hit, cell: own[hit.faceIndex].mat }; };
}
/** A point in a fixture's unit box, in world metres. */
const fixture = (kind, x, y, z) => { const p = PROPS.find((q) => q.kind === kind), [w, d, h] = p.size, v = new THREE.Vector3(x * w, y * h, z * d).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.turn ?? 0); return [p.at[0] + v.x, v.y, p.at[1] + v.z]; };
const close = (got, want, by, what) => assert.ok(Math.abs(got - want) < by, `${what}: ${got?.toFixed(3)} m, not ${want.toFixed(3)} m`);

test("the live basin stream leaves the baked spout and lands in the baked bowl", () => {
  const look = solid("bath"), out = fixture("vanity", BASIN.x, BASIN.outlet, BASIN.z), drain = fixture("vanity", BASIN.x, BASIN.drain, BASIN.z), mid = [out[0], (out[1] + drain[1]) / 2, out[2]];
  close(look(mid, [0, 1, 0])?.point.y, out[1], .012, "spout mouth"); close(look(mid, [0, -1, 0])?.point.y, drain[1], .012, "bowl floor");
});

test("the flush water stays inside the baked toilet bowl at every level", () => {
  const look = solid("bath"), p = PROPS.find((q) => q.kind === "toilet");
  for (let i = 0; i <= 8; i++) {
    const level = .26 + .58 * i / 8, r = THREE.MathUtils.lerp(WC.throat, WC.lip, level), at = fixture("toilet", 0, THREE.MathUtils.lerp(WC.low, WC.high, level), WC.z);
    for (const [way, edge] of [[[1, 0, 0], p.size[0] * WC.rx * r], [[0, 0, 1], p.size[1] * WC.rz * r], [[0, 0, -1], p.size[1] * WC.rz * r]]) { const hit = look(at, way); assert.ok(hit && hit.distance > edge - .004 && hit.distance < edge + .03, `level ${level.toFixed(2)} ${way}: wall ${hit?.distance.toFixed(3)}, water ${edge.toFixed(3)}`); }
    assert.ok(look(at, [0, -1, 0], .2), "a bowl floor below the water"); assert.equal(look(at, [0, 1, 0], .4), undefined, "nothing covers the water");
  }
});

test("the live rain leaves the baked plate and stops on a tray the player can stand on", () => {
  const look = solid("bath"), [px, py, pz, w, t, d] = PLATE, mid = fixture("shower", px, .5, pz);
  for (const [x, z] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) {
    const from = [...fixture("shower", px + x * w, .5, pz + z * d)];
    close(look(from, [0, 1, 0])?.point.y, fixture("shower", 0, py - t / 2, 0)[1], .012, "rain plate"); close(look(from, [0, -1, 0])?.point.y, fixture("shower", 0, TRAY_TOP, 0)[1], .012, "tray");
  }
  assert.ok(fixture("shower", 0, TRAY_TOP, 0)[1] < .05, "feet sink into the tray"); assert.ok(mid);
});

test("the baked lift button sits where a player can press it", () => {
  const cube = new THREE.BoxGeometry(), box = (parent, x, y, z, w, h, d) => { const m = new THREE.Mesh(cube); m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m; };
  const { x, y, z } = buildLiftFront(new THREE.Group(), box, {}).position, hit = solid("entry")([x, y, z - .5], [0, 0, 1]);
  close(hit?.point.z, z, .04, "button face"); assert.ok(hit.cell.glow, "the button is lit");
});

test("the headboard cushions are closed on top and never share a plane with the board", () => {
  const near = tris.filter((t) => t.part === "bedroom" && t.p.every(([x, y, z]) => x > 5.1 && x < 7.5 && y > .4 && y < 1.3 && z < -7.4));
  // First surface facing up under a point, by its normals: the baker settles winding later. Backs are not drawn, so a gap shows the board.
  const top = (x, z) => near.reduce((best, { p: [a, b, c], n, mat }) => {
    const area = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (Math.abs(area) < 1e-9 || n[0][1] + n[1][1] + n[2][1] <= 0) return best;
    const v = ((b[2] - a[2]) * (x - a[0]) - (b[0] - a[0]) * (z - a[2])) / area, u = ((x - c[0]) * (a[2] - c[2]) - (z - c[2]) * (a[0] - c[0])) / area;
    if (u < 0 || v < 0 || u + v > 1) return best;
    const y = a[1] * (1 - u - v) + b[1] * v + c[1] * u; return y > best.y ? { y, cell: mat.cell } : best;
  }, { y: -1, cell: "nothing" });
  const gaps = [];
  for (let i = 0; i < 6; i++) for (const dx of [-.12, 0, .12]) for (const z of [-7.52, -7.49, -7.46]) { const hit = top(6.3 - .925 + i * .37 + dx, z); if (hit.y < 1.15) gaps.push(`${i} ${dx} ${z}: ${hit.cell} at ${hit.y.toFixed(2)}`); }
  assert.deepEqual(gaps, [], "holes in the cushion tops");
  const level = new Set(near.filter((t) => t.p.every(([, , z]) => Math.abs(z + 7.535) < 1e-4)).map((t) => t.mat.cell + t.mat.tint));
  assert.ok(level.size < 2, `two materials share the plane z = -7.535: ${[...level].join(" / ")}`);
});
