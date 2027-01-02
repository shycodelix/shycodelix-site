import { oakLight } from "../lib/penthouse/home-light.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LOUNGE_FLOOR, loungeFloorRepeat } from "../lib/penthouse/lounge-floor.js";
import { floorLight, floorSurface } from "../lib/penthouse/surfaces.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const manifest = JSON.parse(read("public/assets/kanda/manifest.json"));
const scene = read("lib/penthouse/scene.js");
const layout = read("lib/penthouse/layout.js");
const surfaces = read("lib/penthouse/surfaces.js");
const pkg = JSON.parse(read("package.json"));

const BEDROOM_WALNUT = "2735a029ac8aec584777a1ed708c0a26d8eab1d5051fcf75c3aa83a58fe7e9b7";

test("R-165 lounge floor ships independent CC0 albedo, normal and roughness maps with matching digests", () => {
  const floor = manifest.floor;
  assert.ok(floor, "public/assets/kanda/manifest.json has a floor section");
  assert.equal(floor.licence, "CC0-1.0");
  assert.equal(floor.spdx, "CC0-1.0");
  assert.equal(floor.source, "https://polyhaven.com/a/wood_floor");
  assert.equal(floor.room, "lounge");
  assert.match(floor.attribution ?? "", /Dimitrios Savva/);
  assert.match(floor.attribution ?? "", /Poly Haven/);
  const maps = floor.maps ?? {};
  assert.deepEqual(Object.keys(maps).sort(), ["albedo", "normal", "roughness"]);
  const digests = new Set();
  const inventory = JSON.parse(read("licenses.json")).entries;
  const wood = inventory.find(entry => entry.source === floor.source);
  assert.equal(wood?.licence, floor.spdx, "the licence panel must credit Wood Floor");
  assert.deepEqual(wood.paths.toSorted(), [
    ...Object.values(LOUNGE_FLOOR.maps).map(path => path.slice(1)),
    "assets/kanda/floor/PROVENANCE.md",
  ].sort());
  for (const [role, row] of Object.entries(maps)) {
    assert.match(row.path, /^\/assets\/kanda\/floor\/[A-Za-z0-9._-]+\.jpg$/, `${role} path is a floor map`);
    assert.equal(LOUNGE_FLOOR.maps[role], row.path);
    const file = join(ROOT, "public", row.path);
    assert.ok(existsSync(file), `${role} file exists at ${row.path}`);
    const bytes = readFileSync(file);
    assert.ok(bytes.length > 100_000, `${role} map is a full map, not a placeholder`);
    assert.equal(row.bytes, bytes.length, `${role} bytes matches the file`);
    assert.equal(row.sha256, sha256(bytes), `${role} sha256 matches the file`);
    digests.add(row.sha256);
  }
  assert.equal(digests.size, 3, "albedo, normal and roughness are three independent files");
  const provenance = read("public/assets/kanda/floor/PROVENANCE.md");
  assert.match(provenance, /https:\/\/polyhaven\.com\/a\/wood_floor/);
  assert.match(provenance, /CC0-1\.0/);
  assert.match(provenance, /Dimitrios Savva/);
  for (const digest of digests) assert.ok(provenance.includes(digest), `provenance records ${digest}`);
});

test("R-165 source .blend is committed and Blender is offline only", () => {
  const blend = join(ROOT, "assets/source/kanda-lounge-floor.blend");
  assert.ok(existsSync(blend), "assets/source/kanda-lounge-floor.blend exists");
  assert.ok(statSync(blend).size > 100_000, "the source .blend holds the authored floor scene");
  const magic = readFileSync(blend).subarray(0, 7);
  assert.ok(magic.toString("latin1") === "BLENDER" || magic.subarray(0, 4).equals(Buffer.from([0x28, 0xb5, 0x2f, 0xfd])), "the source .blend is a BLENDER or zstd-compressed Blender file");
  const scripts = JSON.stringify(pkg.scripts ?? {});
  assert.doesNotMatch(scripts, /blender/i, "no package script runs Blender");
  assert.doesNotMatch(scene, /blender|bpy/i, "the runtime scene does not call Blender");
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), ["@anthropic-ai/sdk", "gsap", "lenis", "next", "react", "react-dom", "three", "zod"]);
  assert.equal(pkg.dependencies.three, "^0.188.0", "three moves only by a reviewed upgrade, last in PR 115");
});

test("R-165 applies satin oak to the lounge only; bedroom floor, collision footprint and floor height stay", () => {
  const bedroom = floorSurface("bedroom");
  assert.equal(bedroom.kind, "walnut");
  assert.equal(sha256(bedroom.pixels), BEDROOM_WALNUT, "the bedroom floor texture bytes are unchanged");
  assert.match(surfaces, /bedroom:\s*"walnut"/);
  assert.match(layout, /id:\s*"lounge",[^\n]*bounds:\s*\[-9, 2, -8, 0\.2\]/);
  assert.match(layout, /prop\("coffee-table","lounge","table",-4\.24,-4\.71,1\.82,0\.92,0\.47\)/);
  assert.match(scene, /import\s+\{[^}]*LOUNGE_FLOOR[^}]*\}\s+from\s+"\.\/lounge-floor\.js"/);
  assert.match(scene, /const\s+oakFloor\s*=\s*id\s*===\s*LOUNGE_FLOOR\.room/, "only the lounge room takes the oak floor");
  assert.doesNotMatch(scene, /bedroom[^\n]*LOUNGE_FLOOR|LOUNGE_FLOOR[^\n]*bedroom/);
  assert.match(scene, /const\s+mesh=add\(floors,plane,detailed,x,-\.013,z\)/, "floor y stays -0.013");
  assert.match(scene, /PlaneGeometry\(w,d,Math\.ceil\(w\*\(oakFloor\?4:2\)\),Math\.ceil\(d\*\(oakFloor\?4:2\)\)\)/, "floor extents stay the room bounds; only the oak is cut finer, for its baked light");
  assert.doesNotMatch(layout, /R-165/);
});

test("R-165 WebGL path uses three separate maps and the mobile fallback still uses the lounge albedo", () => {
  const floor = manifest.floor;
  assert.match(scene, /detailed\.normalMap\s*=\s*floorMaps\.normal/);
  assert.match(scene, /detailed\.roughnessMap\s*=\s*floorMaps\.roughness/);
  assert.match(scene, /detailed\.map\s*=\s*floorMaps\.albedo/);
  assert.match(scene, /textured\.map\s*=\s*floorMaps\.albedo/, "the mobile Lambert floor gets the oak albedo");
  assert.match(scene, /const shading=w<640\?"textured":"detailed"/, "mobile fallback branch stays");
  assert.ok(floor.maps.albedo.path !== floor.maps.normal.path && floor.maps.normal.path !== floor.maps.roughness.path);
});

test("R-165 keeps the lounge pose, lighting and viewport camera identical", () => {
  assert.match(scene, /new THREE\.PerspectiveCamera\(64,1,0\.07,100\)/);
  assert.match(scene, /renderer\.toneMappingExposure=1\.04/);
  assert.match(scene, /scene\.environmentIntensity=0\.42/);
  assert.match(scene, /scene\.fog=new THREE\.FogExp2\(0x3d2848,0\.0145\)/);
  // The fixed lights are baked. Both floor materials consume the same
  // per-vertex falloff, including the darker contact at the west wall.
  assert.match(scene, /bakeStaticLight\(scene,\{dynamic,bakedCache\}\)/);
  assert.match(scene, /new THREE\.DirectionalLight\(0xffd4a6,2\.08\)/);
  // R-477 bakes the oak's light with the room; every other floor keeps floorLight.
  assert.match(scene, /tint\.push\(\.\.\.\(oakFloor\?oakLight\(px,pz\):floorLight\(px,pz,state\.walls\)\)\)/);
  const under = oakLight(-4.24, -4.71), open = oakLight(-1, -2.5);
  for (const [i, channel] of under.entries()) assert.ok(channel > 0 && channel < open[i], "the coffee table shades the oak in every channel");
  assert.match(scene, /detailed\.vertexColors=textured\.vertexColors=true/);
  const wall = [{ min: [-9.1, 0, -8], max: [-9, 3, 0] }];
  const contact = floorLight(-9, -4, wall);
  const clear = floorLight(-9, -4, []);
  for (const [i, channel] of contact.entries()) {
    assert.ok(channel > 0 && channel < clear[i], "wall contact attenuates every channel");
  }
  assert.match(scene, /target\.set\(p\.x\+fx\*\.29,0\.935\+p\.pitch\*\.55,p\.z\+fz\*\.29\)/);
  assert.match(scene, /desired\.set\(p\.x-fx\*distance,2\.19-p\.pitch\*\.78,p\.z-fz\*distance\)/);
});

test("R-165 lounge floor repeat tiles in metres and covers the lounge bounds", () => {
  assert.equal(LOUNGE_FLOOR.room, "lounge");
  assert.equal(LOUNGE_FLOOR.tileMetres, 1.7);
  const [u, v] = loungeFloorRepeat(11, 8.2);
  assert.ok(Math.abs(u - 11 / 1.7) < 1e-9);
  assert.ok(Math.abs(v - 8.2 / 1.7) < 1e-9);
  assert.deepEqual(Object.keys(LOUNGE_FLOOR.maps).sort(), ["albedo", "normal", "roughness"]);
});
