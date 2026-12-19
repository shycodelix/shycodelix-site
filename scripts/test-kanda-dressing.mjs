import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { KANDA_REUSED } from "../lib/penthouse/kanda-assets.js";

const ledger = JSON.parse(readFileSync("../registry/absorb-ledger.json", "utf8"));
const manifest = JSON.parse(readFileSync("public/assets/kanda/manifest.json", "utf8"));

for (const row of KANDA_REUSED) {
  test(`Kanda reuse ${row.id} is whole, CC0 and in the absorb ledger`, () => {
    assert.match(row.url, /^\/assets\/open-world\//, "reuses the whole Open World file");
    const file = `public${row.url}`;
    assert.ok(existsSync(file), `${file} exists`);
    assert.ok(statSync(file).size > 100_000, "whole glTF is present");
    const ledgerRow = ledger.assets.find((asset) => asset.name === row.ledger);
    assert.ok(ledgerRow, `ledger row ${row.ledger} exists`);
    assert.equal(ledgerRow.path, row.url);
    assert.equal(ledgerRow.licence, "CC0-1.0");
    const manifestRow = manifest.reusedOpenWorld.find((asset) => asset.id === row.id);
    assert.ok(manifestRow, `manifest row ${row.id} exists`);
    assert.equal(manifestRow.ledger, row.ledger);
    assert.equal(manifestRow.licence, "CC0-1.0");
  });
}

test("Kanda raises material response, sky/fog and contact shadows", () => {
  const scene = readFileSync("lib/penthouse/scene.js", "utf8");
  const world = readFileSync("lib/penthouse/world-dressing.js", "utf8");
  assert.match(scene, /scene\.environmentIntensity=0\.42/);
  assert.match(scene, /MeshPhysicalMaterial\(\{color,roughness:\.8/);
  assert.match(scene, /float clouds=/);
  assert.match(scene, /uniform vec3 zenith,mid,horizon,glow,city,cloud,moonDir/);
  assert.match(scene, /rimLight=new THREE\.PointLight/);
  assert.match(world, /clearcoat/);
  assert.match(world, /puddleMat/);
  assert.match(world, /contactShadowBatch/);
  assert.match(world, /KANDA_REUSED/);
});
