#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-contain-glb — the texture bug, as a test instead of a memory.

   `contain-glb.mjs` has one job and it failed it once in two ways: it deleted
   every texture binding, and it deleted images that were already inside the
   file. Both are cheap to reproduce with a four-pixel GLB, so they are tests
   now. The cases:

     1. a bufferView image survives a full pass, untouched;
     2. a `data:` uri is moved into the binary chunk and the material keeps it;
     3. a relative uri is resolved, embedded, and given a mimeType;
     4. an image that cannot be resolved is reported, and stays external unless
        `--strip-missing` asked for it — and then only its own binding goes.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { embedImages, readGlb, stripExternalTextures, writeGlb } from "./contain-glb.mjs";

/** A 1×1 PNG, so an "image" in a fixture is real bytes. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/** Build a minimal GLB: one mesh-less scene, N images, one textured material. */
function glb({ images, embedded = 0 }) {
  const json = {
    asset: { version: "2.0" },
    images: images.map((image, index) => (index < embedded ? { bufferView: index, mimeType: "image/png" } : image)),
    textures: images.map((_, index) => ({ source: index, sampler: 0 })),
    samplers: [{}],
    materials: [
      {
        name: "body",
        pbrMetallicRoughness: { baseColorTexture: { index: 0 }, baseColorFactor: [1, 1, 1, 1] },
        normalTexture: { index: images.length - 1 },
      },
    ],
  };
  const rest = [];
  if (embedded) {
    const body = Buffer.concat([PNG, Buffer.alloc((4 - (PNG.length % 4)) % 4, 0)]);
    for (let index = 0; index < embedded; index += 1) {
      json.bufferViews = json.bufferViews || [];
      json.bufferViews.push({ buffer: 0, byteOffset: index * body.length, byteLength: PNG.length });
      rest.push({ type: 0x004e4942, body });
    }
    // One BIN chunk holding every embedded image back to back.
    const bin = { type: 0x004e4942, body: Buffer.concat(rest.map((chunk) => chunk.body)) };
    rest.length = 0;
    rest.push(bin);
    json.buffers = [{ byteLength: bin.body.length }];
  }
  return writeGlb(json, rest);
}

test("a bufferView image is never touched", async () => {
  const file = glb({ images: [{}, {}], embedded: 2 });
  const { json, rest } = readGlb(file);
  const failed = await embedImages(json, rest, async () => null);
  assert.deepEqual(failed, []);
  assert.equal(json.images[0].bufferView, 0, "the first embedded image keeps its view");
  assert.equal(json.images[1].bufferView, 1, "the second embedded image keeps its view");
  assert.ok(!json.images[0].uri, "an embedded image has no uri");
  assert.deepEqual(json.materials[0].pbrMetallicRoughness.baseColorTexture, { index: 0 });
  assert.equal(json.materials[0].normalTexture.index, 1);
});

test("a data uri moves into the binary chunk", async () => {
  const uri = `data:image/png;base64,${PNG.toString("base64")}`;
  const { json, rest } = readGlb(glb({ images: [{ uri }] }));
  assert.deepEqual(await embedImages(json, rest, async () => null), []);
  assert.equal(json.images[0].uri, undefined);
  assert.equal(json.images[0].mimeType, "image/png");
  assert.ok(Number.isInteger(json.images[0].bufferView));
});

test("a relative uri is fetched once and embedded with its mimeType", async () => {
  const calls = [];
  const { json, rest } = readGlb(glb({ images: [{ uri: "Textures/colormap.png" }] }));
  const failed = await embedImages(json, rest, async (uri) => {
    calls.push(uri);
    return { bytes: PNG, mime: "image/png" };
  });
  assert.deepEqual(failed, []);
  assert.deepEqual(calls, ["Textures/colormap.png"]);
  assert.equal(json.images[0].uri, undefined);
  assert.equal(json.images[0].mimeType, "image/png");
  assert.equal(json.buffers[0].byteLength, readGlb(writeGlb(json, rest)).rest[0].body.length);
});

test("an unresolved image is reported and stays external by default", async () => {
  const { json, rest } = readGlb(glb({ images: [{}, { uri: "missing.png" }], embedded: 1 }));
  const failed = await embedImages(json, rest, async () => null);
  assert.deepEqual(failed, ["missing.png"]);
  assert.equal(json.images[1].uri, "missing.png", "nothing was guessed into its place");
  assert.equal(json.images[0].bufferView, 0, "the embedded one is still embedded");
});

test("stripping a missing image removes only its own binding", async () => {
  const { json } = readGlb(glb({ images: [{}, { uri: "missing.png" }], embedded: 1 }));
  const removed = stripExternalTextures(json, ["missing.png"]);
  assert.deepEqual(removed, ["body.normalTexture"], "the missing image's binding goes");
  assert.deepEqual(json.materials[0].pbrMetallicRoughness.baseColorTexture, { index: 0 }, "the embedded binding stays");
  assert.equal(json.images.length, 2, "the image array is not thrown away");
  assert.equal(json.images[0].bufferView, 0);
});

test("stripping with no failures changes nothing", () => {
  const { json } = readGlb(glb({ images: [{ uri: "fine.png" }] }));
  assert.deepEqual(stripExternalTextures(json), []);
  assert.equal(json.materials[0].pbrMetallicRoughness.baseColorTexture.index, 0);
});
