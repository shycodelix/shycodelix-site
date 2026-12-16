import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLAYER, ROOM_STEP, resolvePlayer } from "../packages/avante-engine/src/room.js";
import { PENTHOUSE, ROOMS, PROPS, DOORS, TARGETS, AVATAR } from "../lib/penthouse/layout.js";
import { createPenthouse, movePenthouse, currentRoom, interact, nearestTarget } from "../lib/penthouse/runtime.js";

test("the penthouse uses Avante's step and never allows outdoor walking", () => {
  const state = createPenthouse();
  assert.equal(state.room.steps, 0);
  assert.equal(currentRoom(state), "entry");
  const original = state.room.player.z;
  for (let i = 0; i < 25; i++) movePenthouse(state, { forward: 1 });
  assert.ok(state.room.player.z < original, "W moves forward in view, toward -z");
  for (let i = 0; i < 1800; i++) movePenthouse(state, { forward: 1, right: -1 });
  const { x, z } = state.room.player;
  assert.ok(x >= -PENTHOUSE.halfWidth + PLAYER.radius - 1e-8);
  assert.ok(z >= -PENTHOUSE.halfDepth + PLAYER.radius - 1e-8);
  assert.equal(state.room.steps, 1825);
  assert.ok(Math.abs(state.room.elapsed - 1825 * ROOM_STEP) < 1e-7);
});

test("all six defined zones have fixtures and practicable use points", () => {
  const state = createPenthouse();
  assert.deepEqual(ROOMS.map((x) => x.id), ["entry","kitchen","lounge","bedroom","bath","studio"]);
  for (const room of ROOMS) {
    assert.ok(PROPS.some((x) => x.room === room.id), room.id);
    assert.ok(TARGETS.some((x) => x.room === room.id), room.id);
  }
  for (const target of TARGETS) {
    if (target.action.startsWith("door:")) continue;
    const before = { x: target.at[0], y: 0, z: target.at[1] };
    const resolved = resolvePlayer({ ...before }, state.room.boxes);
    assert.ok(Math.hypot(resolved.x - before.x, resolved.z - before.z) < 0.04, target.id);
    assert.equal(currentRoom({room:{player:before}}), target.room, target.id);
  }
});

test("bedroom, bath and studio doors block then actually open in the engine", () => {
  for (const door of DOORS) {
    const s = createPenthouse();
    Object.assign(s.room.player, { x: 1.0, z: door.z, yaw: Math.PI / 2 });
    for (let i = 0; i < 45; i++) movePenthouse(s, { forward: 1 });
    assert.ok(s.room.player.x <= door.x - PLAYER.radius + 0.03, `${door.id} must block`);
    assert.equal(nearestTarget(s)?.id, door.id);
    assert.ok(interact(s, door.id).ok);
    for (let i = 0; i < 90; i++) movePenthouse(s, { forward: i > 32 ? 1 : 0 });
    assert.ok(s.room.player.x > door.x + PLAYER.radius, `${door.id} must be passable`);
    assert.equal(currentRoom(s), door.room);
  }
});

test("fixture actions change state, Room 07 preserves its handoff and the elevator remains locked", () => {
  const state = createPenthouse();
  for (const [id, name] of [["lights","lights"],["espresso","coffee"],["television","tv"],["receiver","radio"],["lamp","bedLamp"],["shower","shower"],["stream","onAir"]]) {
    const target = TARGETS.find((t) => t.id === id);
    Object.assign(state.room.player, { x: target.at[0], z: target.at[1] });
    assert.ok(interact(state, id).ok, id);
    assert.equal(state.flags[name], true, id);
  }
  const enter = TARGETS.find((t) => t.id === "room07");
  Object.assign(state.room.player, { x: enter.at[0], z: enter.at[1] });
  assert.equal(interact(state, "room07").handoff, "room07");
  assert.equal(interact(state, "elevator").ok, false, "cannot operate through walls");
  Object.assign(state.room.player, { x: -6.7, z: 6.2 });
  assert.match(interact(state, "elevator").message, /sealed|locked/i);
});

test("the actor is a licensed, real rig with walk and run clips", () => {
  const manifest = JSON.parse(readFileSync(new URL("../public/assets/open-world/manifest.json", import.meta.url)));
  const row = manifest.assets.find((a) => a.path === AVATAR.url);
  assert.equal(row.license, "CC0-1.0");
  assert.equal(row.skinned, true);
  const bytes = readFileSync(new URL("../public" + AVATAR.url, import.meta.url));
  const data = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  assert.ok(data.skins.length);
  assert.ok(data.animations.some((a) => /walk/i.test(a.name)));
  assert.ok(data.animations.some((a) => /run/i.test(a.name)));
});
