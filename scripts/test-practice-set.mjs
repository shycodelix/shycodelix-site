import test from "node:test";
import assert from "node:assert/strict";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { PRACTICE_TRACK } from "../packages/avante-embedded/src/kanda-practice-drive.js";
import { coupeGeometry, yardSet } from "../lib/penthouse/practice-set.js";

const corners = (g) => Array.from({ length: g.attributes.position.count }, (_, i) => new Vector3().fromBufferAttribute(g.attributes.position, i));

test("the yard draws nothing in the way that the car cannot hit", () => {
  const { minX, maxX, minZ, maxZ } = PRACTICE_TRACK.bounds, bad = new Set();
  for (const [surface, list] of Object.entries(yardSet().lots)) for (const g of list) {
    assert.equal(g.index, null); const p = corners(g);
    for (let i = 0; i < p.length; i += 3) for (let a = 0; a <= 12; a++) for (let b = 0; b <= 12 - a; b++) {
      const q = p[i].clone().multiplyScalar(a / 12).addScaledVector(p[i + 1], b / 12).addScaledVector(p[i + 2], (12 - a - b) / 12);
      if (q.y < .06 || q.y > 2.4 || q.x < minX + .15 || q.x > maxX - .15 || q.z < minZ + .15 || q.z > maxZ - .15) continue;
      if (!PRACTICE_TRACK.walls.some(({ min, max }) => q.x > min.x - .15 && q.x < max.x + .15 && q.z > min.z - .15 && q.z < max.z + .15)) bad.add(`${surface} ${q.toArray().map((n) => n.toFixed(1))}`);
    }
  }
  assert.deepEqual([...bad].slice(0, 5), []);
});

test("the coupe stands on four round wheels inside its collision circle", () => {
  const { body, wheel, wheels } = coupeGeometry(), p = corners(body), r = Math.max(...corners(wheel).map((v) => Math.hypot(v.y, v.z)));
  assert.equal(wheels.length, 4); for (const w of wheels) assert.ok(Math.abs(w[1] - r) < .003, "a wheel floats or sinks");
  for (const v of p) assert.ok(Math.hypot(v.x, v.z) < PRACTICE_TRACK.carRadius && v.y > .1, `${v.toArray()}`);
  // A coupe: the roof is lower than it is long, and the cabin is narrower than the shoulders.
  const wide = (from, to) => Math.max(...p.filter((v) => v.y > from && v.y < to && Math.abs(v.z) < .5).map((v) => Math.abs(v.x)));
  assert.ok(Math.max(...p.map((v) => v.y)) < 1.36); assert.ok(wide(.5, .9) - wide(1.2, 1.36) > .2);
  const shell = new Mesh(body, new MeshBasicMaterial()), both = new Mesh(body, new MeshBasicMaterial({ side: DoubleSide })), from = new Vector3(), inward = [];
  for (let i = 0; i < 24; i++) for (const y of [.3, .55, .8, 1.05, 1.22, 3]) { from.set(Math.sin(i * .2618) * 5, y, Math.cos(i * .2618) * 5); const ray = new Raycaster(from, new Vector3(from.x * .02, Math.min(y, .9), from.z * .12).sub(from).normalize()), [a] = ray.intersectObject(shell), [b] = ray.intersectObject(both); if (b && Math.abs((a?.distance ?? 99) - b.distance) > .02) inward.push(b.point.toArray().map((n) => n.toFixed(2)).join()); }
  assert.deepEqual(inward, [], "panels are inside out");
  // Both sides match.
  const key = (v) => `${Math.abs(v.x).toFixed(3)} ${v.y.toFixed(3)} ${v.z.toFixed(3)}`;
  assert.equal(new Set(p.filter((v) => v.x > .01).map(key)).size, new Set(p.filter((v) => v.x < -.01).map(key)).size);
});

test("the yard stays small", () => {
  const count = Object.values(yardSet().lots).flat().reduce((n, g) => n + g.attributes.position.count / 3, 0);
  assert.ok(count < 30000, `${count}`);
});
