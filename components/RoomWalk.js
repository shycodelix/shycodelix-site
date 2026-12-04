"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { icons, skull } from "../app/sprites";

/* ---------------------------------------------------------------------------
   RoomWalk — the lab as a first-person PS1 room.

   A canvas raycaster at 320×200, nearest-neighbour upscaled: the technique the
   era actually used, with no 3D dependency and no bundle the reader pays for.
   Movement is bounded by the room's own map; every prop answers [E] and lands
   in the desktop OS or the reader. Nothing here touches TOOLS/ — the workbench
   is only ever reached by walking to the monitor and booting the OS.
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

const PROPS = [
  { id: "monitor", x: 7.5, y: 1.7, label: "BOOT SHYCODELIX OS", action: "boot", art: icons.monitor },
  { id: "tower", x: 4.5, y: 1.7, label: "INSPECT RIG", action: "specs", art: icons.tower },
  { id: "mug", x: 10.5, y: 2.4, label: "PONDER THE MUG", action: "ponder", art: skull },
  { id: "tv", x: 13.0, y: 6.3, label: "TUNE SKULLMUG_TV.EXE", action: "memes", art: icons.block },
  { id: "arcade", x: 2.0, y: 6.3, label: "PLAY NIGHT_RUN.EXE", action: "games", art: icons.trophy },
  { id: "mic", x: 5.5, y: 6.3, label: "ABOUT THE STREAM", action: "about", art: icons.term },
  { id: "door", x: 15.0, y: 3.5, label: "EXIT DOOR [LOCKED — TOUCH GRASS DLC]", action: "door", art: icons.danger },
];

const LINES = [
  "Forty-one polygons, and one of them is the handle.",
  "I have held every stream you ever clipped. Nobody clipped me.",
  "You keep filling me with coffee I cannot drink.",
  "The keyboard is the load-bearing prop. It knows.",
  "Ponder somewhere else. I was mid-thought.",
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
  const world = useRef({
    x: 8, y: 6.5, dir: -Math.PI / 2, keys: {}, bob: 0, walk: 0, time: 0,
    touch: null, reduce: false,
  });
  const [prompt, setPrompt] = useState(null);
  const [note, setNote] = useState("");
  const [dialogue, setDialogue] = useState(null);

  // Movement and looking never re-render: the loop reads them from the ref.
  useEffect(() => {
    const element = canvas.current;
    if (!element) return undefined;
    const state = world.current;
    state.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onKey = (down) => (event) => {
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        state.keys[key] = down;
      }
      if (down && (key === "e" || key === "x" || key === "enter")) {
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
    element.addEventListener("pointerdown", pressed);
    element.addEventListener("pointermove", moved);
    window.addEventListener("pointerup", released);
    const click = () => element.requestPointerLock?.().catch?.(() => {});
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

      const speed = 2.1 * dt;
      const forward = (state.keys.w || state.keys.arrowup ? 1 : 0) - (state.keys.s || state.keys.arrowdown ? 1 : 0);
      const side = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0);
      const turn = (state.keys.arrowright ? 1 : 0) - (state.keys.arrowleft ? 1 : 0);
      state.dir += turn * 2.2 * dt;
      const dirX = Math.cos(state.dir);
      const dirY = Math.sin(state.dir);
      const moving = forward || side;
      if (moving) {
        const nx = state.x + (dirX * forward - dirY * side * 0.7) * speed;
        const ny = state.y + (dirY * forward + dirX * side * 0.7) * speed;
        // Slide along the wall rather than stop dead at it.
        if (!solid(nx, state.y)) state.x = nx;
        if (!solid(state.x, ny)) state.y = ny;
        state.walk += speed;
      }
      state.bob = moving && !state.reduce ? Math.sin(state.walk * 6) * 2 : 0;

      draw();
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
  }, []);

  // The actions land in the OS or the reader; the mug talks to you here.
  const act = (prop) => {
    if (!prop) return;
    if (prop.action === "boot") router.push("/os/desktop/");
    else if (prop.action === "specs") router.push("/os/desktop/?win=specs");
    else if (prop.action === "memes") router.push("/os/desktop/?win=skullmug");
    else if (prop.action === "games") router.push("/os/desktop/?win=games");
    else if (prop.action === "about") router.push("/#about");
    else if (prop.action === "door") {
      setNote("Locked. The DLC is grass; go touch some, then come back.");
      setTimeout(() => setNote(""), 3200);
    } else if (prop.action === "ponder") {
      setDialogue({ at: 0, chars: 0 });
    }
  };

  // The mug's typewriter: E completes the line, then moves on, then lets go.
  const advance = () => {
    setDialogue((current) => {
      if (!current) return null;
      const line = LINES[current.at];
      if (line.length > current.chars) return { ...current, chars: line.length };
      if (current.at + 1 < LINES.length) return { at: current.at + 1, chars: 0 };
      setNote("The mug approves of the pondering. It says nothing else.");
      setTimeout(() => setNote(""), 3200);
      return null;
    });
  };

  // Refs so the key handler sees the prompt and dialogue without re-binding.
  const promptRef = useRef(null);
  const dialogueRef = useRef(null);
  const actRef = useRef(null);
  const advanceRef = useRef(null);
  promptRef.current = prompt;
  dialogueRef.current = dialogue;
  actRef.current = act;
  advanceRef.current = advance;

  // The typewriter ticks on its own clock and reads the dialogue through the
  // ref, so the interval is set once and never re-bound per glyph.
  useEffect(() => {
    const id = setInterval(() => {
      const current = dialogueRef.current;
      if (!current) return;
      const line = LINES[current.at];
      if (line.length > current.chars) setDialogue({ ...current, chars: current.chars + 1 });
    }, 34);
    return () => clearInterval(id);
  }, []);

  function draw() {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const state = world.current;
    const dirX = Math.cos(state.dir);
    const dirY = Math.sin(state.dir);
    const planeX = -dirY * 0.75;
    const planeY = dirX * 0.75;
    const horizon = Math.floor(H / 2 + state.bob);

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
      const lineH = Math.floor(H / perp);
      const top = horizon - Math.floor(lineH / 2);
      const dither = (col % 2) * 0.09;
      const shade = Math.max(0.34, Math.min(1, 1.15 - perp / 9)) + (side ? -0.08 : 0) + dither;

      if (type === "2") {
        // The window: night, a skyline band, and lit rooms that change.
        let wallX = side === 0 ? state.y + perp * rayY : state.x + perp * rayX;
        wallX -= Math.floor(wallX);
        context.fillStyle = tone("#101a30", shade);
        context.fillRect(col, top, 1, lineH);
        context.fillStyle = tone("#1c2c4c", shade);
        context.fillRect(col, top + Math.floor(lineH * 0.35), 1, Math.floor(lineH * 0.3));
        const lit = (Math.floor(wallX * 24) * 7 + Math.floor(state.time * 2)) % 6 === 0;
        if (lit) {
          context.fillStyle = tone("#ffd76a", shade);
          context.fillRect(col, top + Math.floor(lineH * 0.42), 1, Math.max(1, Math.floor(lineH * 0.06)));
        }
      } else {
        context.fillStyle = tone("#4a3f30", shade);
        context.fillRect(col, top, 1, lineH);
        context.fillStyle = tone("#2c2418", shade);
        context.fillRect(col, top, 1, 2);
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
      const screenX = Math.floor((W / 2) * (1 + lateral / depth));
      const size = Math.floor(Math.abs(H / depth) * 0.55);
      const bottom = horizon + Math.floor(H / (2 * depth));
      const left = screenX - Math.floor(size / 2);
      const top = bottom - size;
      const shade = Math.max(0.4, Math.min(1, 1.1 - depth / 9));
      const rows = prop.art.trim().split("\n");
      const cell = size / rows.length;
      rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          const fill = ch !== "." && ch !== " " ? PAL[ch] : null;
          if (!fill) return;
          context.fillStyle = tone(fill, shade);
          context.fillRect(Math.floor(left + x * cell), Math.floor(top + y * cell), Math.ceil(cell), Math.ceil(cell));
        });
      });
    }
  }

  const line = dialogue ? LINES[dialogue.at].slice(0, dialogue.chars) : "";
  return (
    <div className="rw">
      <canvas ref={canvas} width={W} height={H} className="rw-view" role="img" aria-label="The creator room, walked in first person. WASD or the arrows to move, the mouse to look, E to use what is in front of you." tabIndex={0} />
      <i className="rw-reticle" aria-hidden="true" />
      <p className="rw-hint">WASD walk · mouse look · [E] use · Esc step back</p>
      {prompt && (
        <p className="rw-prompt" role="status">
          <b>[E]</b> {prompt.label}
        </p>
      )}
      {dialogue && (
        <div className="rw-dialog" role="group" aria-label="The skull mug, speaking">
          <p>{line}<span className="rw-caret" aria-hidden="true">▌</span></p>
          <button type="button" onClick={advance}>{LINES[dialogue.at].length > dialogue.chars ? "Skip" : "Next"}</button>
        </div>
      )}
      {note && <p className="rw-note" role="status">{note}</p>}
      <div className="rw-touch">
        <button
          type="button"
          className="rw-walk"
          onPointerDown={() => { world.current.keys.w = true; }}
          onPointerUp={() => { world.current.keys.w = false; }}
          onPointerLeave={() => { world.current.keys.w = false; }}
        >
          Walk (hold)
        </button>
        <button type="button" className="rw-back" onClick={() => router.push("/os")}>Step back from the room</button>
      </div>
      <button type="button" className="rw-esc" onClick={() => router.push("/os")}>Step back (Esc)</button>
    </div>
  );
}

// Palette, matching app/sprites.js, so the props wear the same colours.
const PAL = {
  k: "#1E1633", o: "#FF7A1A", b: "#CFE0F7", l: "#D9CFF7", w: "#FFFFFF",
  y: "#FFD76A", a: "#D2AE37", r: "#E5484D", s: "#F0C2A0", n: "#39D353",
  c: "#0B0B10", d: "#8A8578",
};
