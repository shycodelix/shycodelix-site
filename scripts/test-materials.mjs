// R-013 #7: the room's surfaces ship roughness variation and a normal map,
// at full resolution, from a deterministic height field.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tex = readFileSync("components/creator-room/textures.js", "utf8");
const scene = readFileSync("components/creator-room/scene.js", "utf8");
const code = tex.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

test("three surface sets each carry a roughness map and a normal map", () => {
  for (const key of ["roughnessMap:", "normalMap:"]) {
    assert.ok((tex.match(new RegExp(key, "g")) || []).length >= 3, `${key} on plaster, oak and fabric`);
  }
  assert.match(tex, /function normalFromHeight\(/);
  assert.match(tex, /Sobel|const dx =/);
});

test("the texture edge is native 2048 and never reduced", () => {
  assert.match(tex, /export const SIZE = 2048;/);
  assert.ok(!/SIZE\s*\/|Math\.min\(.*SIZE/.test(tex), "no downscale of the texture edge");
  assert.ok(!/Math\.random/.test(code), "deterministic noise, repeatable captures");
});

test("the room shell and props use the textured materials", () => {
  assert.match(scene, /surfaceMaterial\(THREE, "plaster"\)/);
  assert.match(scene, /surfaceMaterial\(THREE, "oak"\)/);
  assert.match(scene, /surfaceMaterial\(THREE, "fabric"\)/);
});
