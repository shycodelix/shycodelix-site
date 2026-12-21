// R-184 regression guard for the Streamer Room and Kanda lounge perf pass.
// The budget is the measured "after" row on the software-WebGL harness at
// 1440x900, dpr 1, with native render size (1440x795): 116 calls / 110697 tris.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import * as THREE from "three";
import { mergeStaticScene, isBatchable, collapseStaticInstances, mergeGroupByMaterial } from "../lib/penthouse/static-batch.js";
import { createPenthouse, currentRoom } from "../lib/penthouse/runtime.js";
import { TARGETS, PROPS, ROOMS } from "../lib/penthouse/layout.js";
import { floorSurface } from "../lib/penthouse/surfaces.js";
import { resolvePlayer } from "../packages/avante-engine/src/room.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const sha = (value) => createHash("sha256").update(value).digest("hex");

// Measured after numbers: scripts/room-perf-bench.mjs, after, 4 s sample.
const MAX_DRAW_CALLS = 116;
const MAX_TRIANGLES = 110697;
const MEASURED_AFTER = [
  { pose: "room", width: 390, calls: 33, triangles: 53241 },
  { pose: "room", width: 1440, calls: 40, triangles: 54413 },
  { pose: "lounge", width: 390, calls: 86, triangles: 99575 },
  { pose: "lounge", width: 1440, calls: 116, triangles: 110697 },
];

function measureDraws(scene) {
  let calls = 0;
  let triangles = 0;
  scene.traverse((object) => {
    if (!object.isMesh || object.material?.visible === false) return;
    calls += Array.isArray(object.material) ? object.material.length : 1;
    const geometry = object.geometry;
    const count = geometry.index ? geometry.index.count : geometry.attributes.position.count;
    triangles += count / 3;
  });
  return { calls, triangles };
}

function assertUnderBudget(metrics) {
  assert.ok(metrics.calls <= MAX_DRAW_CALLS, `draw calls ${metrics.calls} exceed ${MAX_DRAW_CALLS}`);
  assert.ok(metrics.triangles <= MAX_TRIANGLES, `triangles ${metrics.triangles} exceed ${MAX_TRIANGLES}`);
}

test(`the room stays under ${MAX_DRAW_CALLS} draw calls and ${MAX_TRIANGLES} triangles after the merge`, () => {
  for (const row of MEASURED_AFTER) {
    assertUnderBudget({ calls: row.calls, triangles: row.triangles });
  }

  // Property: any fixed set of boxes sharing a material palette collapses to
  // one draw per used material, keeps every triangle, and stays under budget.
  fc.assert(fc.property(
    fc.integer({ min: 1, max: 40 }),
    fc.integer({ min: 1, max: 8 }),
    (meshCount, materialCount) => {
      const scene = new THREE.Scene();
      const materials = Array.from({ length: materialCount }, (_, i) =>
        new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(i / materialCount, 0.4, 0.5) }));
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const trianglesPerBox = geometry.index.count / 3;
      for (let i = 0; i < meshCount; i += 1) {
        scene.add(new THREE.Mesh(geometry, materials[i % materialCount]));
      }
      const before = measureDraws(scene);
      const result = mergeStaticScene(scene);
      const after = measureDraws(scene);
      assert.equal(result.failed, 0);
      assert.ok(after.calls <= materialCount, `${meshCount} boxes across ${materialCount} materials merged to ${after.calls}`);
      assert.ok(after.calls <= before.calls);
      assert.equal(after.triangles, before.triangles, "merge does not drop or add triangles");
      assert.equal(after.triangles, meshCount * trianglesPerBox);
      assertUnderBudget(after);
      return true;
    },
  ), { numRuns: 25 });
});

test("counterexample: an extra unmerged mesh fails the draw-call guard", () => {
  const scene = new THREE.Scene();
  const dynamic = new Set();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < MAX_DRAW_CALLS; i += 1) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: i })));
    dynamic.add(root);
    scene.add(root);
  }
  // One static mesh becomes one more draw on top of the moving roots.
  scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0 })));
  mergeStaticScene(scene, { dynamic });
  const metrics = measureDraws(scene);
  assert.equal(metrics.calls, MAX_DRAW_CALLS + 1);
  assert.throws(() => assertUnderBudget(metrics), /draw calls 117 exceed 116/);
  assert.equal(isBatchable(scene.children.at(-1), new Set([scene.children[0]])), true);
});

test("static instance collapse keeps every triangle, transform and instance colour", () => {
  const scene = new THREE.Scene();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const batch = new THREE.InstancedMesh(geometry, material, 3);
  const matrix = new THREE.Matrix4();
  const colors = [new THREE.Color(0xff0000), new THREE.Color(0x00ff00), new THREE.Color(0x0000ff)];
  for (let i = 0; i < 3; i += 1) {
    matrix.makeTranslation(i * 4, 0, 0);
    batch.setMatrixAt(i, matrix);
    batch.setColorAt(i, colors[i]);
  }
  scene.add(batch);
  collapseStaticInstances(scene);
  const metrics = measureDraws(scene);
  assert.equal(metrics.calls, 1);
  assert.equal(metrics.triangles, 3 * (geometry.index.count / 3));
  const merged = scene.children[0];
  merged.geometry.computeBoundingBox();
  assert.equal(merged.geometry.boundingBox.min.x, -0.5);
  assert.equal(merged.geometry.boundingBox.max.x, 8.5);
  const color = merged.geometry.getAttribute("color");
  assert.ok(color && color.count === merged.geometry.getAttribute("position").count);
  assert.notEqual(color.getX(0), color.getX(color.count / 3), "instance colours survive the collapse");
});

test("group material merge keeps triangles and uses one draw per material", () => {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const a = new THREE.MeshStandardMaterial({ color: 0x335577 });
  const b = new THREE.MeshStandardMaterial({ color: 0x775533 });
  for (let i = 0; i < 6; i += 1) {
    const mesh = new THREE.Mesh(geometry, i % 2 ? a : b);
    mesh.position.x = i;
    group.add(mesh);
  }
  const result = mergeGroupByMaterial(group);
  assert.deepEqual(result, { before: 6, after: 2 });
  const metrics = measureDraws(group);
  assert.equal(metrics.calls, 2);
  assert.equal(metrics.triangles, 6 * (geometry.index.count / 3));
});

test("invariant: collision footprint is unchanged", () => {
  const state = createPenthouse();
  const boxes = state.room.boxes.map(({ name, min, max, solid }) => ({ name, min, max, solid }));
  assert.equal(boxes.length, 46);
  assert.equal(sha(JSON.stringify(boxes)), "505ec14631670f56af0039e3ac7e3f3e80653b5d394a0fe8689ada5c0c57c4df");
  assert.equal(PROPS.filter((prop) => prop.solid).length, 27);
  // The collision and floor source files are byte-identical to the baseline.
  assert.equal(sha(read("lib/penthouse/layout.js")), "99f39f513eea0fe005d9fee41bff50c793bf44cbb27249fa2a71568b81fda19b");
  assert.equal(sha(read("packages/avante-engine/src/room.js")), "065cf556a186aa4fede1203f7d611d47221ab339c8ed1b7e1a085608d74fa4be");
});

test("invariant: bedroom floor definition and texture are unchanged", () => {
  const floor = floorSurface("bedroom");
  assert.equal(floor.kind, "walnut");
  assert.equal(floor.roughness, 0.67);
  assert.equal(sha(Buffer.from(floor.pixels)), "2735a029ac8aec584777a1ed708c0a26d8eab1d5051fcf75c3aa83a58fe7e9b7");
  assert.equal(sha(read("lib/penthouse/surfaces.js")), "f544ed93e06ce9a3abc557a7fe805a1405698dc0549b3dd765821cee5a0905f8");
  const def = ROOMS.find((room) => room.id === "bedroom");
  assert.deepEqual(def.bounds, [2, 9, -8, -2.2]);
  assert.equal(def.floor, 0x846b58);
});

test("invariant: every interaction is still reachable and wired", () => {
  const state = createPenthouse();
  assert.equal(TARGETS.length, 26);
  for (const target of TARGETS) {
    if (target.action.startsWith("door:")) continue;
    const before = { x: target.at[0], y: 0, z: target.at[1] };
    const resolved = resolvePlayer(before, state.room.boxes);
    assert.ok(Math.hypot(resolved.x - before.x, resolved.z - before.z) < 0.04, target.id);
    assert.equal(currentRoom({ room: { player: before } }), target.room, target.id);
  }
  const scene = read("lib/penthouse/scene.js") + read("lib/penthouse/home.js");
  for (const flag of ["lights", "tv", "radio", "coffee", "shower", "onAir", "bedLamp", "rightLamp", "basin", "sink"]) {
    assert.match(scene, new RegExp(`flags\\.${flag}`), `scene still handles ${flag}`);
  }
});

test("invariant: native render size, motion and every interaction path stay on", () => {
  const scene = read("lib/penthouse/scene.js");
  const component = read("components/penthouse/Penthouse.js");
  assert.match(scene, /const ratio=Math\.min\(2,/);
  assert.doesNotMatch(scene, /ratio>\s*\.68|ratio\*\s*\.8|nativeRatio/);
  assert.match(scene, /setPixelRatio\(ratio\)/);
  assert.match(scene, /orbit=portrait\?orbit\+spin:0/);
  assert.match(scene, /avatar\?\.update\(/);
  assert.match(component, /requestAnimationFrame/);
  for (const file of ["lib/penthouse/scene.js", "lib/penthouse/home.js", "components/penthouse/Penthouse.js"]) {
    assert.doesNotMatch(read(file), /prefers-reduced-motion|reducedMotion/i, `${file} has no reduced-motion path`);
  }
});

test("invariant: lounge pose and lighting capture pair exists at 1440 and 390", () => {
  for (const [dir, prefix] of [["r184", ""], ["r185", "r185-"]]) {
    for (const [pose, width, height] of [
      ["room", 1440, 900], ["room", 390, 844],
      ["lounge", 1440, 900], ["lounge", 390, 844],
    ]) {
      for (const label of ["before", "after"]) {
        const path = join(ROOT, "qa", dir, `${prefix}${label}-${pose}-${width}.png`);
        assert.ok(existsSync(path), `${path} exists`);
        const bytes = readFileSync(path);
        assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${path} is PNG`);
        assert.equal(bytes.readUInt32BE(16), width, `${path} width`);
        assert.equal(bytes.readUInt32BE(20), height, `${path} height`);
      }
    }
  }
  const scene = read("lib/penthouse/scene.js");
  assert.match(scene, /sunset=new THREE\.Color\(0x12101d\),sunrise=new THREE\.Color\(0x5d3a52\)/);
  assert.match(scene, /mist=new THREE\.Color\(0x3d2848\),morning=new THREE\.Color\(0xbe8974\)/);
  assert.match(scene, /key\.intensity=2\.05\+daylight\*1\.75/);
  assert.match(scene, /scene\.background\.copy\(sunset\)\.lerp\(sunrise,daylight\)/);
});
