#!/usr/bin/env node
/* Track A / R-194: warm occupied storefront vignette, seeded street dressing,
   absorbed CC0 street props and the unchanged lane collision/path guards. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { DINERS, DINER_MATERIALS, COUNTER_FOOTPRINT } from "../lib/penthouse/storefront-diners.js";
import { STREET_PROPS } from "../lib/penthouse/street-props.js";
import { KANDA_REUSED } from "../lib/penthouse/kanda-assets.js";
import { streetDressing } from "../packages/avante-engine/src/street-dressing.js";
import { street } from "../packages/avante-engine/src/rain-block.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const scene = read("lib/penthouse/rain-scene.js");
const provenance = JSON.parse(read("scripts/fixtures/kanda-provenance.json"));

test("R-194: two readable diners sit inside the solid Night Owl counter footprint", () => {
  assert.equal(DINERS.length, 2);
  assert.equal(new Set(DINERS.map((diner) => diner.id)).size, 2);
  for (const diner of DINERS) {
    assert.ok(diner.parts.length >= 10, `${diner.id} has a full torso, head, two arms and a cup`);
    const materials = new Set(diner.parts.map((part) => part.material));
    assert.ok(materials.size >= 3, `${diner.id} varies its materials`);
    for (const material of materials) assert.ok(DINER_MATERIALS.includes(material), `${diner.id} reuses lane materials only`);
    assert.ok(diner.parts.some((part) => part.material === "paper"), "a warm cup/scarf reads on the counter");
    for (const part of diner.parts) {
      assert.ok(part.x - part.w / 2 >= COUNTER_FOOTPRINT.minX - 0.01 && part.x + part.w / 2 <= COUNTER_FOOTPRINT.maxX + 0.01, `${diner.id} part x inside counter`);
      assert.ok(part.z - part.d / 2 >= COUNTER_FOOTPRINT.minZ - 0.01 && part.z + part.d / 2 <= COUNTER_FOOTPRINT.maxZ + 0.01, `${diner.id} part z inside counter`);
      assert.ok(part.y - part.h / 2 >= COUNTER_FOOTPRINT.top - 0.01, `${diner.id} part y above the counter top`);
      assert.ok(DINER_MATERIALS.includes(part.material));
    }
    assert.ok(diner.parts.some((part) => part.w <= 0.22 && part.h <= 0.22), "head scale reads as a person");
  }
});

test("R-194: vignette adds no draw batch, no asset request, no light and keeps the path clear", () => {
  // Every material the diners use is already one of the lane's batched materials.
  for (const name of ["rail", "walnut", "stone", "shutter", "paper"]) {
    assert.match(scene, new RegExp(`\\b${name}\\b`), `${name} is an existing lane material`);
  }
  const dinerBlock = scene.slice(scene.indexOf("for(const diner of DINERS)"), scene.indexOf("// Seeded curb dressing"));
  assert.doesNotMatch(dinerBlock, /fetch|new T\.(PointLight|DirectionalLight|Material)|\.glb|url:/, "no asset request, new material or light in the diner block");
  assert.equal((scene.match(/\blight\((?:0x|\.\.\.)/g) || []).length, 5, "the lane light count is unchanged");
  const counter = street.find((row) => row[0] === "counter");
  assert.deepEqual(counter, ["counter", 2.94, -0.8, 1.12, 3.4], "counter collision box unchanged");
  const vending = street.find((row) => row[0] === "vending");
  assert.equal(vending[3], 1.54, "vending machine box unchanged");
  assert.doesNotMatch(scene, /diners?\s*:\s*\{[^}]*solid/, "diners add no collision blocker");
});

test("R-194: street dressing is seeded byte-identical and a different seed differs", () => {
  assert.equal(JSON.stringify(streetDressing(24301)), JSON.stringify(streetDressing(24301)));
  assert.notEqual(JSON.stringify(streetDressing(24301)), JSON.stringify(streetDressing(24302)));
  assert.match(scene, /streetDressing\(0x4b414e44\)/);
  const a = streetDressing(0x4b414e44);
  for (const prop of a.props) assert.ok(Math.abs(prop.x) >= 2.72, "dressing stays off the walk line");
});

test("absent counter greeting/vending dialogue lines are wired without brands", () => {
  const rain = read("packages/avante-engine/src/rain-block.js");
  assert.match(rain, /export const counterLines/);
  assert.match(rain, /export const vendingLines/);
  assert.match(rain, /s\.line = counterLines/);
  assert.match(read("components/penthouse/RainWalk.js"), /s\.line/);
  assert.doesNotMatch(rain, /coca|pepsi|starbucks|nike|samsung|sony/i);
});

test("street props reuse absorbed whole CC0 assets with matching digests", () => {
  const reused = new Map(KANDA_REUSED.map((row) => [row.id, row]));
  assert.equal(STREET_PROPS.length, 2);
  for (const prop of STREET_PROPS) {
    const row = reused.get(prop.id);
    assert.ok(row, `${prop.id} is in the Kanda absorb list`);
    assert.equal(row.url, prop.url);
    assert.equal(row.ledger, prop.url.split("/").pop());
    const fixture = provenance.assets.find((asset) => asset.name === row.ledger);
    assert.ok(fixture, `${prop.id} has a provenance row`);
    assert.equal(fixture.licence, "CC0-1.0");
    assert.equal(fixture.sha256, prop.digest);
    assert.equal(fixture.bytes, prop.bytes);
    assert.equal(fixture.path, prop.url);
    assert.ok(Math.abs(prop.at.x) >= 3.1, "prop sits against the wall, clear of the walk line");
  }
  assert.match(scene, /STREET_PROPS\.map/);
  assert.match(scene, /parseAsync\(bytes/);
});
