import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { KANDA_REUSED } from "../lib/penthouse/kanda-assets.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const provenance = JSON.parse(read("scripts/fixtures/kanda-provenance.json"));
const manifest = JSON.parse(read("public/assets/kanda/manifest.json"));
const lock = JSON.parse(read("engine.lock.json"));

const SHA256 = /^[0-9a-f]{64}$/;
const OPEN_WORLD_GLB = /^\/assets\/open-world\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*\.glb$/;

function assertAssetPath(path, label) {
  assert.match(path ?? "", OPEN_WORLD_GLB, `${label} is a whole glTF under /assets/open-world/`);
  assert.ok(!path.split("/").includes(".."), `${label} has no parent-directory segment`);
}

function oneRow(rows, key, value, label) {
  const found = (Array.isArray(rows) ? rows : []).filter((row) => row[key] === value);
  assert.equal(found.length, 1, `${label} has exactly one row for ${value}`);
  return found[0];
}

test("Kanda provenance fixture covers exactly the reused Open World assets", () => {
  assert.equal(provenance.engine, "shycodelix/avante");
  assert.equal(provenance.source, "registry/absorb-ledger.json");
  assert.ok(Array.isArray(provenance.assets), "fixture has an assets array");
  assert.equal(provenance.assets.length, KANDA_REUSED.length, "fixture has one row per reused asset");
  assert.deepEqual(
    provenance.assets.map((asset) => asset.name).sort(),
    KANDA_REUSED.map((row) => row.ledger).sort(),
    "fixture names exactly the reused assets",
  );
});

for (const row of KANDA_REUSED) {
  test(`Kanda reuse ${row.id} is whole, CC0 and in the tracked provenance`, () => {
    assertAssetPath(row.url, `${row.id} url`);
    const file = join(ROOT, `public${row.url}`);
    assert.ok(existsSync(file), `${file} exists`);
    assert.ok(statSync(file).size > 100_000, "whole glTF is present");
    const bytes = readFileSync(file);
    const digest = createHash("sha256").update(bytes).digest("hex");

    const ledgerRow = oneRow(provenance.assets, "name", row.ledger, "Kanda provenance fixture");
    assertAssetPath(ledgerRow.path, `ledger row ${row.ledger} path`);
    assert.equal(ledgerRow.path, row.url);
    assert.equal(ledgerRow.licence, "CC0-1.0");
    assert.equal(ledgerRow.spdx, "CC0-1.0");
    assert.match(ledgerRow.sha256 ?? "", SHA256, `ledger row ${row.ledger} has a sha256 digest`);
    assert.equal(ledgerRow.sha256, digest, `ledger row ${row.ledger} sha256 matches the file bytes`);
    assert.equal(ledgerRow.bytes, bytes.length, `ledger row ${row.ledger} bytes matches the file size`);

    const manifestRow = oneRow(manifest.reusedOpenWorld, "id", row.id, "Kanda manifest");
    assertAssetPath(manifestRow.path, `manifest row ${row.id} path`);
    assert.equal(manifestRow.path, row.url);
    assert.equal(manifestRow.licence, "CC0-1.0");
    assert.equal(manifestRow.spdx, "CC0-1.0");
    assert.equal(manifestRow.ledger, row.ledger);
    assert.match(manifestRow.sha256 ?? "", SHA256, `manifest row ${row.id} has a sha256 digest`);
    assert.equal(manifestRow.sha256, digest, `manifest row ${row.id} sha256 matches the file bytes`);
    assert.equal(manifestRow.bytes, bytes.length, `manifest row ${row.id} bytes matches the file size`);
  });
}

test("Kanda provenance fixture matches the absorb ledger at the exact engine.lock.json revision", (t) => {
  assert.equal(lock.repository, "shycodelix/avante");
  assert.match(lock.revision ?? "", /^[0-9a-f]{40}$/, "engine.lock.json pins a full 40-character sha");
  let engineDir;
  try {
    engineDir = execFileSync("bash", ["scripts/fetch-engine.sh"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    const reason = String(error.stderr || error.message).trim().replace(/\s+/g, " ");
    return t.skip(`Kanda provenance fixture skipped: engine checkout unavailable (${reason})`);
  }
  assert.ok(engineDir, "scripts/fetch-engine.sh printed the pinned checkout path");
  const checkout = resolve(ROOT, engineDir);
  assert.equal(basename(checkout), lock.revision, "the checkout names the exact locked revision");
  const head = existsSync(join(checkout, ".git"))
    ? execFileSync("git", ["-C", checkout, "rev-parse", "HEAD"], { encoding: "utf8" }).trim()
    : readFileSync(join(checkout, ".avante-engine-revision"), "utf8").trim();
  assert.equal(head, lock.revision, "the checkout revision is the exact locked revision");
  const engine = JSON.parse(readFileSync(join(checkout, "registry/absorb-ledger.json"), "utf8"));
  assert.ok(Array.isArray(engine.assets), "the pinned absorb ledger has an assets array");
  for (const row of provenance.assets ?? []) {
    const engineRow = oneRow(engine.assets, "name", row.name, "Pinned engine absorb ledger");
    assert.deepEqual(row, engineRow, `${row.name} fixture row differs from the pinned engine absorb ledger`);
  }
});

test("Kanda raises material response, sky/fog and contact shadows", () => {
  const scene = read("lib/penthouse/scene.js");
  const world = read("lib/penthouse/world-dressing.js");
  assert.match(scene, /scene\.environmentIntensity=0\.42/);
  assert.match(scene, /MeshPhysicalMaterial\(\{color,roughness:\.8/);
  assert.match(scene, /float clouds=/);
  assert.match(scene, /uniform vec3 zenith,mid,horizon,glow,city,cloud,moonDir/);
  // R-184 replaced the three static point lights with baked vertex light and
  // merged static geometry; the hemisphere/key pair remains for moving pieces.
  assert.match(scene, /sky\s*=\s*new THREE\.HemisphereLight/);
  assert.match(scene, /mergeStaticScene\(scene/);
  assert.match(scene, /bakeStaticLight\(scene/);
  assert.match(read("lib/penthouse/static-bake.js"), /export function bakeStaticLight/);
  assert.match(world, /clearcoat/);
  assert.match(world, /puddleMat/);
  assert.match(world, /contactShadowBatch/);
  assert.match(world, /KANDA_REUSED/);
});

test("R477 window pines carry every pad on the trunk and stand in their planters", async () => {
  const { buildPines } = await import("../lib/penthouse/world-dressing.js");
  const { Scene, Matrix4, Vector3, Line3 } = await import("three");
  const scene = new Scene();
  const { trunks, pads } = buildPines(scene);
  assert.equal(scene.children.length, 2);
  assert.equal(trunks.count, 5);
  assert.equal(pads.count, 35);
  assert.ok(pads.geometry.attributes.position.count / 3 <= 90);
  const positions = pads.geometry.getAttribute("position"), m = new Matrix4(), point = new Vector3(), near = new Vector3();
  for (let i = 0; i < trunks.count; i++) {
    trunks.getMatrixAt(i, m);
    const base = new Vector3(0, 0, 0).applyMatrix4(m), trunk = new Line3(base, new Vector3(0, 1, 0).applyMatrix4(m));
    for (let j = 0; j < 7; j++) {
      pads.getMatrixAt(7 * i + j, m);
      let nearest = Infinity, reach = 0;
      for (let v = 0; v < positions.count; v++) {
        point.fromBufferAttribute(positions, v).applyMatrix4(m);
        const distance = point.distanceTo(trunk.closestPointToPoint(point, true, near));
        nearest = Math.min(nearest, distance);
        reach = Math.max(reach, distance);
      }
      assert.ok(nearest < 0.04, `pine ${i} pad ${j} floats ${nearest} m from its trunk`);
      assert.ok(reach > 0.7 && reach < 1.9, `pine ${i} pad ${j} reaches ${reach} m`);
      assert.ok(trunk.end.y < 2.9, "a pine ends below the head of the glass");
    }
    assert.ok(Math.abs(base.y - (i < 3 ? -0.06 : -4.66)) < 0.001);
  }
});

test("R477 a seventh-floor terrace carries no street furniture", () => {
  const up = KANDA_REUSED.filter(({ copies }) => copies.some(({ y }) => y > -2)).map(({ id }) => id);
  assert.deepEqual(up, ["prop-bench-plaza"], "only the bench belongs up here");
  assert.doesNotMatch(readFileSync(join(ROOT, "lib/penthouse/world-dressing.js"), "utf8"), /ToyCar|WetFloorSign/);
});
