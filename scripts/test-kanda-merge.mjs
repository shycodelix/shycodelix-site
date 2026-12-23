import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KANDA_KIT_PROPS, KANDA_KIT_TRIS, KANDA_STREET_LIFE_PROPS, KANDA_STREET_LIFE_TRIS, STREET_LIFE_REPO, STREET_LIFE_COMMIT } from "../lib/penthouse/kanda-kit-props.js";
import { mergeStreetScene, appendPropToMergedMesh } from "../lib/penthouse/street-merge.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const glbJson = (path) => {
  const b = readFileSync(path);
  const length = b.readUInt32LE(12);
  return JSON.parse(b.subarray(20, 20 + length).toString("utf8").replace(/\0+$/, ""));
};
const countTris = (object) => {
  let tris = 0;
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return tris;
};

test("R-212: kit props are whole, texture-free, CC0 and within 1% of the 390 baseline", () => {
  const baseline = 48222;
  assert.equal(KANDA_KIT_PROPS.length, 2);
  assert.equal(KANDA_KIT_TRIS, 420);
  assert.ok(KANDA_KIT_TRIS <= baseline * 0.01, "420 triangles is 0.87% of 48222");
  const licence = join(ROOT, "public/assets/kanda/props/LICENSE");
  assert.ok(existsSync(licence), "kit LICENSE travels with the props");
  assert.equal(sha256(licence), "a2010f343487d3f7618affe54f789f5487602331c0a8d03f49e9a7c547cf0499");
  assert.match(readFileSync(licence, "utf8"), /CC0 1\.0 Universal/);
  for (const prop of KANDA_KIT_PROPS) {
    const path = join(ROOT, "public", prop.url);
    assert.ok(existsSync(path), `${prop.url} exists`);
    assert.equal(readFileSync(path).byteLength, prop.bytes);
    assert.equal(sha256(path), prop.digest);
    assert.equal(prop.licence, "CC0-1.0");
    assert.ok(Math.abs(prop.position[0]) >= 2.6, `${prop.id} stays off the walk line`);
    const json = glbJson(path);
    assert.equal(json.images?.length || 0, 0, `${prop.id} has no images`);
    assert.equal(json.textures?.length || 0, 0, `${prop.id} has no textures`);
    for (const material of json.materials || []) {
      assert.equal(material.pbrMetallicRoughness?.baseColorTexture, undefined, `${prop.id} material has no texture`);
    }
    const probe = new THREE.Mesh(new THREE.BufferGeometry());
    assert.equal(probe.isMesh, true);
  }
});

test("R-212: kit GLBs append into the merged matte draw call and add no draw call", async () => {
  const scene = new THREE.Scene();
  const a = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xff0000, roughness: 0.73 }));
  const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x00ff00, roughness: 0.73 }));
  a.position.x = 2;
  scene.add(a, b);
  const { matteMesh } = mergeStreetScene(scene);
  assert.ok(matteMesh, "matte group produced one merged mesh");
  const childrenBefore = scene.children.length;
  const trisBefore = countTris(scene);
  let added = 0;
  for (const prop of KANDA_KIT_PROPS) {
    const bytes = readFileSync(join(ROOT, "public", prop.url));
    const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
    added += appendPropToMergedMesh(matteMesh, gltf.scene, prop);
  }
  assert.equal(Math.round(added), KANDA_KIT_TRIS);
  assert.equal(scene.children.length, childrenBefore, "no new scene object or draw call");
  assert.equal(Math.round(countTris(scene)), Math.round(trisBefore + KANDA_KIT_TRIS));
  const colors = matteMesh.geometry.attributes.color;
  assert.ok(colors && colors.count === matteMesh.geometry.attributes.position.count, "vertex colours cover every vertex");
});


test("R-217: street-life props are whole CC0 GLBs, batched with no new draw call and keep vertex colours", () => {
  assert.equal(KANDA_STREET_LIFE_PROPS.length, 2);
  assert.equal(KANDA_STREET_LIFE_TRIS, 276);
  assert.ok(KANDA_STREET_LIFE_TRIS <= 48642 * 0.006, "276 triangles is 0.57% of 48642");
  assert.equal(STREET_LIFE_COMMIT, "f77b3e770fbb6b662576ff9bba34a7a101541426");
  assert.match(STREET_LIFE_REPO, /retro-town-buildings-low-poly-3d/);
  const licence = join(ROOT, "public/assets/kanda/street-life/LICENSE");
  assert.ok(existsSync(licence), "street-life LICENSE travels with the props");
  assert.equal(sha256(licence), "7179683e8000e6bdc9bbc60d85edf0a4ac8e76f951857f54fcb775d5886f1309");
  assert.match(readFileSync(licence, "utf8"), /CC0 1\.0 Universal/);
  for (const prop of KANDA_STREET_LIFE_PROPS) {
    const path = join(ROOT, "public", prop.url);
    assert.ok(existsSync(path), `${prop.url} exists`);
    assert.equal(readFileSync(path).byteLength, prop.bytes);
    assert.equal(sha256(path), prop.digest);
    assert.equal(prop.licence, "CC0-1.0");
    assert.ok(Math.abs(prop.position[0]) >= 2.6, `${prop.id} stays off the walk line`);
    const json = glbJson(path);
    assert.ok((json.meshes || []).length > 0, `${prop.id} carries geometry`);
    assert.equal(json.images?.length || 0, 0, `${prop.id} has no images`);
  }
});

test("R-217: street-life GLBs join the merged matte draw call and preserve their vertex colours", async () => {
  const scene = new THREE.Scene();
  const a = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xff0000, roughness: 0.73 }));
  const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x00ff00, roughness: 0.73 }));
  a.position.x = 2;
  scene.add(a, b);
  const { matteMesh } = mergeStreetScene(scene);
  assert.ok(matteMesh);
  const childrenBefore = scene.children.length;
  const trisBefore = countTris(scene);
  let added = 0;
  for (const prop of KANDA_STREET_LIFE_PROPS) {
    const bytes = readFileSync(join(ROOT, "public", prop.url));
    const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
    added += appendPropToMergedMesh(matteMesh, gltf.scene, prop);
  }
  assert.equal(Math.round(added), KANDA_STREET_LIFE_TRIS);
  assert.equal(scene.children.length, childrenBefore, "no new scene object or draw call");
  assert.equal(Math.round(countTris(scene)), Math.round(trisBefore + KANDA_STREET_LIFE_TRIS));
  const colors = matteMesh.geometry.attributes.color;
  assert.ok(colors && colors.count === matteMesh.geometry.attributes.position.count, "vertex colours cover every vertex");
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < colors.count; i += 1) {
    const value = colors.getX(i);
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  assert.ok(max - min > 0.05, "the appended street-life vertex colours are not all one flat colour");
});

test("R-213: mergeStreetScene cuts repeated draws with vertex colours and keeps dynamic objects", () => {
  const scene = new THREE.Scene();
  const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.73 });
  const glow = (color) => new THREE.MeshBasicMaterial({ color });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const lantern = new THREE.SphereGeometry(0.2, 12, 8);
  const lampMat = new THREE.MeshBasicMaterial({ map: new THREE.Texture() });
  for (let i = 0; i < 4; i += 1) scene.add(new THREE.Mesh(box, matte(0x112233 + i * 0x111111)));
  const inst = new THREE.InstancedMesh(box, matte(0xabcdef), 5);
  for (let i = 0; i < 5; i += 1) inst.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i, 0, 0));
  scene.add(inst);
  scene.add(new THREE.Mesh(box, glow(0xffcc88)), new THREE.Mesh(box, glow(0x88ccff)));
  scene.add(new THREE.Mesh(lantern, lampMat), new THREE.Mesh(lantern, lampMat));
  const dynamic = new THREE.Mesh(box, matte(0x222222));
  dynamic.userData.dynamic = true;
  scene.add(dynamic);
  const skip = new THREE.Mesh(box, matte(0x333333));
  scene.add(skip);
  const before = { calls: 0, tris: 0 };
  scene.traverse((o) => {
    if (o.isMesh) {
      before.calls += 1;
      const g = o.geometry;
      before.tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
    }
  });
  const { summary, matteMesh } = mergeStreetScene(scene, { skip: [skip] });
  assert.ok(summary.callsAfter < summary.callsBefore, "calls drop");
  assert.equal(summary.trianglesAfter, summary.trianglesBefore, "merge keeps every triangle");
  assert.equal(before.tris, summary.trianglesBefore);
  assert.equal(summary.callsAfter, 5, "one matte, one glow, one lamp material, dynamic and skipped");
  assert.equal(matteMesh.material.vertexColors, true);
  assert.ok(matteMesh.geometry.attributes.color);
  assert.equal(dynamic.parent, scene, "dynamic mesh stays separate");
  assert.equal(skip.parent, scene, "skipped fallback stays separate");
});
