/* ---------------------------------------------------------------------------
   R-124 — Room 07 sandbox contract, feature list and UI shape.

   Run: node --test scripts/test-sandbox.mjs
   All world rules are tested as pure functions; the UI checks only the hooks
   the browser flow uses (phone, map, photo, exit door) and the standing rules
   (no reduced-motion branch, no resolution downscale).
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as fc from "fast-check";
import {
  SAVE_KEY, WORLD_NODES, WORLD_EDGES, NODE_BY_ID, START_NODE, MISSION, SIDE_GIG, CONTACTS,
  RADIO_STATIONS, PHONE_APPS, FEATURE_LIST, OUT_OF_SCOPE, newState, sanitizeState, loadState,
  saveState, movePlayer, enterNode, canTravel, toggleVehicle, stepVehicle, interact, raiseWanted,
  clearWanted, policeUnits, talkTo, cycleRadio, toggleRadio, togglePhone, openPhoneApp, togglePause,
  takePhoto, advanceClock, dayPhase, weatherAt, clockLabel, npcSchedule, mapRows, phoneSummary,
  featureRows,
} from "../lib/sandbox/world.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(HERE, rel), "utf8");

function memoryStore() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
  };
}

test("the world graph is connected, named, and every exit has a target", () => {
  const ids = WORLD_NODES.map((node) => node.id);
  assert.equal(new Set(ids).size, ids.length, "node ids are unique");
  assert.equal(WORLD_EDGES.length, WORLD_EDGES.length, "edges exist");
  for (const edge of WORLD_EDGES) {
    assert.ok(NODE_BY_ID[edge.from], `${edge.from} exists`);
    assert.ok(NODE_BY_ID[edge.to], `${edge.to} exists`);
    assert.ok(canTravel(edge.from, edge.to), `${edge.from} can reach ${edge.to}`);
  }
  // Every node is reachable from Room 07.
  const seen = new Set([START_NODE]);
  const queue = [START_NODE];
  while (queue.length) {
    const current = queue.shift();
    for (const exit of NODE_BY_ID[current].exits) {
      if (!seen.has(exit.to)) { seen.add(exit.to); queue.push(exit.to); }
    }
  }
  assert.deepEqual([...seen].sort(), [...ids].sort(), "every node is reachable from the streamer room");
  assert.equal(START_NODE, "streamer-room");
  assert.ok(!canTravel("streamer-room", "meridian-plaza"), "no direct jump from the room to the plaza");
});

test("Room 07 exits only through its door into Kanda Street", () => {
  const state = newState();
  assert.equal(state.node, "streamer-room");
  assert.equal(canTravel("streamer-room", "kanda-street"), true);
  enterNode(state, "kanda-street", "streamer-room");
  assert.equal(state.node, "kanda-street");
  assert.deepEqual(state.visited, ["streamer-room", "kanda-street"]);
  assert.ok(state.x < 0 && Number.isFinite(state.z), "the player lands in the first street");
});

test("on-foot movement stays in bounds and walking into an exit zone changes node", () => {
  const state = newState();
  enterNode(state, "kanda-street", "streamer-room");
  movePlayer(state, 1, 0, 1);
  assert.ok(state.x > -2.8, "walking moves the player");
  assert.ok(state.yaw !== 0, "the player turns toward movement");
  // Walk right until the exit zone takes the player to Meridian Plaza.
  for (let i = 0; i < 40 && state.node === "kanda-street"; i += 1) movePlayer(state, 1, 0, 1);
  assert.equal(state.node, "meridian-plaza");
  // Bounds hold at every corner for every node.
  for (const node of WORLD_NODES) {
    const s = newState(); s.node = node.id;
    movePlayer(s, 999, 999, 1);
    assert.ok(s.x <= node.w / 2 && s.z <= node.h / 2, `${node.id} clamps position`);
    movePlayer(s, -999, -999, 1);
    assert.ok(s.x >= -node.w / 2 && s.z >= -node.h / 2, `${node.id} clamps the other side`);
  }
  fc.assert(fc.property(fc.double({ min: -1, max: 1, noNaN: true }), (dx) => {
    const s = newState(); s.node = "kanda-street"; s.x = 0; s.z = 0;
    movePlayer(s, dx, 0, 0.016);
    assert.ok(Number.isFinite(s.x) && Math.abs(s.x) <= 12);
  }), { numRuns: 100 });
});

test("the one mission starts at the world trigger and ends with a saved reward", () => {
  const store = memoryStore();
  const state = loadState(store);
  enterNode(state, "kanda-street", "streamer-room");
  const start = interact(state);
  assert.equal(start.action, "mission-start");
  assert.equal(state.mission.status, "active");
  // Move to the drop point in Meridian Plaza.
  enterNode(state, "meridian-plaza", "kanda-street");
  state.x = MISSION.end.x; state.z = MISSION.end.z;
  const done = interact(state);
  assert.equal(done.action, "mission-done");
  assert.equal(state.mission.status, "done");
  assert.equal(state.money, MISSION.reward);
  assert.ok(state.inventory.includes(MISSION.item));
  assert.ok(state.completedMissions.includes(MISSION.id));
  saveState(state, store);
  const reloaded = loadState(store);
  assert.equal(reloaded.node, "meridian-plaza");
  assert.equal(reloaded.mission.status, "done");
  assert.equal(reloaded.money, MISSION.reward);
  assert.ok(reloaded.inventory.includes(MISSION.item));
  // Repeating the trigger cannot pay twice.
  interact(reloaded);
  assert.equal(reloaded.money, MISSION.reward, "reward is paid once");
});

test("the side gig pays once and needs its own node", () => {
  const state = newState();
  enterNode(state, "kanda-street", "streamer-room");
  enterNode(state, "meridian-plaza", "kanda-street");
  enterNode(state, "radio-row", "meridian-plaza");
  state.x = SIDE_GIG.at.x; state.z = SIDE_GIG.at.z;
  const first = interact(state);
  assert.equal(first.action, "side-done");
  assert.equal(state.money, SIDE_GIG.reward);
  assert.ok(state.inventory.includes(SIDE_GIG.item));
  interact(state);
  assert.equal(state.money, SIDE_GIG.reward, "side gig pays once");
});

test("save sanitizes every bad field and keeps the good ones", () => {
  const store = memoryStore();
  saveState({ ...newState(), node: "meridian-plaza", money: 310, inventory: ["Courier Pass", "Courier Pass"], mission: { status: "done" }, photos: 2, wanted: 3 }, store);
  const loaded = loadState(store);
  assert.equal(loaded.node, "meridian-plaza");
  assert.equal(loaded.money, 310);
  assert.deepEqual(loaded.inventory, ["Courier Pass"]);
  assert.equal(loaded.mission.status, "done");
  assert.equal(loaded.photos, 2);
  assert.equal(loaded.wanted, 3);
  const bad = sanitizeState({ node: "atlantis", money: -50, inventory: "x", mission: { status: "weird" }, wanted: 99, timeMinutes: -30, radio: { station: 99, playing: 1 }, phone: { open: true, app: "hack" } });
  assert.equal(bad.node, "streamer-room");
  assert.equal(bad.money, 0);
  assert.ok(Array.isArray(bad.inventory));
  assert.equal(bad.mission.status, "available");
  assert.equal(bad.wanted, 5);
  assert.ok(bad.timeMinutes >= 0 && bad.timeMinutes < 1440);
  assert.equal(bad.radio.station, 0);
  assert.equal(bad.phone.app, "map");
  store.setItem(SAVE_KEY, "not json");
  assert.equal(loadState(store).node, "streamer-room", "corrupt JSON falls back to a clean state");
});

test("the phone opens as a real overlay state and blocks walking", () => {
  const state = newState();
  togglePhone(state);
  assert.equal(state.phone.open, true);
  openPhoneApp(state, "contacts");
  assert.equal(state.phone.app, "contacts");
  openPhoneApp(state, "not-an-app");
  assert.equal(state.phone.app, "contacts");
  const before = { x: state.x, z: state.z };
  movePlayer(state, 1, 0, 1);
  assert.deepEqual({ x: state.x, z: state.z }, before, "phone overlay pauses walking");
  assert.equal(PHONE_APPS.length, 5);
  assert.deepEqual(PHONE_APPS.map((a) => a.id), ["map", "contacts", "wallet", "radio", "jobs"]);
  assert.equal(phoneSummary(state).mission.title, MISSION.title);
  assert.equal(new Set(mapRows(state).map((r) => r.id)).size, WORLD_NODES.length);
});

test("pause map lists every node and marks the current one", () => {
  const state = newState();
  togglePause(state);
  assert.equal(state.paused, true);
  const rows = mapRows(state);
  assert.equal(rows.length, WORLD_NODES.length);
  assert.equal(rows.filter((row) => row.current).length, 1);
  assert.equal(rows.find((row) => row.current).id, START_NODE);
  movePlayer(state, 1, 0, 1);
  assert.equal(state.x, 0, "pause stops movement");
});

test("vehicles drive, turn, and cannot be entered inside Room 07", () => {
  const state = newState();
  toggleVehicle(state);
  assert.equal(state.vehicle, null, "no car in the room");
  enterNode(state, "kanda-street", "streamer-room");
  toggleVehicle(state);
  assert.equal(state.vehicle, "coupe");
  const z0 = state.z;
  stepVehicle(state, 1, 0, 0.1);
  assert.ok(state.z < z0, "throttle moves the coupe forward");
  const yaw = state.yaw;
  stepVehicle(state, 1, 1, 0.1);
  assert.notEqual(state.yaw, yaw, "steering turns the coupe");
  toggleVehicle(state);
  assert.equal(state.vehicle, null);
});

test("wanted level rises, caps at five, spawns police and clears", () => {
  const state = newState();
  for (let i = 0; i < 8; i += 1) raiseWanted(state, 1);
  assert.equal(state.wanted, 5);
  assert.equal(policeUnits(state).length, 5);
  clearWanted(state);
  assert.equal(state.wanted, 0);
  assert.deepEqual(policeUnits(state), []);
});

test("radio cycles three stations and can turn off", () => {
  const state = newState();
  const first = state.radio.station;
  cycleRadio(state);
  assert.notEqual(state.radio.station, first);
  assert.equal(state.radio.playing, true);
  assert.equal(RADIO_STATIONS.length, 3);
  assert.equal(new Set(RADIO_STATIONS.map((s) => s.id)).size, 3);
  for (const station of RADIO_STATIONS) assert.ok(station.notes.length >= 3 && station.frequency);
  toggleRadio(state);
  assert.equal(state.radio.playing, false);
});

test("NPC schedules and weather follow the district clock deterministically", () => {
  const day = npcSchedule("kanda-street", 12 * 60, 0);
  const night = npcSchedule("kanda-street", 23 * 60, 0);
  assert.ok(day.length > night.length, "the day crowd is larger than the night crowd");
  assert.deepEqual(npcSchedule("kanda-street", 12 * 60, 0), day, "same time, same crowd");
  assert.deepEqual(npcSchedule("streamer-room", 12 * 60, 0), [], "no street crowd in the room");
  for (const npc of [...day, ...night]) assert.ok(Number.isFinite(npc.x) && Number.isFinite(npc.z));
  assert.equal(weatherAt(120), "clear");
  assert.equal(weatherAt(600), "cloudy");
  assert.equal(weatherAt(800), "rain");
  assert.equal(weatherAt(1100), "fog");
  assert.equal(dayPhase(0), "night");
  assert.equal(dayPhase(360), "dawn");
  assert.equal(dayPhase(600), "day");
  assert.equal(dayPhase(1100), "dusk");
  const state = newState();
  const t0 = state.timeMinutes;
  advanceClock(state, 30);
  assert.equal(state.timeMinutes, (t0 + 60) % 1440);
  assert.equal(clockLabel(23 * 60 + 40), "23:40");
  assert.equal(clockLabel(0), "00:00");
});

test("contacts hold a dialogue line and photo mode counts a frame", () => {
  const state = newState();
  talkTo(state, "mika");
  assert.match(state.dialogue, /Mika/);
  const before = state.dialogue;
  talkTo(state, "nobody");
  assert.equal(state.dialogue, before, "unknown contact changes nothing");
  assert.equal(CONTACTS.length >= 4, true);
  takePhoto(state, "data:image/png;base64,AAAA");
  assert.equal(state.photos, 1);
  assert.match(state.lastPhoto, /^data:image\/png/);
});

test("the feature list covers every required GTA 6 feature and marks extras out of scope", () => {
  const required = [
    "open-world", "on-foot", "vehicles", "npc-crowds", "wanted-police", "radio", "phone",
    "missions", "side-activities", "inventory-money", "weather-time", "dialogue", "save-load",
    "photo-mode", "pause-map",
  ];
  const ids = FEATURE_LIST.map((row) => row.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of required) assert.ok(ids.includes(id), `missing feature row ${id}`);
  for (const row of FEATURE_LIST) {
    assert.equal(row.status, "built");
    assert.ok(row.proof && row.proof.length > 0, `${row.id} has proof`);
  }
  for (const row of OUT_OF_SCOPE) {
    assert.ok(row.reason && row.reason.length > 8, `${row.id} has a reason`);
  }
  assert.equal(featureRows().length, FEATURE_LIST.length + OUT_OF_SCOPE.length);
});

test("the old room URL enters the indoor studio and the legacy sandbox stays unmounted", () => {
  const page = read("../app/room/page.js");
  const shell = read("../components/sandbox/SandboxRoom.js");
  const world = read("../components/sandbox/SandboxWorld.js");
  const room = read("../components/room07/Room07.js");
  assert.ok(page.includes('redirect("/penthouse/?room=studio")'));
  assert.doesNotMatch(page, /SandboxRoom|SandboxWorld/);
  assert.ok(!/CreatorRoom3D/.test(page), "/room no longer mounts the old creator room");
  assert.match(shell, /Room07/);
  assert.match(shell, /SandboxWorld/);
  assert.match(shell, /onExit=\{leaveRoom\}/);
  assert.match(shell, /enterNode\(state, "kanda-street", "streamer-room"\)/);
  assert.match(room, /onExit/);
  assert.match(room, /exit-door/);
  assert.match(room, /data-control=\"exit\"/);
  assert.match(world, /data-sandbox=\"phone\"/);
  assert.match(world, /data-sandbox=\"map\"/);
  assert.match(world, /data-sandbox=\"photo\"/);
  assert.match(world, /data-action=\"interact\"/);
  // Standing rules: motion is on for everyone, and resolution is not downscaled.
  assert.ok(!/prefers-reduced-motion|reducedMotion/.test(world), "no reduced-motion branch in the world");
  assert.ok(!/prefers-reduced-motion|reducedMotion/.test(room), "no reduced-motion branch in the room");
  assert.ok(!/pixelRatio\s*=.*0\.\d/.test(world), "world keeps native pixel ratio");
  assert.match(world, /Math\.min\(2, window\.devicePixelRatio \|\| 1\)/);
  // The room no longer trades its internal resolution for frame rate.
  assert.ok(!/if \(fps < roomTarget/.test(room), "room keeps native resolution and does not auto-lower it");
  assert.match(room, /maxPixels: Infinity/);
});
