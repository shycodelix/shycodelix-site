import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { PROPS } from "../lib/penthouse/layout.js";
import { rainShower } from "../lib/penthouse/shower.js";
import { openPlan } from "./asset-authoring/home/open-plan.mjs";
import { bedroom } from "./asset-authoring/home/bedroom.mjs";
import { bath } from "./asset-authoring/home/bath.mjs";
import { buildFurnishing } from "../lib/penthouse/furnishings.js";
import { mergeGroupByMaterial, mergeStaticScene } from "../lib/penthouse/static-batch.js";
import { bakeStaticLight } from "../lib/penthouse/static-bake.js";

function seat(uniformBake) {
  const root = new THREE.Scene();
  root.add(new THREE.HemisphereLight(0xffffff, 0x171620, 3));
  const group = new THREE.Group();
  group.add(buildFurnishing(THREE, "sofa", [2.4, 1], .85));
  root.add(group);
  const batch = mergeGroupByMaterial(group, { uniformBake });
  const faces = [];
  for (const mesh of group.children) {
    if (!mesh.isMesh) continue;
    const { normal } = mesh.geometry.attributes;
    for (let i = 0; i < normal.count; i++) {
      if (Math.abs(normal.getY(i)) > .99) faces.push([mesh, i, normal.getY(i)]);
    }
  }
  bakeStaticLight(root);
  const mean = sign => {
    const values = faces.filter(([, , y]) => sign * y > 0)
      .map(([mesh, i]) => mesh.geometry.attributes.color.getY(i));
    return values.reduce((a, b) => a + b, 0) / values.length;
  };
  return { batch, contrast: mean(1) / mean(-1) };
}

test("static seats receive directional fill without splitting the fallback batches", () => {
  const fallback = seat(true);
  const shaded = seat(false);
  assert.deepEqual(shaded.batch, fallback.batch);
  assert.ok(shaded.contrast > 1.5 * fallback.contrast, JSON.stringify({ fallback, shaded }));
});

// The shipped rooms are generated. Their bytes must still be what the source draws:
// the same number of triangles, over the same corners.
for (const [room, make] of Object.entries({ bath: () => bath(), bedroom: () => bedroom(), entry: openPlan, kitchen: openPlan, lounge: openPlan })) {
  test(`${room} ships the geometry its source describes`, () => {
    const data = readFileSync(new URL(`../public/assets/skyhouse/${room}.glb`, import.meta.url));
    const size = data.readUInt32LE(12), doc = JSON.parse(data.toString("utf8", 20, 20 + size));
    const [place, , , order] = doc.accessors, view = a => doc.bufferViews[a.bufferView], plain = place.componentType === 5126;
    const node = doc.nodes.find(n => n.mesh === 0), step = view(place).byteStride ?? 12;
    const corner = i => [0, 1, 2].map(k => { const at = 28 + size + view(place).byteOffset + i * step; return plain ? data.readFloatLE(at + 4 * k) : data.readInt16LE(at + 2 * k) / 32767 * node.scale[k] + node.translation[k]; });
    const want = make().filter(t => t.part === room).flatMap(t => t.p);
    assert.equal(order.count, want.length);
    // The bake may turn a quad's diagonal, so compare the corners and not their order.
    const cell = p => p.map(x => Math.floor(x * 1000)).join(), drawn = new Set(), drift = [-.0005, .0005];
    for (let i = 0; i < place.count; i++) { const p = corner(i); for (const x of drift) for (const y of drift) for (const z of drift) drawn.add(cell([p[0] + x, p[1] + y, p[2] + z])); }
    const lost = want.filter(p => !drawn.has(cell(p)));
    assert.equal(lost.length, 0, `${lost.length} corners such as ${lost[0]} are missing. Run scripts/asset-authoring/home.mjs`);
  });
}

test("the hanging duvet clears the walnut frame and mattress along both sides and foot", () => {
  const frame = new THREE.Box3(new THREE.Vector3(5.18, .10, -7.52), new THREE.Vector3(7.42, .26, -5.06));
  const mattress = new THREE.Box3(new THREE.Vector3(5.25, .25, -7.42), new THREE.Vector3(7.35, .51, -5.10));
  const cloth = bedroom().filter(t => t.mat.piece === "duvet").map(t => new THREE.Triangle(...t.p.map(p => new THREE.Vector3(...p))));
  for (const { a, b, c } of cloth) for (const p of [a, b, c]) assert.ok(Math.abs(p.x - 6.3) <= 1.15 && p.z <= -5.03, `duvet leaves the bed at ${p.toArray()}`);
  assert.ok(cloth.length > 1000);
  assert.deepEqual({ wood: cloth.filter(t => frame.intersectsTriangle(t)).length, linen: cloth.filter(t => mattress.intersectsTriangle(t)).length }, { wood: 0, linen: 0 });
});

test("baked furniture stays in its original culling group away from distant room surfaces", () => {
  const root = new THREE.Scene();
  for (const [x, uniformBake] of [[0, true], [2, false]]) {
    const group = buildFurnishing(THREE, "sofa", [2.4, 1], .85);
    group.position.x = x;
    root.add(group);
    mergeGroupByMaterial(group, { uniformBake });
  }
  const wall = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  wall.position.x = 20;
  root.add(wall);
  mergeStaticScene(root);
  bakeStaticLight(root);
  mergeStaticScene(root);
  const bounds = root.children.filter(o => o.isMesh).map(o => o.geometry.boundingBox);
  assert.ok(bounds.every(box => box.max.x < 4 || box.min.x > 19));
  assert.ok(bounds.some(box => box.min.x < 0 && box.max.x > 2 && box.max.x < 4));
});


const shower = PROPS.find(p => p.kind === "shower");
test("rain streaks originate under the real nozzle plate and end at the tray", () => {
  const fitting = buildFurnishing(THREE, shower.kind, shower.size, shower.size[2]);
  fitting.position.set(shower.at[0], 0, shower.at[1]);
  fitting.updateMatrixWorld();
  const tray = new THREE.Box3().setFromObject(fitting.children[0]);
  const { spray, update } = rainShower(THREE, shower);
  spray.updateMatrixWorld();
  const points = spray.geometry.attributes.position;
  const ray = new THREE.Raycaster();
  const up = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3();
  const ceiling = [];
  const last = [];
  for (let tick = 0; tick < 120; tick++) {
    update(tick / 60, true);
    for (let i = 0; i < points.count; i += 2) {
      p.fromBufferAttribute(points, i).applyMatrix4(spray.matrixWorld);
      if (!tick) {
        ray.set(new THREE.Vector3(p.x, tray.max.y + .01, p.z), up);
        const [hit] = ray.intersectObject(fitting);
        assert.equal(hit?.object.geometry.type, "CylinderGeometry");
        assert.ok(hit.point.y > 2 && hit.point.y < 2.1);
        ceiling[i] = hit.point.y;
      }
      const head = p.y;
      p.fromBufferAttribute(points, i + 1).applyMatrix4(spray.matrixWorld);
      assert.ok(head <= ceiling[i] + 1e-6 && head >= p.y && p.y >= tray.max.y);
      assert.ok(!tick || p.y < last[i] || (last[i] < tray.max.y + .12 && head > ceiling[i] - .01));
      last[i] = p.y;
    }
  }
});

test("shower replay is cadence independent and the off state never uploads", () => {
  const { spray, update } = rainShower(THREE, shower);
  const points = spray.geometry.attributes.position;
  assert.equal(spray.visible, false);
  for (const tick of [1, 7, 15, 60]) update(tick / 60, true);
  assert.ok(spray.visible);
  const expected = points.array.slice();
  const version = points.version;
  update(2, false);
  assert.equal(points.version, version);
  assert.equal(spray.visible, false);
  for (let tick = 0; tick <= 60; tick++) update(tick / 60, true);
  assert.equal(spray.geometry.attributes.position, points);
  assert.deepEqual(points.array, expected);
});
