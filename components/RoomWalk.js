"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { icons, skull, bot } from "../app/sprites";
import { createEngine } from "./Chiptune";
import { createAvante } from "../lib/avante/facade";
import { TIERS } from "../lib/avante/engine";
import { unlock } from "./achievementStore";

/* ---------------------------------------------------------------------------
   RoomWalk — the lab as a first-person PS1 room.

   A canvas raycaster at 320×200, nearest-neighbour upscaled: the technique the
   era actually used, with no 3D dependency and no bundle the reader pays for.
   The room is furnished the way a creator studio is: a dev desk with a glowing
   rig, a media corner with the TV and the arcade cabinet, a wall of trophies
   and posters, a monstera in the corner, and ShyBot wandering the floor.
   Every prop answers [E] and lands in the desktop OS, a case study or a
   dialogue box. Nothing here touches TOOLS/ — the workbench is only ever
   reached by walking to the monitor and booting the OS.
   --------------------------------------------------------------------------- */

// One wall is a window onto the street at night: type "2".
// One wall is a window onto the street at night: type "2". The south wall has a
// doorway where the penthouse opens onto the block: type "3" is a tower facade,
// so the street is bounded by buildings instead of an invisible edge.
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
  "1111111111111111",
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

};

const PROPS = [
  { id: "monitor", x: 7.5, y: 1.7, label: "BOOT SHYCODELIX OS", action: "boot", art: icons.monitor },
  { id: "tower", x: 5.4, y: 1.7, label: "INSPECT THE RIG", action: "specs", art: icons.tower },
  { id: "deck", x: 9.2, y: 2.1, label: "THE STREAM DECK", art: icons.cal, speaker: "DECK.SYS", lines: [
    "Twelve buttons. Nine are scenes. Three are 'oops'.",
    "Scene four is labelled BRB but plays the ending. Nobody has noticed in two years.",
  ] },
  { id: "mic", x: 6.4, y: 2.1, label: "TOGGLE LIVE STREAM SCENE", action: "stream", art: icons.wave },
  { id: "mug", x: 10.6, y: 2.4, label: "PONDER THE MUG", art: skull, speaker: "xx_skull_mug_xx", lines: [
    "Forty-one polygons, and one of them is the handle.",
    "I have held every stream you ever clipped. Nobody clipped me.",
    "You keep filling me with coffee I cannot drink.",
    "Ponder somewhere else. I was mid-thought.",
  ] },
  { id: "keyboard", x: 8.4, y: 2.6, label: "THE KEYBOARD", art: icons.sheet, speaker: "KEYBOARD.SYS", lines: [
    "The load-bearing prop. Every argument this site makes walks across me.",
    "W, A, S, D. You knew that already. I am proud of you anyway.",
  ] },
  { id: "tv", x: 2.0, y: 6.4, label: "TUNE SKULLMUG_TV.EXE", action: "memes", art: icons.play },
  { id: "arcade", x: 3.4, y: 6.6, label: "BOOT WMMTD_XYZ.EXE", action: "wmmtd", art: icons.wave },
  { id: "arena", x: 1.3, y: 5.9, label: "BOOT AVANTE_ARENA.EXE", action: "arena", art: icons.star },
  { id: "clash", x: 6.2, y: 6.3, label: "BOOT LANE_CLASH.EXE", action: "clash", art: icons.block },
  { id: "coupe", x: 8.4, y: 9.3, label: "ENTER THE COUPE", action: "vehicle", art: ART.coupe },
  { id: "lamp", x: 2.6, y: 9.6, label: "THE STREET LAMP", art: ART.lamp, speaker: "LAMP_07", lines: [
    "I am on a timer. The timer is a lie; I am on whenever someone walks under me.",
    "Forty years of sodium, then someone swapped me for LED and called it progress.",
  ] },
  { id: "sign", x: 12.0, y: 8.8, label: "BOOT WMMTD_XYZ.EXE", action: "wmmtd", art: ART.sign },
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
};

const tone = (hex, shade) => {
  const at = (i) => Math.round(Number.parseInt(hex.slice(i, i + 2), 16) * shade);
  return `rgb(${at(1)},${at(3)},${at(5)})`;
};

const solid = (x, y) => {
  const row = MAP[Math.floor(y)];
  return !row || row[Math.floor(x)] !== "0";
};

export default function RoomWalk() {
  const router = useRouter();
  const canvas = useRef(null);
  const map = useRef(null);
  const audio = useRef(null);
  const noteTimer = useRef(null);
  const backRef = useRef(null);
  const world = useRef({
    x: 8, y: 6.5, dir: -Math.PI / 2, keys: {}, bob: 0, walk: 0, nextStep: 0.65, time: 0,
    touch: null, move: { x: 0, y: 0 }, look: { x: 0, y: 0, lastX: null }, sticks: { move: null, look: null },
    reduce: false, sound: false, psx: false, bobOn: true,
    up: 0, crouch: false, botT: 0, stream: false,
    // The district layer: a quality tier, a hype meter, a station, and a car
    // that the engine owns the gearbox of.
    quality: "high", hype: 14, seen: {}, radio: 0,
    car: { active: false, x: 8.4, y: 9.3, dir: -Math.PI / 2 },
  });
  const engineRef = useRef(null);
  const vehicleRef = useRef(null);
  const [prompt, setPrompt] = useState(null);
  const [note, setNote] = useState("");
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
  // The one thing the HUD reports that the room does not need React for.
  const frames = useRef({ count: 0, since: 0 });

  backRef.current = () => router.push("/os");

  const primeSound = useCallback(() => {
    if (!world.current.sound) return;
    if (!audio.current) audio.current = createEngine(0.2);
    audio.current?.resume();
  }, []);

  const play = useCallback((kind) => {
    if (!world.current.sound) return;
    if (!audio.current) audio.current = createEngine(0.2);
    if (!audio.current) return;
    if (kind === "step") {
      audio.current.tone({ freq: 105, to: 62, type: "triangle", dur: 0.075, gain: 0.12 });
    } else if (kind === "blip") {
      audio.current.tone({ freq: 620, to: 700, type: "square", dur: 0.03, gain: 0.03 });
    } else {
      audio.current.sfx(kind === "coin" ? "coin" : "click");
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse), (max-width: 48rem)");
    const sync = () => setTouchUi(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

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

  useEffect(() => {
    let fx = null;
    let bob = null;
    try {
      fx = localStorage.getItem("shycodelix.room.fx");
      bob = localStorage.getItem("shycodelix.room.bob");
      // The district opens modern; the PSX switch is now an option a visitor
      // turns *on*, not the default they have to turn off.
      const stored = localStorage.getItem("shycodelix.room.quality");
      if (stored && TIERS[stored]) {
        world.current.quality = stored;
        setQuality(stored);
      }
      // Hype and the props already visited survive a reload: a returning
      // visitor's meter should reflect where they left the room, not reset.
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
    } catch {}
    const nextPsx = fx === "on";
    const nextBob = bob !== "off";
    world.current.psx = nextPsx;
    world.current.bobOn = nextBob;
    setPsx(nextPsx);
    setBobOn(nextBob);
  }, []);

  useEffect(() => () => {
    clearTimeout(noteTimer.current);
    audio.current?.close();
    audio.current = null;
  }, []);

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
      // Reading a prop pauses the meter: attention is not exploration, and a
      // visitor should never be punished for stopping to listen to the mug.
      if (!dialogueRef.current) state.hype = Math.max(12, state.hype - 1.1);
      const speed = engineRef.current?.state().speed || 0;
      setHype(Math.round(state.hype));
      setVitals((current) => {
        const gear = engineRef.current?.state().gear || 1;
        const rpm = engineRef.current?.state().rpm || 0;
        const kmh = Math.round(speed * 3.6);
        return current.speed === kmh && current.gear === gear && Math.abs(current.rpm - rpm) < 40
          ? current
          : { speed: kmh, gear, rpm };
      });
    }, 250);
    return () => clearInterval(id);
  }, []);

  const say = useCallback((message) => {
    setNote(message);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 3400);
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
        backRef.current?.();
        return;
      }
      const target = event.target instanceof HTMLElement ? event.target : null;
      const onControl = target?.closest("button, a, input, textarea, select, [contenteditable='true']");
      if (onControl && key !== "e") return;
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
        // Camera cycle, and only in the car: there is nothing to change on foot.
        if (world.current.car.active) {
          const next = ((state.car.camera || 0) + 1) % 3;
          state.car.camera = next;
          play("click");
        }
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
      if (document.pointerLockElement === element) state.dir += event.movementX * 0.0026;
      else if (state.touch !== null) state.dir += (event.clientX - state.touch) * 0.004;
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
      // PSX tick: the world steps at 20fps (12 under reduced motion); the
      // frame between steps is the canvas simply being upscaled.
      const step = state.reduce ? 84 : 50;
      if (now - last < step) return;
      const dt = Math.min((now - last) / 1000, 0.2);
      last = now;
      state.time += dt;

      // A jump is a short arc that always lands, and a crouch is a lower eye
      // and a shorter stride — the two things a Doom-era room let you do with
      // the thumb that is not steering.
      state.up = Math.max(0, state.up - dt * 3.2);
      let forward = (state.keys.w || state.keys.arrowup ? 1 : 0) - (state.keys.s || state.keys.arrowdown ? 1 : 0) - state.move.y;
      let side = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0) + state.move.x;
      const magnitude = Math.hypot(forward, side);
      if (magnitude > 1) { forward /= magnitude; side /= magnitude; }
      let moving;
      let dirX;
      let dirY;

      if (state.car.active) {
        // Driving: the engine integrates the vehicle (gear, boost, drift) and
        // hands back a speed; the room turns that speed into floor metres. The
        // car keeps its own heading so the camera follows the wheels.
        const engine = engineRef.current;
        const handbrake = Boolean(state.keys[" "]) || Boolean(state.keys.spacebar);
        engine?.advance(dt, {
          throttle: Math.max(0, forward),
          brake: Math.max(0, -forward),
          steer: side,
          handbrake,
        });
        const speed = (engine?.state().speed || 0) * CAR_SCALE;
        // Steering authority grows with speed, exactly like a real rack: at a
        // standstill the wheel does nothing.
        state.car.dir += side * dt * (0.7 + Math.min(2.1, Math.abs(speed) * 2.4));
        const nx = state.car.x + Math.cos(state.car.dir) * speed * dt;
        const ny = state.car.y + Math.sin(state.car.dir) * speed * dt;
        const blocked = solid(nx, state.car.y) || solid(state.car.x, ny);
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
        const speed = (state.crouch ? 1.25 : 2.1) * dt;
        const turn = (state.keys.arrowright ? 1 : 0) - (state.keys.arrowleft ? 1 : 0);
        state.dir += turn * 2.2 * dt;
        dirX = Math.cos(state.dir);
        dirY = Math.sin(state.dir);
        moving = Math.abs(forward) + Math.abs(side) > 0.02;
        if (moving) {
          const nx = state.x + (dirX * forward - dirY * side * 0.7) * speed;
          const ny = state.y + (dirY * forward + dirX * side * 0.7) * speed;
          // Slide along the wall rather than stop dead at it.
          if (!solid(nx, state.y)) state.x = nx;
          if (!solid(state.x, ny)) state.y = ny;
          state.walk += speed;
          if (state.walk >= state.nextStep) {
            state.nextStep = state.walk + 0.82;
            play("step");
          }
        }
        state.bob = moving && !state.reduce ? Math.sin(state.walk * 6) * 2 : 0;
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
      draw();
      drawMap(state);
      const demoted = engineRef.current?.pace(performance.now() - drawStart);
      if (demoted) {
        setQuality(demoted.tier);
        state.quality = demoted.tier;
        say(`Frame budget missed: dropped to ${demoted.label}.`);
      }
      // Framerate is measured, not asserted: this is the number the badge shows
      // and the reason the badge is honest about a slow phone.
      const watch = frames.current;
      watch.count += 1;
      if (!watch.since) watch.since = now;
      if (now - watch.since >= 1000) {
        const measured = Math.round((watch.count * 1000) / (now - watch.since));
        watch.count = 0;
        watch.since = now;
        setFps(measured);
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
        const facing = (dx * dirX + dy * dirY) / (dist || 1);
        if (facing > bestScore) { bestScore = facing; best = prop; }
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
    if (prop.action === "boot") router.push("/os/desktop/?from=room");
    else if (prop.action === "specs") router.push("/os/desktop/?win=specs");
    else if (prop.action === "memes") router.push("/os/desktop/?win=skullmug");
    else if (prop.action === "games") router.push("/os/desktop/?win=nightrun");
    else if (prop.action === "wmmtd") router.push("/os/desktop/?win=wmmtd");
    else if (prop.action === "arena") router.push("/os/desktop/?win=arena");
    else if (prop.action === "clash") router.push("/os/desktop/?win=clash");
    else if (prop.action === "avante") router.push("/work/avante/");
    else if (prop.action === "stream") {
      const next = !world.current.stream;
      world.current.stream = next;
      setStream(next);
      say(next
        ? "Scene switched. The mic is live, the light is red, and ShyBot sits up."
        : "Scene off air. The room is a room again.");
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

  const togglePsx = () => {
    const next = !world.current.psx;
    world.current.psx = next;
    setPsx(next);
    try { localStorage.setItem("shycodelix.room.fx", next ? "on" : "off"); } catch {}
    play("click");
  };

  const toggleBob = () => {
    const next = !world.current.bobOn;
    world.current.bobOn = next;
    if (!next) world.current.bob = 0;
    setBobOn(next);
    try { localStorage.setItem("shycodelix.room.bob", next ? "on" : "off"); } catch {}
    play("click");
  };

  const toggleSound = () => {
    const next = !world.current.sound;
    world.current.sound = next;
    setSound(next);
    try { localStorage.setItem("shycodelix.sound", next ? "on" : "off"); } catch {}
    if (next) primeSound();
  };

  function draw() {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const state = world.current;
    const dirX = Math.cos(state.dir);
    const dirY = Math.sin(state.dir);
    const planeX = -dirY * 0.75;
    const planeY = dirX * 0.75;
    // The eye drops into the car: three texels, but it is what makes the room
    // read as a street from a driver's seat instead of a person's height.
    // Three framings, the same three a cabinet offers: chase, hood, bumper.
    const camera = state.car.camera || 0;
    const crouch = state.car.active ? [10, 16, 22][camera] : state.crouch ? 14 : 0;
    const horizon = Math.floor(H / 2 + (state.bobOn ? state.bob : 0) - state.up * 7 + crouch);
    const tier = TIERS[state.quality] || TIERS.high;

    // The room is lit now: a cool ceiling wash, a warm bounce off the floor,
    // and the window's dusk bleeding in from the west wall. Two gradients do
    // more for the picture than another thousand polygons would.
    // Two rooms' worth of light: the penthouse is warm and close, the block is
    // cold and wet. The threshold is the doorway, and crossing it changes the
    // wash, which is the cheapest way to sell an indoor-to-outdoor move.
    const outside = state.y > 7;
    const ceiling = context.createLinearGradient(0, 0, 0, horizon || 1);
    if (outside) {
      ceiling.addColorStop(0, "#05070f");
      ceiling.addColorStop(0.6, "#0a1020");
      ceiling.addColorStop(1, "#16233d");
    } else {
      ceiling.addColorStop(0, "#080b14");
      ceiling.addColorStop(0.72, "#131024");
      ceiling.addColorStop(1, "#241a2e");
    }
    context.fillStyle = ceiling;
    context.fillRect(0, 0, W, horizon);
    const floor = context.createLinearGradient(0, horizon, 0, H);
    if (outside) {
      floor.addColorStop(0, "#1a2333");
      floor.addColorStop(0.5, "#101722");
      floor.addColorStop(1, "#070a10");
    } else {
      floor.addColorStop(0, "#2a1f1a");
      floor.addColorStop(0.55, "#1b1618");
      floor.addColorStop(1, "#0d0c12");
    }
    context.fillStyle = floor;
    context.fillRect(0, horizon, W, H - horizon);
    // Wet asphalt picks up the neon: one warm reflection band down the street.
    if (outside) {
      const wet = context.createLinearGradient(0, horizon, 0, H);
      wet.addColorStop(0, "rgba(255,122,26,0.14)");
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
      let mapX = Math.floor(state.x);
      let mapY = Math.floor(state.y);
      const deltaX = Math.abs(1 / (rayX || 1e-9));
      const deltaY = Math.abs(1 / (rayY || 1e-9));
      const stepX = rayX < 0 ? -1 : 1;
      const stepY = rayY < 0 ? -1 : 1;
      let sideX = (rayX < 0 ? state.x - mapX : mapX + 1 - state.x) * deltaX;
      let sideY = (rayY < 0 ? state.y - mapY : mapY + 1 - state.y) * deltaY;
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
      const haze = tier.fog ? Math.min(0.42, perp / 18) : 0;
      const near = Math.min(1, 2.4 / Math.max(0.6, perp));
      const shade = Math.max(0.3, Math.min(1, (1.02 - perp / 11) * (0.86 + near * 0.22)) - haze) + (side ? -0.07 : 0) + dither;

      if (type === "2") {
        // The window: night, a skyline band, apartment lights, a neon
        // billboard and blocky cars.
        let wallX = side === 0 ? state.y + perp * rayY : state.x + perp * rayX;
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
        const surface = (side === 0 ? state.y + perp * rayY : state.x + perp * rayX) % 1;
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
        const surface = (side === 0 ? state.y + perp * rayY : state.x + perp * rayX) % 1;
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
      const sx = prop.x - state.x;
      const sy = prop.y - state.y;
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
    const scale = (size - 14) / Math.max(MAP[0].length, MAP.length);

    context.clearRect(0, 0, size, size);
    context.save();
    context.beginPath();
    context.arc(radius, radius, radius - 1, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = "#060910";
    context.fillRect(0, 0, size, size);

    context.translate(radius, radius);
    context.rotate(-state.dir - Math.PI / 2);
    context.translate(-state.x * scale, -state.y * scale);

    MAP.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell === "0") return;
        context.fillStyle = cell === "2" ? "rgba(56,120,190,0.5)" : "rgba(120,132,160,0.32)";
        context.fillRect(x * scale, y * scale, scale, scale);
        context.strokeStyle = "rgba(150,170,200,0.22)";
        context.lineWidth = 0.6;
        context.strokeRect(x * scale, y * scale, scale, scale);
      });
    });

    for (const prop of PROPS) {
      if (prop.id === "bot") continue;
      const colour = BLIPS[prop.id];
      if (!colour) continue;
      context.fillStyle = colour;
      context.beginPath();
      context.arc(prop.x * scale, prop.y * scale, prop.id === "coupe" ? 2.6 : 1.7, 0, Math.PI * 2);
      context.fill();
    }
    const botProp = PROPS.find((prop) => prop.id === "bot");
    context.fillStyle = "#39d353";
    context.beginPath();
    context.arc(botProp.x * scale, botProp.y * scale, 1.8, 0, Math.PI * 2);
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
    const state = world.current;
    state.radio = (state.radio + 1) % STATIONS.length;
    setRadio(state.radio);
    play("click");
  };

  const setTier = (next) => {
    if (!TIERS[next]) return;
    world.current.quality = next;
    setQuality(next);
    engineRef.current?.setTier(next);
    try { localStorage.setItem("shycodelix.room.quality", next); } catch {}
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
    if (!solid(outX, outY)) {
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

  // The clock decides the light description; the district is on GMT+8 and the
  // banner says so rather than pretending everyone is on the visitor's clock.
  const hour = Number(clock.slice(0, 2));
  const phase = Number.isFinite(hour)
    ? hour >= 19 || hour < 5 ? "NIGHT" : hour < 7 ? "DAWN" : hour < 17 ? "DAY" : "DUSK"
    : "NIGHT";
  const stars = Math.max(0, Math.min(5, Math.round(hype / 20)));

  const dialogueLine = dialogue ? dialogue.prop.lines[dialogue.at].slice(0, dialogue.chars) : "";
  return (
    <main
      id="content"
      data-skip-target
      tabIndex={-1}
      className="rw"
      data-aim={prompt ? "on" : "off"}
      /* The room leans while something is talking, and rights itself when the
         dialogue closes. */
      data-dutch={dialogue ? "true" : undefined}
    >
      <h1 className="sr-only">Walk the creator room</h1>
      <p className="sr-only" role="status" aria-live="polite">
        {driving
          ? `In the coupe, ${CAMERAS[world.current.car.camera || 0]} camera, gear ${vitals.gear}, ${vitals.speed} kilometres per hour.`
          : "On foot in the penthouse studio."}
      </p>
      <ul className="sr-only">
        {PROPS.filter((prop) => prop.id !== "bot").map((prop) => (
          <li key={prop.id}>{prop.label}</li>
        ))}
      </ul>
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="rw-view"
        role="img"
        aria-label={touchUi
          ? "The creator room at night. Use the movement stick to walk, the look stick to turn, and Use to interact."
          : "The creator room at night. WASD or the arrows to move, the mouse to look, E to use what is in front of you, and Escape to leave."}
        tabIndex={0}
      />
      <i className="rw-reticle" aria-hidden="true" />
      <p className="rw-hint">{touchUi ? "Move · Look · Use · Jump" : "WASD walk · mouse look · [E] use · Space jump · C crouch · Esc step back"}</p>

      {/* The district HUD. Corner cards, translucent, readable over a moving
          picture: where you are, when it is, how hot the room is, and what is
          on the radio. */}
      <div className="rw-hud">
        <div className="rw-card rw-district">
          <p className="rw-card-label">PENTHOUSE STUDIO</p>
          <p className="rw-card-sub">MANDAUE · BAYSHORE DISTRICT</p>
        </div>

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
            aria-label="Heading-up radar: streets, colour-coded blips for the desk, the arcade, the arena, the lane, the studio and the mug, ShyBot in green, and the coupe when you are in it."
          />
        </div>

        <div className="rw-card rw-hype">
          <p className="rw-card-label">HYPE</p>
          <span className="rw-hype-bar" aria-hidden="true"><i style={{ width: `${hype}%` }} /></span>
          <p className="rw-card-sub">
            <span aria-hidden="true">{"★".repeat(stars)}{"☆".repeat(5 - stars)}</span> {hype}%
          </p>
        </div>

        <div className="rw-side">
          <div className="rw-card rw-radio">
            <button type="button" onClick={cycleRadio}>RADIO · {STATIONS[radio].name}</button>
            <p className="rw-card-sub">
              {driving
                ? `GEAR ${vitals.gear} · ${vitals.speed} KM/H`
                : `ON FOOT · ${fps} FPS · STREAM ${stream ? "LIVE" : "OFF"}`}
            </p>
          </div>
          <label className="rw-card rw-quality">
            <span className="rw-card-label">QUALITY</span>
            <select value={quality} onChange={(event) => setTier(event.target.value)}>
              {Object.entries(TIERS).map(([id, value]) => (
                <option key={id} value={id}>{value.label}</option>
              ))}
            </select>
          </label>
          <div className="rw-actions">
            {driving ? (
              <button type="button" className="rw-btn" onClick={toggleVehicle}>Exit coupe</button>
            ) : (
              <button type="button" className="rw-btn" onClick={() => router.push("/os")}>Step back</button>
            )}
            <button type="button" className="rw-btn" onClick={() => router.push("/os/desktop/?from=room")}>Boot OS</button>
            <button type="button" className="rw-btn" onClick={() => router.push("/os/desktop/?win=studio")}>Avante Studio</button>
            <button type="button" className="rw-btn" onClick={() => router.push("/")}>Reader mode</button>
            <button type="button" className="rw-btn" aria-pressed={sound} onClick={toggleSound}>Sound {sound ? "on" : "off"}</button>
            <button
              type="button"
              className="rw-btn"
              aria-pressed={psx}
              onClick={togglePsx}
              title="Optional: PS1 texture slide and vertex snapping"
            >
              PSX {psx ? "on" : "off"}
            </button>
            <button type="button" className="rw-btn" aria-pressed={bobOn} onClick={toggleBob}>Bob {bobOn ? "on" : "off"}</button>
          </div>
        </div>
      </div>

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
    </main>
  );
}

// Palette, matching app/sprites.js, so the props wear the same colours.
const PAL = {
  k: "#1E1633", o: "#FF7A1A", b: "#CFE0F7", l: "#D9CFF7", w: "#FFFFFF",
  y: "#FFD76A", a: "#D2AE37", r: "#E5484D", s: "#F0C2A0", n: "#39D353",
  c: "#0B0B10", d: "#8A8578",
};
