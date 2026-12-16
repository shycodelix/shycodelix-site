/* ---------------------------------------------------------------------------
   R-124 — the small open-world sandbox under Room 07.

   The room is the first room; Kanda Street is the first street. This module is
   the whole world contract as data and pure functions, so the graph, mission,
   phone, save, NPC schedules, weather, radio and feature list are testable
   without a browser. `components/sandbox/SandboxWorld.js` only draws it.

   Nothing here reads a reduced-motion preference, downscales a surface or
   drops an effect. The only persisted state is the one JSON value under
   SAVE_KEY; every field is validated on read so one bad field cannot erase
   the rest of a visitor's save.
   --------------------------------------------------------------------------- */

export const SAVE_KEY = "shycodelix.sandbox.save.v1";

/** The world graph: named rooms and streets, with a walkable exit zone each. */
export const WORLD_NODES = Object.freeze([
  Object.freeze({
    id: "streamer-room", name: "Room 07 · Streamer Room", district: "Kanda", kind: "room",
    w: 8, h: 6, spawn: { x: 0, z: 0 },
    exits: Object.freeze([{ to: "kanda-street", x: 0, z: -2.4, label: "Exit door to Kanda Street" }]),
  }),
  Object.freeze({
    id: "kanda-street", name: "Kanda Street", district: "Kanda", kind: "street",
    w: 24, h: 16, spawn: { x: -2.8, z: 0 },
    exits: Object.freeze([
      { to: "streamer-room", x: -11.2, z: 0, label: "Room 07 door" },
      { to: "meridian-plaza", x: 11.2, z: 0, label: "Meridian Plaza" },
    ]),
  }),
  Object.freeze({
    id: "meridian-plaza", name: "Meridian Plaza", district: "Downtown", kind: "plaza",
    w: 22, h: 18, spawn: { x: -8, z: 0 },
    exits: Object.freeze([
      { to: "kanda-street", x: -10.2, z: 0, label: "Kanda Street" },
      { to: "dock-market", x: 0, z: 8.2, label: "Dock Market" },
      { to: "radio-row", x: 10.2, z: 0, label: "Radio Row" },
    ]),
  }),
  Object.freeze({
    id: "dock-market", name: "Dock Market", district: "Port", kind: "market",
    w: 20, h: 15, spawn: { x: 0, z: -5 },
    exits: Object.freeze([{ to: "meridian-plaza", x: 0, z: -6.4, label: "Meridian Plaza" }]),
  }),
  Object.freeze({
    id: "radio-row", name: "Radio Row", district: "Neon", kind: "street",
    w: 20, h: 14, spawn: { x: -4, z: 0 },
    exits: Object.freeze([{ to: "meridian-plaza", x: -8.4, z: 0, label: "Meridian Plaza" }]),
  }),
]);

export const NODE_BY_ID = Object.freeze(Object.fromEntries(WORLD_NODES.map((node) => [node.id, node])));
export const START_NODE = "streamer-room";

/** Every directed edge, derived from the exits, for the map and the tests. */
export const WORLD_EDGES = Object.freeze(
  WORLD_NODES.flatMap((node) => node.exits.map((exit) => Object.freeze({ from: node.id, to: exit.to }))),
);

export function nodeById(id) {
  return NODE_BY_ID[id] || null;
}

export function canTravel(from, to) {
  return Boolean(nodeById(from)?.exits?.some((exit) => exit.to === to));
}

export function exitToward(from, to) {
  return nodeById(from)?.exits?.find((exit) => exit.to === to) || null;
}

/** The mission, side activity and marker data. One mission runs in this pass. */
export const MISSION = Object.freeze({
  id: "night-drop",
  title: "Night Drop",
  contact: "mika",
  start: Object.freeze({ node: "kanda-street", x: -1.2, z: 0 }),
  end: Object.freeze({ node: "meridian-plaza", x: -3.2, z: 0 }),
  triggerRadius: 2.6,
  reward: 250,
  item: "Courier Pass",
});
export const MISSION_TRIGGER = MISSION.start;
export const SIDE_GIG = Object.freeze({
  id: "station-photo",
  title: "Radio Row street photo",
  node: "radio-row",
  at: Object.freeze({ x: -1.5, z: 2.4 }),
  reward: 25,
  item: "Station Photo",
});

export const CONTACTS = Object.freeze([
  Object.freeze({ id: "mika", name: "Mika", role: "Fixer", line: "Kanda Street, by the doorway. I have a parcel with your name on it." }),
  Object.freeze({ id: "ren", name: "Ren", role: "Radio host", line: "Radio Row is on 98.7 tonight. Keep the signal alive." }),
  Object.freeze({ id: "juno", name: "Juno", role: "Mechanic", line: "Your coupe is parked on Kanda Street. Press V to get in." }),
  Object.freeze({ id: "ada", name: "Ada", role: "Dispatcher", line: "Meridian Plaza is the drop point. Walk into the ring and press E." }),
]);

export const RADIO_STATIONS = Object.freeze([
  Object.freeze({ id: "kanda-fm", name: "Kanda FM", frequency: "98.7", genre: "night synth", notes: [220, 277.18, 329.63, 415.3] }),
  Object.freeze({ id: "neon-88", name: "Neon 88", frequency: "88.1", genre: "electro", notes: [164.81, 196, 261.63, 329.63] }),
  Object.freeze({ id: "port-wave", name: "Port Wave", frequency: "104.3", genre: "dub", notes: [146.83, 174.61, 220, 293.66] }),
]);

export const PHONE_APPS = Object.freeze([
  Object.freeze({ id: "map", label: "Map", icon: "map" }),
  Object.freeze({ id: "contacts", label: "Contacts", icon: "contacts" }),
  Object.freeze({ id: "wallet", label: "Wallet", icon: "wallet" }),
  Object.freeze({ id: "radio", label: "Radio", icon: "radio" }),
  Object.freeze({ id: "jobs", label: "Jobs", icon: "jobs" }),
]);

export const FEATURE_LIST = Object.freeze([
  Object.freeze({ id: "open-world", name: "Open world with districts", status: "built", proof: "WORLD_NODES / WORLD_EDGES / movePlayer test" }),
  Object.freeze({ id: "on-foot", name: "On-foot movement and camera", status: "built", proof: "movePlayer + SandboxWorld camera follow" }),
  Object.freeze({ id: "vehicles", name: "Vehicles and driving", status: "built", proof: "toggleVehicle / stepVehicle test" }),
  Object.freeze({ id: "npc-crowds", name: "NPC crowds with schedules", status: "built", proof: "npcSchedule test" }),
  Object.freeze({ id: "wanted-police", name: "Wanted level and police response", status: "built", proof: "raiseWanted / policeUnits test" }),
  Object.freeze({ id: "radio", name: "Radio stations with music", status: "built", proof: "RADIO_STATIONS / cycleRadio / WebAudio tones test" }),
  Object.freeze({ id: "phone", name: "Phone with apps", status: "built", proof: "PHONE_APPS / phoneSummary + overlay test" }),
  Object.freeze({ id: "missions", name: "Missions and jobs", status: "built", proof: "MISSION / interact start-to-reward test" }),
  Object.freeze({ id: "side-activities", name: "Side activities", status: "built", proof: "SIDE_GIG / interact side reward test" }),
  Object.freeze({ id: "inventory-money", name: "Inventory and money", status: "built", proof: "sanitizeState / wallet + mission reward test" }),
  Object.freeze({ id: "weather-time", name: "Weather and day-night cycle", status: "built", proof: "weatherAt / dayPhase / advanceClock test" }),
  Object.freeze({ id: "dialogue", name: "Dialogue and contacts", status: "built", proof: "talkTo test" }),
  Object.freeze({ id: "save-load", name: "Save and load", status: "built", proof: "loadState / saveState round-trip test" }),
  Object.freeze({ id: "photo-mode", name: "Photo mode", status: "built", proof: "takePhoto test + canvas preview" }),
  Object.freeze({ id: "pause-map", name: "Pause map", status: "built", proof: "mapRows + overlay test" }),
]);

/** Features not built in this first pass, each with one plain reason. */
export const OUT_OF_SCOPE = Object.freeze([
  Object.freeze({ id: "online", name: "Online multiplayer", reason: "No server in this pass and no account system; the sandbox is single-player." }),
  Object.freeze({ id: "voice-acting", name: "Recorded voice acting", reason: "Only short text dialogue is shipped; no voice actors or paid audio." }),
  Object.freeze({ id: "licensed-music", name: "Licensed radio music", reason: "Stations play synthesized original tones; no commercial music is pulled." }),
  Object.freeze({ id: "full-city-scale", name: "Full GTA-scale city", reason: "Five linked nodes are the first real graph; a full city needs more art and streaming." }),
]);

export function newState() {
  return {
    version: 1,
    node: START_NODE,
    x: 0,
    z: 0,
    yaw: 0,
    money: 0,
    inventory: [],
    mission: { status: "available", step: 0 },
    side: { status: "available" },
    contacts: CONTACTS.map((contact) => contact.id),
    dialogue: "",
    radio: { station: 0, playing: false },
    phone: { open: false, app: "map" },
    paused: false,
    timeMinutes: 23 * 60 + 40,
    weather: "clear",
    wanted: 0,
    vehicle: null,
    visited: [START_NODE],
    photos: 0,
    lastPhoto: null,
    completedMissions: [],
  };
}

export function clamp(value, lo, hi) {
  return Math.min(hi, Math.max(lo, value));
}

function finiteNumber(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function sanitizeState(raw) {
  const base = newState();
  if (!raw || typeof raw !== "object") return base;
  const node = nodeById(raw.node) ? raw.node : base.node;
  const nodeDef = nodeById(node);
  const out = {
    ...base,
    version: 1,
    node,
    x: clamp(finiteNumber(raw.x, nodeDef.spawn.x), -nodeDef.w / 2, nodeDef.w / 2),
    z: clamp(finiteNumber(raw.z, nodeDef.spawn.z), -nodeDef.h / 2, nodeDef.h / 2),
    yaw: finiteNumber(raw.yaw, 0),
    money: Math.max(0, Math.round(finiteNumber(raw.money, 0))),
    inventory: Array.isArray(raw.inventory) ? [...new Set(raw.inventory.filter((item) => typeof item === "string" && item.length > 0))] : [],
    completedMissions: Array.isArray(raw.completedMissions) ? [...new Set(raw.completedMissions.filter((id) => typeof id === "string" && id.length > 0))] : [],
    contacts: Array.isArray(raw.contacts) ? [...new Set(raw.contacts.filter((id) => CONTACTS.some((c) => c.id === id)))] : base.contacts,
    dialogue: typeof raw.dialogue === "string" ? raw.dialogue.slice(0, 240) : "",
    phone: {
      open: Boolean(raw.phone && raw.phone.open),
      app: PHONE_APPS.some((app) => app.id === raw.phone?.app) ? raw.phone.app : "map",
    },
    paused: Boolean(raw.paused),
    timeMinutes: ((finiteNumber(raw.timeMinutes, base.timeMinutes) % 1440) + 1440) % 1440,
    weather: typeof raw.weather === "string" && WEATHERS.includes(raw.weather) ? raw.weather : "clear",
    wanted: clamp(Math.round(finiteNumber(raw.wanted, 0)), 0, 5),
    vehicle: raw.vehicle === "coupe" ? "coupe" : null,
    visited: Array.isArray(raw.visited) ? [...new Set(raw.visited.filter((id) => nodeById(id)))] : [node],
    photos: Math.max(0, Math.round(finiteNumber(raw.photos, 0))),
    lastPhoto: typeof raw.lastPhoto === "string" && raw.lastPhoto.startsWith("data:image/") ? raw.lastPhoto.slice(0, 2_500_000) : null,
  };
  const missionStatus = ["available", "active", "done"].includes(raw.mission?.status) ? raw.mission.status : "available";
  out.mission = { status: missionStatus, step: missionStatus === "done" ? 2 : missionStatus === "active" ? 1 : 0 };
  out.side = { status: raw.side?.status === "done" ? "done" : "available" };
  if (missionStatus === "done" && !out.completedMissions.includes(MISSION.id)) out.completedMissions.push(MISSION.id);
  const station = Math.round(finiteNumber(raw.radio?.station, 0));
  out.radio = {
    station: ((station % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length,
    playing: Boolean(raw.radio?.playing),
  };
  if (!out.visited.includes(node)) out.visited.push(node);
  return out;
}

export function readStore(store) {
  if (store) return store;
  try {
    return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadState(store) {
  const local = readStore(store);
  if (!local) return newState();
  try {
    const raw = local.getItem(SAVE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : newState();
  } catch {
    return newState();
  }
}

export function saveState(state, store) {
  const local = readStore(store);
  const safe = sanitizeState(state);
  if (!local) return safe;
  try {
    local.setItem(SAVE_KEY, JSON.stringify(safe));
  } catch {
    // A full or blocked store must not stop play.
  }
  return safe;
}

export function enterNode(state, to, from = state.node) {
  const target = nodeById(to);
  if (!target || !canTravel(from, to)) return state;
  state.node = to;
  state.x = target.spawn.x;
  state.z = target.spawn.z;
  if (!state.visited.includes(to)) state.visited.push(to);
  state.dialogue = `${target.name} · ${target.district}`;
  return state;
}

/** Move with clamped bounds and walk through an exit zone when touched. */
export function movePlayer(state, dx, dz, dt = 1) {
  if (state.paused || state.phone.open) return state;
  const node = nodeById(state.node);
  const stepScale = state.vehicle ? 1.85 : 1;
  const nx = clamp(state.x + dx * dt * 4.8 * stepScale, -node.w / 2 + 0.6, node.w / 2 - 0.6);
  const nz = clamp(state.z + dz * dt * 4.8 * stepScale, -node.h / 2 + 0.6, node.h / 2 - 0.6);
  state.x = nx;
  state.z = nz;
  if (Math.abs(dx) + Math.abs(dz) > 0) state.yaw = Math.atan2(dx, -dz);
  if (state.vehicle) {
    const speed = Math.hypot(dx, dz) / Math.max(dt, 0.001);
    if (speed > 4.2) raiseWanted(state, 1);
  }
  for (const exit of node.exits) {
    if (Math.hypot(state.x - exit.x, state.z - exit.z) <= 1.1) {
      enterNode(state, exit.to, state.node);
      break;
    }
  }
  return state;
}

export function toggleVehicle(state) {
  if (!["street", "plaza", "market"].includes(nodeById(state.node)?.kind)) return state;
  state.vehicle = state.vehicle ? null : "coupe";
  state.dialogue = state.vehicle ? "Coupe: engine on. V exits the car." : "Coupe parked. V gets back in.";
  return state;
}

export function stepVehicle(state, throttle, steer, dt = 1) {
  if (!state.vehicle || state.paused || state.phone.open) return state;
  const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const drive = clamp(throttle, -1, 1);
  const turn = clamp(steer, -1, 1);
  if (!step || Math.abs(drive) < 0.01) return state;
  const node = nodeById(state.node);
  const nx = clamp(state.x + Math.sin(state.yaw) * drive * 8.8 * step, -node.w / 2 + 0.7, node.w / 2 - 0.7);
  const nz = clamp(state.z - Math.cos(state.yaw) * drive * 8.8 * step, -node.h / 2 + 0.7, node.h / 2 - 0.7);
  state.yaw += turn * step * 2.2;
  state.x = nx;
  state.z = nz;
  if (Math.abs(drive) > 0.8 && Math.abs(steer) > 0.4) raiseWanted(state, 1);
  return state;
}

export function distanceTo(state, at) {
  return Math.hypot(state.x - at.x, state.z - at.z);
}

export function interact(state) {
  if (state.phone.open || state.paused) return { action: "none", state };
  const atStart = state.node === MISSION.start.node && distanceTo(state, MISSION.start) <= MISSION.triggerRadius;
  if (state.mission.status === "available" && atStart) {
    state.mission = { status: "active", step: 1 };
    state.dialogue = `${CONTACTS.find((c) => c.id === MISSION.contact).name}: Take the parcel to Meridian Plaza.`;
    return { action: "mission-start", state };
  }
  const atEnd = state.node === MISSION.end.node && distanceTo(state, MISSION.end) <= MISSION.triggerRadius;
  if (state.mission.status === "active" && atEnd) {
    state.mission = { status: "done", step: 2 };
    state.money = Math.max(0, Math.round(state.money + MISSION.reward));
    if (!state.inventory.includes(MISSION.item)) state.inventory.push(MISSION.item);
    if (!state.completedMissions.includes(MISSION.id)) state.completedMissions.push(MISSION.id);
    state.dialogue = `Mika: Delivered. $${MISSION.reward} paid.`;
    return { action: "mission-done", state };
  }
  if (state.side.status === "available" && state.node === SIDE_GIG.node && distanceTo(state, SIDE_GIG.at) <= 2.2) {
    state.side = { status: "done" };
    state.money = Math.max(0, Math.round(state.money + SIDE_GIG.reward));
    if (!state.inventory.includes(SIDE_GIG.item)) state.inventory.push(SIDE_GIG.item);
    state.dialogue = `Side gig: ${SIDE_GIG.title}. $${SIDE_GIG.reward} paid.`;
    return { action: "side-done", state };
  }
  state.dialogue = state.node === START_NODE ? "The door is behind you. Press E at the exit strip." : "Nothing here. Follow the marker.";
  return { action: "none", state };
}

export function raiseWanted(state, amount = 1) {
  const next = clamp(Math.round((state.wanted || 0) + amount), 0, 5);
  state.wanted = next;
  return state;
}

export function clearWanted(state) {
  state.wanted = 0;
  return state;
}

export function policeUnits(state) {
  const n = Math.max(0, Math.round(state.wanted || 0));
  if (!n) return [];
  return Array.from({ length: n }, (_, i) => ({
    id: `police-${i}`,
    x: -6 + i * 1.7,
    z: 4 + ((state.timeMinutes + i * 23) % 4),
    yaw: Math.PI / 2,
  }));
}

export function talkTo(state, contactId) {
  const contact = CONTACTS.find((entry) => entry.id === contactId);
  if (!contact) return state;
  state.dialogue = `${contact.name} (${contact.role}): ${contact.line}`;
  if (!state.contacts.includes(contactId)) state.contacts.push(contactId);
  return state;
}

export function cycleRadio(state) {
  state.radio.station = (state.radio.station + 1) % RADIO_STATIONS.length;
  state.radio.playing = true;
  state.dialogue = `${RADIO_STATIONS[state.radio.station].name} · ${RADIO_STATIONS[state.radio.station].frequency} FM`;
  return state;
}

export function toggleRadio(state) {
  state.radio.playing = !state.radio.playing;
  return state;
}

export function togglePhone(state) {
  state.phone.open = !state.phone.open;
  return state;
}

export function openPhoneApp(state, app) {
  if (PHONE_APPS.some((entry) => entry.id === app)) state.phone.app = app;
  return state;
}

export function togglePause(state) {
  state.paused = !state.paused;
  return state;
}

export function takePhoto(state, dataUrl = null) {
  state.photos = Math.max(0, Math.round((state.photos || 0) + 1));
  if (typeof dataUrl === "string" && dataUrl.startsWith("data:image/")) state.lastPhoto = dataUrl;
  state.dialogue = `Photo saved · ${state.photos} in the camera roll`;
  return state;
}

export const WEATHERS = Object.freeze(["clear", "cloudy", "rain", "fog"]);

export function weatherAt(minutes) {
  const m = ((finiteNumber(minutes, 0) % 1440) + 1440) % 1440;
  if (m < 300) return "clear";
  if (m < 720) return "cloudy";
  if (m < 1020) return "rain";
  if (m < 1140) return "fog";
  return "clear";
}

export function dayPhase(minutes) {
  const m = ((finiteNumber(minutes, 0) % 1440) + 1440) % 1440;
  if (m < 300 || m >= 1200) return "night";
  if (m < 420) return "dawn";
  if (m < 1020) return "day";
  return "dusk";
}

export function advanceClock(state, dtSeconds) {
  const step = Number.isFinite(dtSeconds) ? Math.max(0, dtSeconds) : 0;
  state.timeMinutes = ((state.timeMinutes + step * 2) % 1440 + 1440) % 1440;
  state.weather = weatherAt(state.timeMinutes);
  return state;
}

export function clockLabel(minutes) {
  const m = ((finiteNumber(minutes, 0) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
}

/** Deterministic NPC schedule: the crowd changes with the district clock. */
export function npcSchedule(nodeId, minutes, index = 0) {
  const node = nodeById(nodeId);
  if (!node || node.kind === "room") return [];
  const phase = dayPhase(minutes);
  const count = phase === "night" ? 4 : phase === "day" ? 7 : 5;
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const seed = (i + 1) * 17 + (nodeId.length % 7) * 3 + Math.floor(minutes / 60) * 5;
    const a = ((seed + index * 13) % 360) * (Math.PI / 180);
    const rx = Math.max(2, node.w / 2 - 3.2);
    const rz = Math.max(2, node.h / 2 - 2.8);
    const speed = 0.25 + ((i * 7) % 5) * 0.06;
    rows.push({
      id: `npc-${nodeId}-${i}`,
      x: Math.cos(a + minutes * 0.002 * speed) * rx,
      z: Math.sin(a + minutes * 0.002 * speed) * rz,
      yaw: a + Math.PI / 2,
      schedule: phase === "night" ? "night crowd" : phase === "day" ? "day crowd" : "commute",
      tone: ["#e7d8c3", "#9cc7d9", "#e2a36f", "#cdb4db", "#b7d7a8"][i % 5],
    });
  }
  return rows;
}

export function mapRows(state) {
  return WORLD_NODES.map((node) => ({
    id: node.id,
    name: node.name,
    district: node.district,
    current: state.node === node.id,
    visited: state.visited.includes(node.id),
    exits: node.exits.map((exit) => exit.to),
  }));
}

export function phoneSummary(state) {
  return {
    time: clockLabel(state.timeMinutes),
    weather: state.weather,
    money: state.money,
    inventory: [...state.inventory],
    mission: { ...state.mission, title: MISSION.title, reward: MISSION.reward },
    photos: state.photos,
    radio: RADIO_STATIONS[state.radio.station],
  };
}

export function featureRows() {
  return [...FEATURE_LIST, ...OUT_OF_SCOPE.map((item) => ({ ...item, status: "out-of-scope", proof: item.reason }))];
}
