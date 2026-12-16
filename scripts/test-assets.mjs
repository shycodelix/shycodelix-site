/**
 * The free-asset catalogue, tested as the boundary it is.
 *
 * The pipeline itself downloads bytes; these tests cover the part that must be
 * right before a byte is trusted: the licence gate, the schema, the provenance
 * a notices file is generated from, and the rule that an absent drop is a
 * downgrade rather than a broken world.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ASSET_LICENSES,
  AssetLicenseError,
  CatalogSchema,
  assertLicenses,
  fallbackNotes,
  freezeCatalog,
  kitOf,
  licenseAllowed,
  manifestDrops,
  noticesMarkdown,
  splitDrops,
  validateCatalog,
} from "../lib/openworld/drops.js";
import { CATALOG, CATALOG_ERRORS, DROPS, KITS, readCatalogSource } from "../lib/openworld/drops-fs.js";

test("the shipped catalogue validates", () => {
  assert.deepEqual(CATALOG_ERRORS, []);
  assert.ok(KITS.length >= 1, "at least one kit");
  assert.ok(DROPS.length >= 1, "at least one drop");
});

test("only free licences are allowed, and the rest are named", () => {
  for (const license of ASSET_LICENSES) assert.equal(licenseAllowed(license), true);
  assert.equal(licenseAllowed("cc0"), true, "case does not decide a licence");
  for (const license of ["GPL-3.0", "proprietary", "CC-BY-NC-4.0", "", null]) {
    assert.equal(licenseAllowed(license), false, `${String(license)} is not free enough`);
  }
});

test("a non-free kit is refused before anything is fetched", () => {
  const catalog = {
    version: 1,
    kits: [
      { id: "kenney-city", label: "Kenney City Kit", license: "CC0", url: "https://kenney.nl/assets/city-kit-commercial", authors: ["Kenney Vleugels"], dropMethod: "manual" },
      { id: "some-game", label: "Ripped From A Game", license: "proprietary", url: "https://example.com", authors: ["unknown"], dropMethod: "manual" },
    ],
    drops: [],
  };
  assert.throws(() => assertLicenses(catalog), (error) => {
    assert.ok(error instanceof AssetLicenseError);
    assert.match(error.message, /some-game is proprietary/);
    return true;
  });
  const { catalog: parsed, errors } = validateCatalog(catalog);
  assert.equal(parsed, null, "an invalid catalogue does not come back half-valid");
  assert.ok(errors.some((line) => line.includes("only CC0, MIT, Apache-2.0 may ship")));
});

test("a kit without authors is refused, because attribution is a field", () => {
  const catalog = {
    version: 1,
    kits: [{ id: "anon", label: "Anonymous", license: "MIT", url: "https://example.com", authors: [], dropMethod: "manual" }],
    drops: [],
  };
  assert.throws(() => assertLicenses(catalog), AssetLicenseError);
});

test("two drops cannot write one file, and a drop cannot name a missing kit", () => {
  const base = readCatalogSource();
  const doubled = { ...base, drops: [base.drops[0], { ...base.drops[1], target: base.drops[0].target }] };
  const first = validateCatalog(doubled);
  assert.ok(first.errors.some((line) => line.includes("two drops write")), "a shared target is reported");

  const orphan = { ...base, drops: [{ ...base.drops[0], kit: "no-such-kit" }] };
  const second = validateCatalog(orphan);
  assert.ok(second.errors.some((line) => line.includes("unknown kit")), "an orphan drop is reported");
});

test("a half-finished pin is a validation error", () => {
  const base = readCatalogSource();
  const halfPinned = { ...base, drops: [{ ...base.drops[0], md5: "a".repeat(32), bytes: null }] };
  const { errors } = validateCatalog(halfPinned);
  assert.ok(errors.some((line) => line.includes("pins md5 and bytes together")), errors.join(" | "));
});

test("every shipped drop is pinned to a checksum and a size", () => {
  // The pipeline's whole value is that a later build can tell whether the bytes
  // changed. An unpinned drop is a file nobody can verify.
  const unpinned = DROPS.filter((drop) => !drop.md5 || !drop.bytes || !drop.url);
  assert.deepEqual(unpinned.map((drop) => drop.id), [], "every drop carries url, md5 and bytes");
  for (const drop of DROPS) {
    assert.match(drop.target, /^\/assets\/open-world\//, `${drop.id} lands in the public asset folder`);
    assert.ok(kitOf(drop, KITS), `${drop.id} names a known kit`);
  }
});

test("an absent drop is a fallback note, not a throw", () => {
  const { present, missing } = splitDrops(DROPS, () => false);
  assert.equal(present.length, 0);
  assert.equal(missing.length, DROPS.length);
  const notes = fallbackNotes(missing);
  assert.equal(notes.length, DROPS.length);
  assert.match(notes[0], /procedural (surface|model|audio) stands in$/);

  const all = splitDrops(DROPS, () => true);
  assert.equal(all.missing.length, 0);
  assert.equal(all.present.length, DROPS.length);
});

test("a model drop becomes a manifest row with its licence carried over", () => {
  const kits = [{ id: "polyhaven", label: "Poly Haven", license: "CC0", url: "https://polyhaven.com", authors: ["Poly Haven contributors"], dropMethod: "api" }];
  const drops = [
    { id: "crate", kit: "polyhaven", asset: "crate", slot: "Diffuse", resolution: "1k", format: "glb", category: "model", target: "/assets/open-world/crate_01.glb", url: null, md5: null, bytes: null },
    { id: "road", kit: "polyhaven", asset: "asphalt_02", slot: "Diffuse", resolution: "1k", format: "jpg", category: "surface", target: "/assets/open-world/asphalt_02_diff_1k.jpg", url: null, md5: null, bytes: null },
  ];
  const rows = manifestDrops(drops, kits);
  assert.equal(rows.length, 1, "a surface is not geometry");
  assert.equal(rows[0].path, "/assets/open-world/crate_01.glb");
  assert.equal(rows[0].sourceLicense, "CC0", "the kit's licence travels with the row");
});

test("the notices name every kit, its licence, its authors and every drop", () => {
  const markdown = noticesMarkdown(CATALOG);
  for (const kit of KITS) {
    assert.ok(markdown.includes(kit.label), `${kit.label} is credited`);
    assert.ok(markdown.includes(kit.url), `${kit.id}'s source link is in the notices`);
    assert.ok(markdown.includes(kit.authors[0]), `${kit.id}'s author is in the notices`);
  }
  for (const drop of DROPS) assert.ok(markdown.includes(drop.target), `${drop.id}'s target is listed`);
  assert.match(markdown, /CC0|MIT|Apache-2\.0/);
  assert.ok(!/[Pp]roprietary (arbitrary|text)/.test(markdown));
});

test("freezing a catalogue cannot be edited afterwards", () => {
  const { catalog, drops, kits } = freezeCatalog({ version: 1, kits: KITS, drops: DROPS });
  assert.equal(Object.isFrozen(catalog), true);
  assert.equal(Object.isFrozen(drops), true);
  assert.equal(Object.isFrozen(kits), true);
  assert.equal(CatalogSchema.safeParse({ version: 1, kits: KITS, drops: DROPS }).success, true);
});


/* ---------- the committed 3D models, through the same gate the build uses ---------- */

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");

test("every committed 3D model passes the gate the build runs", () => {
  // The gate is a script, not a library, so the test runs the same command
  // `prebuild` runs. A model that is missing, truncated or not a glTF binary
  // fails here as well as in the build — and here it fails with the reason
  // rather than a blank page.
  const run = spawnSync(process.execPath, [join(REPO, "scripts", "verify-3d-assets.mjs")], {
    cwd: REPO,
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.match(run.stdout, /\d+ asset\(s\) verified against public\/assets\/open-world\/manifest\.json/);
  // The rows it printed are the models the manifest names, one line each.
  const rows = run.stdout.split("\n").filter((line) => line.startsWith("ok  "));
  assert.ok(rows.length >= 1, "at least one model is verified");
  // A model line carries a measured bounding box. An environment map is not a
  // mesh, so the HDR lines are the one kind that legitimately has none.
  const models = rows.filter((row) => !row.includes("· hdr ·"));
  assert.ok(models.length >= 30, "the pack is still a pack, not one survivor");
  for (const row of models) assert.match(row, /bbox \d+\.\d+×\d+\.\d+×\d+\.\d+/, `${row} carries a real bounding box`);
  assert.ok(rows.some((row) => row.includes("· hdr ·")), "the environment map is verified too");
});
