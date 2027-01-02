// R-465: the penthouse lift, lobby and first block, on this site's own room step.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as physics from "../packages/avante-engine/src/room.js";
import { createFirstBlock, directions } from "../packages/avante-engine/src/seoul-first-block.js";
import { createPenthouse, interact } from "../lib/penthouse/runtime.js";
import { TARGETS } from "../lib/penthouse/layout.js";
import { guideLine, streetNote, streetPlace } from "../lib/penthouse/street-guide.js";

const anchor = { x: -6.41, z: 5.87, yaw: 2.4, pitch: -0.11 };
const go = (block, input, until, limit = 6000) => { for (let i = 0; i < limit; i += 1) { const out = block.step(input); if (until(out)) return out; } return assert.fail(`never got there: ${JSON.stringify(block.snapshot())}`); };
const sha = (path) => createHash("sha256").update(readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replaceAll("\r\n", "\n")).digest("hex");

test("the engine files are the engine's, apart from one import path", () => {
  assert.equal(sha("packages/avante-engine/src/seoul-first-block.js"), "8bee7d8243959ab64c350ea2c9a83e6c81d5246fa85b52d3715c0d3e24651426");
  assert.equal(sha("packages/avante-engine/src/seoul-district.js"), "dd3b29bffa8fe74c4fb35f5af822616f3dac6efc0c8aca89fad73e14a6b68363");
});

test("down, out to the street, back in and home with the anchor untouched", () => {
  const block = createFirstBlock(physics), p = block.room.player;
  assert.ok(block.ready); assert.ok(block.depart(anchor));
  assert.equal(streetPlace(block.layout, p), "lift");
  go(block, {}, () => block.state.lift.phase === "open");
  go(block, { forward: 1 }, () => streetPlace(block.layout, p) === "lobby");
  go(block, { forward: 1 }, () => p.z > 190); assert.equal(streetPlace(block.layout, p), "street");
  assert.deepEqual(block.available(), [], "nothing on the street pretends to be open");
  go(block, { forward: -1 }, () => block.available().includes("ride-home"));
  assert.ok(block.step({ action: "ride-home" }).accepted);
  assert.deepEqual(go(block, {}, (out) => out.arrived).arrived, anchor);
});

test("running out cannot cross the lobby threshold before the lift is open, and each crossing fires once", () => {
  const block = createFirstBlock(physics), p = block.room.player, { layout, state } = block;
  assert.ok(block.depart(anchor));
  const changes = [];
  let last = streetPlace(layout, p);
  for (let i = 0; i < 900 && streetPlace(layout, p) !== "street"; i += 1) {
    block.step({ forward: 1, run: true });
    const place = streetPlace(layout, p);
    if (place !== last) {
      changes.push(place); last = place;
      assert.equal(state.lift.phase, "open", `crossed to ${place} while lift was ${state.lift.phase} at door ${state.lift.door}`);
    }
    if (p.z > layout.lobby[1]) assert.equal(state.lift.phase, "open", `in lobby while lift was ${state.lift.phase} at door ${state.lift.door}`);
  }
  assert.equal(streetPlace(layout, p), "street");
  assert.deepEqual(changes, ["lobby", "street"], "one crossing per threshold, no repeat");
});

test("the guide names every place it can point to, and nothing else", () => {
  const { plan, layout } = createFirstBlock(physics);
  for (const to of layout.destinations) assert.match(guideLine(layout, directions(plan, layout, to)), /[가-힣].*미터 · .+, \d+ m on foot/);
  assert.equal(guideLine(layout, null), ""); assert.equal(guideLine(layout, { to: "elsewhere", metres: 4 }), "");
});

test("the guide's answer stays on screen until the lift has something to say", () => {
  const block = createFirstBlock(physics), { layout, state, room: { player: p } } = block;
  const note = () => streetNote({ place: streetPlace(layout, p), phase: state.lift.phase, to: state.lift.to, line: guideLine(layout, state.hint) });
  block.depart(anchor); assert.match(note(), /^Going down/);
  go(block, {}, () => state.lift.phase === "open"); assert.match(note(), /ride back up/);
  go(block, { forward: 1 }, () => block.available().includes("ask-way")); assert.match(note(), /guide can point the way/);
  block.step({ action: "ask-way" });
  const answer = guideLine(layout, state.hint); assert.ok(answer); assert.equal(note(), answer);
  go(block, { forward: 1 }, () => streetPlace(layout, p) === "street"); assert.equal(note(), answer, "it goes along to the street");
  go(block, { forward: -1 }, () => block.available().includes("ride-home")); assert.match(note(), /ride back up/, "the way home comes first in the lift");
  go(block, { forward: 1 }, () => streetPlace(layout, p) === "lobby"); assert.equal(note(), answer, "and the answer is not lost");
  go(block, { forward: -1 }, () => block.available().includes("ride-home"));
  block.step({ action: "ride-home" }); assert.match(note(), /^Going up/);
  go(block, {}, () => state.lift.phase === "riding"); assert.match(note(), /^Going up/);
});

test("the lift opens the street only with empty hands", () => {
  const [x, z] = TARGETS.find((t) => t.id === "elevator").at, state = createPenthouse();
  Object.assign(state.room.player, { x, z });
  assert.equal(interact(state, "elevator").handoff, "street");
  state.held = "camera";
  const refused = interact(state, "elevator");
  assert.equal(refused.ok, false); assert.equal(refused.handoff, undefined);
});
