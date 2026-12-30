import test from "node:test";
import assert from "node:assert/strict";
import { DoubleSide, Raycaster, Scene, Vector3 } from "three";
import { mountServices } from "../lib/penthouse/service-scene.js";

function counter(t) {
  // Only the lettering atlas needs a DOM. Intersect the actual merged solids.
  const scene = new Scene();
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) };
  t.after(() => {
    delete globalThis.document;
    for (const mesh of scene.children) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  });
  mountServices(scene, [{ id: "cafe", x: 160, z: 211 }], { hour: 20 });
  assert.equal(scene.children.length, 2, "one solids batch plus lettering");
  const solids = scene.children.find(m => m.material.vertexColors);
  solids.material.side = DoubleSide;
  return solids;
}

test("café stool base meets the rendered floor without sinking or floating", t => {
  const mesh = counter(t);
  const ray = new Raycaster(new Vector3(162.04, .1, 212.42), new Vector3(0, -1, 0), 0, .1);
  const [top, base, floor] = ray.intersectObject(mesh);
  assert.ok(top.point.y > base.point.y);
  assert.ok(Math.abs(base.point.y - floor.point.y) < .0001, `gap: ${base.point.y - floor.point.y}m`);
});

test("baked café floor darkens locally beneath the stool and counter", t => {
  const {position, color} = counter(t).geometry.attributes;
  function red(x, z) {
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(position.getY(i) - .018) < .0001 &&
          position.getX(i) === 160 + x && position.getZ(i) === 211 + z) return color.getX(i);
    }
    assert.fail("missing floor sample");
  }
  assert.ok(red(2, 1.5) < .6 * red(-2, 1.5), "stool contact");
  assert.ok(red(0, 2.5) < .65 * red(0, 2), "counter kick plate");
  assert.equal(red(1, 1), red(-1, 1), "open walkway");
});

test("both cups and the toast have continuous support down to the café counter", t => {
  const solids = counter(t);
  for (const x of [-1.51, -1.16, .96]) {
    for (const offset of [-.013, .008, .017]) {
      const origin = new Vector3(160 + x + offset, .97, 211 + (x < 0 ? 2.694 : 3.004));
      const hits = new Raycaster(origin, new Vector3(0, 1, 0), 0, .24).intersectObject(solids);
      let top = 0;
      for (const {point, face} of hits) {
        if (face.normal.y > 0) top = point.y;
        else assert.ok(Math.abs(point.y - top) < .0001, `x=${x}: base ${point.y}, support ${top}`);
      }
      assert.ok(top > 1.12, "a missing cup or toast cannot pass");
    }
  }
});
