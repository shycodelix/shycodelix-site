import test from "node:test";
import assert from "node:assert/strict";
import { PANORAMA, panoramaData } from "../lib/penthouse/seoul-panorama.js";

const data = panoramaData(), count = data.position.length / 3;
const at = (i) => data.position.slice(3 * i, 3 * i + 3);

test("the panorama has one complete set of values for each vertex", () => {
  for (const [name, size] of [["night", 3], ["day", 3], ["pane", 3]]) { assert.equal(data[name].length, count * size, name); assert.ok(data[name].every(Number.isFinite), name); }
  assert.ok(Math.max(...data.index) < count); assert.ok(data.index.length / 3 < 9000, `${data.index.length / 3} triangles`);
  for (const name of ["night", "day"]) assert.ok(data[name].every((n) => n >= 0 && n <= 1), `${name} leaves the colour range`);
});

test("no building enters the apartment, its terrace or the quay below", () => {
  for (const b of data.blocks) assert.ok(b.x + b.w / 2 < -12 || b.z + b.d / 2 < -15.6, `${JSON.stringify(b)}`);
});

test("the river stays open between the two banks", () => {
  const [near, far] = PANORAMA.river;
  for (const b of data.blocks) { const inner = -b.x + b.w / 2 < near && -b.z + b.d / 2 < near, outer = -b.x - b.w / 2 > far || -b.z - b.d / 2 > far; assert.ok(inner || outer, `stands in the water: ${JSON.stringify(b)}`); }
  assert.ok(data.blocks.filter((b) => Math.max(-b.x, -b.z) > far).length > 30); assert.ok(data.blocks.filter((b) => Math.max(-b.x, -b.z) < near).length > 60);
});

test("the view keeps depth: low roofs near, towers only further out, and a clear moon", () => {
  const eye = [0, 1.6, 0], moon = [-12, 8.45, -46];
  for (const b of data.blocks) if (Math.max(-b.x, -b.z) < 21) assert.ok(PANORAMA.ground + b.h < .9, `a near roof blocks the view at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
  for (const b of data.blocks) for (let t = 0; t <= 1; t += .005) { const [x, y, z] = eye.map((n, k) => n + (moon[k] - n) * t); assert.ok(!(Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 && y < PANORAMA.ground + b.h), "a tower hides the moon"); }
});

test("the same city is built every time", () => { assert.deepEqual(panoramaData().position, data.position); });
