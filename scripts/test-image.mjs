/* ---------------------------------------------------------------------------
   test-image — the bot's image lane (ported from the SDK).

   Four invariants, each proved:
     INV1 off by default — no env, no lane, one clean line, no throw;
     INV2 env-gated — a lane is ready only when its env is set; no always-on lane;
     INV3 full size — an edit keeps the original, never a width/height/scale/resize;
     INV4 no secret — no plan, status or line carries an env value.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import {
  IMAGE_LANES,
  assertImageLanes,
  laneReady,
  readyLane,
  planImage,
  planImageEdit,
  imageStatus,
  imageCommand,
  NO_IMAGE_LANE_LINE,
  NO_SOURCE_LINE,
} from "../packages/avante-engine/src/image.js";

const oneLine = (s) => assert.ok(typeof s === "string" && s.length > 0 && !s.includes("\n"), `one line: ${JSON.stringify(s)}`);

test("the lane table is data and validates", () => {
  assert.doesNotThrow(() => assertImageLanes(IMAGE_LANES));
  assert.ok(IMAGE_LANES.length >= 2);
});

test("a broken lane table is refused", () => {
  assert.throws(() => assertImageLanes([]), /empty/);
  assert.throws(() => assertImageLanes([{ id: "a", type: "local", endpointEnv: "E" }, { id: "a", type: "api", enableEnv: "F" }]), /share the id a/);
  assert.throws(() => assertImageLanes([{ id: "a", type: "render" }]), /unknown type/);
  assert.throws(() => assertImageLanes([{ id: "a", type: "local" }]), /no endpoint env/);
  assert.throws(() => assertImageLanes([{ id: "a", type: "api" }]), /no enable env/);
});

test("INV1 — off by default: no env, no lane, one clean line, no throw", () => {
  assert.equal(readyLane({}), null);
  const gen = planImage({ prompt: "a quiet harbour at dawn", env: {} });
  assert.equal(gen.ok, false);
  assert.equal(gen.line, NO_IMAGE_LANE_LINE);
  oneLine(gen.line);
  assert.equal(imageStatus({}), NO_IMAGE_LANE_LINE);
  oneLine(imageCommand("make a logo", {}));
});

test("INV2 — a lane is ready only when its env is set", () => {
  const local = IMAGE_LANES.find((l) => l.type === "local");
  assert.equal(laneReady(local, {}), false);
  assert.equal(laneReady(local, { [local.endpointEnv]: "http://127.0.0.1:7860" }), true);
  const gen = planImage({ prompt: "a harbour", env: { [local.endpointEnv]: "http://127.0.0.1:7860" } });
  assert.equal(gen.ok, true);
  assert.equal(gen.lane, local.id);
  assert.equal(gen.request.prompt, "a harbour");
  const api = IMAGE_LANES.find((l) => l.type === "api");
  assert.equal(laneReady(api, {}), false);
  assert.equal(laneReady(api, { [api.enableEnv]: "1" }), true);
});

test("INV3 — an edit keeps the original at full size, never a downscale", () => {
  const local = IMAGE_LANES.find((l) => l.type === "local");
  const env = { [local.endpointEnv]: "http://127.0.0.1:7860" };
  for (const source of ["https://shop.example/a.png", "/home/andy/pic.png", "pic.jpg"]) {
    const plan = planImageEdit({ source, prompt: "warmer light", env });
    assert.equal(plan.ok, true, source);
    assert.equal(plan.request.keepOriginal, true);
    for (const banned of ["width", "height", "scale", "resize", "downscale", "maxWidth", "maxHeight"]) {
      assert.ok(!(banned in plan.request), `no ${banned} in an edit request`);
    }
  }
  const noSource = planImageEdit({ source: "", prompt: "x", env });
  assert.equal(noSource.ok, false);
  assert.equal(noSource.line, NO_SOURCE_LINE);
  oneLine(noSource.line);
});

test("INV4 — no plan, status or line carries an env value (no secret)", () => {
  const local = IMAGE_LANES.find((l) => l.type === "local");
  const secret = "http://secret-host:9999/sd";
  const env = { [local.endpointEnv]: secret };
  const blobs = [
    JSON.stringify(planImage({ prompt: "a harbour", env })),
    JSON.stringify(planImageEdit({ source: "https://x/y.png", prompt: "p", env })),
    imageStatus(env),
    imageCommand("a harbour", env),
    NO_IMAGE_LANE_LINE,
  ];
  for (const blob of blobs) assert.ok(!blob.includes(secret), "no endpoint value leaks");
});

test("imageCommand: status, generate, edit and the off path", () => {
  const local = IMAGE_LANES.find((l) => l.type === "local");
  const env = { [local.endpointEnv]: "http://127.0.0.1:7860" };
  assert.match(imageCommand("", env), /Image lane/);
  assert.match(imageCommand("a neon alley", env), /Image planned on local-image/);
  assert.match(imageCommand("edit https://x/y.png bluer", env), /original kept at full size/);
  assert.equal(imageCommand("a neon alley", {}), NO_IMAGE_LANE_LINE);
});

test("a prompt is required for generation", () => {
  assert.equal(planImage({ prompt: "   ", env: {} }).ok, false);
  oneLine(planImage({ prompt: "", env: {} }).line);
});
