// R-477: locomotion on the real rig. Engine speeds are fixed; the pose has to fit them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { PLAYER } from "../packages/avante-engine/src/room.js";
import { AVATAR } from "../lib/penthouse/layout.js";
import { mountAvatar } from "../lib/penthouse/avatar.js";

globalThis.self = globalThis; globalThis.ProgressEvent ??= Event;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
const url = "data:model/gltf-binary;base64," + readFileSync(new URL("../public" + AVATAR.url, import.meta.url)).toString("base64");
const JOINTS = ["Hips", "Spine", "Head", ...["Left", "Right"].flatMap((s) => ["UpLeg", "Leg", "Foot", "Arm", "ForeArm"].map((j) => s + j))];

/** Play a script of [seconds, metres a second, running] and record the skeleton in the world. */
async function play(script, { hz = 60, yaw = () => 0 } = {}) {
  const avatar = await mountAvatar(THREE, url, AVATAR.height, { retro: true }), rows = [], dt = 1 / hz;
  const at = (name) => avatar.root.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  let x = 0, z = 0, t = 0;
  for (const [seconds, speed, running] of script) for (let i = 0; i < Math.round(seconds * hz); i++) {
    const a = yaw(t), v = [Math.sin(a) * speed, -Math.cos(a) * speed]; x += v[0] * dt; z += v[1] * dt; t += dt;
    avatar.update({ x, y: 0, z, yaw: a, moving: speed > 0, running, velocity: v, pace: Math.min(1, speed / (running ? PLAYER.run : PLAYER.walk)) }, dt);
    avatar.root.updateMatrixWorld(true);
    const row = { t, x, z, turn: JOINTS.map((n) => avatar.root.getObjectByName(n).quaternion.clone()) };
    for (const s of ["Left", "Right"]) { row[s] = { hip: at(s + "UpLeg"), knee: at(s + "Leg"), ankle: at(s + "Foot"), toe: at(s + "ToeBase"), shoulder: at(s + "Arm"), elbow: at(s + "ForeArm"), wrist: at(s + "Hand") }; }
    row.hips = at("Hips"); row.head = at("Head"); rows.push(row);
  }
  avatar.dispose(); return rows;
}
const GAITS = [["walk", PLAYER.walk, false, [125, 160]], ["jog", PLAYER.run, true, [150, 180]]];
const settled = (rows) => rows.filter((r) => r.t > 1);

/** Ground speed of the toe while it carries weight, and the steps it takes. */
function feet(rows) {
  let slid = 0, held = 0, steps = 0; const dt = rows[1].t - rows[0].t;
  for (const s of ["Left", "Right"]) {
    const low = Math.min(...rows.map((r) => r[s].toe.y)); let down = false;
    for (let i = 1; i < rows.length; i++) {
      const [p, q] = [rows[i - 1][s].toe, rows[i][s].toe], on = p.y < low + .02 && q.y < low + .02;
      if (on) { slid += Math.hypot(q.x - p.x, q.z - p.z); held += dt; if (!down) steps++; }
      down = on || (down && q.y < low + .05);
    }
  }
  return { slip: slid / held, held: held / 2 / (rows.length * dt), cadence: steps / (rows.length * dt) * 60 };
}

for (const [name, speed, running, [least, most]] of GAITS) for (const hz of [60, 30]) test(`${name} plants each foot at ${hz} frames a second`, async () => {
  const got = feet(settled(await play([[6, speed, running]], { hz })));
  assert.ok(got.slip < .12, `planted toes slide at ${got.slip.toFixed(2)} m/s`);
  assert.ok(got.held > .08, `feet touch for ${got.held.toFixed(2)} of the cycle`);
  assert.ok(got.cadence > least && got.cadence < most, `${got.cadence.toFixed(0)} steps a minute at ${speed} m/s`);
});

test("knees bend one way, soles stay on the floor and legs keep their length", async () => {
  for (const [name, speed, running] of GAITS) for (const r of settled(await play([[4, speed, running]]))) for (const s of ["Left", "Right"]) {
    const { hip, knee, ankle, toe } = r[s], thigh = knee.clone().sub(hip), shin = ankle.clone().sub(knee);
    // Facing north, a knee that folds the right way turns the shin south of the thigh.
    const bend = Math.atan2(thigh.y * shin.z - thigh.z * shin.y, thigh.y * shin.y + thigh.z * shin.z) * -180 / Math.PI;
    assert.ok(bend > -2 && bend < 135, `${name} ${s} knee at ${bend.toFixed(0)} degrees`);
    assert.ok(Math.min(ankle.y, toe.y) > .01, `${name} ${s} foot sinks to ${Math.min(ankle.y, toe.y).toFixed(3)} m`);
  }
});

test("a swinging foot never jumps, least of all where the clip starts again", async () => {
  for (const [name, speed, running] of GAITS) { const rows = settled(await play([[4, speed, running]])); for (const s of ["Left", "Right"]) for (let i = 1; i < rows.length; i++) { const v = rows[i][s].toe.distanceTo(rows[i - 1][s].toe) * 60; assert.ok(v < speed * 4.2, `${name}: the ${s} toe moves at ${v.toFixed(1)} m/s at ${rows[i].t.toFixed(2)} s`); } }
});

test("no joint snaps when he starts, changes pace, stops or turns", async () => {
  const rows = await play([[.6, 0, false], [1.37, PLAYER.walk, false], [1.21, PLAYER.run, true], [1.13, PLAYER.walk, false], [.8, 0, false]], { yaw: (t) => .9 * Math.sin(t * 2) });
  let worst = [0, ""];
  for (let i = 1; i < rows.length; i++) rows[i].turn.forEach((q, j) => { const a = q.angleTo(rows[i - 1].turn[j]) * 180 / Math.PI; if (a > worst[0]) worst = [a, `${JOINTS[j]} at ${rows[i].t.toFixed(2)} s`]; });
  assert.ok(worst[0] < 22, `${worst[1]} turns ${worst[0].toFixed(0)} degrees in one frame`);
});

test("the cycle closes on itself and the head rides steadier than the hips", async () => {
  for (const [name, speed, running] of GAITS) {
    const rows = settled(await play([[6, speed, running]])), { cadence } = feet(rows), cycle = 120 / cadence;
    const jerk = (pick) => { const v = rows.map(pick); return Math.max(...v.slice(2).map((a, i) => Math.abs(a - 2 * v[i + 1] + v[i]))) * 3600; };
    assert.ok(jerk((r) => r.head.y) < 40, `${name}: the head jolts at ${jerk((r) => r.head.y).toFixed(0)} m/s²`);
    const spread = (pick) => { const v = rows.map(pick); return Math.max(...v) - Math.min(...v); };
    assert.ok(spread((r) => r.head.y) < .1 && spread((r) => r.head.x) < .05, `${name}: head moves ${spread((r) => r.head.y).toFixed(3)} up, ${spread((r) => r.head.x).toFixed(3)} across`);
    assert.ok(cycle > .6 && cycle < 1);
  }
});

test("he jogs with bent elbows, never with an arm held straight out", async () => {
  for (const r of settled(await play([[4, PLAYER.run, true]]))) for (const s of ["Left", "Right"]) {
    const { shoulder, elbow, wrist } = r[s], bend = elbow.clone().sub(shoulder).angleTo(wrist.clone().sub(elbow)) * 180 / Math.PI;
    assert.ok(bend > 62 && bend < 118, `${s} elbow bends ${bend.toFixed(0)} degrees at ${r.t.toFixed(2)} s`);
    assert.ok(wrist.y < shoulder.y + .03, `${s} hand rises above the shoulder at ${r.t.toFixed(2)} s`);
  }
});

test("his elbows are already bent as he breaks into a jog, from a stand or a walk", async () => {
  for (const [from, moves] of [["a stand", [[1, 0, false], [1, PLAYER.run, true]]], ["a walk", [[1.4, PLAYER.walk, false], [1, PLAYER.run, true]]]]) {
    const start = moves[0][0], low = { bend: 999 };
    for (const r of (await play(moves)).filter((row) => row.t > start + .1)) for (const s of ["Left", "Right"]) {
      const { shoulder, elbow, wrist } = r[s], bend = elbow.clone().sub(shoulder).angleTo(wrist.clone().sub(elbow)) * 180 / Math.PI;
      // A hanging arm may be straight. A raised one may not.
      if (elbow.y > shoulder.y - .2 && bend < low.bend) Object.assign(low, { bend, t: r.t - start, s });
    }
    assert.ok(low.bend > 55, `from ${from}, his raised ${low.s} arm bends only ${low.bend.toFixed(0)} degrees ${low.t?.toFixed(2)} s in`);
  }
});
