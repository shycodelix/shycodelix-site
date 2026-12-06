"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { icons, skull, bot } from "../app/sprites";
import { createEngine } from "./Chiptune";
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
const MAP = [
  "1111122111111111",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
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
  { id: "arena", x: 1.4, y: 8.4, label: "BOOT AVANTE_ARENA.EXE", action: "arena", art: icons.star },
  { id: "clash", x: 4.6, y: 8.4, label: "BOOT LANE_CLASH.EXE", action: "clash", art: icons.block },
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
  { id: "door", x: 15.0, y: 3.5, label: "EXIT DOOR", action: "locked", art: icons.danger, speaker: "THE DOOR", lines: [
    "LOCKED — TOUCH GRASS DLC NOT INSTALLED.",
    "The purchase screen closed in 2003. Try the grass window on the desktop.",
  ] },
];

const W = 320;
const H = 200;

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
    reduce: false, sound: false, psx: true, bobOn: true,
    up: 0, crouch: false, botT: 0, stream: false,
  });
  const [prompt, setPrompt] = useState(null);
  const [note, setNote] = useState("");
  const [dialogue, setDialogue] = useState(null);
  const [sound, setSound] = useState(false);
  const [touchUi, setTouchUi] = useState(false);
  // The two switches the era had no name for yet: the texture wobble and the
  // step bounce. Both are on by default because they are the point, and both
  // are remembered, because a visitor who turned the wobble off meant it.
  const [psx, setPsx] = useState(true);
  const [bobOn, setBobOn] = useState(true);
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
    } catch {}
    const nextPsx = fx !== "off";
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
        state.up = 1;
        primeSound();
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
      const speed = (state.crouch ? 1.25 : 2.1) * dt;
      let forward = (state.keys.w || state.keys.arrowup ? 1 : 0) - (state.keys.s || state.keys.arrowdown ? 1 : 0) - state.move.y;
      let side = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0) + state.move.x;
      const magnitude = Math.hypot(forward, side);
      if (magnitude > 1) { forward /= magnitude; side /= magnitude; }
      const turn = (state.keys.arrowright ? 1 : 0) - (state.keys.arrowleft ? 1 : 0);
      state.dir += turn * 2.2 * dt;
      const dirX = Math.cos(state.dir);
      const dirY = Math.sin(state.dir);
      const moving = Math.abs(forward) + Math.abs(side) > 0.02;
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

      // ShyBot patrols the room's south side on two slow clocks — a closed
      // loop in open floor, so it never walks through a wall.
      state.botT += state.reduce ? 0 : dt;
      const botProp = PROPS.find((prop) => prop.id === "bot");
      botProp.x = 11.8 + Math.sin(state.botT * 0.42) * 1.4;
      botProp.y = 5.6 + Math.cos(state.botT * 0.31) * 1.0;

      draw();
      drawMap(state);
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
      // The nearest prop that is roughly where the visitor is looking.
      let best = null;
      let bestScore = 0.72;
      for (const prop of PROPS) {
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
    const crouch = state.crouch ? 14 : 0;
    const horizon = Math.floor(H / 2 + (state.bobOn ? state.bob : 0) - state.up * 7 + crouch);

    context.fillStyle = "#0c0b10";
    context.fillRect(0, 0, W, horizon);
    context.fillStyle = "#221c14";
    context.fillRect(0, horizon, W, H - horizon);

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
      const dither = (col % 2) * 0.09;
      const shade = Math.max(0.34, Math.min(1, 1.15 - perp / 9)) + (side ? -0.08 : 0) + dither;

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
    }).filter((item) => item.depth > 0.2).sort((a, b) => b.depth - a.depth);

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
  }

  // The radar: the room's walls, every prop and the visitor's own cone, drawn
  // small enough to read in a glance rather than studied.
  function drawMap(state) {
    const element = map.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const scale = element.width / MAP[0].length;
    context.fillStyle = "#0b0b12";
    context.fillRect(0, 0, element.width, element.height);
    MAP.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell === "0") return;
        context.fillStyle = cell === "2" ? "#26406b" : "#3a3348";
        context.fillRect(x * scale, y * scale, scale, scale);
      });
    });
    for (const prop of PROPS) {
      if (prop.id === "bot") continue;
      context.fillStyle = prop.id === "door" ? "#e5484d" : "#ffd76a";
      context.fillRect(prop.x * scale - 1, prop.y * scale - 1, 2, 2);
    }
    // The bot: a dot that moves, which is the point of it.
    const botProp = PROPS.find((prop) => prop.id === "bot");
    context.fillStyle = "#39d353";
    context.fillRect(botProp.x * scale - 1, botProp.y * scale - 1, 2, 2);
    // The visitor: a dot and the direction it faces.
    const px = state.x * scale;
    const py = state.y * scale;
    context.fillStyle = "#ffffff";
    context.fillRect(px - 1.5, py - 1.5, 3, 3);
    context.strokeStyle = "rgba(255, 255, 255, 0.85)";
    context.beginPath();
    context.moveTo(px, py);
    context.lineTo(px + Math.cos(state.dir) * 7, py + Math.sin(state.dir) * 7);
    context.stroke();
  }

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

      <div className="rw-top-controls">
        <p className="rw-badge" role="status">
          {/* The badge is the room's memory card: which room, how fast it is
              drawing, and whether the stream is on. */}
          <span>ROOM 03_LAB</span>
          <span>{fps} FPS</span>
          <span>STREAM {stream ? "LIVE" : "OFF"}</span>
        </p>
        <div className="rw-buttons">
          <button type="button" className="rw-btn" onClick={() => router.push("/os")}>Step back</button>
          <button type="button" className="rw-btn" onClick={() => router.push("/")}>Reader</button>
          <button type="button" className="rw-btn" onClick={() => router.push("/os/desktop/?from=room")}>Boot OS</button>
          <button type="button" className="rw-btn" aria-pressed={sound} onClick={toggleSound}>Sound {sound ? "on" : "off"}</button>
          <button
            type="button"
            className="rw-btn"
            aria-pressed={psx}
            onClick={togglePsx}
            title="PS1 texture slide and vertex snapping"
          >
            PSX {psx ? "on" : "off"}
          </button>
          <button type="button" className="rw-btn" aria-pressed={bobOn} onClick={toggleBob}>Bob {bobOn ? "on" : "off"}</button>
        </div>
        <canvas
          ref={map}
          className="rw-map"
          width={80}
          height={40}
          role="img"
          aria-label="Mini-map of the room: walls, the props in amber, ShyBot in green, and your position facing forward."
        />
      </div>

      {prompt && (
        <p className="rw-prompt" role="status">
          <b>[E]</b> {prompt.label}
        </p>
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
