import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import * as physics from "../packages/avante-engine/src/room.js";
import { createNeighborhood } from "../packages/avante-engine/src/seoul-services.js";
import { streetSet } from "../lib/penthouse/street-set.js";

const block = createNeighborhood(physics, {}), { layout } = block;
const set = streetSet(block);
const inside = (x, z, [a, b, c, d], m = 0) => x > a - m && x < c + m && z > b - m && z < d + m;
const all = Object.entries(set.lots).flatMap(([surface, list]) => list.map((geometry) => ({ surface, geometry })));

function* triangles(geometry) {
  const p = geometry.attributes.position;
  assert.equal(geometry.index, null, "every piece is ready to merge");
  for (let i = 0; i < p.count; i += 3) yield [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, i + k));
}

test("nothing drawn stands where a walker can walk", () => {
  // The walker is a cylinder, so its edge stays this far from every solid.
  const reach = .2, bad = new Set();
  for (const { surface, geometry } of all) for (const [a, b, c] of triangles(geometry)) {
    if (Math.max(a.y, b.y, c.y) < .08 || Math.min(a.y, b.y, c.y) > 2.1) continue;
    const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / .5));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const q = a.clone().multiplyScalar(i / n).addScaledVector(b, j / n).addScaledVector(c, (n - i - j) / n);
      if (q.y < .08 || q.y > 2.1 || !inside(q.x, q.z, layout.region, -.01)) continue;
      if (!layout.solids.some((s) => inside(q.x, q.z, s.bounds, reach))) bad.add(`${surface} at ${q.toArray().map((v) => v.toFixed(1))}`);
    }
  }
  assert.deepEqual([...bad].slice(0, 8), []);
});

test("the wet road is a gap in the paving, so reflections can show", () => {
  const z = 200, hits = (surface) => set.lots[surface].filter((g) => [...triangles(g)].some((t) => {
    const m = t[0].clone().add(t[1]).add(t[2]).divideScalar(3); return Math.abs(m.x - 150) < 3 && Math.abs(m.z - z) < 2.5 && m.y < .05;
  })).length;
  assert.equal(hits("paver"), 0); assert.ok(hits("asphalt") > 0);
});

test("every sign can be read from the street", () => {
  const mesh = new T.Group();
  for (const { geometry } of all) mesh.add(new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide })));
  mesh.updateMatrixWorld(true);
  for (const s of set.signs) {
    const from = new T.Vector3(...s.at).addScaledVector(new T.Vector3(...s.facing), .6);
    const hit = new T.Raycaster(from, new T.Vector3(...s.facing).negate(), 0, .6 - .004).intersectObject(mesh, true)[0];
    assert.equal(hit, undefined, `${s.name} is covered`);
  }
});

test("cables hang between poles and clear the traffic", () => {
  assert.ok(set.cables.length >= 6);
  for (const c of set.cables) { for (const end of [c[0], c.at(-1)]) assert.ok(set.poles.some((p) => Math.hypot(p[0] - end[0], p[2] - end[2]) < .9 && Math.abs(p[1] - end[1]) < 1.6), `loose end ${end}`); assert.ok(Math.min(...c.map((q) => q[1])) > 4.4); }
});

test("shopfront heights differ and the set stays inside its budget", () => {
  const tops = block.venues.map((v) => Math.max(...all.flatMap(({ geometry }) => { geometry.computeBoundingBox(); const b = geometry.boundingBox; return b.min.x > v.x - 3.6 && b.max.x < v.x + 3.6 && b.min.z > v.z - 1.6 && b.max.z < v.z + 4.6 ? [b.max.y] : []; })));
  assert.equal(new Set(tops.map((n) => n.toFixed(1))).size, 3, `tops ${tops}`);
  const count = all.reduce((n, { geometry }) => n + geometry.attributes.position.count / 3, 0);
  assert.ok(count < 70000, `${count} triangles`); assert.ok(Object.keys(set.lots).length <= 10);
});

test("the tower sign is not cut off by its own canopy", () => {
  const sign = set.signs.find(({ name }) => name.startsWith("CENTRAL TOWER")), front = block.layout.tower[3], eye = 1.62;
  sign.geometry.computeBoundingBox(); const { min, max } = sign.geometry.boundingBox;
  const edges = set.lots.metal.concat(set.lots.plaster).map((g) => { g.computeBoundingBox(); return g.boundingBox; }).filter((b) => b.min.y > 2.5 && b.max.y < min.y + .2 && b.max.z > front + .5 && b.max.z < front + 4 && b.min.x < min.x && b.max.x > max.x);
  assert.ok(edges.length, "the canopy is there");
  for (const d of [7, 10, 16]) for (const b of edges) { const t = (front + d - b.max.z) / (front + d - min.z); assert.ok(t > 1 || eye + (min.y - eye) * t > b.max.y - .02, `hidden from ${d} m`); }
});
