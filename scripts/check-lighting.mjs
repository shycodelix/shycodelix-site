#!/usr/bin/env node
/* R-013 #6: the room keeps one tone mapping, one sun, one fog and one PMREM environment. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const file = readFileSync("components/creator-room/scene.js", "utf8");

test("tone mapping is ACES, set once", () => {
  assert.equal((file.match(/toneMapping\s*=(?!=)/g) || []).length, 1);
  assert.match(file, /renderer\.toneMapping = THREE\.ACESFilmicToneMapping;/);
});

test("one sun and one fog", () => {
  assert.equal((file.match(/new THREE\.DirectionalLight/g) || []).length, 1);
  assert.equal((file.match(/new THREE\.FogExp2/g) || []).length, 1);
  assert.match(file, /key\.castShadow = true/);
  assert.match(file, /key\.shadow\.radius = 3/);
});

test("one PMREM environment with a synthetic fallback", () => {
  assert.match(file, /new THREE\.PMREMGenerator\(renderer\)/);
  assert.match(file, /scene\.environment = pmrem\.fromScene/);
  assert.match(file, /scene\.environment = pmrem\.fromEquirectangular/);
  assert.match(file, /\.catch\(\(\) => \{\}\)/);
});

test("the night HDRI is shipped at native resolution", () => {
  assert.ok(existsSync("public/assets/open-world/env/city-night-1k.hdr"), "city-night-1k.hdr exists");
});
