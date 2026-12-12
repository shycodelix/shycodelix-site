#!/usr/bin/env node
/* The lighting stays one HDRI, one sun, ACES and a fog that follows the palette. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const file = readFileSync("components/openworld/render3d.js", "utf8");

test("tone mapping is ACES, once", () => {
  // The negative lookahead keeps the snapshot's read of renderer.toneMapping out.
  assert.equal((file.match(/toneMapping\s*=(?!=)/g) || []).length, 1);
  assert.match(file, /renderer\.toneMapping = THREE\.ACESFilmicToneMapping;/);
});

test("one sun casts every shadow", () => {
  assert.equal((file.match(/new THREE\.DirectionalLight/g) || []).length, 1);
  assert.equal((file.match(/new THREE\.FogExp2/g) || []).length, 1);
});

test("the fog, the exposure and the sun come from the phase palette", () => {
  for (const line of [
    "scene.fog.color.set(palette.fog);",
    "scene.fog.density = fogBase",
    "renderer.toneMappingExposure = palette.exposure",
    "key.intensity = palette.sunI;",
    "key.color.set(palette.sun);",
  ]) {
    assert.ok(file.includes(line), "missing: " + line);
  }
});

test("the environment is a PMREM'd HDRI, with a named fallback", () => {
  assert.match(file, /new THREE\.PMREMGenerator\(renderer\)/);
  assert.match(file, /pmrem\.fromEquirectangular\(hdr\)/);
  assert.ok(file.includes("scene.environment = envMaps[slot];"));
});

test("the snapshot reports what the light settled on", () => {
  for (const key of ["lighting:", "exposure:", "fogDensity:", "environment:", "sun: {", "toneMapping:"]) {
    assert.ok(file.includes(key), "the snapshot does not report " + key);
  }
});
