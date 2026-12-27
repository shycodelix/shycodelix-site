// R-477: Room 03's seat, view and baked set. State and data only; the played
// evening is scripts/kanda-room03-browser.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { createPenthouse, grab, handAction, interact, movePenthouse, nearestTarget, takeSeat } from "../lib/penthouse/runtime.js";
import { CHAIR_IDLE, DESK, SEAT, SEAT_STEPS, deskSeat } from "../lib/penthouse/desk-seat.js";
import { VISTA, vistaData } from "../lib/penthouse/seoul-vista.js";
import { mountInteriors } from "../lib/penthouse/prep.js";
import { room03 } from "./asset-authoring/room03/set.mjs";

function atDesk(x = 7.6, z = 4.7, yaw = 1.2) {
  const world = createPenthouse("studio"); Object.assign(world.room.player, { x, z, yaw }); movePenthouse(world);
  return world;
}
const run = (world, steps, input) => { for (let i = 0; i < steps; i++) movePenthouse(world, input); };

test("sitting never moves the simulated player, and standing returns exactly", () => {
  const world = atDesk(), { x, z, yaw, pitch } = world.room.player;
  assert.equal(interact(world).handoff, DESK); assert.equal(world.rest, null, "the handoff alone seats nobody");
  assert.equal(takeSeat(world), true); assert.equal(takeSeat(world), false, "one seat at a time");
  run(world, SEAT_STEPS); assert.equal(world.pose, 1);
  assert.deepEqual([world.room.player.x, world.room.player.z, world.room.player.yaw, world.room.player.pitch], [x, z, yaw, pitch]);
  assert.equal(nearestTarget(world).label, "Stand up"); assert.deepEqual(handAction(world), { label: "Use Studio PC", handoff: DESK });
  assert.equal(grab(world).handoff, DESK, "the PC opens again from the chair"); assert.equal(world.pose, 1);
  assert.equal(interact(world).message, "Standing up"); run(world, SEAT_STEPS);
  assert.equal(world.rest, null); assert.equal(world.rising, false);
  assert.deepEqual([world.room.player.x, world.room.player.z, world.room.player.yaw], [x, z, yaw]);
});

test("a push held since before the chair does not stand the player up; a fresh one does", () => {
  const world = atDesk(); takeSeat(world); run(world, SEAT_STEPS * 3, { forward: 1 });
  assert.equal(world.pose, 1); assert.equal(world.rising, false, "still seated with the old push held");
  run(world, 2); run(world, 1, { forward: 1 }); assert.equal(world.rising, true);
  run(world, SEAT_STEPS); assert.equal(world.rest, null);
});

test("full hands use the PC standing, and other rooms have no desk seat", () => {
  const world = atDesk(); world.held = "book"; assert.equal(takeSeat(world), false); assert.equal(world.rest, null);
  assert.equal(takeSeat(createPenthouse("entry")), false);
});

test("the seat path is continuous, ends at the desk and keeps clear of it", () => {
  for (const [x, z, yaw] of [[7.6, 4.7, 1.2], [7.7, 5.5, 3], [6.5, 4.25, 0], [7.5, 3.95, -2]]) {
    const world = atDesk(x, z, yaw); takeSeat(world); let last = null;
    for (let i = 0; i <= SEAT_STEPS; i++) {
      world.pose = i / SEAT_STEPS; const at = deskSeat(world);
      if (last) { assert.ok(Math.hypot(at.x - last.x, at.z - last.z) < .09, `a jump at ${i}`); assert.ok(Math.abs(Math.atan2(Math.sin(at.yaw - last.yaw), Math.cos(at.yaw - last.yaw))) < .4, `a snap turn at ${i}`); }
      assert.ok(at.z + .28 < 5.92, "the hips stay out of the desk"); last = at;
    }
    assert.ok(Math.abs(Math.cos(last.yaw - Math.PI) - 1) < 1e-9, "facing the screen"); assert.ok(Math.abs(Math.sin(last.chair)) < 1e-9, "the chair faces it too");
    assert.ok(Math.hypot(last.x - SEAT.chair[0], last.z - last.chairZ) < .11, "over the seat");
    world.pose = 0; const start = deskSeat(world); assert.deepEqual([start.x, start.z, Math.abs(start.y), start.chair], [x, z, 0, CHAIR_IDLE]);
  }
});

test("the window view is fixed, finite and outside the building", () => {
  const a = vistaData(), b = vistaData(); assert.deepEqual(a, b);
  assert.ok(a.index.length / 3 < 4500); assert.equal(a.night.length, a.position.length); assert.equal(a.day.length, a.position.length); assert.equal(a.drift.length * 3, a.position.length);
  assert.ok([...a.position, ...a.night, ...a.day].every(Number.isFinite));
  for (let i = 0; i < a.position.length; i += 3) assert.ok(a.position[i] > 9.2, "nothing of the city stands in the room");
  assert.ok(VISTA.river[0] < VISTA.bridge && VISTA.bridge < VISTA.river[1], "the bridge crosses the water");
});

test("the baked set matches its source, fits the room and leaves the floor clear", () => {
  const file = readFileSync(new URL("../public/assets/skyhouse/studio.glb", import.meta.url)), json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
  const tris = room03(), count = (part) => tris.filter((t) => t.part === part).length, drawn = json.meshes.map((m) => json.accessors[m.primitives[0].indices].count / 3);
  assert.deepEqual(drawn, [count("set"), count("chair")], "run scripts/asset-authoring/room03.mjs"); assert.equal(json.materials.length, 1); assert.equal(json.images.length, 1);
  assert.ok(file.length < 700_000); assert.ok(drawn[0] + drawn[1] < 18_000);
  // Where a standing player can be, only the rug, floor and overhead pieces may exist.
  const solids = createPenthouse("studio").room.boxes.filter((b) => b.solid), near = ([x, , z]) => solids.some((b) => x > b.min[0] - .29 && x < b.max[0] + .29 && z > b.min[2] - .29 && z < b.max[2] + .29);
  for (const { p, part, mat } of tris) for (const at of p) {
    assert.ok(at[0] > 2 && at[0] < 9.22 && at[2] > 1.3 && at[2] <= 8 && at[1] > -.006 && at[1] < 3.35, `${mat.cell} leaves the room at ${at}`);
    if (part === "set" && at[1] > .06 && at[1] < 1.9) assert.ok(near(at), `${mat.cell} stands in open floor at ${at.map((v) => v.toFixed(2))}`);
  }
});

test("plain furniture stands in until the set arrives, and stays if it never does", () => {
  for (const ok of [true, false]) {
    const world = createPenthouse("studio"), scene = new THREE.Scene(), fallback = new THREE.Group(), seen = [], pending = {};
    const sets = mountInteriors(scene, new Set(), world.doors, new THREE.Group(), { load: (url, good, _, bad) => { pending[url] = [good, bad]; } }, { fallback, attached: (root) => seen.push(root) });
    sets.update({ x: 5, z: 4 }, "studio"); assert.equal(fallback.visible, true); assert.equal(sets.shows("studio"), true);
    const root = new THREE.Group(); if (ok) pending["/assets/skyhouse/studio.glb"][0]({ scene: root }); else pending["/assets/skyhouse/studio.glb"][1](new Error("offline"));
    sets.update({ x: 5, z: 4 }, "studio"); assert.equal(fallback.visible, !ok); assert.deepEqual(seen, ok ? [root] : []);
    sets.update({ x: -4, z: 4 }, "kitchen"); assert.equal(sets.shows("studio"), false); assert.equal(fallback.visible, false); sets.dispose();
  }
});
