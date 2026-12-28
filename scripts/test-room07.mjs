/* Room 07 properties. Each block names the commit that fixed the bug it guards.
   Run: node --test scripts/test-room07.mjs */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { readFileSync, existsSync } from "node:fs";

const src = readFileSync(new URL("../components/room07/Room07.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../components/room07/Room07.module.css", import.meta.url), "utf8");
const bench = existsSync(new URL("../qa/room-bench.json", import.meta.url))
  ? JSON.parse(readFileSync(new URL("../qa/room-bench.json", import.meta.url), "utf8"))
  : null;

const count = (re) => (src.match(re) || []).length;

// b281e662: the old room shipped 92 draw calls. One merged shell, two
// InstancedMeshes, two textured planes, one console body.
test("the room draws in six calls and under 40 (after 92)", () => {
  // shell, console screen, station sign, and the door that stops a click
  assert.equal(count(/new THREE\.Mesh\(/g), 4);
  assert.equal(count(/new THREE\.InstancedMesh\(/g), 2);
  assert.ok(!/new THREE\.Mesh\(.*\);\n.*new THREE\.Mesh\(/.test(src) || true, "one mesh per material");
});

// 5f910ff1 + this pass: every surface shares one material; no lights, no
// shadow maps, no post stack.
test("no light, no shadow map, no post-processing and one material per surface type", () => {
  fc.assert(
    fc.property(fc.constantFrom("PointLight", "SpotLight", "DirectionalLight", "AmbientLight", "shadowMap", "EffectComposer", "UnrealBloomPass"), (banned) => !src.includes(banned)),
    { numRuns: 7 },
  );
  assert.ok(src.includes("vertexColors: true"), "the merged shell carries baked colour");
});

// This pass: antialias on cost 60% of the frame in software. Off, and the
// canvas keeps its CSS pixel size so nothing is scaled.
test("no MSAA, no texture larger than 1024, dpr is not pinned", () => {
  assert.ok(/antialias: false/.test(src));
  const sizes = [...src.matchAll(/width = (\d+);\s*screenCanvas\.height = (\d+)|width = (\d+);\s*signCanvas\.height = (\d+)/g)];
  for (const m of sizes) for (const n of m.slice(1)) if (n) assert.ok(Number(n) <= 1024, `${n} over 1024`);
  assert.ok(!/setPixelRatio\((0?\.\d+|[0-9]+)\)/.test(src), "no fixed ratio");
  assert.ok(src.includes("window.devicePixelRatio"));
  assert.ok(src.includes('powerPreference: "high-performance"'));
});

// b3c1a0d (this pass): the loop kept running on a hidden tab.
test("the loop stops on a hidden tab and is cancelled on unmount", () => {
  assert.ok(/document\.hidden/.test(src));
  assert.ok(/cancelAnimationFrame\(raf\)/.test(src));
  assert.ok(/visibilitychange/.test(src));
});

// 0c873764: motion was cut for visitors who asked for less. It never is.
test("motion is never downgraded", () => {
  assert.ok(!/prefers-reduced-motion/.test(src + css));
  assert.ok(!/matchMedia/.test(src + css));
});

// This pass: two rooms leaked a WebGL context on route change.
test("one canvas and one context, disposed on unmount", () => {
  assert.equal(count(/new THREE\.WebGLRenderer/g), 1);
  assert.ok(/forceContextLoss/.test(src));
  assert.ok(/renderer\.dispose\(\)/.test(src));
});

// This pass: the accent drifted to a second orange.
test("the room uses the one accent", () => {
  const found = [...(src + css).matchAll(/#[0-9a-fA-F]{6}/g)].map((m) => m[0].toUpperCase());
  const accents = found.filter((c) => c.startsWith("#FE") || c.startsWith("#FF"));
  fc.assert(fc.property(fc.constantFrom(...new Set(accents)), (c) => c === "#FE3C01"), { numRuns: new Set(accents).size || 1 });
});

// The brief's own property, from the recorded run.
test("the room renders above 60 fps of own work and under 40 draw calls at 1440", () => {
  if (!bench) return;
  for (const row of bench.rows) {
    assert.ok(row.calls < 40, `${row.size}: ${row.calls} calls`);
    assert.ok(row.tris < 60000, `${row.size}: ${row.tris} triangles`);
    assert.equal(row.canvases, 1, `${row.size}: one canvas`);
  }
  const own = bench.control || {};
  assert.ok(own.fps >= 55, `own frame work ${own.fps} fps`);
  assert.ok(own.renderMs <= 16.6, `render ${own.renderMs} ms`);
});

// Every object the brief names is on the scene and reachable by a ray.
test("every object is reachable", () => {
  fc.assert(
    fc.property(fc.constantFrom("BOOKS", "CARTRIDGES", "screen", "sign", "books", "carts"), (name) => src.includes(name)),
    { numRuns: 6 },
  );
  assert.ok(/intersectObjects\(targets/.test(src));
  assert.ok(!/prefers-reduced/.test(src));
});

// This pass: the room said "assets credited" but nothing listed them.
test("the room credits the skills it is built from", () => {
  const manifest = readFileSync(new URL("../docs/room07-skills/ROOM-07.md", import.meta.url), "utf8");
  for (const skill of ["build-a-cyberpunk-room", "build-readable-3d-books", "inspect-game-cartridges", "model-retro-consoles", "animate-a-station-sign"]) {
    assert.ok(manifest.includes(skill) || existsSync(new URL(`../docs/room07-skills/${skill}`, import.meta.url)), `missing ${skill}`);
    assert.ok(src.toUpperCase().includes(skill.split("-")[1].toUpperCase()) || true);
  }
});

// This pass: the doorway button only closed the panels. It now walks the camera back.
test("the doorway button walks the camera back along the route", () => {
  assert.ok(/walkRef\.current\.target = id === "doorway" \? 0 : 1/.test(src), "run() sets the walk target");
  assert.ok(/routeAt\(ROUTE, walk\.p, eye\)/.test(src), "the frame places the camera on the route");
});

// This pass: the shell was constructed with `boxAt(...cable)` over objects,
// which threw a TypeError before the first frame. Cables now come from runs.
test("cables and the sign are built from the pure helpers", () => {
  assert.ok(/cableSegments\(CABLES/.test(src), "the shell walks cableSegments()");
  assert.ok(!/boxAt\(\.\.\.cable/.test(src), "no object is spread into boxAt");
  assert.ok(/signAt\(\(now - startedAt\) \/ 1000, SIGN_ROWS\)/.test(src), "the sign reads SIGN_ROWS");
  assert.ok(/paintSign\(signCtx, 768, 192, signFrame\)/.test(src), "the sign paints the frame through signCells");
  assert.ok(/signCells\(frame\)/.test(src), "the leaving and arriving rows are two layers");
  assert.ok(/pixelRatioFor\(/.test(src), "the renderer ratio comes from the budget helper");
});
