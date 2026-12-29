import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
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

// 5c050aac buffers (plus the corrected bedroom hem) with only shadeable RGB words masked. This pins
// geometry, atlas/UVs, alpha, lamp emitters and all other GLB bytes.
const invariant = {
  bath: "7c1f783faf28c600fdf31df637151fdda7f3209969a581e88bdb7f533ce06cb8",
  bedroom: "b074627027a2b7f7ce5829c524eb204746247cc81b336d3a24ffc9e509c00021",
  entry: "2469c4c2d06106283bfc9d22c6062c2a3748d30f199863249ce29a6ad3e476e1",
  kitchen: "b8cd430bf9618421161e6dfd52f945852c0b2aaa853e1cb9f9413c6b7ac3f95e",
  lounge: "1cd3d78ce06e50dbcdf5a0aaff6faddccc36f4445b6e41b961b2fa5d1a8b2602",
};
for (const [room, hash] of Object.entries(invariant)) {
  test(`${room} preserves geometry, atlas, emitters and opacity`, () => {
    const data = readFileSync(new URL(`../public/assets/skyhouse/${room}.glb`, import.meta.url));
    const size = data.readUInt32LE(12);
    const doc = JSON.parse(data.toString("utf8", 20, 20 + size));
    const offset = i => 28 + size + doc.bufferViews[i].byteOffset;
    for (let i = 0; i < doc.accessors[2].count; i++) {
      const u = data.readFloatLE(offset(1) + 8 * i);
      const v = data.readFloatLE(offset(1) + 8 * i + 4);
      if (u >= .5 && u < .75 && v < .5) continue;
      const start = offset(2) + 8 * i;
      data.fill(0, start, start + 6);
    }
    assert.equal(createHash("sha256").update(data).digest("hex"), hash);
  });
}

test("the hanging duvet clears the walnut frame and mattress along both sides and foot", () => {
  const data = readFileSync(new URL("../public/assets/skyhouse/bedroom.glb", import.meta.url));
  const size = data.readUInt32LE(12);
  const doc = JSON.parse(data.toString("utf8", 20, 20 + size));
  const start = 28 + size;
  const vertex = i => new THREE.Vector3(...[0, 4, 8].map(d => data.readFloatLE(start + 12 * i + d)));
  const frame = new THREE.Box3(new THREE.Vector3(5.1925, .107, -7.56), new THREE.Vector3(7.4075, .299, -5.08));
  const mattress = new THREE.Box3(new THREE.Vector3(5.26, .269, -7.33), new THREE.Vector3(7.34, .486, -5.1155));
  let tested = 0, wood = 0, linen = 0;
  for (let i = 0; i < doc.accessors[3].count; i += 3) {
    const indices = [0, 1, 2].map(j => data.readUInt16LE(start + doc.bufferViews[3].byteOffset + (i + j) * 2));
    if (!indices.every(j => j >= 2616 && j < 4362)) continue;
    const triangle = new THREE.Triangle(...indices.map(vertex));
    for (const p of [triangle.a, triangle.b, triangle.c]) {
      assert.ok(Math.abs(p.x - 6.3) <= 1.13 && Math.abs(p.z + 6.32) <= 1.275);
    }
    tested++;
    if (frame.intersectsTriangle(triangle)) wood++;
    if (mattress.intersectsTriangle(triangle)) linen++;
  }
  assert.deepEqual({ tested, wood, linen }, { tested: 32 * (23 + 5 + 1 + 8 + 4) * 2, wood: 0, linen: 0 });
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
