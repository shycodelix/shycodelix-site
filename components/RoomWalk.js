"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { nextTip, placeTip, readInsets } from "./openworld/tooltips";
import { icons, skull, bot } from "../app/sprites";
import { createEngine } from "./Chiptune";
import { createAvante } from "../lib/avante/facade";
import { TIERS } from "../lib/avante/engine";
import { unlock } from "./achievementStore";
import PauseMenu from "./openworld/PauseMenu";
import MobileHud from "./openworld/MobileHud";
import ChromePlate from "./openworld/ChromePlate";
import Phone from "./openworld/Phone";
import { DEFAULT_SETTINGS, clearSettings, readSettings, writeSettings } from "../lib/openworld/settings";
import { MISSIONS, advanceMissions, createMissions, missionAt, sanitizeMissions } from "../lib/openworld/missions";
import { createRenderer } from "./openworld/render3d";
import { ringStats } from "./openworld/stream";
import { manifestStats } from "../lib/openworld/manifest";
import { lookGain } from "../packages/avante-engine/src/sensitivity.js";
import { PROFILES, createAdaptiveGovernor, measureRefresh, profileFor, targetFpsFor } from "../packages/avante-engine/src/device.js";
import { ZONE_LABELS, seedLabel, worldSeed, worldSummary } from "../packages/avante-engine/src/procgen.js";
import { blockedAt, districtAt, districtSpawn } from "../packages/avante-engine/src/city.js";
import { DEFAULT_MODS, applyMods, nextPaint } from "../packages/avante-engine/src/vehicles.js";
import { createVehicle, stepVehicle } from "../packages/avante-engine/src/physics.js";
// The garage is stock plus the recompiled reference class; the save, the bay and
// the renderer all read this one list.
import { GARAGE, garageById } from "../lib/openworld/garage";
import { activeContract, advanceContract, contractsFor, coolHeat, heatForEvent, heatLabel } from "../packages/avante-engine/src/contracts.js";
import { GATES, clearTrialGate, createTrial, finishTrial, gateAt, gatesCleared, trialClock, trialFor, withTrial } from "../packages/avante-engine/src/gates.js";
import { DEFAULT_SAVE, readWorldSave, resetWorldSave, writeWorldSave } from "../lib/openworld/save";

/** The engine wants a game, a DPI and a number; settings carry exactly those. */
const lookGainFor = (settings) => lookGain({
  game: settings.sensGame,
  dpi: settings.dpi,
  sens: settings.sensValue,
  sensitivity: settings.sensitivity,
});

/* ---------------------------------------------------------------------------
   RoomWalk — Avante Open World, walked in first person.

   A canvas raycaster at 320×200, nearest-neighbour upscaled: the technique the
   era actually used, with no 3D dependency and no bundle the reader pays for.
   The district now opens on the modern pipeline — golden-hour-to-midnight
   gradients, horizon haze, wet-asphalt reflection, bloom, headlights — and the
   PS1 look it grew up with is a switch in the pause menu's settings window
   rather than the only thing it can do.
   The room is furnished the way a creator studio is: a dev desk with a glowing
   rig, a media corner with the TV and the arcade cabinet, a wall of trophies
   and posters, a monstera in the corner, and ShyBot wandering the floor.
   Every prop answers [E] and lands in the desktop OS, a case study or a
   dialogue box. Nothing here touches TOOLS/ — the workbench is only ever
   reached by walking to the monitor and booting the OS.
   --------------------------------------------------------------------------- */

// One wall is a window onto the street at night: type "2". The south wall has
// a doorway where the penthouse opens onto the block: type "3" is a tower
// facade, so the street is bounded by buildings instead of an invisible edge.
const MAP = [
  "1111122111111111",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1111000011111111",
  "3000000000000003",
  "3000000000000003",
  "3000000000000003",
  // The street's far side opens onto the expressway: two cells of doorway in
  // the tower wall, which is the road out of the room and into the generated
  // city. Everything past this line is `city.js` collision, not a wall.
  "1111100000111111",
];

// Small, blocky, hand-placed: the wall and floor dressing the room was missing.
// They are billboards like the rest, so a shelf is a few rectangles standing on
// the floor rather than a box the raycaster cannot draw.
const ART = {
  shelf: `kkkkkkkk
kwwlwwlw k
kkkkkkkk
kwlwwlww k
kkkkkkkk
kwlwwlwk k
kkkkkkkk`.replaceAll(" ", "k"),
  poster: `oooooooo
okkkkkko
okwyywko
okyyyyko
okwyywko
okkkkkko
oooooooo`,
  plant: `..nn..
.nnnn.
.nnnn.
nnnnnn.
..dd..
..dd..`,
  chair: `..ll..
.llll.
.llll.
ll..ll
ll..ll`,
  cases: `bbbbbb
bkbkbk
bbbbbb
bkbkbk
bbbbbb
dddddd`,
  coupe: `..kkkk..
.kwyywk.
kwwwwwwk
kooooook
kkkkkkkk
.k.kk.k.`,
  lamp: `.k.
.k.
.k.
.k.
kkk
.y.
.y.
.y.`,
  sign: `oooooooo
okwwwwko
okwkkwko
okwwwwko
oooooooo`,
  ramp: `....oo....
...oooo...
..oooooo..
.oooooooo.
oooooooooo
kkkkkkkkkk`,
  kiosk: `oooooooo
oYYYYYYo
oYkkkkYo
oYkwwkYo
oYkkkkYo
oYYYYYYo
oooooooo`,

};

// How long a prop's prompt survives the step that walked past it, in ms.
const PROMPT_HOLD = 2500;

const PROPS = [
  { id: "monitor", x: 7.5, y: 1.7, label: "BOOT SHYCODELIX OS", action: "boot", art: icons.monitor },
  { id: "tower", x: 5.4, y: 1.7, label: "INSPECT THE RIG", action: "specs", art: icons.tower },
  { id: "deck", x: 9.2, y: 2.1, label: "THE STREAM DECK", art: icons.cal, speaker: "DECK.SYS", lines: [
    "Twelve buttons. Nine are scenes. Three are 'oops'.",
    "Scene four is labelled BRB but plays the ending. Nobody has noticed in two years.",
  ] },
  { id: "mic", x: 6.4, y: 2.1, label: "TOGGLE LIVE STREAM SCENE", action: "stream", art: icons.wave },
  { id: "mug", x: 9.6, y: 1.9, label: "PONDER THE MUG", art: skull, speaker: "xx_skull_mug_xx", lines: [
    "Forty-one polygons, and one of them is the handle.",
    "I have held every stream you ever clipped. Nobody clipped me.",
    "You keep filling me with coffee I cannot drink.",
    "Ponder somewhere else. I was mid-thought.",
  ] },
  { id: "keyboard", x: 8.4, y: 2.0, label: "THE KEYBOARD", art: icons.sheet, speaker: "KEYBOARD.SYS", lines: [
    "The load-bearing prop. Every argument this site makes walks across me.",
    "W, A, S, D. You knew that already. I am proud of you anyway.",
  ] },
  { id: "tv", x: 2.0, y: 6.4, label: "TUNE SKULLMUG_TV.EXE", action: "memes", art: icons.play },
  { id: "arcade", x: 3.4, y: 6.6, label: "BOOT WANGAN.EXE", action: "wangan", art: icons.wave },
  { id: "arena", x: 1.3, y: 5.9, label: "BOOT AVANTE_ARENA.EXE", action: "arena", art: icons.star },
  { id: "clash", x: 6.2, y: 6.3, label: "BOOT LANE_CLASH.EXE", action: "clash", art: icons.block },
  { id: "coupe", x: 8.4, y: 9.3, label: "ENTER THE COUPE", action: "vehicle", art: ART.coupe },
  { id: "lamp", x: 2.6, y: 9.6, label: "THE STREET LAMP", art: ART.lamp, speaker: "LAMP_07", lines: [
    "I am on a timer. The timer is a lie; I am on whenever someone walks under me.",
    "Forty years of sodium, then someone swapped me for LED and called it progress.",
  ] },
  { id: "sign", x: 12.0, y: 8.8, label: "BOOT WANGAN.EXE", action: "wangan", art: ART.sign },
  { id: "ramp", x: 6.5, y: 9.5, label: "STUNT RAMP · HIT IT AT SPEED", action: "ramp", art: ART.ramp },
  { id: "kiosk", x: 10.4, y: 8.4, label: "STREET KIOSK · BOOT AVANTE_ARENA", action: "arena", art: ART.kiosk },
  // The street the district was missing: places to spend, tune, bank and start
  // a contract, plus the furniture that makes walking somewhere feel like a street.
  { id: "modbay", x: 2.2, y: 10.9, label: "RIDEOUT MOD BAY · RESPRAY & CLEAR HEAT", action: "modbay", art: icons.gear },
  { id: "atm", x: 12.8, y: 10.4, label: "CREATOR PAYOUT ATM · [E] CASH OUT", action: "atm", art: icons.cal },
  { id: "vending", x: 10.1, y: 10.9, label: "ESPRESSO BAR · +8 HYPE", action: "vending", art: icons.wave },
  { id: "payphone", x: 4.4, y: 10.6, label: "BURNER PHONE · READ THE CONTRACT", action: "payphone", art: icons.doc },
  { id: "palm", x: 1.2, y: 8.1, label: "PROMENADE PALM", action: "talk", art: ART.plant, speaker: "THE PALM", lines: [
    "Planted the year the pier reopened. Nobody remembers which year that was.",
    "The wind is doing all the work. I am doing the standing.",
  ] },
  { id: "bench", x: 13.6, y: 8.2, label: "THE BENCH", action: "talk", art: ART.chair, speaker: "THE BENCH", lines: [
    "Somebody carved a name into me in 2011. It is still the best thing about me.",
    "Sitting is free. Staying is free. Leaving is the hard part.",
  ] },
  { id: "hydrant", x: 7.2, y: 10.2, label: "FIRE HYDRANT", action: "hydrant", art: icons.danger },
  { id: "container", x: 14.7, y: 10.9, label: "SHIPPING CONTAINER", action: "talk", art: ART.cases, speaker: "THE CONTAINER", lines: [
    "Manila to Mandaue, then someone drove me here and forgot.",
    "I have been to eleven countries. I remember none of them.",
  ] },
  { id: "chair", x: 4.8, y: 5.0, label: "THE BEANBAG", art: ART.chair, speaker: "THE BEANBAG", lines: [
    "Occupied for eleven hours a day. The other five it is rehearsing.",
    "The beanbag takes the weight of a person who is not sitting in it. It is very good at that.",
  ] },
  { id: "cases", x: 1.3, y: 1.8, label: "THE JEWEL CASES", art: ART.cases, speaker: "THE JEWEL CASES", lines: [
    "A stack of PS1 games, alphabetised by vibes.",
    "Nine jewel cases. Three have discs. Two of those discs are the same disc.",
  ] },
  { id: "shelf", x: 12.4, y: 1.6, label: "THE TROPHY SHELF", art: ART.shelf, speaker: "THE SHELF", lines: [
    "TI11 sits next to a campus qualifier. The shelf does not rank them; I do.",
    "Trophies, a pickleball paddle, and one cup that is not a trophy. The shelf is a shelf.",
  ] },
  { id: "poster", x: 13.6, y: 1.6, label: "READ THE AVANTE STORY", action: "avante", art: ART.poster },
  { id: "plant", x: 14.0, y: 2.4, label: "THE MONSTERA", art: ART.plant, speaker: "THE MONSTERA", lines: [
    "The only thing in this room that photosynthesises instead of streams.",
    "The monstera is fourteen polygons and thriving. It has never needed water.",
  ] },
  { id: "bot", x: 11.8, y: 5.6, label: "TALK TO SHYBOT", art: bot, speaker: "ShyBot.exe", lines: [
    "Welcome to the room. The desk is where the work lives; the arcade is where it pretends not to.",
    "Everything here runs in your browser. Nothing you do is uploaded anywhere.",
    "I do not appear in TOOLS/. That is the whole reason the folder is trustworthy.",
    "The mug will pretend not to enjoy the attention. Enjoy the attention.",
  ] },
  { id: "door", x: 14.3, y: 3.5, label: "EXIT DOOR", action: "locked", art: icons.danger, speaker: "THE DOOR", lines: [
    "LOCKED — TOUCH GRASS DLC NOT INSTALLED.",
    "The purchase screen closed in 2003. Try the grass window on the desktop.",
  ] },
];

// Found once, not once per step: the coupe is the only prop the frame loop
// moves, and `find` over twenty entries twenty times a second is a tax.
const CAR_PROP = PROPS.find((prop) => prop.id === "coupe");
const RAMP_PROP = PROPS.find((prop) => prop.id === "ramp");

const W = 320;
const H = 200;

// Three stations, three tempos: the step and blip pitch follow whichever one is
// on, so the radio is the room's sound and not a label.
const STATIONS = [
  { name: "NIGHT SHIFT", step: 105 },
  { name: "BAYSHORE DRIVE", step: 84 },
  { name: "PENTHOUSE LOUNGE", step: 132 },
];

// Blip colours on the radar, keyed to what a visitor would walk to.
// The room is sixteen metres wide and the coupe's top gear is 83 m/s. This is
// the coupe's size on this floor: it keeps the engine's real gearing and torque
// while the street stays a room.
const CAR_SCALE = 0.085;

const CAMERAS = ["CHASE", "HOOD", "BUMPER"];

const BLIPS = {
  monitor: "#7cf0c0",
  arcade: "#38e1ff",
  arena: "#ff7a1a",
  clash: "#c48bff",
  coupe: "#ffd76a",
  mug: "#ff4d6d",
  door: "#8b93a7",
  ramp: "#ffb347",
  kiosk: "#39d353",
  // The stations and furniture the living street added.
  modbay: "#ff7a1a",
  atm: "#7cf0c0",
  vending: "#ffb347",
  payphone: "#38e1ff",
  hydrant: "#ff4d6d",
  container: "#c8d2e0",
  palm: "#2f7a3f",
  bench: "#8b93a7",
};

// The two protagonists. Same street, different framing: the lead is the quiet
// one with the lower camera, the crew unit is taller, faster, green and louder.
const PERSONAS = [
  { id: "shy", name: "SHY", role: "lead", accent: "#ffd76a", speed: 2.1, eye: 0 },
  { id: "crew", name: "CREW · SHYBOT", role: "companion", accent: "#39d353", speed: 2.45, eye: 5 },
];

// The quick-action wheel: five things a visitor reaches for with one thumb.
const TOOLS = [
  { id: "phone", label: "PHONE", hint: "call the crew" },
  { id: "camera", label: "CAMERA", hint: "photo mode" },
  { id: "boost", label: "DRIFT BOOST", hint: "hype the street" },
  { id: "horn", label: "HORN", hint: "beep the block" },
  { id: "radio", label: "RADIO", hint: "next station" },
];

// Four skies and four floors, because the district is on a clock and the light
// is the cheapest way to make one street feel like four places. `modern` uses
// these directly; `psx` quantises the same palette in `draw`.
const LIGHT = {
  DAWN: { sky: ["#12233d", "#4a5a7a", "#c9a27a"], floor: ["#26313f", "#161d27", "#0a0d12"], neon: "rgba(255,180,120,0.12)", haze: 0.26 },
  DAY: { sky: ["#1b3f6b", "#5f8fbf", "#cfe4f2"], floor: ["#3a4653", "#232c36", "#11161c"], neon: "rgba(255,255,255,0.05)", haze: 0.18 },
  DUSK: { sky: ["#2a1730", "#8a3f52", "#ff9a5a"], floor: ["#3a2430", "#1d1622", "#0b0810"], neon: "rgba(255,122,26,0.2)", haze: 0.3 },
  NIGHT: { sky: ["#05070f", "#0a1020", "#16233d"], floor: ["#1a2333", "#101722", "#070a10"], neon: "rgba(56,225,255,0.14)", haze: 0.32 },
};

const INSIDE = { sky: ["#080b14", "#131024", "#241a2e"], floor: ["#2a1f1a", "#1b1618", "#0d0c12"] };

const tone = (hex, shade) => {
  const at = (i) => Math.round(Number.parseInt(hex.slice(i, i + 2), 16) * shade);
  return `rgb(${at(1)},${at(3)},${at(5)})`;
};

const solid = (x, y) => {
  const row = MAP[Math.floor(y)];
  return !row || row[Math.floor(x)] !== "0";
};

/* The room is one block; the district is the rest of the city. Inside the floor
   plan the hand-drawn walls have the last word, and past them the road is the
   generated city: a building footprint stops a wheel exactly where the renderer
   drew a building, so driving out of town is a drive and not a slide through a
   tower. Walking keeps to the same rule, because a car left on a street with a
   driver who cannot step out of it is a trap. */
const insideMap = (x, y) => {
  const row = MAP[Math.floor(y)];
  return Boolean(row) && Math.floor(x) >= 0 && Math.floor(x) < row.length;
};
const wall = (seed, x, y) => (insideMap(x, y) ? solid(x, y) : blockedAt(seed, x, y));

/* `embedded` and `onExit` are the desk's two hooks. Embedded, the world sits in
   a desktop window instead of owning the viewport: it keeps its own id off the
   document (the desk already has `#content`) and every "leave" closes the
   window instead of navigating to the world route, which no longer exists. */
export default function RoomWalk({ embedded = false, onExit = null }) {

  // Leaving the room is leaving the scene: the district holds a WebGL context,
  // a simulation loop and an audio graph, and a client-side transition started
  // from inside that loop can fetch its payload and then never commit, leaving
  // the visitor in a room that will not open. The address is changed outright,
  // which also tears the scene down instead of keeping it running behind the
  // desk.
  const go = useCallback((href) => {
    window.location.assign(new URL(href, window.location.origin).href);
  }, []);
  const canvas = useRef(null);
  const canvas3d = useRef(null);
  const renderer3d = useRef(null);
  const map = useRef(null);
  const audio = useRef(null);
  const noteTimer = useRef(null);
  const backRef = useRef(null);
  // `?facing=street` starts the camera looking out of the doorway instead of at
  // the desk. A review flag, not a feature: capturing the crowd used to need a
  // hand on the pointer lock first, which a screenshot cannot do.
  // The spawn faces the open room and the skyline. It used to face the desk, which
  // put a wall (and, while the kit desk was mounted, a desk back) across the whole
  // frame: a spawn view is a view of the world, not of the nearest surface.
  // `?facing=desk` keeps the old orientation for a desk screenshot.
  // The spawn faces the open room and the skyline. Turning it away from the east
  // wall (x 14.19–16, which the probe measured as the centre of the frame at
  // 6–7 m) put the street in view, and a software-rendered 2880x1800 frame of
  // the street did not encode inside the 300 s shutter: capture run 9 timed out.
  // So the default stays as it was until the wall is dealt with in geometry.
  const startDir = (() => {
    if (typeof window === "undefined") return 0;
    return new URLSearchParams(window.location.search).get("facing") === "desk" ? -Math.PI / 2 : 0;
  })();
  const world = useRef({
    // The walk starts four metres back from where it used to. The probe put the
    // room's east wall (x 14.19–16) in the centre of the spawn frame at 6–7 m, so
    // the first view was one lit surface. From x 4 the same wall is 10–12 m out
    // and the room is in front of it.
    x: 4, y: 4.4, dir: startDir, keys: {}, bob: 0, walk: 0, nextStep: 0.65, time: 0,
    touch: null, move: { x: 0, y: 0 }, look: { x: 0, y: 0, lastX: null }, sticks: { move: null, look: null },
    reduce: false, sound: false, psx: false, bobOn: true,
    up: 0, crouch: false, botT: 0, stream: false,
    // The district layer: a quality tier, a hype meter, a station, and a car
    // that the engine owns the gearbox of.
    quality: "high", hype: 14, seen: {}, radio: 0,
    car: { active: false, x: 8.4, y: 9.3, dir: -Math.PI / 2, camera: 0 },
    // The open-world layer: a pause that stops the sim, a photo frame that
    // stops it without hiding the HUD, two protagonists, five tools, and the
    // numbers the pause menu reads back.
    paused: false, photo: false, persona: 0, tool: 0, wheel: false, footCam: 0,
    lights: true, tone: 0, drift: 0, driftBest: 0, topSpeed: 0, rampProp: RAMP_PROP,
    reflections: true, fog: true, bloom: true, rain: false, frameCap: 20,
    // The camera's field of view and the hour's look are settings, so the
    // render loop reads them off this ref rather than closing over React state.
    fov: 74, timeOfDay: "auto",
    sensitivity: 1, lookGain: 1, volume: 0.6, phase: "NIGHT", refresh: 60, deviceTier: "high",
    personaAt: [{ x: 8, y: 4.4, dir: startDir }, null],
    // Side activities, and the numbers they read.
    lastDrift: 0, airCount: 0, mission: createMissions(),
    // The living city: heat, the active contract, the garage, the frames taken
    // and the seed the district was generated from.
    heat: 0, heatStars: 0, calm: 0, frames: 0, vehicle: "coupe", mods: { ...DEFAULT_MODS },
    contract: { index: 0, progress: 0, done: [] }, seed: "bayshore",
    // The time trial: the hoops this run has cleared, its stopwatch, and the
    // best time this seed has seen. The save holds one run per seed, so a
    // reload mid-trial comes back to the same hoops and the same clock.
    trial: createTrial("bayshore"), trialSeconds: 0, trialTickAt: 0, trialWrittenAt: 0,
    // The spring arm: where the chase camera currently is, not where the car is.
    cam: { x: 8, y: 6.5, dir: startDir },
  });
  const engineRef = useRef(null);
  // The car's own solver state, rebuilt when the garage car or its tune changes.
  const driveRef = useRef(null);
  const vehicleRef = useRef(null);
  const [prompt, setPrompt] = useState(null);
  const [note, setNote] = useState("");
  // One tip at a time, placed inside the safe area. The rect is the button the
  // pointer or focus is on; the size is measured once the tip has a box.
  const [tip, setTip] = useState(null);
  const [tipSize, setTipSize] = useState({ width: 200, height: 30 });
  const tipRef = useRef(null);
  const safeRef = useRef(null);
  const [dialogue, setDialogue] = useState(null);
  const [sound, setSound] = useState(false);
  const [touchUi, setTouchUi] = useState(false);
  // The two switches the era had no name for yet: the texture wobble and the
  // step bounce. Both are on by default because they are the point, and both
  // are remembered, because a visitor who turned the wobble off meant it.
  const [psx, setPsx] = useState(false);
  const [bobOn, setBobOn] = useState(true);
  const [quality, setQuality] = useState("high");
  const [hype, setHype] = useState(14);
  const [radio, setRadio] = useState(0);
  const [clock, setClock] = useState("--:--:--");
  const [driving, setDriving] = useState(false);
  const [vitals, setVitals] = useState({ speed: 0, gear: 1, rpm: 0 });
  const [stream, setStream] = useState(false);
  const [crouch, setCrouch] = useState(false);
  const [fps, setFps] = useState(20);
  // One stats object for the life of the room: the 4 Hz fold reads it and never
  // keeps it, so a fresh literal per tick was four allocations a second for
  // numbers that are already on the state object.
  const tickStats = useRef({ drift: 0, speed: 0, air: 0 });
  // What this device turned out to be. The profile is a starting point, not a
  // verdict: the governor moves the render scale underneath it.
  const [device, setDevice] = useState(PROFILES.high);
  const [refresh, setRefresh] = useState(60);
  const [scale, setScale] = useState(1);
  const [frameMs, setFrameMs] = useState(0);
  // The save is the world's memory: cash, rep, heat, seed, garage, contracts.
  const [save, setSave] = useState(DEFAULT_SAVE);
  const [heat, setHeat] = useState(0);
  const [contract, setContract] = useState(DEFAULT_SAVE.contracts);
  const [trialSeconds, setTrialSeconds] = useState(0);
  // What a screen reader hears when a hoop turns or a run finishes. The note is
  // visual; this is the same news, once, in its own polite region.
  const [trialAnnounce, setTrialAnnounce] = useState("");
  const governor = useRef(null);
  // Pause, settings, the wheel, the two protagonists and the photo frame.
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [paused, setPaused] = useState(false);
  // /os?panel=licences and the pause menu's Licences row are the same place, so
  // a link can be shared and it lands on the sheet, not on the menu.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (new URLSearchParams(window.location.search).get("panel") === "licences") setPaused(true);
  }, []);
  const [persona, setPersona] = useState(0);
  const [mission, setMission] = useState(() => createMissions());
  const [reel, setReel] = useState(false);
  const [tool, setTool] = useState(0);
  const [wheel, setWheel] = useState(false);
  const [phone, setPhone] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [lights, setLights] = useState(true);
  const [drift, setDrift] = useState({ live: 0, best: 0 });
  const [place, setPlace] = useState("PENTHOUSE STUDIO");
  // The district's name, on a plate, when you arrive: it fades on its own, so a
  // visitor is told where they are without a card that stays there. The plate is
  // decorative (aria-hidden) and the district card keeps the readable copy, so
  // a screen reader is told once, by the card, and a contrast sweep measures
  // text rather than a canvas it cannot read.
  const [banner, setBanner] = useState(null);
  useEffect(() => {
    if (!place) return undefined;
    setBanner(place);
    const timer = setTimeout(() => setBanner(null), 2400);
    return () => clearTimeout(timer);
  }, [place]);
  const [backend, setBackend] = useState("js");
  // Which renderer is actually drawing: "webgl" (three) or null (the 2D canvas,
  // also the low-poly path). It is not optimistic: null until a context exists.
  const [renderBackend, setRenderBackend] = useState(null);
  // The one thing the HUD reports that the room does not need React for.
  const frames = useRef({ count: 0, since: 0 });

  const leave = useCallback(() => {
    if (onExit) return onExit();
    return go("/os/desktop/");
  }, [go, onExit]);

  backRef.current = leave;

  const primeSound = useCallback(() => {
    if (!world.current.sound) return;
    if (!audio.current) audio.current = createEngine(0.2);
    audio.current?.resume();
  }, []);

  const play = useCallback((kind) => {
    if (!world.current.sound) return;
    if (!audio.current) audio.current = createEngine(0.2);
    if (!audio.current) return;
    // Volume is a multiplier on each voice rather than a master gain node, so
    // one slider moves everything without re-creating the engine.
    const level = 0.35 + (world.current.volume ?? 0.6);
    if (kind === "step") {
      audio.current.tone({ freq: 105, to: 62, type: "triangle", dur: 0.075, gain: 0.12 * level });
    } else if (kind === "blip") {
      audio.current.tone({ freq: 620, to: 700, type: "square", dur: 0.03, gain: 0.03 * level });
    } else {
      audio.current.sfx(kind === "coin" ? "coin" : "click");
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse), (max-width: 64rem)");
    // The setting can force the sticks on a desktop; it can never take them
    // away from a touch device.
    const sync = () => setTouchUi(query.matches || Boolean(settings.touch));
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [settings.touch]);

  useEffect(() => {
    const sync = () => {
      let enabled = false;
      try { enabled = localStorage.getItem("shycodelix.sound") === "on"; } catch {}
      world.current.sound = enabled;
      setSound(enabled);
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // The settings are the source of truth for look, tier, sound, radio, motion
  // and the frame cap. They load once, then a sync effect pushes them into the
  // world ref the low-level loops read, so no setting needs the hot path to
  // re-render.
  useEffect(() => {
    const stored = readSettings();
    settingsRef.current = stored;
    setSettings(stored);
    world.current.quality = stored.quality;
    setQuality(stored.quality);
    world.current.psx = stored.look === "psx";
    world.current.bobOn = stored.motion;
    world.current.sound = stored.sound;
    world.current.radio = stored.station;
    world.current.frameCap = stored.frameCap;
    world.current.sensitivity = stored.sensitivity;
    world.current.lookGain = lookGainFor(stored);
    world.current.volume = stored.volume;
    world.current.reflections = stored.reflections;
    world.current.fog = stored.fog;
    world.current.bloom = stored.bloom;
    world.current.rain = stored.rain;
    world.current.car.camera = stored.camera;
    world.current.fov = stored.fov;
    world.current.timeOfDay = stored.timeOfDay;
    setPsx(world.current.psx);
    setBobOn(stored.motion);
    setSound(stored.sound);
    setRadio(stored.station);
    try {
      const savedHype = Number(localStorage.getItem("shycodelix.room.hype"));
      if (Number.isFinite(savedHype) && savedHype > 0) {
        world.current.hype = Math.min(100, Math.max(12, savedHype));
        setHype(Math.round(world.current.hype));
      }
      const savedSeen = localStorage.getItem("shycodelix.room.seen");
      if (savedSeen) {
        const parsed = JSON.parse(savedSeen);
        if (parsed && typeof parsed === "object") world.current.seen = parsed;
      }
      const savedMission = localStorage.getItem("shycodelix.openworld.missions.v1");
      if (savedMission) {
        const folded = sanitizeMissions(JSON.parse(savedMission));
        world.current.mission = folded;
        setMission(folded);
      }
    } catch {}
    // The open-world save: cash, rep, heat, seed, garage and contracts.
    const savedWorld = readWorldSave();
    // Review links: `?seed=neon&heat=4&contract=drift` puts any state on screen
    // without playing to it. It changes this session only — nothing is written
    // back, so a shared link cannot rewrite a visitor's save.
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const seedParam = params?.get("seed");
    if (seedParam) savedWorld.seed = seedParam;
    const heatParam = Number(params?.get("heat"));
    if (params?.get("heat") !== null && Number.isFinite(heatParam)) {
      savedWorld.heat = Math.min(5, Math.max(0, heatParam));
    }
    const contractParam = params?.get("contract");
    if (contractParam) {
      const index = contractsFor(worldSeed(savedWorld.seed)).findIndex((entry) => entry.id === contractParam);
      if (index >= 0) savedWorld.contracts = { ...savedWorld.contracts, index, progress: 0 };
    }
    setSave(savedWorld);
    setHeat(Math.round(savedWorld.heat));
    setContract(savedWorld.contracts);
    world.current.heat = savedWorld.heat;
    world.current.heatStars = Math.round(savedWorld.heat);
    world.current.vehicle = savedWorld.vehicle;
    world.current.mods = { paint: savedWorld.paint, underglow: savedWorld.underglow, tune: savedWorld.tune };
    world.current.contract = savedWorld.contracts;
    world.current.seed = savedWorld.seed;
    // The time trial survives the reload: only the trial contract owns the
    // hoops, so another contract starts on a clean boulevard.
    const trialActive = activeContract(savedWorld.contracts).id === "trial";
    const storedTrial = trialActive ? trialFor(savedWorld.trials, savedWorld.seed) : createTrial(savedWorld.seed);
    world.current.trial = storedTrial;
    world.current.trialSeconds = storedTrial.elapsed;
    world.current.gates = [...storedTrial.gates];
    world.current.gateCount = storedTrial.gates.length;
    setTrialSeconds(storedTrial.elapsed);
    if (trialActive && savedWorld.contracts.progress < storedTrial.gates.length) {
      const resumed = { ...savedWorld.contracts, progress: storedTrial.gates.length };
      world.current.contract = resumed;
      setContract(resumed);
    }
  }, []);

  // A read-only window for automated review: `?debug=1` exposes numbers the
  // world already keeps, so a script can drive the coupe without guessing. It
  // never writes, and it is not there unless the URL asks for it.
  // The pose hook is the same read-only window's other half: a reviewer asks for
  // one of the four named spots, so two builds can be compared from the same
  // place instead of from wherever a timed walk happened to stop. The ref is
  // filled next to `travel` itself, because that callback is defined far below
  // this effect and reading it here would be a temporal dead zone crash.
  const travelRef = useRef(null);

  useEffect(() => {
    const params = typeof window === "undefined" ? null : new URLSearchParams(window.location.search);
    if (params?.get("debug") !== "1") return undefined;
    window.__avantePose = (id) => {
      travelRef.current?.(id);
      return true;
    };
    // A review hook, like __avantePose: turn the walk camera without a pointer
    // lock, so a spawn direction can be measured from every angle before one is
    // chosen. Debug only, and it ships nowhere.
    window.__avanteLook = (dir) => {
      world.current.dir = Number(dir) || 0;
      return world.current.dir;
    };
    window.__avante = () => {
      const state = world.current;
      return {
        player: { x: state.x, z: state.y, dir: state.dir },
        car: {
          active: state.car.active,
          x: state.car.x,
          z: state.car.y,
          dir: state.car.dir,
          speed: driveRef.current?.car.speed || 0,
        },
        gates: [...(state.gates || [])],
        trial: { seed: state.trial?.seed || "", seconds: state.trialSeconds || 0 },
        contract: {
          index: state.contract?.index || 0,
          progress: state.contract?.progress || 0,
          done: [...(state.contract?.done || [])],
        },
        paused: Boolean(state.paused),
        // The world's own answer, as a boolean. The rail's `aria-pressed` is an
        // attribute, so reading it back gave the string "true" — true-looking
        // and useless to a check that wants to know whether the phone is open.
        phone: Boolean(phone),
        // The ring cache's counters: a review of the streamed district can see
        // whether the LRU is doing its job instead of guessing.
        stream: ringStats(),
        // The validated asset manifest, and what the atmosphere settled on: a
        // review can check that the world is drawn from the manifest it says it
        // is drawn from, at the wetness the hour actually produced.
        manifest: manifestStats(),
        atmosphere: renderer3d.current?.stats?.() || null,
        // Scene-space raycast from the live camera: what the spawn frame actually
        // hits, and how close.
        probe: (options) => renderer3d.current?.probe?.(options) || [],
      };
    };
    return () => {
      delete window.__avante;
      delete window.__avantePose;
      delete window.__avanteLook;
    };
  }, []);

  // A run that is still open when the page goes away keeps its clock: the last
  // act of the page is to write the stopwatch it was holding.
  useEffect(() => {
    const flush = () => {
      const state = world.current;
      if (!state.trial || (state.gates.length === 0 && !state.trialSeconds)) return;
      state.trial = { ...state.trial, elapsed: state.trialSeconds };
      patchSaveRef.current({ trials: withTrial(saveRef.current.trials, state.trial) });
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);

  // One place that turns settings into sim state. Called on load and on every
  // change, so a control in the pause menu is never cosmetic.
  const pushSettings = useCallback((next) => {
    const state = world.current;
    state.quality = next.quality;
    state.psx = next.look === "psx";
    state.bobOn = next.motion;
    if (!next.motion) state.bob = 0;
    state.sound = next.sound;
    state.radio = next.station;
    state.frameCap = next.frameCap;
    state.sensitivity = next.sensitivity;
    state.lookGain = lookGainFor(next);
    // The sim never steps faster than 60 Hz — the picture does. A requested
    // 144/240 therefore changes the render budget, not the simulation clock.
    state.frameCap = next.targetFps === "auto" || next.targetFps === "uncapped"
      ? next.frameCap
      : Math.min(60, Number(next.targetFps) || next.frameCap);
    if (!governor.current) {
      governor.current = createAdaptiveGovernor({ targetFps: targetFpsFor(next.targetFps, world.current.refresh || 60) });
    } else {
      governor.current.setTarget(targetFpsFor(next.targetFps, world.current.refresh || 60));
    }
    state.volume = next.volume;
    state.reflections = next.reflections;
    state.fog = next.fog;
    state.bloom = next.bloom;
    state.rain = next.rain;
    state.car.camera = next.camera;
    state.fov = next.fov;
    state.timeOfDay = next.timeOfDay;
    engineRef.current?.setTier(next.quality);
    setQuality(next.quality);
    setPsx(state.psx);
    setBobOn(next.motion);
    setSound(next.sound);
    setRadio(next.station);
    if (next.sound) primeSound();
  }, [primeSound]);

  // The current settings live in a ref as well as in state: the write, the
  // world sync and the render all have to agree, and a React state updater is
  // not the place for a `localStorage` write or a tier change.
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const patchSettings = useCallback((patch) => {
    const next = writeSettings({ ...settingsRef.current, ...patch });
    settingsRef.current = next;
    setSettings(next);
    pushSettings(next);
  }, [pushSettings]);
  settingsRef.current = settings;

  const saveRef = useRef(save);
  saveRef.current = save;
  const patchSave = useCallback((patch) => {
    const previous = saveRef.current;
    const next = writeWorldSave({ ...previous, ...patch });
    saveRef.current = next;
    setSave(next);
    // A new seed is a new district, so the boulevard starts clean there: the
    // hoops, the clock and the best time all belong to the seed they were run on.
    if (Object.hasOwn(patch, "seed") && next.seed !== previous.seed) {
      const fresh = createTrial(next.seed);
      world.current.trial = fresh;
      world.current.trialSeconds = 0;
      world.current.gates = [];
      world.current.gateCount = 0;
      setTrialSeconds(0);
      renderer3d.current?.setGates([]);
    }
    if (Object.hasOwn(patch, "heat")) setHeat(Math.round(next.heat));
    if (Object.hasOwn(patch, "contracts")) {
      setContract(next.contracts);
      world.current.contract = next.contracts;
    }
    return next;
  }, []);
  const patchSaveRef = useRef(patchSave);
  patchSaveRef.current = patchSave;

  // Pause → World & Contracts: a clean lane for the next attempt, keeping the
  // seed's best and its history. The contract's progress comes back to zero
  // too, so the HUD never claims gates the lane no longer has.
  const restartTrial = useCallback(() => {
    const state = world.current;
    const seed = state.trial?.seed || saveRef.current.seed;
    const run = { ...(state.trial || createTrial(seed)), seed, gates: [], elapsed: 0 };
    state.trial = run;
    state.trialSeconds = 0;
    state.trialTickAt = 0;
    state.gates = [];
    state.gateCount = 0;
    setTrialSeconds(0);
    setTrialAnnounce("Time trial restarted. The lane is clean and the clock is at zero.");
    renderer3d.current?.setGates([]);
    const patch = { trials: withTrial(saveRef.current.trials, run) };
    if (activeContract(state.contract).id === "trial" && state.contract.progress !== 0) {
      state.contract = { ...state.contract, progress: 0 };
      setContract(state.contract);
      patch.contracts = { ...state.contract };
    }
    patchSaveRef.current(patch);
    // `say` is declared further down the component, and a dependency array is
    // evaluated during render: depending on it here put the whole room in a
    // temporal dead zone at boot. The note below is the same message without
    // the ordering hazard.
    setNote("Time trial restarted: the lane is clean and the clock is at zero.");
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3600);
  }, []);

  const resetAll = useCallback(() => {
    const cleared = resetWorldSave();
    saveRef.current = cleared;
    setSave(cleared);
    setHeat(0);
    setContract(cleared.contracts);
    world.current.heat = 0;
    world.current.heatStars = 0;
    world.current.contract = cleared.contracts;
    world.current.seed = cleared.seed;
    world.current.vehicle = cleared.vehicle;
    world.current.mods = { ...DEFAULT_MODS };
    setNote("Save reset: cash, rep, heat, garage and contracts are back to the start.");
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3600);
  }, []);

  const resetSettings = useCallback(() => {
    const next = writeSettings(clearSettings());
    pushSettings(next);
    setSettings(next);
    setNote("Settings reset. The district is back to how it ships.");
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3400);
  }, [pushSettings]);

  useEffect(() => () => {
    clearTimeout(noteTimer.current);
    audio.current?.close();
    audio.current = null;
  }, []);

  // Profile the device once, after mount: 26 animation frames of measurement
  // must not delay the first paint of the world. Every signal is optional and a
  // browser that answers none is treated as a 60 Hz desktop.
  useEffect(() => {
    let alive = true;
    const nav = typeof navigator === "undefined" ? null : navigator;
    const cores = Number(nav?.hardwareConcurrency) || 4;
    const memory = Number(nav?.deviceMemory) || 4;
    const reduced = typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
    const mobile = /Mobi|Android|iPhone|iPad/i.test(nav?.userAgent || "");
    const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
    measureRefresh().then((hz) => {
      if (!alive) return;
      const profile = profileFor({ cores, memory, refresh: hz, dpr, reduced, mobile, gpuTier: cores >= 8 ? 2 : 1 });
      world.current.refresh = hz;
      world.current.deviceTier = profile.id;
      setRefresh(hz);
      setDevice(profile);
      governor.current?.setTarget(targetFpsFor(settingsRef.current.targetFps, hz));
    });
    return () => { alive = false; };
  }, []);

  // Lives above the effects that take it as a dependency: a `const` read from a
  // dependency array is evaluated during render, so declaring it further down
  // the component put the whole room in a temporal dead zone at boot.
  const say = useCallback((message) => {
    setNote(message);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3400);
  }, []);

  // TOOLS/SENS_CONVERTER.EXE writes the same settings blob and announces it, so
  // a conversion applied in the workbench reaches a world that is already open.
  useEffect(() => {
    const onSens = (event) => {
      const detail = event?.detail;
      if (!detail || typeof detail.sens !== "number" || !Number.isFinite(detail.sens)) return;
      patchSettings({ dpi: detail.dpi, sensGame: detail.game, sensValue: detail.sens });
      say(`Mouse profile applied: ${detail.game} ${detail.sens} at ${detail.dpi} DPI.`);
    };
    window.addEventListener("avante:sens", onSens);
    return () => window.removeEventListener("avante:sens", onSens);
  }, [patchSettings, say]);

  // The engine behind the district. It owns the coupe's gearbox and returns a
  // speed the room integrates into floor space; if the module cannot load, the
  // JS mirror answers the same calls and the car still drives.
  useEffect(() => {
    let alive = true;
    void createAvante({ tier: world.current.quality, seed: 0x30ab1e }).then((engine) => {
      if (!alive) {
        engine.dispose();
        return;
      }
      engineRef.current = engine;
      setBackend(engine.backend || "js");
      // A floor collider, so the engine's body has something to stand on.
      engine.spawnBox({ x: -40, y: 0, z: -40 }, { x: 40, y: 0.12, z: 40 });
    });
    return () => {
      alive = false;
      // The world goes with the room: the facade drops the backend reference,
      // so a visitor who walks in and out ten times does not keep ten scenes.
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // The modern picture: WebGL through three. The simulation is untouched — the
  // renderer reads the same state the raycaster does — and if the module, the
  // GPU or WebGL2 is missing, `createRenderer` resolves to null and the 2D
  // canvas keeps drawing exactly as it did before.
  useEffect(() => {
    if (settings.look !== "modern") return undefined;
    let alive = true;
    const element = canvas3d.current;
    if (!element) return undefined;
    void createRenderer(element, { props: PROPS, map: MAP, seed: saveRef.current.seed }).then((created) => {
      if (!alive) {
        created?.dispose();
        return;
      }
      if (!created) {
        setRenderBackend("canvas");
        return;
      }
      renderer3d.current = created;
      created.setGates(world.current.gates || []);
      setRenderBackend("webgl");
    });
    return () => {
      alive = false;
      renderer3d.current?.dispose();
      renderer3d.current = null;
      setRenderBackend((current) => (current === "webgl" ? null : current));
    };
  }, [settings.look]);

  // A new seed or a new paint reaches the renderer without remounting it.
  useEffect(() => {
    renderer3d.current?.setWorld(save.seed);
  }, [save.seed, renderBackend]);

  useEffect(() => {
    const spec = garageById(save.vehicle) || GARAGE[0];
    const tuned = applyMods(spec, { paint: save.paint, underglow: save.underglow, tune: save.tune });
    renderer3d.current?.setVehicle({
      color: tuned.color,
      underglow: tuned.underglow,
      scale: spec.body === "van" ? 1.18 : spec.body === "boat" ? 1.12 : 1,
    });
  }, [save.vehicle, save.paint, save.underglow, save.tune, renderBackend]);

  // GMT+8, because the district is in Mandaue and the clock should not lie
  // about that. It ticks once a second; a second is all a clock needs.
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const district = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
      const pad = (value) => String(value).padStart(2, "0");
      setClock(`${pad(district.getHours())}:${pad(district.getMinutes())}:${pad(district.getSeconds())}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Hype and the vitals are read four times a second from the sim, not per
  // frame: a HUD that re-renders at 60 is a HUD that costs more than the room.
  useEffect(() => {
    const id = setInterval(() => {
      const state = world.current;
      const driveState = driveRef.current?.car;
      const speed = driveState?.speed || 0;
      // The meter ticks four times a second, so its timestep is a quarter of a
      // second — the heat model needs one and the interval has no clock.
      const dt = 0.25;
      // Reading a prop pauses the meter: attention is not exploration, and a
      // visitor should never be punished for stopping to listen to the mug.
      if (!dialogueRef.current) state.hype = Math.max(12, state.hype - 1.1);
      // Past the room's walls the district is the answer: the HUD names the
      // zone the car is standing in, which is the same `zoneAt` the streamer
      // and the generator use.
      const offMap = !insideMap(state.x, state.y);
      const zone = offMap ? districtAt(saveRef.current.seed, state.x, state.y).zone : null;
      const where = offMap
        ? (ZONE_LABELS[zone] || "THE CITY").toUpperCase()
        : state.y > 7
          ? state.x < 6 ? "NEON STRIP" : state.x > 11 ? "TOWER CROSSING" : "BAYSHORE DRIVE"
          : "PENTHOUSE STUDIO";
      setPlace((current) => (current === where ? current : where));      setDrift((current) => {
        const live = Math.round(state.drift);
        const best = Math.round(state.driftBest);
        return current.live === live && current.best === best ? current : { live, best };
      });
      // The side activity folds in here, at 4 Hz: it reads the same stats the
      // HUD does, and it only re-renders when something actually moved.
      const stats = tickStats.current;
      stats.drift = state.lastDrift || 0;
      stats.speed = state.topSpeed || 0;
      stats.air = state.airCount || 0;
      const folded = advanceMissions(state.mission, stats);
      if (folded !== state.mission) {
        const finished = (folded.done?.length || 0) > (state.mission.done?.length || 0);
        state.mission = folded;
        setMission(folded);
        try { localStorage.setItem("shycodelix.openworld.missions.v1", JSON.stringify(folded)); } catch {}
        if (finished) {
          state.hype = Math.min(100, state.hype + 12);
          const cleared = MISSIONS.find((entry) => entry.id === folded.done[folded.done.length - 1]);
          setNote(`${cleared?.short || "Activity"} cleared. +12 hype · next: ${missionAt(folded).label}.`);
          clearTimeout(noteTimer.current);
          noteTimer.current = setTimeout(() => setNote(""), 4200);
          play("coin");
        }
      }
      setHype(Math.round(state.hype));

      // Heat rises from speed, drift and air, and cools when you behave. Only a
      // whole star re-renders or writes, so a chase does not hammer the store.
      const speedKmh = Math.round(Math.abs(speed) * 3.6);
      const gain = heatForEvent({ speed: speedKmh, drift: state.lastDrift || 0, handbrake: Boolean(state.keys[" "]) });
      state.calm = gain > 0 ? 0 : (state.calm || 0) + dt;
      state.heat = Math.min(5, coolHeat(state.heat + (gain > 0 ? dt * 0.6 * gain : 0), dt, state.calm));
      const stars = Math.round(state.heat);
      if (stars !== state.heatStars) {
        state.heatStars = stars;
        setHeat(stars);
        patchSaveRef.current({ heat: state.heat });
        if (stars >= 1) say(`Heat ${heatLabel(state.heat)}. ${stars >= 3 ? "Interceptors are looking for you — a mod bay clears it." : "Keep it tidy."}`);
      }

      // The time trial's clock. It runs while the visitor is in the coupe and
      // the run is still open — a stopwatch for driving, not for the menu — and
      // it is written back with the save every few seconds so a reload resumes
      // the same clock instead of starting a new run.
      if (activeContract(state.contract).id === "trial") {
        const nowMs = performance.now();
        const since = state.trialTickAt || nowMs;
        state.trialTickAt = nowMs;
        if (state.car.active && !state.paused && !state.photo && state.gates.length < GATES.length) {
          state.trialSeconds = Math.round((state.trialSeconds + Math.min(1, (nowMs - since) / 1000)) * 100) / 100;
          setTrialSeconds(state.trialSeconds);
        }
        // Only a running clock is worth a write: coasting in the menu must not
        // keep allocating a save object every five seconds.
        if (state.car.active && !state.paused && state.trialSeconds !== state.trial.elapsed && nowMs - (state.trialWrittenAt || 0) >= 5000) {
          state.trialWrittenAt = nowMs;
          state.trial = { ...state.trial, elapsed: state.trialSeconds };
          patchSaveRef.current({ trials: withTrial(saveRef.current.trials, state.trial) });
        }
      }

      // Contracts: the same numbers the HUD already reads, folded once per step.
      const foldedContract = advanceContract(state.contract, {
        gates: state.gateCount || 0,
        drift: Math.max(state.lastDrift || 0, Math.round(state.drift)),
        frames: state.frames || 0,
        stars,
      });
      if (foldedContract !== state.contract) {
        state.contract = foldedContract;
        if (foldedContract.completed) {
          const paid = contractsFor(worldSeed(saveRef.current.seed)).find((entry) => entry.id === foldedContract.completed);
          // A finished time trial banks its clock and clears the lane, in the
          // same write as the payout, so a reload never sees a paid trial with
          // its hoops still lit.
          // The finishing clock, read before `finishTrial` clears it: the
          // announcement is about this run, not the seed's fastest ever.
          const runClock = state.trialSeconds;
          const finished = foldedContract.completed === "trial"
            ? finishTrial({ ...state.trial, gates: state.gates, elapsed: runClock })
            : null;
          const next = patchSaveRef.current({
            cash: saveRef.current.cash + (paid?.reward || 0),
            rep: saveRef.current.rep + (paid?.rep || 0),
            contracts: { index: foldedContract.index, progress: foldedContract.progress, done: foldedContract.done },
            ...(finished ? { trials: withTrial(saveRef.current.trials, finished) } : {}),
          });
          setContract(next.contracts);
          if (finished) {
            state.trial = finished;
            state.trialSeconds = 0;
            setTrialSeconds(0);
            state.gates = [];
            state.gateCount = 0;
            renderer3d.current?.setGates([]);
          }
          state.hype = Math.min(100, state.hype + 6);
          const best = finished?.best ? ` Best ${trialClock(finished.best)}.` : "";
          say(`${paid?.label || "Contract"} complete: +$${paid?.reward || 0} · +${paid?.rep || 0} rep.${best} Next: ${activeContract(foldedContract).label}.`);
          if (finished) setTrialAnnounce(`Time trial complete in ${trialClock(runClock)}. Best on this seed ${trialClock(finished.best ?? runClock)}.`);
          play("coin");
        } else {
          setContract(foldedContract);
        }
      }
      const gear = driveState?.gear || 1;
      const rpm = driveState?.rpm || 0;
      setVitals((current) => {
        const kmh = Math.round(speed * 3.6);
        return current.speed === kmh && current.gear === gear && Math.abs(current.rpm - rpm) < 40
          ? current
          : { speed: kmh, gear, rpm };
      });
    }, 250);
    return () => clearInterval(id);
  }, []);

  // Movement and looking never re-render: the loop reads them from the ref.
  useEffect(() => {
    const element = canvas.current;
    if (!element) return undefined;
    const state = world.current;
    state.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onKey = (down) => (event) => {
      const key = event.key.toLowerCase();
      if (!down) {
        state.keys[key] = false;
        return;
      }
      if (key === "escape") {
        event.preventDefault();
        // Escape is a ladder: dialogue, then the photo frame, then the pause
        // menu. Leaving the district is a button in that menu, not a key a
        // visitor can hit by accident while backing out of something else.
        if (dialogueRef.current) { advanceRef.current?.(); return; }
        if (state.photo) { controlRef.current?.photo(false); return; }
        controlRef.current?.pause(true);
        return;
      }
      if (state.paused) return;
      // A HUD control keeps its own keys: typing in the quality select or
      // tabbing through the action row must not open the tool wheel or pause
      // the world. The wheel itself is the one exception, so Escape and its
      // digits still work while it is up.
      const target = event.target instanceof HTMLElement ? event.target : null;
      const onControl = target?.closest("button, a, input, textarea, select, [contenteditable='true']");
      if (onControl && key !== "e" && !state.wheel) return;
      if (key === "p") { event.preventDefault(); controlRef.current?.pause(true); return; }
      if (key === "g") { event.preventDefault(); controlRef.current?.photo(!state.photo); return; }
      if (key === "m") { event.preventDefault(); controlRef.current?.phone(); return; }
      if (key === "f") { event.preventDefault(); controlRef.current?.swap(); return; }
      if (key === "h") { event.preventDefault(); controlRef.current?.horn(); return; }
      if (key === "l") { event.preventDefault(); controlRef.current?.lights(); return; }
      if (key === "r") { event.preventDefault(); controlRef.current?.radio(); return; }
      if (key === "q" || key === "tab") {
        event.preventDefault();
        controlRef.current?.wheel();
        return;
      }
      if (/^[1-5]$/.test(key) && state.wheel) {
        event.preventDefault();
        controlRef.current?.tool(Number(key) - 1);
        return;
      }
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        state.keys[key] = true;
        primeSound();
      }
      if (key === " " || key === "spacebar") {
        event.preventDefault();
        // On foot a space is a jump; in the car it is the handbrake, which is a
        // slide rather than a hop.
        if (!state.car.active) state.up = 1;
        else state.keys[" "] = true;
        primeSound();
        return;
      }
      if (key === "v") {
        // Camera cycle. In the car it is the three framings the cabinet offers;
        // on foot it is first person, a shoulder camera and a wide one — which
        // is also the switch that shows the body instead of clipping through it.
        if (world.current.car.active) {
          const next = ((state.car.camera || 0) + 1) % 3;
          state.car.camera = next;
        } else {
          state.footCam = ((state.footCam || 0) + 1) % 3;
        }
        play("click");
        return;
      }
      if (key === "c" || key === "control") {
        event.preventDefault();
        state.crouch = !state.crouch;
        setCrouch(state.crouch);
        return;
      }
      if (key === "e" || key === "x" || key === "enter") {
        if (key === "enter" && onControl) return;
        event.preventDefault();
        // In the car, E is the door: there is nothing in front of you to use.
        if (state.car.active) {
          vehicleRef.current?.();
          return;
        }
        if (dialogueRef.current) advanceRef.current?.();
        else if (promptRef.current) actRef.current?.(promptRef.current);
      }
    };
    const down = onKey(true);
    const up = onKey(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    // Pointer lock on desktop (movementX drives the look); a held drag looks
    // on a phone.
    const moved = (event) => {
      const gain = state.lookGain || state.sensitivity || 1;
      if (document.pointerLockElement === element) state.dir += event.movementX * 0.0026 * gain;
      else if (state.touch !== null) state.dir += (event.clientX - state.touch) * 0.004 * gain;
    };
    const pressed = (event) => {
      if (event.pointerType !== "mouse") state.touch = event.clientX;
    };
    const released = () => { state.touch = null; };
    const click = () => element.requestPointerLock?.().catch?.(() => {});
    element.addEventListener("pointerdown", pressed);
    element.addEventListener("pointermove", moved);
    window.addEventListener("pointerup", released);
    element.addEventListener("click", click);

    let last = performance.now();
    let raf = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      // The frame rate is measured, not asserted: the badge shows what the
      // browser actually delivered, which is the only honest number.
      const watch = frames.current;
      watch.count += 1;
      if (!watch.since) watch.since = now;
      if (now - watch.since >= 1000) {
        setFps(Math.round((watch.count * 1000) / (now - watch.since)));
        watch.count = 0;
        watch.since = now;
      }
      // The simulation steps at 20 Hz (12 under reduced motion). The PSX view
      // only redraws on a step, because its frame is the step; WebGL keeps
      // rendering between steps so the camera stays smooth and the world still
      // reads as 20 Hz — which is the district's own clock, not the display's.
      const step = state.reduce ? 84 : Math.round(1000 / Math.max(12, state.frameCap || 20));
      if (now - last < step) {
        if (renderer3d.current) renderer3d.current.render(state, Math.min((now - last) / 1000, 0.05));
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.2);
      last = now;
      // Paused and photo mode stop the sim, not the picture: the last frame
      // keeps being drawn under the menu, which is what makes a pause feel like
      // a pause rather than a black screen.
      const frozen = state.paused || state.photo;
      if (!frozen) state.time += dt;

      // A jump is a short arc that always lands, and a crouch is a lower eye
      // and a shorter stride — the two things a Doom-era room let you do with
      // the thumb that is not steering.
      state.up = Math.max(0, state.up - dt * 3.2);
      let forward = (state.keys.w || state.keys.arrowup ? 1 : 0) - (state.keys.s || state.keys.arrowdown ? 1 : 0) - state.move.y;
      let side = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0) + state.move.x;
      if (frozen) { forward = 0; side = 0; }
      const magnitude = Math.hypot(forward, side);
      if (magnitude > 1) { forward /= magnitude; side /= magnitude; }
      let moving;
      let dirX;
      let dirY;

      if (state.car.active) {
        // Driving: the engine integrates the vehicle (gear, boost, drift) and
        // hands back a speed; the room turns that speed into floor metres. The
        // car keeps its own heading so the camera follows the wheels.
        const handbrake = Boolean(state.keys[" "]) || Boolean(state.keys.spacebar);
        // The car is the engine's vehicle solver — the same one WANGAN.EXE
        // steps — so a tune felt on the boulevard is the tune on the bayshore.
        // The room still owns the heading and turns speed into floor metres.
        const garage = applyMods(garageById(state.vehicle) || GARAGE[0], state.mods);
        const key = `${garage.id}|${garage.tune}`;
        if (!driveRef.current || driveRef.current.key !== key) {
          driveRef.current = {
            key,
            car: createVehicle({ top: garage.top, accel: garage.accel, grip: garage.grip, spool: garage.spool }),
          };
        }
        const vehicle = driveRef.current.car;
        stepVehicle(vehicle, {
          throttle: Math.max(0, forward),
          brake: Math.max(0, -forward),
          steer: side,
          handbrake,
          draft: 0,
        }, vehicle.spec, dt);
        const rawSpeed = vehicle.speed;
        const speed = rawSpeed * CAR_SCALE;
        // Drift is a held handbrake with speed under it. It scores while it
        // lasts and pays out when the car straightens, so the meter is the
        // reward for the slide and not for pressing the key.
        const sliding = handbrake && Math.abs(rawSpeed) > 3 && Math.abs(forward) > 0.15;
        if (sliding) state.drift += Math.abs(rawSpeed) * dt * 5;
        else if (state.drift > 0) {
          const scored = Math.round(state.drift);
          state.drift = 0;
          if (scored > 30) {
            state.driftBest = Math.max(state.driftBest, scored);
            state.lastDrift = scored;
            state.hype = Math.min(100, state.hype + Math.min(12, scored / 16));
            bump("drift");
            say(`Drift +${scored}. The block is watching.`);
          }
        }
        if (Math.abs(rawSpeed) * 3.6 > state.topSpeed) state.topSpeed = Math.round(Math.abs(rawSpeed) * 3.6);
        // The stunt ramp: hit it with speed under you and the camera leaves the
        // floor for a moment. One payout per pass, not one per frame.
        const ramp = state.rampProp;
        if (ramp && now - (state.car.airAt || 0) > 1500 && Math.abs(rawSpeed) > 2.2
          && Math.hypot(state.car.x - ramp.x, state.car.y - ramp.y) < 0.85) {
          state.car.airAt = now;
          state.up = 1;
          state.hype = Math.min(100, state.hype + 8);
          state.airCount = (state.airCount || 0) + 1;
          bump("ramp");
          say("AIR. Two seconds of the block looking up at you.");
        }
        // The boulevard hoops. A hoop is passed, not used: no prompt, no key,
        // just the ring lighting up and the contract moving.
        // The hoops belong to the trial contract. Another contract does not own
        // them, and a finished run must not re-light a hoop the car happens to
        // still be parked inside when the reset happens.
        const gate = activeContract(state.contract).id === "trial"
          ? gateAt(state.car.x, state.car.y, state.gates || [])
          : null;
        if (gate) {
          state.gates = [...(state.gates || []), gate.id];
          state.gateCount = state.gates.length;
          // A cleared hoop is saved with its clock, per seed, the moment it is
          // cleared: reloading mid-trial comes back to this exact run.
          state.trial = { ...clearTrialGate(state.trial, gate.id), elapsed: state.trialSeconds || 0 };
          patchSaveRef.current({ trials: withTrial(saveRef.current.trials, state.trial) });
          renderer3d.current?.setGates(state.gates);
          play("coin");
          say(`${gate.label} cleared · ${gatesCleared(state.gates)}/${GATES.length} boulevard gates · ${trialClock(state.trialSeconds || 0)}.`);
          setTrialAnnounce(`${gate.label} cleared. ${gatesCleared(state.gates)} of ${GATES.length} gates, ${trialClock(state.trialSeconds || 0)}.`);
        }
        // Steering authority grows with speed, exactly like a real rack: at a
        // standstill the wheel does nothing.
        state.car.dir += side * dt * (0.7 + Math.min(2.1, Math.abs(speed) * 2.4));
        const nx = state.car.x + Math.cos(state.car.dir) * speed * dt;
        const ny = state.car.y + Math.sin(state.car.dir) * speed * dt;
        const blocked = wall(saveRef.current.seed, nx, state.car.y) || wall(saveRef.current.seed, state.car.x, ny);
        if (!blocked) {
          state.car.x = nx;
          state.car.y = ny;
        } else if (now - (state.car.bumpAt || 0) > 420) {
          state.car.bumpAt = now;
          play("step");
        }
        state.x = state.car.x;
        state.y = state.car.y;
        state.dir = state.car.dir;
        moving = Math.abs(speed) > 0.05;
        state.bob = 0;
        dirX = Math.cos(state.dir);
        dirY = Math.sin(state.dir);
      } else {
        // Sprint is the stick at its rim, or the run button latched on. Both
        // feed one flag, so the phone and the keyboard cannot disagree.
        const sprinting = Boolean(state.sprint || state.runLock) && !state.crouch && moving;
        const speed = (state.crouch ? 1.25 : sprinting ? 3.5 : 2.1) * dt;
        const turn = (state.keys.arrowright ? 1 : 0) - (state.keys.arrowleft ? 1 : 0);
        state.dir += turn * 2.2 * dt;
        dirX = Math.cos(state.dir);
        dirY = Math.sin(state.dir);
        moving = !frozen && Math.abs(forward) + Math.abs(side) > 0.02;
        if (moving) {
          const nx = state.x + (dirX * forward - dirY * side * 0.7) * speed;
          const ny = state.y + (dirY * forward + dirX * side * 0.7) * speed;
          // Slide along the wall rather than stop dead at it.
          if (!wall(saveRef.current.seed, nx, state.y)) state.x = nx;
          if (!wall(saveRef.current.seed, state.x, ny)) state.y = ny;
          state.walk += speed;
          if (state.walk >= state.nextStep) {
            state.nextStep = state.walk + 0.82;
            play("step");
          }
        }
        state.bob = moving && !state.reduce ? Math.sin(state.walk * 6) * 2 : 0;
      }

      // Spring arm: the chase camera trails the car instead of being welded to
      // it, which is what makes a turn read as weight. Reduced motion gets the
      // rigid camera, because lag is the effect and the effect is decoration.
      if (state.car.active && !state.reduce) {
        const k = Math.min(1, dt * 7);
        state.cam.x += (state.x - state.cam.x) * k;
        state.cam.y += (state.y - state.cam.y) * k;
        const delta = Math.atan2(Math.sin(state.dir - state.cam.dir), Math.cos(state.dir - state.cam.dir));
        state.cam.dir += delta * k;
      } else {
        state.cam.x = state.x;
        state.cam.y = state.y;
        state.cam.dir = state.dir;
      }

      // The coupe is a prop when you are on foot and the camera when you are
      // not, so its billboard follows the car wherever it is parked or driven.
      CAR_PROP.x = state.car.x;
      CAR_PROP.y = state.car.y;

      // ShyBot patrols the room's south side on two slow clocks — a closed
      // loop in open floor, so it never walks through a wall.
      state.botT += state.reduce ? 0 : dt;
      const botProp = PROPS.find((prop) => prop.id === "bot");
      botProp.x = 11.8 + Math.sin(state.botT * 0.42) * 1.4;
      botProp.y = 5.6 + Math.cos(state.botT * 0.31) * 1.0;

      // The room draws at 20 Hz on purpose, so the governor watches what a draw
      // costs, not how far apart draws are — otherwise every step would look
      // like a missed budget and the tier would slide to potato in a second.
      const drawStart = performance.now();
      if (renderer3d.current) renderer3d.current.render(state, dt);
      else draw();
      drawMap(state);
      // Adaptive detail: P95 over two-second windows, one rung at a time. The
      // rung sheds effects, never pixels — shadow resolution, then post effects,
      // then draw distance — so the picture stays at the display's own
      // resolution and the scale above is always 1. Only WebGL has effects to
      // shed; the raycaster is already 320 pixels wide.
      if (renderer3d.current && settingsRef.current.autoScale) {
        const decision = governor.current?.push(performance.now() - drawStart);
        if (decision) {
          setFrameMs(Math.round(decision.p95 * 10) / 10);
          if (decision.direction !== "hold") {
            renderer3d.current.setDetail(decision.detail);
            setScale(renderer3d.current.stats?.().scale ?? 1);
          }
        }
      }
      const demoted = engineRef.current?.pace(performance.now() - drawStart);
      if (demoted) {
        setQuality(demoted.tier);
        state.quality = demoted.tier;
        say(`Frame budget missed: dropped to ${demoted.label}.`);
      }
      // The nearest prop that is roughly where the visitor is looking. In the
      // car there is nothing to use, so the scanner stays quiet.
      let best = null;
      let bestScore = 0.72;
      for (const prop of state.car.active ? [] : PROPS) {
        const dx = prop.x - state.x;
        const dy = prop.y - state.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1.6) continue;
        // Standing on a prop is not standing behind it: at a hair's distance the
        // direction to it is noise, so a visitor who walks right up keeps the
        // prompt instead of losing it at the moment they arrive.
        const facing = dist < 0.35 ? 1 : (dx * dirX + dy * dirY) / dist;
        if (facing > bestScore) { bestScore = facing; best = prop; }
      }
      // The prompt holds for a moment after its prop leaves the cone or the
      // range. Walking up to a desk and stopping is not a reason to lose the
      // thing you walked to on the last centimetre of travel — and the key that
      // uses it is pressed after the walking has stopped.
      if (best) {
        lastPrompt.current = best;
        promptAt.current = performance.now();
      } else if (lastPrompt.current) {
        const held = lastPrompt.current;
        const away = Math.hypot(held.x - state.x, held.y - state.y);
        if (away <= 2.4 && performance.now() - promptAt.current < PROMPT_HOLD) best = held;
        else lastPrompt.current = null;
      }
      if ((best?.id || null) !== (promptRef.current?.id || null)) {
        promptRef.current = best || null;
        setPrompt(best || null);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      element.removeEventListener("pointerdown", pressed);
      element.removeEventListener("pointermove", moved);
      window.removeEventListener("pointerup", released);
      element.removeEventListener("click", click);
      if (document.pointerLockElement === element) document.exitPointerLock?.();
    };
  }, [play, primeSound]);

  const act = (prop) => {
    if (!prop) return;
    play("use");
    // The desk is booted from the room, and the desk remembers the room it came
    // from: `?from=room` is the door back, so walking in is not a one-way trip.
    if (prop.action === "vehicle") {
      toggleVehicle();
      return;
    }
    bump(prop.id);
    if (prop.action === "boot") go("/os/desktop/?from=room");
    else if (prop.action === "specs") go("/os/desktop/?win=specs");
    else if (prop.action === "memes") go("/os/desktop/?win=skullmug");
    else if (prop.action === "games") go("/os/desktop/?win=nightrun");
    else if (prop.action === "wangan") go("/os/desktop/?win=wangan");
    else if (prop.action === "arena") go("/os/desktop/?win=arena");
    else if (prop.action === "clash") go("/os/desktop/?win=clash");
    else if (prop.action === "avante") go("/work/avante/");
    else if (prop.action === "stream") {
      const next = !world.current.stream;
      world.current.stream = next;
      setStream(next);
      say(next
        ? "Scene switched. The mic is live, the light is red, and ShyBot sits up."
        : "Scene off air. The room is a room again.");
    } else if (prop.action === "atm") {
      const next = patchSaveRef.current({ cash: saveRef.current.cash + 120, rep: saveRef.current.rep + 1 });
      say(`Payout cleared: +$120 · rep ${next.rep}. The meter runs on attention.`);
    } else if (prop.action === "vending") {
      world.current.hype = Math.min(100, world.current.hype + 8);
      setHype(Math.round(world.current.hype));
      say("Espresso bar: +8 hype. It takes vibes, not cash.");
    } else if (prop.action === "modbay") {
      const spec = garageById(saveRef.current.vehicle) || GARAGE[0];
      const paint = nextPaint(saveRef.current.paint || spec.color);
      const next = patchSaveRef.current({ paint, heat: 0 });
      world.current.heat = 0;
      world.current.heatStars = 0;
      setHeat(0);
      renderer3d.current?.setVehicle({ color: paint, underglow: next.underglow || spec.underglow });
      say(`Resprayed ${paint}. Heat cleared, repaint dry by the time you reach the boulevard.`);
      play("coin");
    } else if (prop.action === "payphone") {
      const current = activeContract(world.current.contract);
      say(`${current.label}: ${current.blurb} (${Math.round(world.current.contract.progress || 0)}/${current.target} ${current.unit}).`);
    } else if (prop.action === "charging") {
      world.current.hype = Math.min(100, world.current.hype + 4);
      setHype(Math.round(world.current.hype));
      say("Charge post: boost topped up, hype +4.");
    } else if (prop.action === "hydrant") {
      world.current.hype = Math.min(100, world.current.hype + 1);
      say("The hydrant is bolted to the city. It has opinions about that.");
    } else if (prop.lines) {
      if (prop.id === "bot") unlock("bot");
      setDialogue({ prop, at: 0, chars: 0 });
    }
  };

  // A prop's typewriter: E completes the line, then moves on, then lets go.
  const advance = () => {
    if (!dialogueRef.current) return;
    play("use");
    setDialogue((current) => {
      if (!current) return null;
      const line = current.prop.lines[current.at];
      if (line.length > current.chars) return { ...current, chars: line.length };
      if (current.at + 1 < current.prop.lines.length) return { ...current, at: current.at + 1, chars: 0 };
      if (current.prop.id === "mug") say("The mug approves of the pondering. It says nothing else.");
      if (current.prop.id === "bot") say("ShyBot returns to its patrol.");
      if (current.prop.id === "door") say("The door does not move. It has said everything it has to say.");
      return null;
    });
  };

  // Refs so the key handler sees the prompt and dialogue without re-binding.
  const promptRef = useRef(null);
  // When the prop in front was last in front, so the prompt can outlive the
  // step that walked past it.
  const promptAt = useRef(0);
  // The prop that was last in front. `promptRef` is overwritten by the render
  // below, so the hold needs its own memory of what was there.
  const lastPrompt = useRef(null);
  const dialogueRef = useRef(null);
  const actRef = useRef(null);
  const advanceRef = useRef(null);
  const wasTalking = useRef(false);
  promptRef.current = prompt;
  dialogueRef.current = dialogue;
  actRef.current = act;
  advanceRef.current = advance;

  useEffect(() => {
    if (dialogue && !wasTalking.current) {
      requestAnimationFrame(() => document.querySelector(".rw-dialog button")?.focus({ preventScroll: true }));
    } else if (!dialogue && wasTalking.current) {
      requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
    }
    wasTalking.current = Boolean(dialogue);
  }, [dialogue]);

  // The typewriter ticks on its own clock and reads the dialogue through the
  // ref, so the interval is set once and never re-bound per glyph. Each glyph
  // is a low-bit voice blip, which is the whole point of one.
  useEffect(() => {
    const id = setInterval(() => {
      const current = dialogueRef.current;
      if (!current) return;
      const line = current.prop.lines[current.at];
      if (line.length > current.chars) {
        setDialogue({ ...current, chars: current.chars + 1 });
        play("blip");
      }
    }, 34);
    return () => clearInterval(id);
  }, [play]);

  const updateStick = (kind, event) => {
    const state = world.current;
    const element = event.currentTarget;
    const rect = element.getBoundingClientRect();
    const radius = Math.max(1, Math.min(rect.width, rect.height) * 0.34);
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > radius) { dx *= radius / length; dy *= radius / length; }
    const stick = state[kind];
    if (kind === "move") {
      // A small dead zone, so a resting thumb never walks the room.
      const nx = dx / radius;
      const ny = dy / radius;
      const dead = Math.hypot(nx, ny) < 0.16 ? 0 : 1;
      stick.x = nx * dead;
      stick.y = ny * dead;
    } else {
      if (stick.lastX !== null) state.dir += (event.clientX - stick.lastX) * 0.008;
      stick.x = dx / radius;
      stick.y = dy / radius;
      stick.lastX = event.clientX;
    }
    element.style.setProperty("--stick-x", `${dx}px`);
    element.style.setProperty("--stick-y", `${dy}px`);
  };

  const stickDown = (kind, event) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    world.current.sticks[kind] = event.pointerId;
    if (kind === "look") world.current.look.lastX = null;
    primeSound();
    updateStick(kind, event);
  };

  const stickMove = (kind, event) => {
    if (world.current.sticks[kind] !== event.pointerId) return;
    updateStick(kind, event);
  };

  const stickUp = (kind, event) => {
    const state = world.current;
    if (state.sticks[kind] !== event.pointerId) return;
    state.sticks[kind] = null;
    state[kind] = kind === "move" ? { x: 0, y: 0 } : { x: 0, y: 0, lastX: null };
    event.currentTarget.style.setProperty("--stick-x", "0px");
    event.currentTarget.style.setProperty("--stick-y", "0px");
  };

  const useInFront = () => {
    if (dialogueRef.current) advanceRef.current?.();
    else if (promptRef.current) actRef.current?.(promptRef.current);
  };

  const toggleCrouch = () => {
    world.current.crouch = !world.current.crouch;
    setCrouch(world.current.crouch);
  };

  const jump = () => {
    world.current.up = 1;
    primeSound();
  };

  // The three switches that used to be bare `localStorage` flags are now
  // settings, so the pause menu and this HUD row cannot disagree about them.
  const togglePsx = () => {
    patchSettings({ look: world.current.psx ? "modern" : "psx" });
    play("click");
  };

  const toggleBob = () => {
    patchSettings({ motion: !world.current.bobOn });
    play("click");
  };

  const toggleSound = () => {
    patchSettings({ sound: !world.current.sound });
  };

  function draw() {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const state = world.current;
    // The chase camera is the spring arm's position, everything else reads the
    // car's. Same renderer, one lerped vector, and a turn that has weight.
    const view = state.car.active && !state.reduce ? state.cam : state;
    const dirX = Math.cos(view.dir);
    const dirY = Math.sin(view.dir);
    // The camera plane is the field of view: the room grew up on 0.75, which is
    // 73.7°, and the pause menu's 55–105° slider moves it. Everything that
    // projects — walls, props, billboards — rides on this one number.
    const plane = Math.tan((Math.min(105, Math.max(55, state.fov || 74)) * Math.PI) / 360);
    const planeX = -dirY * plane;
    const planeY = dirX * plane;
    // The eye drops into the car: three texels, but it is what makes the room
    // read as a street from a driver's seat instead of a person's height.
    // Three framings, the same three a cabinet offers: chase, hood, bumper.
    const camera = state.car.camera || 0;
    // The crew unit is taller than the lead, and its camera says so.
    const eye = PERSONAS[state.persona]?.eye || 0;
    const eyeHeight = state.car.active ? [10, 16, 22][camera] : (state.eyeHeight ? 14 : eye);
    const horizon = Math.floor(H / 2 + (state.bobOn ? state.bob : 0) - state.up * 7 + eyeHeight);
    const tier = TIERS[state.quality] || TIERS.high;

    // The room is lit now: a cool ceiling wash, a warm bounce off the floor,
    // and the window's dusk bleeding in from the west wall. Two gradients do
    // more for the picture than another thousand polygons would.
    // Two rooms' worth of light: the penthouse is warm and close, the block is
    // cold and wet. The threshold is the doorway, and crossing it changes the
    // wash, which is the cheapest way to sell an indoor-to-outdoor move.
    const outside = state.y > 7;
    const light = LIGHT[state.phase] || LIGHT.NIGHT;
    const sky = outside ? light.sky : INSIDE.sky;
    const ground = outside ? light.floor : INSIDE.floor;
    const ceiling = context.createLinearGradient(0, 0, 0, horizon || 1);
    ceiling.addColorStop(0, sky[0]);
    ceiling.addColorStop(0.68, sky[1]);
    ceiling.addColorStop(1, sky[2]);
    context.fillStyle = ceiling;
    context.fillRect(0, 0, W, horizon);
    const floor = context.createLinearGradient(0, horizon, 0, H);
    floor.addColorStop(0, ground[0]);
    floor.addColorStop(0.55, ground[1]);
    floor.addColorStop(1, ground[2]);
    context.fillStyle = floor;
    context.fillRect(0, horizon, W, H - horizon);
    // The sun (or, at night, the moon behind the haze) sits off the vanishing
    // point, so the street has a direction the eye can read.
    if (outside && state.phase !== "NIGHT") {
      const sunX = W * 0.5 + Math.cos(state.dir * 0.35) * W * 0.22;
      const sun = context.createRadialGradient(sunX, horizon - 8, 1, sunX, horizon - 8, 34);
      sun.addColorStop(0, "rgba(255,240,210,0.5)");
      sun.addColorStop(1, "rgba(255,240,210,0)");
      context.fillStyle = sun;
      context.fillRect(sunX - 40, horizon - 48, 80, 80);
    }
    // Rain: one darkening wash and sixty streaks, seeded so a paused frame is
    // still a frame of the same weather rather than a new random squall.
    if (outside && state.rain) {
      context.fillStyle = "rgba(18, 28, 48, 0.2)";
      context.fillRect(0, 0, W, H);
      context.strokeStyle = "rgba(186, 214, 255, 0.3)";
      context.lineWidth = 1;
      context.beginPath();
      const sway = Math.floor(state.time * 420);
      for (let drop = 0; drop < 60; drop += 1) {
        const x = (drop * 53 + sway) % W;
        const y = (drop * 97 + sway * 2) % H;
        context.moveTo(x, y);
        context.lineTo(x - 1, y + 6);
      }
      context.stroke();
    }
    // Wet asphalt picks up the neon: one reflection band down the street, and
    // the whole reason the reflection is a setting rather than decoration is
    // that it is the most expensive gradient in the frame.
    if (outside && state.reflections) {
      const wet = context.createLinearGradient(0, horizon, 0, H);
      wet.addColorStop(0, light.neon);
      wet.addColorStop(0.35, "rgba(56,225,255,0.05)");
      wet.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = wet;
      context.fillRect(0, horizon, W, H - horizon);
    }

    // Walls, one column at a time; a lit window is a band of night on the wall.
    for (let col = 0; col < W; col += 1) {
      const cameraX = (col / W) * 2 - 1;
      const rayX = dirX + planeX * cameraX;
      const rayY = dirY + planeY * cameraX;
      let mapX = Math.floor(view.x);
      let mapY = Math.floor(view.y);
      const deltaX = Math.abs(1 / (rayX || 1e-9));
      const deltaY = Math.abs(1 / (rayY || 1e-9));
      const stepX = rayX < 0 ? -1 : 1;
      const stepY = rayY < 0 ? -1 : 1;
      let sideX = (rayX < 0 ? view.x - mapX : mapX + 1 - view.x) * deltaX;
      let sideY = (rayY < 0 ? view.y - mapY : mapY + 1 - view.y) * deltaY;
      let side = 0;
      let type = "1";
      for (let hit = 0; hit < 64; hit += 1) {
        if (sideX < sideY) { sideX += deltaX; mapX += stepX; side = 0; }
        else { sideY += deltaY; mapY += stepY; side = 1; }
        const row = MAP[mapY];
        if (!row) { type = "1"; break; }
        const cell = row[mapX];
        if (cell && cell !== "0") { type = cell; break; }
      }
      const perp = Math.max(0.08, side === 0 ? sideX - deltaX : sideY - deltaY);
      // PS1 walls are two vertices and an integer, so a wall's top and bottom
      // land on even rows instead of drifting smoothly: that step is the
      // silhouette everyone remembers.
      let lineH = Math.floor(H / perp);
      let top = horizon - Math.floor(lineH / 2);
      if (state.psx) {
        lineH = Math.max(2, Math.round(lineH / 2) * 2);
        top = Math.round(top / 2) * 2;
      }
      const dither = state.psx ? (col % 2) * 0.09 : 0;
      // Distance falloff is the atmosphere: near surfaces catch the key light,
      // far ones sink into the district's haze. `potato` drops the haze and
      // keeps the falloff, because the falloff is the part that reads as depth.
      const haze = state.fog && tier.fog ? Math.min(light.haze + 0.1, perp / 18) : 0;
      const near = Math.min(1, 2.4 / Math.max(0.6, perp));
      const shade = Math.max(0.3, Math.min(1, (1.02 - perp / 11) * (0.86 + near * 0.22)) - haze) + (side ? -0.07 : 0) + dither;

      if (type === "2") {
        // The window: night, a skyline band, apartment lights, a neon
        // billboard and blocky cars.
        let wallX = side === 0 ? view.y + perp * rayY : view.x + perp * rayX;
        wallX -= Math.floor(wallX);
        context.fillStyle = tone("#101a30", shade);
        context.fillRect(col, top, 1, lineH);
        context.fillStyle = tone("#1c2c4c", shade);
        context.fillRect(col, top + Math.floor(lineH * 0.35), 1, Math.floor(lineH * 0.3));
        context.fillStyle = tone(Math.floor(state.time * 0.5) % 2 ? "#ff4a00" : "#12a37f", shade);
        context.fillRect(col, top + Math.floor(lineH * 0.3), 1, Math.max(1, Math.floor(lineH * 0.02)));
        const lit = (Math.floor(wallX * 24) * 7 + Math.floor(state.time * 2)) % 6 === 0;
        if (lit) {
          context.fillStyle = tone("#ffd76a", shade);
          context.fillRect(col, top + Math.floor(lineH * 0.42), 1, Math.max(1, Math.floor(lineH * 0.06)));
        }
        if (side === 1 && mapY === 0 && mapX >= 5 && mapX <= 6) {
          const streetX = state.x + perp * rayX;
          const cars = state.reduce ? [] : [
            { x: 5.08 + (state.time * 0.11) % 1.78, lane: 0.67, color: "#e57343" },
            { x: 5.08 + (1.1 + state.time * 0.07) % 1.78, lane: 0.76, color: "#86b7d8" },
          ];
          for (const car of cars) {
            const local = streetX - car.x;
            if (local < 0 || local > 0.3) continue;
            const carY = top + Math.floor(lineH * car.lane);
            const carH = Math.max(2, Math.floor(lineH * 0.055));
            context.fillStyle = tone(car.color, shade);
            context.fillRect(col, carY, 1, carH);
            if (local > 0.055 && local < 0.24) {
              context.fillStyle = tone("#d7e8f0", shade);
              context.fillRect(col, carY - Math.max(1, Math.floor(carH * 0.45)), 1, Math.max(1, Math.floor(carH * 0.45)));
            }
            if (local < 0.08 || local > 0.23) {
              context.fillStyle = tone("#11131b", shade);
              context.fillRect(col, carY + carH - 1, 1, 1);
            }
          }
        }
      } else if (type === "3") {
        // The block outside: a tower facade of dark glass with a grid of lit
        // rooms. One column at a time, so it reads as a building at speed.
        const surface = (side === 0 ? view.y + perp * rayY : view.x + perp * rayX) % 1;
        context.fillStyle = tone("#10141f", shade);
        context.fillRect(col, top, 1, lineH);
        const cellX = Math.floor(surface * 8);
        const rows = Math.max(3, Math.floor(lineH / Math.max(3, lineH / 6)));
        for (let row = 0; row < Math.min(9, rows); row += 1) {
          const lit = (cellX * 13 + row * 7 + Math.floor(state.time * 0.3)) % 5 === 0;
          const y = top + Math.floor((row + 0.25) * (lineH / rows));
          const h = Math.max(1, Math.floor(lineH / rows * 0.42));
          context.fillStyle = tone(lit ? "#f2c777" : "#1b2434", shade);
          context.fillRect(col, y, 1, h);
        }
        // The district's own neon, running along the tower's second floor.
        context.fillStyle = tone(Math.floor(state.time * 0.4) % 2 ? "#ff4a6b" : "#38e1ff", shade);
        context.fillRect(col, top + Math.floor(lineH * 0.3), 1, Math.max(1, Math.floor(lineH * 0.014)));
      } else {
        // The interior wall is panels, sampled from a 12-texel pattern. With PSX
        // off the sampler is perspective-correct and the panels sit still; with
        // it on the texel is found by interpolating in screen space, so the
        // pattern slides against the wall as its depth changes. That slide is
        // the affine mapping the console's hardware could not afford, and it is
        // the reason its textures look like they are breathing.
        const surface = (side === 0 ? view.y + perp * rayY : view.x + perp * rayX) % 1;
        const slid = state.psx ? (surface + (perp - 5) * 0.045 * cameraX + 1) % 1 : (surface + 1) % 1;
        const texel = Math.floor(slid * 12) % 3;
        const panel = state.psx ? (texel === 0 ? 1.16 : texel === 1 ? 1 : 0.86) : 1;
        context.fillStyle = tone("#4a3f30", shade * panel);
        context.fillRect(col, top, 1, lineH);
        // A wainscot line and a strip of LED wall above it, so the wall is a
        // studio wall and not a prison corridor.
        context.fillStyle = tone("#2c2418", shade * panel);
        context.fillRect(col, top, 1, 2);
        context.fillStyle = tone("#7f5bb8", shade * 0.9);
        const led = top + Math.floor(lineH * 0.16);
        context.fillRect(col, led, 1, Math.max(1, Math.floor(lineH * 0.012)));
      }
    }

    // Props, far to near, as billboards standing on the floor.
    const visible = PROPS.map((prop) => {
      const sx = prop.x - view.x;
      const sy = prop.y - view.y;
      const depth = (-planeY * sx + planeX * sy) / (planeX * dirY - dirX * planeY);
      return { prop, sx, sy, depth };
    }).filter((item) => item.depth > 0.2 && !(item.prop.id === "coupe" && state.car.active))
      .sort((a, b) => b.depth - a.depth);

    const invDet = 1 / (planeX * dirY - dirX * planeY);
    for (const { prop, sx, sy, depth } of visible) {
      const lateral = invDet * (dirY * sx - dirX * sy);
      const rawX = (W / 2) * (1 + lateral / depth);
      const screenX = state.psx ? Math.round(rawX / 3) * 3 : Math.floor(rawX);
      const rawSize = Math.abs(H / depth) * (prop.id === "bot" ? 0.4 : 0.55);
      const size = state.psx ? Math.max(3, Math.round(rawSize / 4) * 4) : Math.floor(rawSize);
      const bottom = horizon + Math.floor(H / (2 * depth));
      const left = screenX - Math.floor(size / 2);
      const top = bottom - size;
      const shade = Math.max(0.4, Math.min(1, 1.1 - depth / 9));
      const rows = prop.art.trim().split("\n");
      const cell = size / rows.length;
      // A live screen glows: the monitor and the TV carry their own light.
      const glow = prop.id === "monitor" || prop.id === "tv" ? 1.14 : 1;
      rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          const fill = ch !== "." && ch !== " " ? PAL[ch] : null;
          if (!fill) return;
          context.fillStyle = tone(fill, Math.min(1.4, shade * glow));
          context.fillRect(Math.floor(left + x * cell), Math.floor(top + y * cell), Math.ceil(cell), Math.ceil(cell));
        });
      });
    }

    // Bloom: headlights and the sign glow spilling into the air. Two cones and
    // one radial wash, drawn over the world and under the HUD.
    if (state.bloom && state.lights && outside) {
      const lamp = context.createRadialGradient(W / 2, H * 0.7, 2, W / 2, H * 0.7, W * 0.55);
      lamp.addColorStop(0, "rgba(255,238,200,0.16)");
      lamp.addColorStop(0.5, "rgba(255,200,120,0.06)");
      lamp.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = lamp;
      context.fillRect(0, horizon, W, H - horizon);
    }

    // In the coupe the frame sits lower and the hood is in it: a dark band with
    // a specular lip and the dashboard's glow. That band is the whole trick to
    // reading "you are driving" without a second renderer.
    if (state.car.active && camera === 0) {
      const hoodTop = Math.floor(H * 0.62);
      const hood = context.createLinearGradient(0, hoodTop, 0, H);
      hood.addColorStop(0, "rgba(18,20,30,0)");
      hood.addColorStop(0.34, "rgba(14,16,24,0.88)");
      hood.addColorStop(1, "rgba(6,7,11,1)");
      context.fillStyle = hood;
      context.fillRect(0, hoodTop, W, H - hoodTop);
      context.fillStyle = "rgba(255,215,106,0.18)";
      context.fillRect(0, hoodTop + 1, W, 1);
      const gauge = context.createRadialGradient(W * 0.5, H * 0.96, 2, W * 0.5, H * 0.96, W * 0.2);
      gauge.addColorStop(0, "rgba(120,200,255,0.3)");
      gauge.addColorStop(1, "rgba(120,200,255,0)");
      context.fillStyle = gauge;
      context.fillRect(W * 0.3, H * 0.82, W * 0.4, H * 0.18);
    }

    // Vignette: the district's night presses in at the corners. Skipped under
    // reduced motion, because a static wash is fine and a pulsing one is not.
    if (!state.reduce) {
      const vignette = context.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.8);
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(1, "rgba(2,3,6,0.6)");
      context.fillStyle = vignette;
      context.fillRect(0, 0, W, H);
    }
  }

  // The radar: heading-up, so whatever is ahead of the coupe is ahead on the
  // dial. Walls, the room's doors, colour-coded blips for everything worth
  // walking to, ShyBot, and — when it matters — the car.
  function drawMap(state) {
    const element = map.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const size = element.width;
    const radius = size / 2;
    const cell = (size - 14) / Math.max(MAP[0].length, MAP.length);

    context.clearRect(0, 0, size, size);
    context.save();
    context.beginPath();
    context.arc(radius, radius, radius - 1, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = "#060910";
    context.fillRect(0, 0, size, size);

    context.translate(radius, radius);
    context.rotate(-state.dir - Math.PI / 2);
    context.translate(-state.x * cell, -state.y * cell);

    MAP.forEach((row, y) => {
      [...row].forEach((tile, x) => {
        if (tile === "0") return;
        context.fillStyle = tile === "2" ? "rgba(56,120,190,0.5)" : "rgba(120,132,160,0.32)";
        context.fillRect(x * cell, y * cell, cell, cell);
        context.strokeStyle = "rgba(150,170,200,0.22)";
        context.lineWidth = 0.6;
        context.strokeRect(x * cell, y * cell, cell, cell);
      });
    });

    for (const prop of PROPS) {
      if (prop.id === "bot") continue;
      const colour = BLIPS[prop.id];
      if (!colour) continue;
      context.fillStyle = colour;
      context.beginPath();
      context.arc(prop.x * cell, prop.y * cell, prop.id === "coupe" ? 2.6 : 1.7, 0, Math.PI * 2);
      context.fill();
    }
    // The trial hoops, so a lap can be planned without remembering where they
    // are: amber ahead, mint once they have been cleared.
    const clearedGates = new Set(state.gates || []);
    for (const gate of GATES) {
      context.fillStyle = clearedGates.has(gate.id) ? "#7cf0c0" : "#ffb347";
      context.beginPath();
      context.arc(gate.x * cell, gate.z * cell, 1.9, 0, Math.PI * 2);
      context.fill();
    }
    const botProp = PROPS.find((prop) => prop.id === "bot");
    context.fillStyle = "#39d353";
    context.beginPath();
    context.arc(botProp.x * cell, botProp.y * cell, 1.8, 0, Math.PI * 2);
    context.fill();

    context.restore();

    // The player and its heading cone sit in the middle and never rotate: the
    // map turns under them, which is the whole point of heading-up.
    context.save();
    context.translate(radius, radius);
    const cone = context.createLinearGradient(0, 0, 0, -radius * 0.8);
    cone.addColorStop(0, "rgba(255,215,106,0.34)");
    cone.addColorStop(1, "rgba(255,215,106,0)");
    context.fillStyle = cone;
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius * 0.78, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
    context.closePath();
    context.fill();
    context.fillStyle = state.car.active ? "#ffd76a" : "#ffffff";
    context.beginPath();
    context.moveTo(0, -4);
    context.lineTo(3, 3.4);
    context.lineTo(-3, 3.4);
    context.closePath();
    context.fill();
    context.restore();

    // Rim, and the north tick the old dial had.
    context.strokeStyle = "rgba(190,210,240,0.5)";
    context.lineWidth = 1.4;
    context.beginPath();
    context.arc(radius, radius, radius - 1, 0, Math.PI * 2);
    context.stroke();
  }

  // Hype is the district's pulse: every prop talked to and every metre driven
  // raises it, and it settles back down when a visitor stops exploring.
  const bump = (id) => {
    const state = world.current;
    const fresh = !state.seen[id];
    if (fresh) state.seen[id] = true;
    state.hype = Math.min(100, state.hype + (fresh ? 7 : 2.5));
    setHype(Math.round(state.hype));
    try {
      localStorage.setItem("shycodelix.room.hype", String(Math.round(state.hype)));
      localStorage.setItem("shycodelix.room.seen", JSON.stringify(state.seen));
    } catch {}
  };

  const cycleRadio = () => {
    patchSettings({ station: (world.current.radio + 1) % STATIONS.length });
    play("click");
  };

  const setTier = (next) => {
    if (!TIERS[next]) return;
    patchSettings({ quality: next });
    play("click");
  };

  // Getting in and out of the coupe. The engine is told the player is driving
  // so its own body steps the vehicle instead of the walker; on the way out the
  // room looks for a free patch of floor beside the door.
  const toggleVehicle = () => {
    const state = world.current;
    const engine = engineRef.current;
    if (!state.car.active) {
      state.car.active = true;
      state.car.dir = state.dir;
      state.x = state.car.x;
      state.y = state.car.y;
      engine?.setDriving(true);
      setDriving(true);
      bump("coupe");
      play("use");
      say("Door shut. W throttle, S brake, A and D steer, Space handbrake.");
      return;
    }
    state.car.active = false;
    engine?.setDriving(false);
    const side = state.car.dir + Math.PI / 2;
    const outX = state.car.x + Math.cos(side) * 0.85;
    const outY = state.car.y + Math.sin(side) * 0.85;
    if (!wall(saveRef.current.seed, outX, outY)) {
      state.x = outX;
      state.y = outY;
    } else {
      state.x = state.car.x;
      state.y = state.car.y;
    }
    setDriving(false);
    play("use");
    say("Out. The coupe idles down and the street gets its noise back.");
  };
  vehicleRef.current = toggleVehicle;

  /* ---------- the pause menu's world actions ---------- */

  // The row is one listener, not eleven: whatever button under the pointer or
  // focus carries a data-tip opens, and opening one closes the last.
  const tipFrom = useCallback((event) => {
    const button = event.target?.closest?.("button[data-tip]");
    if (!button) { setTip(null); return; }
    const id = button.dataset.tip;
    const rect = button.getBoundingClientRect();
    setTip((open) => {
      const next = nextTip(open?.id || null, id);
      return next ? { id: next, label: button.dataset.tipLabel || next, rect } : null;
    });
  }, []);

  useLayoutEffect(() => {
    if (!tip || !tipRef.current) return;
    const box = tipRef.current.getBoundingClientRect();
    if (Math.abs(box.width - tipSize.width) > 1 || Math.abs(box.height - tipSize.height) > 1) {
      setTipSize({ width: box.width, height: box.height });
    }
  }, [tip, tipSize.width, tipSize.height]);

  const setPause = useCallback((value) => {
    const state = world.current;
    state.paused = value;
    // Pausing drops held keys: a visitor who paused mid-stride should not find
    // themselves still walking when they resume.
    if (value) {
      state.keys = {};
      state.move = { x: 0, y: 0 };
      state.wheel = false;
      setWheel(false);
      // Pausing stops the trial's clock where it is, on disk as well as on
      // screen: a reload from the menu resumes the same run.
      if (state.gates?.length) {
        state.trial = { ...state.trial, elapsed: state.trialSeconds };
        patchSaveRef.current({ trials: withTrial(saveRef.current.trials, state.trial) });
      }
      // A paused world must give the cursor back: the menu is for clicking.
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
    setPaused(value);
  }, []);

  const setPhotoMode = useCallback((value) => {
    const state = world.current;
    state.photo = value;
    state.keys = {};
    state.wheel = false;
    setWheel(false);
    if (value && document.pointerLockElement) document.exitPointerLock?.();
    setPhoto(value);
    say(value ? "Photo mode. The district holds still — [G] or Escape releases it." : "Back in motion.");
  }, [say]);

  const swapPersona = useCallback(() => {
    const state = world.current;
    const next = (state.persona + 1) % PERSONAS.length;
    if (state.car.active) vehicleRef.current?.();
    state.personaAt[state.persona] = { x: state.x, y: state.y, dir: state.dir };
    const spot = state.personaAt[next];
    state.persona = next;
    setPersona(next);
    if (spot) {
      state.x = spot.x;
      state.y = spot.y;
      state.dir = spot.dir;
    } else {
      // First time the crew appears: it walks up beside the coupe.
      const side = state.car.dir + Math.PI / 2;
      const spotX = state.car.x + Math.cos(side) * 1.1;
      const spotY = state.car.y + Math.sin(side) * 1.1;
      state.x = solid(spotX, spotY) ? state.car.x : spotX;
      state.y = solid(spotX, spotY) ? state.car.y : spotY;
      state.dir = state.car.dir;
      state.personaAt[next] = { x: state.x, y: state.y, dir: state.dir };
    }
    play("use");
    say(next === 1
      ? "CREW takes the street: taller camera, quicker stride, worse ideas."
      : "SHY back in front. The desk missed you.");
  }, [play, say]);

  const horn = useCallback(() => {
    if (!world.current.sound) {
      say("The horn needs sound on — Settings → Audio & Radio.");
      return;
    }
    if (!audio.current) audio.current = createEngine(0.15);
    audio.current?.resume();
    // The renderer reads this stamp to turn the pavement towards the car.
    world.current.hornAt = performance.now();
    const level = 0.35 + (world.current.volume ?? 0.6);
    audio.current?.tone({ freq: 392, to: 392, type: "square", dur: 0.12, gain: 0.14 * level });
    setTimeout(() => audio.current?.tone({ freq: 523, to: 523, type: "square", dur: 0.16, gain: 0.12 * level }), 130);
    say("Two tones. The block answers with one.");
  }, [say]);

  const toggleLights = useCallback(() => {
    const next = !world.current.lights;
    world.current.lights = next;
    setLights(next);
    say(next ? "Headlights on. The road shows up before you do." : "Headlights off. Neon is enough.");
  }, [say]);

  const toggleWheel = useCallback(() => {
    const next = !world.current.wheel;
    world.current.wheel = next;
    setWheel(next);
    play("click");
  }, [play]);

  const applyTool = useCallback((index) => {
    const choice = TOOLS[index] || TOOLS[0];
    world.current.tool = index;
    setTool(index);
    world.current.wheel = false;
    setWheel(false);
    play("click");
    if (choice.id === "camera") setPhotoMode(true);
    else if (choice.id === "horn") horn();
    else if (choice.id === "radio") cycleRadio();
    else if (choice.id === "boost") {
      world.current.hype = Math.min(100, world.current.hype + 9);
      setHype(Math.round(world.current.hype));
      say("Boost. Nine points of hype and one very smug coupe.");
    } else {
      say("Crew line: the desk is three blocks and one bad idea away. Hold the line.");
    }
  }, [cycleRadio, horn, play, say, setPhotoMode]);

  // One object the key handler reads, so adding a shortcut never re-binds the
  // window listeners (and never restarts the frame loop).
  const controlRef = useRef(null);
  controlRef.current = {
    pause: setPause,
    phone: () => setPhone((open) => !open),
    photo: setPhotoMode,
    swap: swapPersona,
    horn,
    lights: toggleLights,
    radio: cycleRadio,
    wheel: toggleWheel,
    tool: applyTool,
  };

  const travel = useCallback((id) => {
    const state = world.current;
    // A district is a drive away, so travelling to one puts the visitor in the
    // car on the first open road of that zone. The promise is only made where
    // it can be kept: no seed, no district, no move.
    if (id.startsWith("district:")) {
      const district = id.slice("district:".length);
      const spawn = districtSpawn(saveRef.current.seed, district);
      if (!spawn) {
        say(`No road reaches ${ZONE_LABELS[district] || district} on this seed.`);
        return;
      }
      if (!state.car.active) vehicleRef.current?.();
      state.car.active = true;
      state.car.x = spawn.x;
      state.car.y = spawn.z;
      state.car.dir = 0;
      state.x = spawn.x;
      state.y = spawn.z;
      state.dir = 0;
      state.cam.x = spawn.x;
      state.cam.y = spawn.z;
      state.cam.dir = 0;
      state.personaAt[state.persona] = { x: spawn.x, y: spawn.z, dir: 0 };
      state.photo = false;
      setPhoto(false);
      setPause(false);
      play("use");
      say(`Moved: ${ZONE_LABELS[district]}. Chunk ${spawn.cx},${spawn.cz} — the card stays with the car.`);
      return;
    }
    if (state.car.active) vehicleRef.current?.();
    const spots = {
      penthouse: { x: 8, y: 3.4, dir: -Math.PI / 2 },
      boulevard: { x: 6, y: 8.6, dir: 0 },
      block: { x: 12.6, y: 9.6, dir: Math.PI },
      ramp: { x: 6.5, y: 8.2, dir: Math.PI / 2 },
    };
    const spot = spots[id] || spots.penthouse;
    state.x = spot.x;
    state.y = spot.y;
    state.dir = spot.dir;
    state.personaAt[state.persona] = { ...spot };
    // Fast travel is also a way out of photo mode; a frozen camera with a menu
    // closed behind it is the one state a visitor cannot explain.
    state.photo = false;
    setPhoto(false);
    setPause(false);
    play("use");
    say(`Moved: ${id}.`);
  }, [play, say, setPause]);

  useEffect(() => {
    travelRef.current = travel;
  }, [travel]);

  // The clock decides the light description; the district is on GMT+8 and the
  // banner says so rather than pretending everyone is on the visitor's clock.
  const hour = Number(clock.slice(0, 2));
  const clockPhase = Number.isFinite(hour)
    ? hour >= 19 || hour < 5 ? "NIGHT" : hour < 7 ? "DAWN" : hour < 17 ? "DAY" : "DUSK"
    : "NIGHT";
  // The pause menu's lighting preset wins over the clock when it is set: a
  // review of golden hour should not have to wait for the afternoon, and the
  // setting is persisted so the picture a visitor chose is the picture they
  // come back to. `auto` is the clock, which is the default.
  const phase = settings.timeOfDay && settings.timeOfDay !== "auto" ? settings.timeOfDay : clockPhase;
  // The render loop reads the phase through the ref for its sky.
  world.current.phase = phase;
  const stars = Math.max(0, Math.min(5, Math.round(hype / 20)));
  // The trial's HUD numbers: the best on this seed, the gap to it, and how far
  // round the dial that gap puts the clock.
  const trialBest = save.trials?.[save.seed]?.best ?? null;
  const trialDelta = trialBest && trialSeconds > 0 ? Math.round((trialSeconds - trialBest) * 100) / 100 : null;
  // How much of the best time this run has spent: the pace bar fills towards
  // 100% as the clock closes on the seed's best.
  const trialPace = trialBest && trialSeconds > 0
    ? Math.max(0, Math.min(1, trialSeconds / trialBest)) * 100
    : 0;

  const dialogueLine = dialogue ? dialogue.prop.lines[dialogue.at].slice(0, dialogue.chars) : "";
  // The clean HUD is the default: the cards a console would never leave on the
  // picture (heat, activity, radio, protagonist) are one setting away rather
  // than permanent. What stays is what a driver reads at speed: where, when, and
  // the one key the thing in front of you answers to.
  // Where the HUD's objective arrow points: the next hoop a trial has not cleared,
  // the coupe for a drift run, and nothing when the contract has no place of its
  // own — an arrow to nowhere is worse than no arrow.
  const objectiveAt = (() => {
    const active = activeContract(contract);
    if (active.unit === "gates") {
      const cleared = new Set((world.current.trial?.gates || []).map((gate) => (typeof gate === "string" ? gate : gate.id)));
      const next = GATES.find((gate) => !cleared.has(gate.id));
      return next ? { x: next.x, z: next.z } : null;
    }
    if (active.id === "drift") return { x: world.current.car.x, z: world.current.car.y };
    return null;
  })();

  return (
    <main
      id={embedded ? undefined : "content"}
      data-skip-target
      tabIndex={-1}
      className="rw"
      data-look={settings.look}
      data-photo={photo ? "true" : undefined}
      data-reel={reel ? "true" : undefined}
      data-paused={paused ? "true" : undefined}
      data-aim={prompt ? "on" : "off"}
      /* The stream scene is state a visitor and a check can both read without
         opening a card: the mic's line is in the HUD only in full detail. */
      data-stream={stream ? "on" : "off"}
      data-hud={settings.hudDetail || "clean"}
      /* The room leans while something is talking, and rights itself when the
         dialogue closes. */
      data-dutch={dialogue ? "true" : undefined}
    >
      <h1 className="sr-only">Walk Avante Open World</h1>
      <p className="sr-only" role="status" aria-live="polite">
        {driving
          ? `In the coupe, ${CAMERAS[world.current.car.camera || 0]} camera, gear ${vitals.gear}, ${vitals.speed} kilometres per hour.`
          : "On foot in the penthouse studio."}
      </p>
      <p className="sr-only" role="status" aria-live="polite" data-trial-announce>{trialAnnounce}</p>
      <ul className="sr-only">
        {PROPS.filter((prop) => prop.id !== "bot").map((prop) => (
          <li key={prop.id}>{prop.label}</li>
        ))}
      </ul>
      <canvas
        ref={canvas3d}
        className="rw-view rw-view-3d"
        role="img"
        aria-label="Avante Open World, rendered in perspective: the penthouse studio opening onto Bayshore Drive and the neon block, with the coupe parked outside."
        style={{ display: renderBackend === "webgl" ? "block" : "none" }}
      />
      <canvas
        ref={canvas}
        width={W}
        height={H}
        data-hidden={renderBackend === "webgl" ? "true" : undefined}
        className="rw-view rw-view-2d"
        role="img"
        aria-label={touchUi
          ? "Avante Open World at golden hour. Use the movement stick to walk, the look stick to turn, Use to interact, and Pause for the menu."
          : "Avante Open World. WASD or the arrows to move, the mouse to look, E to use what is in front of you, Q for the tool wheel, F to swap protagonist, V for the camera, G for photo mode, and Escape or P to pause."}
        tabIndex={0}
      />
      <i className="rw-reticle" aria-hidden="true" />
      {banner && (
        <div className="rw-banner" key={banner}>
          <ChromePlate text={banner} />
        </div>
      )}
      {settings.hints && (
        <p className="rw-hint">{touchUi
          ? "Move · Look · Use · Pause"
          : "WASD walk · mouse look · [E] use · [Q] tools · [F] crew · [V] camera · [P] pause"}</p>
      )}

      {/* The district HUD. Corner cards, translucent, readable over a moving
          picture: where you are, when it is, how hot the room is, and what is
          on the radio. */}
      {/* The desktop cards and the keyboard rail are the desktop HUD. On a phone
          the MobileHud below replaces them: two HUDs on one screen is clutter,
          and the rail's Pause/Tools/Phone column sat under the thumb cluster. */}
      {settings.hud && !touchUi && (
        <div className="rw-hud">
          <div className="rw-card rw-district">
            <p className="rw-card-label">{place}</p>
            <p className="rw-card-sub">SHY DISTRICT · {phase} · {settings.rain ? "RAIN" : "CLEAR"} · {lights ? "Lights on" : "Neon only"}</p>
          </div>

          {settings.radar && (
            <div className="rw-radar">
              <div className="rw-card rw-clockcard">
                <p className="rw-clock-time">{clock}</p>
                <p className="rw-card-sub">GMT+8 · {phase}</p>
              </div>
              <canvas
                ref={map}
                className="rw-map"
                width={112}
                height={112}
                role="img"
                aria-label="Heading-up radar: streets, the three time-trial hoops in amber or mint, the stunt ramp in amber, the kiosk in green, colour-coded blips for the desk, the arcade, the arena, the lane, the studio and the mug, ShyBot in green, and the coupe when you are in it."
              />
            </div>
          )}

          <div className="rw-card rw-hype">
            <p className="rw-card-label">HEAT · HYPE</p>
            <span className="rw-hype-bar" aria-hidden="true"><i style={{ width: `${hype}%` }} /></span>
            <p
              className="rw-card-sub"
              aria-label={`Heat ${stars ? heatLabel(world.current.heat) : "clear"}, hype ${hype} percent.`}
            >
              <span aria-hidden="true">{"★".repeat(stars)}{"☆".repeat(5 - stars)}</span> {hype}%
              {drift.live > 0 && <b className="rw-drift"> · DRIFT +{drift.live}</b>}
            </p>
            <span className="rw-contract-bar" aria-hidden="true">
              <i
                style={{
                  width: `${Math.min(100, Math.round(((contract.progress || 0) / activeContract(contract).target) * 100))}%`,
                }}
              />
            </span>
            <p className="rw-card-sub" aria-live="polite">
              {activeContract(contract).label} · {Math.round(contract.progress || 0)}/{activeContract(contract).target}{" "}
              {activeContract(contract).unit}
            </p>
            {activeContract(contract).unit === "gates" && (
              <p className="rw-card-sub rw-trial-row">
                <b
                  className="rw-trial-clock"
                  role="timer"
                  aria-live="off"
                  aria-label={`Time trial clock ${trialClock(trialSeconds)}${trialBest ? `, best ${trialClock(trialBest)}` : ", no best time on this seed yet"}`}
                >
                  {trialClock(trialSeconds)}
                </b>
                <span className="rw-trial-best">
                  BEST {trialBest ? trialClock(trialBest) : "\u2014"}
                  {!trialBest && <span className="sr-only"> no best time on this seed yet</span>}
                  {trialDelta !== null && trialDelta !== 0 && (
                    <i className="rw-trial-delta" data-ahead={trialDelta < 0 ? "true" : undefined}>
                      {trialDelta < 0 ? "\u2212" : "+"}{trialClock(Math.abs(trialDelta))}
                      <span className="sr-only">{trialDelta < 0 ? " ahead of" : " behind"} the best</span>
                    </i>
                  )}
                </span>
              </p>
            )}
            {activeContract(contract).unit === "gates" && trialBest !== null && (
              <>
                <span className="rw-trial-pace" aria-hidden="true">
                  <i style={{ transform: `scaleX(${trialPace / 100})` }} />
                </span>
                <span className="sr-only">{Math.round(trialPace)}% of the best time used</span>
              </>
            )}
          </div>

          <div className="rw-card rw-mission-card">
            <p className="rw-card-label">SIDE ACTIVITY</p>
            <p className="rw-card-sub">{missionAt(mission).label}</p>
            <span className="rw-mission-bar" aria-hidden="true">
              <i style={{ width: `${Math.round((mission.progress / missionAt(mission).target) * 100)}%` }} />
            </span>
            <p className="rw-card-sub">{mission.progress} / {missionAt(mission).target} {missionAt(mission).unit}</p>
          </div>

          <div className="rw-side">
            {/* The clean HUD's one driving readout: gear and speed, and only
                while the coupe is moving the camera. In full detail the radio
                card already carries these numbers, so the CSS drops this one. */}
            {driving && (
              <div className="rw-card rw-drive">
                <p className="rw-card-label">GEAR {vitals.gear}</p>
                <p className="rw-card-sub">
                  {Math.abs(vitals.speed)} KM/H{vitals.speed < 0 ? " · R" : ""} · TOP {world.current.topSpeed}
                </p>
              </div>
            )}
            <div className="rw-card rw-radio">
              <button type="button" onClick={cycleRadio} data-tip="tools" data-tip-label="Quick actions: five tools, keys 1 to 5">RADIO · {STATIONS[radio].name}</button>
              <p className="rw-card-sub">
                {driving
                  ? `GEAR ${vitals.gear} · ${vitals.speed} KM/H${vitals.speed < 0 ? " · REVERSE" : ""} · TOP ${world.current.topSpeed}`
                  : `${PERSONAS[persona].name} · ${fps} FPS · STREAM ${stream ? "LIVE" : "OFF"}`}
              </p>
            </div>
            <button type="button" className="rw-card rw-persona" onClick={swapPersona}>
              <span className="rw-card-label">PROTAGONIST</span>
              <b style={{ color: PERSONAS[persona].accent }}>{PERSONAS[persona].name}</b>
              <em>[F] swap</em>
            </button>
            <label className="rw-card rw-quality">
              <span className="rw-card-label">QUALITY</span>
              <select value={quality} onChange={(event) => setTier(event.target.value)}>
                {Object.entries(TIERS).map(([id, value]) => (
                  <option key={id} value={id}>{value.label}</option>
                ))}
              </select>
            </label>
            <div
              className="rw-actions"
              onPointerOver={tipFrom}
              onPointerLeave={() => setTip(null)}
              onFocus={tipFrom}
              onBlur={() => setTip(null)}
            >
              <button type="button" className="rw-btn rw-btn-key" onClick={() => setPause(true)} data-tip="pause" data-tip-label="Stop the world, keep the frame">Pause <kbd>P</kbd></button>
              <button type="button" className="rw-btn" onClick={toggleWheel} aria-pressed={wheel} data-tip="tools" data-tip-label="Quick actions: five tools, keys 1 to 5">Tools <kbd>Q</kbd></button>
              {/* The visible "Phone M" is the name: an `aria-label` of "Phone"
                  alone leaves the shortcut out of the name, and axe reads that
                  as a label that does not contain the text on the button. */}
              <button type="button" className="rw-btn" onClick={() => setPhone((open) => !open)} aria-pressed={phone} data-tip="phone" data-tip-label="The in-game phone">Phone <kbd>M</kbd></button>
              <button type="button" className="rw-btn" onClick={() => setPhotoMode(true)} data-tip="photo" data-tip-label="Freeze a frame and frame it">Photo <kbd>G</kbd></button>
              {driving ? (
                <button type="button" className="rw-btn" onClick={toggleVehicle} data-tip="car" data-tip-label="Get out of the coupe">Exit coupe</button>
              ) : (
                <button type="button" className="rw-btn" onClick={leave} data-tip="back" data-tip-label="Back to the desk">Step back</button>
              )}
              <button type="button" className="rw-btn" onClick={() => go("/os/desktop/?from=room")} data-tip="os" data-tip-label="Back to the desktop">Boot OS</button>
              <button type="button" className="rw-btn" onClick={() => go("/os/desktop/?win=studio")} data-tip="studio" data-tip-label="The studio window">Avante Studio</button>
              <button type="button" className="rw-btn" onClick={() => go("/")} data-tip="reader" data-tip-label="The reading version of this page">Reader mode</button>
              <button type="button" className="rw-btn" aria-pressed={sound} onClick={toggleSound} data-tip="sound" data-tip-label="Sound effects and the street">Sound {sound ? "on" : "off"}</button>
              <button
                type="button"
                className="rw-btn"
                aria-pressed={psx}
                onClick={togglePsx}
                data-tip="psx"
                data-tip-label="Optional: PS1 texture slide and vertex snapping"
                title="Optional: PS1 texture slide and vertex snapping"
              >
                Low-poly {psx ? "on" : "off"}
              </button>
              <button type="button" className="rw-btn" aria-pressed={bobOn} onClick={toggleBob} data-tip="bob" data-tip-label="Head bob while walking">Bob {bobOn ? "on" : "off"}</button>
            </div>
          </div>
        </div>
      )}

      {/* The safe area, as four numbers: a hidden box whose padding is the
          device's own. Reading it means the tip follows the notch instead of
          assuming there is none. */}
      <i className="rw-safe-probe" aria-hidden="true" ref={safeRef} />
      {tip && createPortal(
        <p
          className="rw-tip"
          role="tooltip"
          ref={tipRef}
          style={(() => {
            const viewport = { width: window.innerWidth, height: window.innerHeight };
            const safe = readInsets(safeRef.current ? getComputedStyle(safeRef.current) : null);
            const at = placeTip(tip.rect, tipSize, viewport, safe);
            return { left: at.x, top: at.y, ["--tip-below"]: at.placement === "below" ? 1 : 0 };
          })()}
        >
          {tip.label}
        </p>
        ,
        document.body,
      )}

      {prompt && (
        <button type="button" className="rw-prompt" onClick={useInFront}>
          <b>[E]</b> {prompt.label}
        </button>
      )}
      {dialogue && (
        <div className="rw-dialog" role="group" aria-label={`${dialogue.prop.speaker} says: ${dialogue.prop.lines[dialogue.at]}`}>
          <p className="rw-dialog-speaker">{dialogue.prop.speaker}</p>
          <p>{dialogueLine}<span className="rw-caret" aria-hidden="true">▌</span></p>
          <button type="button" onClick={advance}>{dialogue.prop.lines[dialogue.at].length > dialogue.chars ? "Skip" : "Next"}</button>
        </div>
      )}
      {note && <p className="rw-note" role="status">{note}</p>}

      {wheel && (
        <div className="rw-wheel" role="group" aria-label="Quick actions">
          <p className="rw-wheel-title">QUICK ACTIONS · <kbd>Q</kbd> close · <kbd>1</kbd>–<kbd>5</kbd> pick</p>
          <ul>
            {TOOLS.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={tool === index}
                  onClick={() => applyTool(index)}
                >
                  <b>{index + 1}</b>
                  <span>{item.label}</span>
                  <em>{item.hint}</em>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {photo && (
        <div className="rw-photo" role="group" aria-label="Photo mode">
          <span className="rw-photo-frame" />
          <p>PHOTO MODE · <kbd>G</kbd> or <kbd>esc</kbd> to release</p>
          <button
            type="button"
            className="rw-photo-reel"
            aria-pressed={reel}
            onClick={() => setReel((value) => !value)}
          >
            {reel ? "9:16 reel" : "16:9 frame"}
          </button>
        </div>
      )}

      <PauseMenu
        open={paused}
        initialSheet={typeof window !== "undefined" && new URLSearchParams(window.location.search).get("panel") === "licences" ? "licences" : null}
        settings={settings}
        status={{
          district: place,
          street: place,
          // What the DataModel is actually holding right now, not what the
          // seed says it could hold.
          population: renderer3d.current?.stats?.().district || null,
          models: renderer3d.current?.stats?.().models ?? 0,
          phase,
          weather: settings.rain ? "Rain" : "Clear",
          mission: `${missionAt(mission).short} · ${mission.progress}/${missionAt(mission).target}`,
          time: clock,
          hype,
          vehicle: driving ? `Coupe · ${vitals.speed} km/h` : "On foot",
          topSpeed: world.current.topSpeed,
          drift: drift.best,
          backend: backend === "wasm" ? "Rust · wasm" : "JS mirror",
          renderer: renderBackend === "webgl" ? "WebGL · three" : "Canvas · raycaster",
          artifact: backend === "wasm" ? "avante_engine.wasm" : "engine.js",
          tier: (TIERS[quality] || {}).label || quality,
          fps,
          device: device.label,
          refresh,
          scale: scale.toFixed(2),
          frameMs: frameMs ? frameMs.toFixed(1) : "—",
          stations: STATIONS.map((station) => station.name),
          heat,
          cash: save.cash,
          rep: save.rep,
          seed: seedLabel(save.seed),
          garage: (garageById(save.vehicle) || GARAGE[0]).label,
          garageReference: Boolean((garageById(save.vehicle) || GARAGE[0]).reference),
          contract: activeContract(contract),
          contractProgress: contract.progress || 0,
          contractDone: contract.done || [],
          world: worldSummary(worldSeed(save.seed)),
          save,
        }}
        onSave={patchSave}
        onResetSave={resetAll}
        onRestartTrial={restartTrial}
        onChange={patchSettings}
        onReset={resetSettings}
        onResume={() => setPause(false)}
        onTravel={travel}
        // The sandbox drawer's one door: a validated prefab, spawned where the
        // visitor is standing, through the same workspace a sector streams into.
        onSpawn={(prefabId) => renderer3d.current?.spawn?.(prefabId, {
          x: driving ? world.current.car.x : world.current.x,
          z: driving ? world.current.car.z : world.current.z,
          yaw: driving ? world.current.car.yaw : world.current.dir || 0,
        })}
        prefabs={renderer3d.current?.prefabs?.() || []}
        onLeave={leave}
        onPhoto={() => { setPause(false); setPhotoMode(true); world.current.frames = (world.current.frames || 0) + 1; }}
      />

      {phone ? (
        <Phone
          seed={save.seed}
          x={world.current.car.active ? world.current.car.x : world.current.x}
          z={world.current.car.active ? world.current.car.y : world.current.y}
          dir={world.current.car.active ? world.current.car.dir : world.current.dir}
          onTravel={travel}
          onClose={() => setPhone(false)}
        />
      ) : null}

      {touchUi ? (
        <MobileHud
          world={world}
          prompt={prompt}
          dialogue={Boolean(dialogue)}
          contract={activeContract(contract)}
          cash={save.cash}
          heat={Math.max(1, Math.min(5, Math.round(world.current.heat) || 1))}
          gatesCleared={[...(world.current.trial?.gates || [])].map((gate) => (typeof gate === "string" ? gate : gate.id))}
          objectiveAt={objectiveAt}
          onUse={useInFront}
          onJump={jump}
          onSprint={() => { world.current.runLock = !world.current.runLock; play("click"); }}
          onCar={toggleVehicle}
          onPause={() => setPause(true)}
          onCrouch={toggleCrouch}
          onCam={() => setPhotoMode(!photo)}
          onCrew={swapPersona}
        />
      ) : (
      <div className="rw-touch" data-dialogue={Boolean(dialogue)} role="group" aria-label="Touch controls">
        <button
          type="button"
          className="rw-stick rw-stick-move"
          aria-label="Movement stick. Drag in a direction to walk. WASD also works."
          onPointerDown={(event) => stickDown("move", event)}
          onPointerMove={(event) => stickMove("move", event)}
          onPointerUp={(event) => stickUp("move", event)}
          onPointerCancel={(event) => stickUp("move", event)}
          onLostPointerCapture={(event) => stickUp("move", event)}
        ><span className="rw-stick-knob" aria-hidden="true" /></button>
        <button type="button" className="rw-use" disabled={!dialogue && !prompt} onClick={useInFront}>
          {dialogue ? "Next" : "Use"}
        </button>
        <button type="button" className="rw-jump" onClick={jump}>Jump</button>
        <button type="button" className="rw-crouch" aria-pressed={crouch} onClick={toggleCrouch}>Crouch</button>
        <button type="button" className="rw-persona-btn" onClick={swapPersona} aria-label={`${PERSONAS[persona].name}, swap protagonist. F on a keyboard.`}>
          {PERSONAS[persona].name}
        </button>
        <button type="button" className="rw-camera" onClick={() => setPhotoMode(!photo)} aria-pressed={photo}>Cam</button>
        <button type="button" className="rw-pause-btn" onClick={() => setPause(true)} aria-label="Pause the open world">Pause</button>
        <button
          type="button"
          className="rw-stick rw-stick-look"
          aria-label="Look stick. Drag left or right to turn. Dragging the room also looks around."
          onPointerDown={(event) => stickDown("look", event)}
          onPointerMove={(event) => stickMove("look", event)}
          onPointerUp={(event) => stickUp("look", event)}
          onPointerCancel={(event) => stickUp("look", event)}
          onLostPointerCapture={(event) => stickUp("look", event)}
        ><span className="rw-stick-knob" aria-hidden="true" /></button>
      </div>
      )}
    </main>
  );
}

// Palette, matching app/sprites.js, so the props wear the same colours.
const PAL = {
  k: "#1E1633", o: "#FF7A1A", b: "#CFE0F7", l: "#D9CFF7", w: "#FFFFFF",
  y: "#FFD76A", a: "#D2AE37", r: "#E5484D", s: "#F0C2A0", n: "#39D353",
  c: "#0B0B10", d: "#8A8578",
};
