import test from "node:test";
import assert from "node:assert/strict";
import { DoubleSide, Raycaster, Scene, Vector3 } from "three";
import { mountServices } from "../lib/penthouse/service-scene.js";

test("both cups and the toast have continuous support down to the café counter", t => {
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
