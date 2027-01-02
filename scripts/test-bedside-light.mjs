/* R-348: the authored suite is one unlit mesh, so its vertex colours carry the lamp light.
   These run the real furnishHome and mountInteriors against the shipped GLB's own data. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { furnishHome } from "../lib/penthouse/home.js";
import { PROPS } from "../lib/penthouse/layout.js";
import { buildFurnishing } from "../lib/penthouse/furnishings.js";
import { mountInteriors } from "../lib/penthouse/prep.js";
import { LAMP_REACH } from "../lib/penthouse/bedside-light.js";
import { createPenthouse, currentRoom, interact, grab, movePenthouse } from "../lib/penthouse/runtime.js";

const file = readFileSync(new URL("../public/assets/skyhouse/bedroom.glb", import.meta.url));
const jsonBytes = file.readUInt32LE(12), gltf = JSON.parse(file.toString("utf8", 20, 20 + jsonBytes));
function accessor(i, Type, size) {
  const { count, bufferView } = gltf.accessors[i], view = gltf.bufferViews[bufferView];
  const at = 28 + jsonBytes + (view.byteOffset || 0);
  return new Type(file.buffer.slice(file.byteOffset + at, file.byteOffset + at + count * size * Type.BYTES_PER_ELEMENT));
}
const [part] = gltf.meshes[0].primitives;
function suite() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(accessor(part.attributes.POSITION, Float32Array, 3), 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(accessor(part.attributes.TEXCOORD_0, Float32Array, 2), 2));
  geometry.setAttribute("color", new THREE.BufferAttribute(accessor(part.attributes.COLOR_0, Uint16Array, 4), 4, true));
  geometry.setIndex(new THREE.BufferAttribute(accessor(part.indices, Uint16Array, 1), 1));
  const root = new THREE.Group();
  root.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  return root;
}

function house(cloth) {
  globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };
  const scene = new THREE.Scene(), dynamic = new Set(), state = createPenthouse(), cube = new THREE.BoxGeometry(), requests = [];
  const mat = (color, options) => new THREE.MeshStandardMaterial({ color, ...options });
  const add = (parent, geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
  const block = (parent, x, y, z, w, h, d, material) => { const mesh = add(parent, cube, material, x, y, z); mesh.scale.set(w, h, d); return mesh; };
  const flat = mat(0x888888);
  const rail = mat(0x243039, { roughness: .32, metalness: .5 });
  const mats = new Proxy({}, { get: (_, key) => key === "rail" ? rail : flat });
  const home = furnishHome(scene, state, { block, add, mat, cloth, lit: flat, dim: flat, glass: flat, panelGold: flat, mats, batchFurniture() {}, dynamic });
  const bed = new THREE.Group(); scene.add(bed); dynamic.add(bed);
  const sets = mountInteriors(scene, dynamic, state.doors, bed, { load: (url, ok, _, fail) => requests.push({ url, ok, fail }) });
  Object.assign(state.room.player, { x: 5.98, z: -4.4 });
  let mesh;
  const frame = () => { home.update(state.room.elapsed); sets.update(state.room.player, currentRoom(state)); };
  frame();
  const pending = () => requests.find((r) => r.url.endsWith("/bedroom.glb"));
  return {
    state, scene, bed, sets, home, frame,
    arrive() { const root = suite(); mesh = root.children[0]; pending().ok({ scene: root }); return root; },
    missing() { pending().fail(new Error("404")); },
    lamps(left, right) { state.flags.bedLamp = left; state.flags.rightLamp = right; frame(); return this.colors(); },
    colors() { const c = mesh.geometry.attributes.color; return Float32Array.from({ length: c.count * 4 }, (_, i) => c.getComponent(i >> 2, i & 3)); },
    color: () => mesh.geometry.attributes.color, mesh: () => mesh,
  };
}
const point = accessor(part.attributes.POSITION, Float32Array, 3);
const near = (i, x) => Math.hypot(point[i * 3] - x, point[i * 3 + 1] - 1.14, point[i * 3 + 2] + 6.83);
const count = point.length / 3, LEFT = 4.58, RIGHT = 8.05;
/** Mean added light over the vertices picked. */
const gain = (a, b, pick) => { let sum = 0, n = 0; for (let i = 0; i < count; i++) if (pick(i)) { n++; for (let c = 0; c < 3; c++) sum += b[i * 4 + c] - a[i * 4 + c]; } assert.ok(n > 20); return sum / n; };

test("each switch warms its own side of the bed and off restores every neutral colour exactly", () => {
  const h = house(); h.arrive(); h.frame();
  const off = h.colors(), source = accessor(part.attributes.COLOR_0, Uint16Array, 4);
  assert.deepEqual(off, Float32Array.from(source, (n) => n / 65535), "neutral is the authored colour");
  const left = h.lamps(true, false), right = h.lamps(false, true), both = h.lamps(true, true);
  const byLeft = (i) => near(i, LEFT) < 1.1, byRight = (i) => near(i, RIGHT) < 1.1;
  assert.ok(gain(off, left, byLeft) > .05, "left lamp reaches the bed and nightstand");
  assert.ok(gain(off, right, byRight) > .05, "right lamp reaches the bed and nightstand");
  assert.ok(gain(off, left, byLeft) > 8 * gain(off, left, byRight));
  assert.ok(gain(off, right, byRight) > 8 * gain(off, right, byLeft));
  for (let i = 0; i < off.length; i++)
    assert.ok(Math.abs(both[i] - (left[i] + right[i] - off[i])) < 1e-6, "both is exactly the sum of the two lamps");
  assert.deepEqual(h.lamps(false, false), off);
  for (let i = 0; i < 40; i++) h.lamps(!!(i & 1), !!(i & 2));
  assert.deepEqual(h.lamps(false, false), off, "no drift after 40 switches");
});

test("the light is warm, bounded and local; distant vertices and alpha keep their bits", () => {
  const h = house(); h.arrive(); h.frame();
  const off = h.colors(), both = h.lamps(true, true);
  let far = 0;
  for (let i = 0; i < count; i++) {
    const [r, g, b] = [0, 1, 2].map((c) => both[i * 4 + c] / Math.max(off[i * 4 + c], 1e-9));
    assert.equal(both[i * 4 + 3], off[i * 4 + 3]);
    if (off[i * 4 + 2] > .001) assert.ok(r >= g - 1e-5 && g >= b - 1e-5 && b >= 1 - 1e-5, "never cools or darkens");
    assert.ok(r < 2, "never more than doubles");
    if (near(i, LEFT) >= LAMP_REACH && near(i, RIGHT) >= LAMP_REACH) { far++; for (let c = 0; c < 4; c++) assert.equal(both[i * 4 + c], off[i * 4 + c]); }
  }
  assert.ok(far > 100, "the suite has vertices out of reach");
});

test("the glow is strong enough to see on linen, headboard and nightstand, not just measurable", () => {
  const h = house(); h.arrive(); h.frame();
  const off = h.colors(), left = h.lamps(true, false);
  // Mean relative red gain over whole surfaces on the left half. A few percent is invisible in the room.
  const zones = { pillows: [5.2, 6.3, .5, 1, -7.4, -6.7, .16], headboard: [5.2, 6.2, .4, 1.2, -7.5, -7.3, .16],
    nightstand: [4.2, 4.9, .5, .65, -7.2, -6.5, .3], duvet: [5.2, 6.3, .4, .6, -6.5, -5.2, .12] };
  for (const [name, [x0, x1, y0, y1, z0, z1, least]] of Object.entries(zones)) {
    let was = 0, now = 0;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = point.subarray(i * 3, i * 3 + 3);
      if (x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1) { was += off[i * 4]; now += left[i * 4]; }
    }
    assert.ok(now / was - 1 > least, `${name} gains ${(now / was - 1).toFixed(3)}`);
  }
});

test("a late model takes the current lamps, and an idle frame uploads nothing", () => {
  const h = house();
  h.state.flags.bedLamp = true; h.frame();
  h.arrive(); h.frame();
  const late = h.colors();
  h.lamps(false, false);
  assert.notDeepEqual(h.colors(), late);
  assert.deepEqual(h.lamps(true, false), late, "late arrival equals switching after load");
  const version = h.color().version;
  for (let i = 0; i < 30; i++) h.frame();
  assert.equal(h.color().version, version);
});

test("geometry, material and the scene graph stay the same", () => {
  const h = house(), root = h.arrive(), mesh = h.mesh(), { geometry, material } = mesh;
  const kept = [geometry.index, geometry.attributes.position, geometry.attributes.uv], nodes = [], lights = [];
  h.scene.traverse((o) => { nodes.push(o); if (o.isLight) lights.push(o); });
  h.frame(); h.lamps(true, true);
  const after = []; h.scene.traverse((o) => after.push(o));
  assert.equal(after.length, nodes.length); assert.equal(root.children.length, 1);
  assert.deepEqual([mesh.geometry, mesh.material], [geometry, material]);
  assert.deepEqual([geometry.index, geometry.attributes.position, geometry.attributes.uv], kept);
  assert.deepEqual(Object.keys(geometry.attributes).sort(), ["color", "position", "uv"]);
  assert.deepEqual(Array.from(geometry.attributes.position.array), Array.from(point));
  assert.equal(lights.length, h.scene.children.filter((o) => o.isLight).length);
});

test("a missing model keeps the fallback bed, and disposal leaves a stale mesh alone", () => {
  const lost = house(); lost.missing();
  lost.state.flags.bedLamp = lost.state.flags.rightLamp = true;
  assert.doesNotThrow(() => { lost.frame(); lost.frame(); });
  assert.equal(lost.bed.visible, true);
  const h = house(); h.arrive(); h.frame(); h.lamps(true, false);
  const before = h.colors(), version = h.color().version;
  h.sets.dispose();
  h.state.flags.bedLamp = false; h.state.flags.rightLamp = true;
  assert.doesNotThrow(() => h.home.update(0));
  assert.deepEqual(h.colors(), before); assert.equal(h.color().version, version);
  const late = house(); late.sets.dispose();
  late.state.flags.bedLamp = true;
  late.arrive(); assert.doesNotThrow(() => late.home.update(0));
});

test("the real switches do it, standing and lying down, without touching the simulation", () => {
  const h = house(); h.arrive(); h.frame();
  const off = h.colors(), { state } = h, control = createPenthouse();
  Object.assign(state.room.player, { x: 4.54, z: -5.9 });
  assert.ok(interact(state, "lamp").ok); h.frame();
  assert.notDeepEqual(h.colors(), off);
  assert.ok(interact(state, "lamp").ok); h.frame();
  assert.deepEqual(h.colors(), off);
  Object.assign(state.room.player, { x: 5.98, z: -4.4 });
  assert.ok(interact(state, "bed").ok);
  for (let i = 0; i < 60; i++) movePenthouse(state, {});
  const lying = JSON.stringify(state.room.player);
  assert.ok(grab(state).ok); h.frame();
  assert.equal(state.flags.bedLamp, true); assert.notDeepEqual(h.colors(), off);
  assert.equal(JSON.stringify(state.room.player), lying); assert.equal(state.rest, "bed");
  // The same inputs with no renderer attached must give the same simulation.
  Object.assign(control.room.player, { x: 5.98, z: -4.4 });
  assert.ok(interact(control, "bed").ok);
  for (let n = 0; n < 60; n++) movePenthouse(control, {});
  assert.deepEqual(state.room.boxes, control.room.boxes);
  assert.deepEqual(state.room.player, control.room.player);
});

// Exercise the same real home update with the optional room sets still pending.
test("basin stream spans the air gap from the faucet to a recessed drain and resets", () => {
  const h = house();
  const vanity = PROPS.find(p => p.kind === "vanity");
  const fitting = buildFurnishing(THREE, vanity.kind, vanity.size, vanity.size[2]);
  fitting.position.set(vanity.at[0], 0, vanity.at[1]);
  fitting.rotation.y = vanity.turn;
  fitting.updateMatrixWorld();
  checkTap(h, "basin", [fitting], .28);
});

test("kitchen stream spans the air gap above the prep sink, including without prep.glb", () => {
  const h = house();
  h.scene.updateMatrixWorld();
  checkTap(h, "sink", h.scene.children.filter(o => o.isMesh && o.visible), .26);
});

function checkTap(h, flag, fittings, lipOffset) {
  const hidden = h.scene.children.filter(o => o.isMesh && !o.visible);
  h.state.flags[flag] = true;
  h.frame();
  const visible = hidden.filter(o => o.visible);
  assert.equal(visible.length, 1);
  const stream = visible[0];
  const bounds = new THREE.Box3().setFromObject(stream);
  const center = bounds.getCenter(new THREE.Vector3());
  function hit(origin, dy) {
    const ray = new THREE.Raycaster(origin, new THREE.Vector3(0, dy, 0));
    const [surface] = ray.intersectObjects(fittings);
    assert.ok(surface, dy > 0 ? "no faucet above the stream" : "no drain below the stream");
    return surface.point.y;
  }
  const outlet = hit(center, 1), drain = hit(center, -1);
  assert.ok(Math.abs(outlet - bounds.max.y) < .001, `outlet ${outlet}, water ${bounds.max.y}`);
  assert.ok(Math.abs(drain - bounds.min.y) < .001, `drain ${drain}, water ${bounds.min.y}`);
  const rim = hit(new THREE.Vector3(center.x + lipOffset, 1.2, center.z), -1);
  assert.ok(rim - drain > .09 && outlet - rim > .08);
  h.state.flags[flag] = false;
  h.frame();
  assert.equal(stream.visible, false);
  h.sets.dispose();
}

test("R477 hanging clothes clear both wardrobe tracks throughout sliding and reset", () => {
  const { scene, state, frame } = house();
  const slide = state.room.slides.find(s => s.id === "wardrobe");
  const fixed = scene.children.find(o => o.position.x === 8.145 && o.position.y === 1.22);
  const moving = scene.children.find(o => o.isGroup && o.position.x === 8.05);
  const rack = scene.children.find(o => o.children.some(p => p.position.x === 8.46 && p.position.y === 2.05));
  const box = o => new THREE.Box3().setFromObject(o, true);
  const back = scene.children.find(o => o.position.x === 8.8 && o.position.y === 1.23);
  const bounds = box(rack);
  const limit = box(fixed).max.x;
  assert.ok(bounds.min.x > limit, `fixed panel clearance ${bounds.min.x - limit} m`);
  assert.ok(bounds.max.x < box(back).min.x);
  const garments = rack.children.filter(o => box(o).getSize(new THREE.Vector3()).y > .5);
  assert.equal(garments.length, 8);
  for (const [i, garment] of garments.entries()) {
    const shape = box(garment);
    assert.equal(garment.material.metalness ?? 0, 0, "cloth must not inherit metal rail highlights");
    assert.ok(rack.children.some(o => o !== garment && box(o).min.y > 1.8 && box(o).intersectsBox(shape)), "supported by a hanger");
    for (const other of garments.slice(i + 1)) assert.ok(!shape.intersectsBox(box(other)));
  }
  for (const u of [0, .25, .5, .75, 1, 0]) {
    slide.offset = u;
    frame();
    assert.equal(moving.position.z, -4.33 + .97 * u);
    assert.ok(!box(moving).intersectsBox(bounds));
    assert.ok(box(rack).equals(bounds));
  }
});

test("R477 island saucers rest on a shelf and clear the backing and sliding door", () => {
  const { scene, state, frame } = house();
  const slide = state.room.slides.find(s => s.id === "cabinet");
  const door = scene.children.find(o => o.isGroup && o.position.z === 2.83);
  const box = o => new THREE.Box3().setFromObject(o, true);
  const island = PROPS.find(p => p.id === "bar");
  const bar = buildFurnishing(THREE, island.kind, island.size, island.size[2]);
  const slab = box(bar.children.find(o => o.position.y === .91));
  const back = box(scene.children.find(o => o.isMesh && o.position.x === -3.53 &&
    o.position.z > 2.59 && o.position.z < 2.64));
  assert.ok(back.max.y <= slab.min.y, "backing clears the stone slab");
  const fittings = scene.children.filter(o => o.isMesh && o.position.z >= back.max.z - .001 &&
    o.position.z < 2.79 && o.position.x > -4.1 && o.position.x < -2.95).map(box);
  assert.ok(fittings.every(b => b.max.y <= slab.min.y && b.min.z >= back.max.z - .0001));
  const dishes = scene.children.filter(o => o.material?.color.getHex() === 0xe7e2ce &&
    o.position.x === -3.72 && o.position.y < .45).map(box).sort((a,b) => a.min.y - b.min.y);
  assert.equal(dishes.length, 4);
  for (const dish of dishes) {
    assert.ok(dish.min.z > back.max.z, `saucer clearance ${dish.min.z - back.max.z} m`);
    assert.ok(dish.max.z - dish.min.z > .12);
  }
  const shelf = scene.children.filter(o => o.isMesh && o.geometry.type === "BoxGeometry")
    .map(box).find(b => b.min.x <= dishes[0].min.x && b.max.x >= dishes[0].max.x &&
      b.min.z <= dishes[0].min.z && b.max.z >= dishes[0].max.z && Math.abs(b.max.y - dishes[0].min.y) < .0001);
  assert.ok(shelf, "lowest saucer has a shelf underneath");
  for (let i = 1; i < dishes.length; i++) {
    assert.ok(Math.abs(dishes[i].min.y - dishes[i - 1].max.y) < .0001, "stack has no floating gaps");
  }
  for (const u of [0, .25, .5, .75, 1, 0]) {
    slide.offset = u;
    frame();
    assert.equal(door.position.x, -3.53 - 1.12 * u);
    for (const fitting of fittings) assert.ok(fitting.max.z < box(door).min.z);
  }
});

test("R477 drawer contents rest on each tray and clear the sides throughout travel", () => {
  const { scene, state, frame } = house();
  const slide = state.room.slides.find(s => s.id === "drawer");
  const rack = scene.children.find(o => o.isGroup && o.position.x === -7.86 && o.position.z === 1.68);
  const bases = rack.children.filter(o => o.scale.x === .39 && o.scale.z === .82);
  assert.equal(bases.length, 3);
  for (const u of [0, .25, .5, .75, 1, 0]) {
    slide.offset = u;
    frame();
    assert.equal(rack.position.x, -7.86 + .38 * u);
    rack.updateMatrixWorld(true);
    const box = o => new THREE.Box3().setFromObject(o, true);
    for (const base of bases) {
      const floor = box(base);
      const contents = rack.children.filter(o => o.position.x < -.05 && Math.abs(o.position.z) < .4 &&
        o.position.y > floor.max.y - .001 && o.position.y < floor.max.y + .16);
      assert.ok(contents.length);
      for (const item of contents.map(box)) {
        const gap = item.min.y - floor.max.y;
        assert.ok(Math.abs(gap) < .0001, `drawer support gap ${gap} m`);
        assert.ok(item.min.x >= floor.min.x && item.max.x < rack.position.x - .033);
        assert.ok(item.min.z > rack.position.z - .3825 && item.max.z < rack.position.z + .3825);
        assert.ok(item.max.y <= floor.max.y + .16);
      }
    }
  }
});

test("R477 four shallow spoon bowls share one nondegenerate two-sided mesh", () => {
  const { scene } = house();
  const rack = scene.children.find(o => o.isGroup && o.position.x === -7.86 && o.position.z === 1.68);
  const bowls = rack.children.filter(o => o.scale.x === .033 && o.scale.z === .023);
  assert.equal(bowls.length, 4);
  const { geometry } = bowls[0];
  assert.ok(bowls.every(o => o.geometry === geometry));
  const vertices = geometry.attributes.position, indices = geometry.index;
  let up = 0, down = 0;
  for (let i = 0; i < indices.count; i += 3) {
    const points = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(vertices, indices.getX(i + j)));
    const face = new THREE.Triangle(...points);
    assert.ok(face.getArea() > 0, "no collapsed pole triangles");
    const normal = face.getNormal(new THREE.Vector3());
    if (normal.y > 0) up++;
    if (normal.y < 0) down++;
  }
  assert.equal(up, 12);
  assert.equal(down, 12);
});

test("R477 flush stays inside a grounded open fixture and returns to its starting level", () => {
  const { state, scene, frame } = house();
  const wc = PROPS.find(p => p.id === "wc");
  const fixture = buildFurnishing(THREE, wc.kind, wc.size, wc.size[2]);
  fixture.position.set(wc.at[0], 0, wc.at[1]);
  fixture.rotation.y = wc.turn;
  const bounds = new THREE.Box3().setFromObject(fixture, true);
  const water = scene.children.find(o => o.isMesh && o.material.transparent &&
    Math.abs(o.position.x - wc.at[0]) < .01 && Math.abs(o.position.z - wc.at[1]) < .25);
  const { x, z } = water.position;
  const surface = (dx, dz) => new THREE.Raycaster(
    new THREE.Vector3(x + dx, 1.2, z + dz), new THREE.Vector3(0, -1, 0)
  ).intersectObject(fixture)[0]?.point.y;
  const rim = surface(.18, 0);
  assert.ok(rim > .39 && rim < .47, `rim height ${rim} m`);
  assert.ok(Math.abs(bounds.min.y) < .0001);
  const initial = water.position.y;
  for (let ticks = 120; ticks >= 0; ticks--) {
    state.flush = ticks;
    frame();
    assert.ok(surface(0, 0) < water.position.y && water.position.y < rim);
    for (const sign of [-1, 1]) {
      assert.ok(surface(sign * water.scale.x * .9, 0) < water.position.y);
      assert.ok(surface(0, sign * water.scale.z * .9) < water.position.y);
    }
    if (ticks === 60) assert.ok(water.position.y < initial - .04);
  }
  assert.equal(water.position.y, initial);
});

test("R477 the moving quilt shares the apartment weave without shifting or disposing it", () => {
  const cloth = new THREE.Texture();
  cloth.repeat.set(3, 3);
  let disposed = false;
  cloth.addEventListener("dispose", () => { disposed = true; });
  const h = house(cloth);
  const quilt = h.scene.children.find(m => m.geometry?.parameters?.widthSegments === 48 &&
    m.geometry.parameters.heightSegments === 40);
  assert.ok(quilt);
  assert.equal(quilt.material.map, cloth);
  const uv = quilt.geometry.attributes.uv.array.slice();
  for (const [rest, pose] of [["bed", .7], ["bed", .9], ["bed", 1], [null, 0], ["bed", 1]]) {
    Object.assign(h.state, { rest, pose });
    h.frame();
    assert.equal(quilt.visible, rest === "bed" && pose > .72);
    assert.deepEqual(quilt.geometry.attributes.uv.array, uv);
    assert.deepEqual(cloth.repeat.toArray(), [3, 3]);
  }
  h.home.dispose();
  assert.equal(disposed, false);
  cloth.dispose();
});
