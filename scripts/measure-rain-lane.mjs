#!/usr/bin/env node
/* Node-side draw/triangle harness for the Kanda rain lane, the same scene
   traversal guard style as scripts/test-room-perf.mjs (no browser, no WebGL).
   Builds the real rain-scene module with a stub renderer and DOM canvas, then
   counts one draw per rendered mesh/material, instanced triangles multiplied,
   sprites as 2 triangles, line segments as 1 draw, and adds each GLB prop from
   its mesh primitive count. Usage: node scripts/measure-rain-lane.mjs [rev] */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { KANDA_KIT_TRIS, KANDA_STREET_LIFE_TRIS } from "../lib/penthouse/kanda-kit-props.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const rev = process.argv[2] || "";
const SRC = "lib/penthouse/rain-scene.js";
const source = rev ? execFileSync("git", ["show", `${rev}:${SRC}`], { cwd: ROOT, encoding: "utf8" }) : readFileSync(join(ROOT, SRC), "utf8");

function glbCount(path) {
  const full = join(ROOT, path);
  if (!existsSync(full)) return { calls: 0, triangles: 0 };
  const b = readFileSync(full);
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString("utf8"));
  let calls = 0, triangles = 0;
  for (const m of j.meshes || []) for (const p of m.primitives || []) {
    calls += 1;
    const acc = j.accessors[p.indices ?? p.attributes.POSITION];
    triangles += acc.count / 3;
  }
  return { calls, triangles };
}

// Stub DOM/canvas and renderer so the module builds its real THREE scene.
function makeCanvas(width, height) {
  const ctx = new Proxy({
    fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, arc() {}, fill() {}, closePath() {},
    putImageData() {}, drawImage() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
  }, { get(t, k) { return k in t ? t[k] : (() => {}); }, set(t, k, v) { t[k] = v; return true; } });
  return {
    width, height, clientWidth: width, clientHeight: height, dataset: {}, style: {},
    getContext: () => ctx, addEventListener() {}, removeEventListener() {},
  };
}
globalThis.document = { createElement: (_tag) => makeCanvas(1, 1), createElementNS: () => makeCanvas(1, 1) };
globalThis.window = { devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
globalThis.fetch = () => new Promise(() => {});
globalThis.__fakeRenderer = () => ({
  domElement: null, shadowMap: {}, info: { render: { calls: 0, triangles: 0 } },
  setPixelRatio() {}, setSize() {}, render(scene, camera) { globalThis.__laneScene = scene; globalThis.__laneCamera = camera; }, dispose() {}, forceContextLoss() {},
  outputColorSpace: "", toneMapping: 0, toneMappingExposure: 1,
});
if (!source.includes("new T.WebGLRenderer")) throw new Error("rain-scene renderer line not found");
const patched = source.replace(/new T\.WebGLRenderer\([^)]*\)/,
  'globalThis.__fakeRenderer()');

const TMP = join(ROOT, "lib/penthouse", `.measure-rain-${process.pid}.mjs`);
writeFileSync(TMP, patched);
function measureScene(scene) {
  let calls = 0, triangles = 0;
  scene.traverse((o) => {
    if (o.isLight) return;
    if (o.isMesh) {
      if (o.material?.visible === false) return;
      const mats = Array.isArray(o.material) ? o.material.length : 1;
      calls += mats;
      const geo = o.geometry, count = geo.index ? geo.index.count : geo.attributes.position.count;
      const instances = o.isInstancedMesh ? o.count : 1;
      triangles += (count / 3) * instances;
    } else if (o.isSprite) {
      calls += 1; triangles += 2;
    } else if (o.isLine || o.isLineSegments) {
      calls += 1;
    } else if (o.isPoints) {
      calls += 1;
    }
  });
  return { calls, triangles };
}
try {
  const { rainScene } = await import(`file://${TMP}`);
  const results = [];
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    globalThis.__laneScene = null;
    // Capture the scene by monkeypatching the fake renderer through module internals:
    // rainScene adds every object to a THREE.Scene we can find via onBeforeRender.
    const T = await import("three");
    let scene = null;
    const prev = T.Scene.prototype.onBeforeRender;
    const canvas = makeCanvas(width, height);
    const block = {
      room: { player: { x: 0, eye: 1.6, z: 0, yaw: 0, pitch: 0, bob: 0 }, elapsed: 0, steps: 0 },
      state: { phase: "idle", can: null },
    };
    const view = rainScene(canvas, block);
    // Capture via fake renderer by re-rendering once: our fake renderer records scene.
    view.draw(0);
    scene = globalThis.__laneScene;
    if (!scene) throw new Error("scene not captured");
    const sceneCount = measureScene(scene);
    const bench = glbCount("public/assets/open-world/props/bench-plaza.glb");
    const props = ["hydrant", "mailbox"].map((n) => glbCount(`public/assets/open-world/props/${n}.glb`));
    const hasProps = source.includes("STREET_PROPS");
    const glbCalls = bench.calls + (hasProps ? props.reduce((a, p) => a + p.calls, 0) : 0);
    const glbTris = bench.triangles + (hasProps ? props.reduce((a, p) => a + p.triangles, 0) : 0);
    // R-212 kit props are batched into the existing merged matte draw call,
    // so they add triangles only and never a call.
    const sceneTriangles = Math.round(sceneCount.triangles + KANDA_KIT_TRIS + KANDA_STREET_LIFE_TRIS);
    results.push({ width, height, sceneCalls: sceneCount.calls, sceneTriangles, glbCalls, glbTriangles: glbTris,
      calls: sceneCount.calls + glbCalls, triangles: Math.round(sceneTriangles + glbTris) });
    view.dispose();
    T.Scene.prototype.onBeforeRender = prev;
  }
  console.log(JSON.stringify({ rev: rev || "working", results }));
} finally {
  try { unlinkSync(TMP); } catch {}
}
