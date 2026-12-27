"use client";
/* Room 03 — the streamer room, finished on the five MengTo skills in
   docs/room07-skills/ (MIT). One three.js scene, one module, and the rules
   themselves in lib/room07/skills.js where they can be tested.

   Speed is still the brief: every static surface is merged into ONE mesh with
   baked vertex colour and a MeshBasicMaterial (no lights, no shadow maps, no
   post stack). Books and cartridges are two InstancedMeshes, the door is one
   more mesh so a click can be stopped by it, and the console screen and the
   station sign are two CanvasTextures. Six draw calls, no per-frame
   allocation.

   Everything is usable without a mouse: five buttons (44 px, on the phone too)
   and one key each, a spread you turn with the arrow keys, and a cartridge you
   turn with the arrow keys and put back with Back. Motion is never reduced. */

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import styles from "./Room07.module.css";
import {
  ACCENT, CARTRIDGES, SLOTS, CONSOLES, CABLES, CONTROLS, TARGET_PX,
  pick, leafAt, lifted, turned, signAt, bakeLight, LAMPS,
  SIGN_ROWS, LIGHTS, ROUTE, routeAt, cableSegments, signCells, pixelRatioFor,
} from "../../lib/room07/skills.js";
import { enterFullscreen, exitFullscreen, isFullscreen, loadDisplay, nextDisplay, saveDisplay, shownDisplay } from "../../lib/desktop/display.js";
import Arcade from "./Arcade";

const BOOKS = [
  {
    title: "NIGHT SHIFT",
    spreads: [
      { left: { head: "The desk", body: "A receiver tuned to the 23:40. The needle sits where the train is loudest, and the room hums with it." }, right: { head: "The window", body: "Platform light lands on the sill and on the books, in that order." } },
      { left: { head: "Kanda", body: "The last train leaves at 00:06. The sign above the bed keeps the time, so nobody looks at a phone." }, right: { head: "The receiver", body: "Four presets, one dead. The dead one is where the good station used to be." } },
    ],
  },
  {
    title: "KANDA, 02:14",
    spreads: [
      { left: { head: "Two coats", body: "One on the hook, one over the chair. The room is smaller than it looks when both are in it." }, right: { head: "The shelf", body: "Three cartridges, two consoles, one cable that never gets put away." } },
      { left: { head: "Signal", body: "The aerial is a coat hanger. It works, and nobody here is surprised." }, right: { head: "After", body: "Off air at 02:40. The sign keeps glowing for the walk back." } },
    ],
  },
  {
    title: "PLATFORM 3",
    spreads: [
      { left: { head: "Five objects", body: "Lamp, sign, monitor, receiver, door. Everything else is the room holding them." }, right: { head: "One light", body: "The service tube is warm on purpose. The platform is cool on purpose." } },
      { left: { head: "Route", body: "Doorway, aisle, chair, desk. Two metres and a bit, and the chair is off-axis so the sitting lands right." }, right: { head: "Return", body: "The way back is the same way. Nothing blocks it." } },
    ],
  },
  {
    title: "ROOM 03",
    spreads: [
      { left: { head: "On air", body: "The room where the stream starts. A book, a cartridge, a console, a sign." }, right: { head: "Off air", body: "The room where it ends. The lamp stays on for a while." } },
      { left: { head: "Built from", body: "Five skills: the room, the books, the cartridges, the consoles, the sign." }, right: { head: "Kept", body: "The codes are MIT, the look is ours: black and white, one accent, the room's own light." } },
    ],
  },
];
const TINTS = [0x2b2b28, 0xc9c2b0, 0x6f6a5f, 0xfe3c01];
const ROOM = { w: 4.2, d: 3.6, h: 2.7 };

function buildShell() {
  const pos = [];
  const col = [];
  const idx = [];
  const push = (x, y, z, c) => { pos.push(x, y, z); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; };
  /* The room's light is baked, not lit: the same six face tilts as before give
     the shape, and bakeLight() adds the warm tube on the right and the cool
     window on the left. No light object, no shadow map, no extra draw. The
     numbers are in docs/streamer-room-mengto.md. */
  const lit = (x, y, z, base, k) => bakeLight(x, y, z, base, LAMPS, k);

  function boxAt(cx, cy, cz, sx, sy, sz, base) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const faces = [0.72, 0.62, 1.0, 0.35, 0.86, 0.5];
    for (const k of faces) {
      const v = [
        push(cx - hx, cy - hy, cz + hz, lit(cx - hx, cy - hy, cz + hz, base, k)),
        push(cx + hx, cy - hy, cz + hz, lit(cx + hx, cy - hy, cz + hz, base, k)),
        push(cx + hx, cy + hy, cz + hz, lit(cx + hx, cy + hy, cz + hz, base, k)),
        push(cx - hx, cy + hy, cz + hz, lit(cx - hx, cy + hy, cz + hz, base, k)),
        push(cx - hx, cy - hy, cz - hz, lit(cx - hx, cy - hy, cz - hz, base, k)),
        push(cx + hx, cy - hy, cz - hz, lit(cx + hx, cy - hy, cz - hz, base, k)),
        push(cx + hx, cy + hy, cz - hz, lit(cx + hx, cy + hy, cz - hz, base, k)),
        push(cx - hx, cy + hy, cz - hz, lit(cx - hx, cy + hy, cz - hz, base, k)),
      ];
      idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
      idx.push(v[5], v[4], v[7], v[5], v[7], v[6]);
      idx.push(v[4], v[0], v[3], v[4], v[3], v[7]);
      idx.push(v[1], v[5], v[6], v[1], v[6], v[2]);
      idx.push(v[3], v[2], v[6], v[3], v[6], v[7]);
      idx.push(v[4], v[5], v[1], v[4], v[1], v[0]);
    }
  }
  const W = ROOM.w, D = ROOM.d, H = ROOM.h;
  boxAt(0, -0.05, 0, W, 0.1, D, [0.16, 0.12, 0.09]);
  boxAt(0, H + 0.05, 0, W, 0.1, D, [0.07, 0.07, 0.07]);
  boxAt(-W / 2 - 0.05, H / 2, 0, 0.1, H, D, [0.19, 0.18, 0.16]);
  boxAt(W / 2 + 0.05, H / 2, 0, 0.1, H, D, [0.15, 0.14, 0.12]);
  boxAt(0, H / 2, -D / 2 - 0.05, W, H, 0.1, [0.21, 0.19, 0.16]);
  boxAt(0, 0.045, -D / 2 + 0.03, W - 0.12, 0.09, 0.02, [0.08, 0.08, 0.07]);
  boxAt(0.2, 0.002, -0.4, 2.4, 0.01, 1.7, [0.17, 0.14, 0.13]);
  // the cool platform window, and its louvers
  boxAt(-W / 2 + 0.03, 1.55, -0.35, 0.06, 1.6, 2.3, [0.09, 0.09, 0.08]);
  boxAt(-W / 2 + 0.05, 1.55, -0.35, 0.04, 1.4, 2.1, LIGHTS.window.color);
  boxAt(-W / 2 + 0.14, 0.94, -0.35, 0.24, 0.06, 2.2, [0.11, 0.1, 0.09]);
  boxAt(-W / 2 + 0.07, 1.55, -0.35, 0.03, 1.42, 0.04, [0.08, 0.08, 0.07]);
  // the desk, its legs and the chair
  boxAt(0.55, 0.76, -1.5, 1.5, 0.05, 0.62, [0.28, 0.19, 0.14]);
  boxAt(-0.16, 0.38, -1.5, 0.05, 0.76, 0.05, [0.09, 0.09, 0.08]);
  boxAt(1.26, 0.38, -1.5, 0.05, 0.76, 0.05, [0.09, 0.09, 0.08]);
  boxAt(0.55, 0.78, -1.2, 1.52, 0.03, 0.03, [0.55, 0.57, 0.58]);
  boxAt(0.55, 0.45, -0.72, 0.5, 0.06, 0.5, [0.13, 0.12, 0.11]);
  boxAt(0.55, 0.24, -0.72, 0.06, 0.42, 0.06, [0.1, 0.1, 0.09]);
  boxAt(0.55, 0.72, -0.95, 0.5, 0.5, 0.05, [0.14, 0.13, 0.12]);
  // the shelf the books stand on, with a spine rail under the four books
  boxAt(-0.6, 1.28, -1.72, 1.15, 0.032, 0.26, [0.24, 0.17, 0.12]);
  boxAt(-0.6, 1.245, -1.58, 1.08, 0.03, 0.018, [0.62, 0.56, 0.46]);
  // the berth along the left wall: a low frame, quilt and pillow
  boxAt(-1.42, 0.27, 0.45, 1.15, 0.34, 2.1, [0.25, 0.2, 0.17]);
  boxAt(-1.42, 0.47, 0.5, 1.02, 0.1, 1.88, [0.2, 0.23, 0.34]);
  boxAt(-1.42, 0.57, -0.36, 0.78, 0.12, 0.5, [0.56, 0.52, 0.48]);
  boxAt(-1.42, 0.56, 1.0, 0.82, 0.08, 0.5, [0.74, 0.28, 0.18]);
  // the cyberpunk shell: magenta and cyan tubes on the walls, a poster wall
  boxAt(W / 2 - 0.08, 2.08, -0.85, 0.035, 0.055, 1.55, [0.95, 0.18, 0.55]);
  boxAt(-W / 2 + 0.1, 2.32, 0.6, 0.04, 0.045, 1.45, [0.18, 0.78, 0.95]);
  boxAt(1.25, 1.62, -D / 2 + 0.04, 0.42, 0.56, 0.02, [0.1, 0.09, 0.12]);
  boxAt(1.25, 1.72, -D / 2 + 0.055, 0.32, 0.26, 0.015, [0.75, 0.2, 0.52]);
  boxAt(1.25, 1.36, -D / 2 + 0.055, 0.32, 0.03, 0.015, [0.14, 0.7, 0.85]);
  boxAt(-0.7, 1.7, -D / 2 + 0.04, 0.34, 0.44, 0.02, [0.12, 0.1, 0.1]);
  boxAt(-0.7, 1.78, -D / 2 + 0.055, 0.24, 0.18, 0.015, [0.82, 0.65, 0.16]);
  boxAt(0.1, 2.35, 0.2, 0.04, 0.05, 1.2, [0.88, 0.88, 0.82]);
  // the warm service tube, and the desk lamp
  boxAt(1.5, 1.58, -1.3, 0.19, 0.24, 0.19, [0.28, 0.22, 0.16]);
  boxAt(1.5, 1.48, -1.3, 0.07, 0.07, 0.07, LIGHTS.service.color);
  // the monitor the desk screen sits in
  boxAt(0.86, 0.845, -1.62, 0.36, 0.14, 0.3, [0.78, 0.76, 0.7]);
  boxAt(0.86, 0.9, -1.585, 0.3, 0.05, 0.02, [0.06, 0.06, 0.06]);
  // two retro consoles and the CRT, with aged plastic and cables hanging from their sockets
  for (const machine of CONSOLES) {
    const [x, y, z, sx, sy, sz] = machine.body;
    boxAt(x, y, z, sx, sy, sz, machine.tone);
    // Aged ABS is not one flat tone: the lower pan is darker, the top shell has
    // yellowed with age, and the front lip catches the room's light.
    const lower = machine.tone.map((c) => c * 0.72);
    boxAt(x, y - sy * 0.34, z + sz * 0.04, sx * 0.94, sy * 0.3, sz * 0.92, lower);
    const aged = machine.tone.map((c) => Math.min(1, c * 1.07));
    boxAt(x, y + sy * 0.42, z - sz * 0.02, sx * 0.88, sy * 0.14, sz * 0.74, aged);
    if (machine.keys) {
      // a row of keys, so the two machines read differently without a label
      for (let k = 0; k < machine.keys; k += 1) {
        boxAt(x - sx / 2 + 0.02 + k * ((sx - 0.04) / machine.keys), y + sy / 2 + 0.006, z + sz / 2 - 0.03, 0.014, 0.012, 0.02, [0.82, 0.8, 0.75]);
      }
    } else {
      // the CRT: recessed glass, a bezel lip and a status mark
      boxAt(x, y + sy * 0.08, z + sz * 0.49, sx * 0.78, sy * 0.68, 0.012, [0.045, 0.05, 0.055]);
      boxAt(x, y - sy * 0.38, z + sz * 0.4, sx * 0.84, 0.018, 0.012, [0.26, 0.24, 0.2]);
      boxAt(x + sx * 0.32, y + sy * 0.38, z + sz * 0.49, 0.014, 0.014, 0.012, [0.9, 0.86, 0.74]);
    }
  }
  // Cables are chains of thin boxes along each sag, merged into the shell.
  for (const { a, b } of cableSegments(CABLES, 6)) {
    boxAt(
      (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2,
      Math.max(0.012, Math.abs(b.x - a.x)),
      Math.max(0.012, Math.abs(b.y - a.y)),
      Math.max(0.012, Math.abs(b.z - a.z)),
      [0.085, 0.085, 0.085],
    );
  }
  // the door behind the shelf: a lit exit strip marks it as the way out
  boxAt(-1.95, 1.02, -1.06, 0.06, 2.04, 0.86, [0.13, 0.12, 0.11]);
  boxAt(-1.93, 1.02, -1.06, 0.04, 1.92, 0.74, [0.09, 0.085, 0.08]);
  boxAt(-1.88, 2.13, -1.06, 0.04, 0.1, 0.56, [0.18, 0.9, 0.48]);
  boxAt(-1.86, 1.02, -1.6, 0.08, 1.78, 0.08, [0.3, 0.26, 0.2]);
  boxAt(-1.86, 1.02, -0.52, 0.08, 1.78, 0.08, [0.3, 0.26, 0.2]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

/* The sign: three rows of lamps, wiped between labels. `emission` never
   reaches zero, so the housing stays lit while the text changes. The leaving
   row is painted whole first, then the arriving row is clipped under a wipe
   edge that starts a little later on each lamp line. */
function paintSign(g, w, h, frame) {
  const floor = frame.emission;
  g.fillStyle = "#0b0d10"; g.fillRect(0, 0, w, h);
  g.fillStyle = `rgba(244, 234, 209, ${0.55 + floor * 0.45})`;
  g.fillRect(8, 8, w - 16, h - 16);
  const cells = signCells(frame);
  const lamps = [
    { font: `700 ${Math.round(h * 0.42)}px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans CJK JP", sans-serif`, x: w * 0.06, y: h * 0.56 },
    { font: `600 ${Math.round(h * 0.2)}px "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans CJK JP", sans-serif`, x: w * 0.44, y: h * 0.42 },
    { font: `400 ${Math.round(h * 0.16)}px sans-serif`, x: w * 0.44, y: h * 0.68 },
  ];
  cells.forEach((cell, i) => {
    const lamp = lamps[i] || lamps[lamps.length - 1];
    g.fillStyle = "#16130f";
    g.font = lamp.font;
    // The row that is leaving stays whole, so the sign is never bare paper.
    g.fillText(cell.under, lamp.x, lamp.y);
    if (cell.wipe <= 0) return;
    // The row that is arriving is revealed from the left by its own edge.
    g.save();
    g.beginPath();
    g.rect(8, 8, (w - 16) * cell.wipe, h - 16);
    g.clip();
    g.fillText(cell.over, lamp.x, lamp.y);
    g.restore();
  });
  g.fillStyle = `rgba(254, 60, 1, ${0.5 + floor * 0.5})`;
  g.fillRect(w * 0.06, h * 0.72, w * 0.16, h * 0.07);
}

export default function Room07({ onExit, inStudio = false } = {}) {
  const host = useRef(null);
  // The exit door is live only when a caller hands the room a world to enter.
  const exitRef = useRef(onExit);
  exitRef.current = onExit;
  const [ui, setUi] = useState({
    ready: false, hover: "", mode: "room", book: null, spread: 0, cart: null, cartId: null, angle: 0,
    fps: 0, calls: 0, tris: 0,
  });
  const uiRef = useRef(ui);
  // Where the camera stands on the route: p 0 is the doorway, 1 is the desk end.
  const walkRef = useRef({ p: 0, target: 0 });

  /* Display mode. `display` is what was asked for; `fullscreen` is what the
     browser actually granted, and the two settle through shownDisplay(). */
  const root = useRef(null);
  const [display, setDisplay] = useState("windowed");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    setDisplay(loadDisplay(window.localStorage).mode);
    const doc = document;
    const onChange = () => setFullscreen(Boolean(root.current && isFullscreen(root.current)));
    doc.addEventListener("fullscreenchange", onChange);
    return () => doc.removeEventListener("fullscreenchange", onChange);
  }, []);
  uiRef.current = ui;

  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    // Native up to 2×, with a pixel budget so a software rasteriser can still
    // present the room at its target rate. The ratio is re-fitted on resize and
    // adjusted from the measured frame rate below; nothing is reduced in motion.
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1110);
    const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 24);
    const base = new THREE.Vector3(0.1, 1.62, 1.55);
    const look = new THREE.Vector3(0.15, 1.32, -1.8);
    const eye = { x: base.x, y: base.y, z: base.z };
    const walk = walkRef.current;
    camera.position.copy(base);
    camera.lookAt(look);

    const shell = new THREE.Mesh(buildShell(), new THREE.MeshBasicMaterial({ vertexColors: true }));
    const group = new THREE.Group();
    group.add(shell);

    const bookGeo = new THREE.BoxGeometry(0.075, 0.22, 0.16);
    const bookMat = new THREE.MeshBasicMaterial();
    const books = new THREE.InstancedMesh(bookGeo, bookMat, BOOKS.length);
    books.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const m4 = new THREE.Matrix4();
    BOOKS.forEach((_, i) => {
      books.setColorAt(i, new THREE.Color(TINTS[i]));
      m4.makeRotationY(0.06 * (i - 1.5));
      m4.setPosition(-0.72 + i * 0.12, 1.40, -1.66);
      books.setMatrixAt(i, m4);
    });
    books.instanceColor.needsUpdate = true;
    group.add(books);

    const cartGeo = new THREE.BoxGeometry(0.19, 0.035, 0.13);
    const cartMat = new THREE.MeshBasicMaterial();
    const carts = new THREE.InstancedMesh(cartGeo, cartMat, CARTRIDGES.length);
    carts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    CARTRIDGES.forEach((_, i) => {
      carts.setColorAt(i, new THREE.Color([0xb8b1a0, 0x40484f, 0x6e5c4a][i]));
      const s = SLOTS[i];
      m4.makeRotationFromEuler(new THREE.Euler(s.rx, s.ry, s.rz));
      m4.setPosition(s.x, s.y, s.z);
      carts.setMatrixAt(i, m4);
    });
    carts.instanceColor.needsUpdate = true;
    group.add(carts);

    const screenCanvas = document.createElement("canvas");
    screenCanvas.width = 256; screenCanvas.height = 160;
    const sg = screenCanvas.getContext("2d");
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.15), new THREE.MeshBasicMaterial({ map: screenTex }));
    screen.position.set(0.86, 1.0, -1.62);
    group.add(screen);

    const signCanvas = document.createElement("canvas");
    signCanvas.width = 768; signCanvas.height = 192;
    const signCtx = signCanvas.getContext("2d");
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.33), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(-0.35, 1.98, -1.79);
    group.add(sign);

    // The door: a solid with no action. A click that passes a book and lands
    // here does nothing, which is the whole point of it being a target. It is
    // NOT added to the scene: the shell already draws the door, and this plane
    // exists only for the ray. So it is one draw fewer and there is no second
    // surface to z-fight with the door the room draws. Its world matrix is
    // built once, because a raycaster reads matrixWorld and never the scene.
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.92), new THREE.MeshBasicMaterial({ color: 0x15140f }));
    door.position.set(-1.9, 1.02, -1.06);
    door.rotation.y = Math.PI / 2;
    door.updateMatrixWorld(true);

    scene.add(group);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(0, 0);
    const targets = [books, carts, sign, screen, door];
    const drift = { x: 0, y: 0, sx: 0, sy: 0 };
    const lift = { v: 0, target: 0 };
    // One Euler for the whole life of the scene: the old settle path built a
    // new one per cartridge per frame, which is garbage in the frame loop.
    const euler = new THREE.Euler();
    let pixelRatio = 1;
    let wantRatio = 1;
    let roomTarget = 60;

    const hitsAt = (x, y) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(targets, false).map((hit) => {
        if (hit.object === books) return { kind: "book", id: hit.instanceId, distance: hit.distance, action: "open-book" };
        if (hit.object === carts) return { kind: "cart", id: hit.instanceId, distance: hit.distance, action: "inspect-cart" };
        if (hit.object === sign) return { kind: "sign", id: 0, distance: hit.distance, action: "read-sign" };
        if (hit.object === screen) return { kind: "console", id: 0, distance: hit.distance, action: "use-console" };
        return exitRef.current
          ? { kind: "door", id: 0, distance: hit.distance, action: "exit-door" }
          : { kind: "door", id: 0, distance: hit.distance, solid: true };
      });
    };
    const label = (a) => (a ? (a.kind === "book" ? BOOKS[a.id].title : a.kind === "cart" ? CARTRIDGES[a.id].title : a.kind === "sign" ? "station sign" : a.kind === "console" ? "console screen" : a.kind === "door" ? (inStudio ? "return to studio" : "exit to Kanda Street") : "") : "");

    const open = (action, id) => {
      if (action === "exit-door") { exitRef.current?.(); return; }
      walk.target = 1;
      if (action === "open-book") setUi((s) => ({ ...s, mode: "book", book: BOOKS[id], spread: 0, cart: null, cartId: null, hover: BOOKS[id].title }));
      else if (action === "inspect-cart") setUi((s) => ({ ...s, mode: "cart", cart: CARTRIDGES[id], cartId: id, angle: 0, book: null, hover: CARTRIDGES[id].title }));
      else if (action === "read-sign") setUi((s) => ({ ...s, mode: "sign", hover: "station sign" }));
      else if (action === "use-console") setUi((s) => ({ ...s, mode: "console", hover: "console screen" }));
    };

    let lastPick = 0;
    const onMove = (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      drift.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
      drift.y = ((ev.clientY - r.top) / r.height) * 2 - 1;
      const now = performance.now();
      if (now - lastPick < 70) return;
      lastPick = now;
      const next = label(pick(hitsAt(ev.clientX, ev.clientY)));
      if (next !== uiRef.current.hover) {
        setUi((s) => ({ ...s, hover: next }));
        renderer.domElement.style.cursor = next ? "pointer" : "grab";
      }
    };
    const onDown = (ev) => {
      const action = pick(hitsAt(ev.clientX, ev.clientY));
      if (!action) { renderer.domElement.style.cursor = "grab"; return; }
      open(action.action, action.id);
    };
    const onLeave = () => { drift.x = 0; drift.y = 0; setUi((s) => ({ ...s, hover: "" })); };
    // Every handle is remembered by this mount, so a stricter React that mounts
    // twice cannot have the first mount's cleanup delete the live handles.
    const owner = {};
    const pickHandle = (x, y) => {
      const action = pick(hitsAt(x, y));
      if (!action) return null;
      return label(action) || "door";
    };
    const stateHandle = () => {
      const s = uiRef.current;
      return {
        mode: s.mode, spread: s.spread, angle: s.angle, cartId: s.cartId ?? null,
        hover: s.hover, controls: CONTROLS.length, target: TARGET_PX,
        walk: +walk.p.toFixed(3), walkTarget: walk.target,
      };
    };
    window.__room07Pick = pickHandle;
    window.__room07State = stateHandle;

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerleave", onLeave);

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      wantRatio = dpr;
      roomTarget = window.innerWidth <= 640 ? 35 : 60;
      // R-124: resolution is never lowered. The helper is called with no pixel
      // cap so it returns the native ratio up to 2x, and the loop below no
      // longer trades ratio for frame rate. Motion stays on for everyone.
      pixelRatio = pixelRatioFor({ width: w, height: h, dpr, maxPixels: Infinity, min: 1 });
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(w, h, true);
      const aspect = w / h;
      camera.aspect = aspect;
      // A phone is narrow: widen the lens instead of cropping the shelf, the
      // sign and the desk out of the frame. Landscape keeps the 56 degree lens.
      camera.fov = aspect >= 1 ? 56 : Math.min(74, 56 + (1 - aspect) * 34);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let raf = 0;
    let hidden = false;
    let frame = 0;
    let fpsT = performance.now();
    let fpsN = 0;
    let last = performance.now();
    // The sign keeps wall time, not frame time. `t` is clamped per frame for the
    // camera, so at 3 fps a clamped clock walks at a fifth of real time and the
    // station sign shows a departure that never comes. Two clocks, one reason.
    const startedAt = performance.now();
    let t = 0;
    let renderMs = 0;
    let signStamp = "";
    const onVis = () => {
      hidden = document.hidden;
      cancelAnimationFrame(raf);
      if (!hidden) { last = performance.now(); fpsT = last; fpsN = 0; raf = requestAnimationFrame(tick); }
    };
    document.addEventListener("visibilitychange", onVis);

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      t += dt;
      frame += 1;

      drift.sx += (drift.x * 0.14 - drift.sx) * Math.min(1, dt * 3.2);
      drift.sy += (drift.y * 0.06 - drift.sy) * Math.min(1, dt * 3.2);
      walk.p += (walk.target - walk.p) * Math.min(1, dt * 2.2);
      routeAt(ROUTE, walk.p, eye);
      camera.position.set(
        eye.x + drift.sx + Math.sin(t * 0.35) * 0.03,
        eye.y + drift.sy + Math.sin(t * 0.5) * 0.012,
        eye.z - Math.abs(drift.sx) * 0.05,
      );
      camera.lookAt(look);

      const s = uiRef.current;
      const holding = s.mode === "cart" && s.cartId !== null && s.cartId !== undefined;
      lift.target = holding ? 1 : 0;
      lift.v += (lift.target - lift.v) * Math.min(1, dt * 6);

      if (holding) {
        const pose = turned(SLOTS[s.cartId], s.angle, lift.v);
        euler.set(pose.rx, pose.ry, pose.rz);
        m4.makeRotationFromEuler(euler);
        m4.setPosition(pose.x, pose.y, pose.z);
        carts.setMatrixAt(s.cartId, m4);
        carts.instanceMatrix.needsUpdate = true;
      } else if (lift.v > 0.001) {
        // settle every case home while nothing is held
        CARTRIDGES.forEach((_, i) => {
          const slot = lifted(SLOTS[i], 0);
          m4.makeRotationFromEuler(euler.set(slot.rx, slot.ry, slot.rz));
          m4.setPosition(slot.x, slot.y, slot.z);
          carts.setMatrixAt(i, m4);
        });
        carts.instanceMatrix.needsUpdate = true;
      }

      if (frame % 15 === 0) {
        sg.fillStyle = "#0b0d10"; sg.fillRect(0, 0, 256, 160);
        sg.fillStyle = "#f4ead1"; sg.font = "700 20px monospace"; sg.fillText("SHY-01  READY", 14, 26);
        sg.fillStyle = "rgba(244, 234, 209, .35)"; sg.fillRect(14, 42, 228, 2);
        sg.fillStyle = "rgba(244, 234, 209, .78)"; sg.font = "400 13px monospace";
        sg.fillText("TRACK 04  " + String(Math.floor(t) % 60).padStart(2, "0"), 14, 66);
        sg.fillText("CART  " + (holding ? CARTRIDGES[s.cartId].title : "NONE"), 14, 86);
        sg.fillStyle = ACCENT; sg.fillRect(14, 104, 60 + (Math.round(t * 30) % 120), 4);
        screenTex.needsUpdate = true;
      }

      // The sign repaints only when its frame changes, and never below the floor.
      // 60 steps, not 120: a 1.4 s wipe is 84 frames at 60 Hz, and a 60-step
      // mix is already finer than the 3 px lamp grid it is drawn on. Halves the
      // texture uploads during a wipe, and the wipe still reads as a wipe.
      const signFrame = signAt((now - startedAt) / 1000, SIGN_ROWS);
      const stamp = `${signFrame.index}:${Math.round(signFrame.mix * 60)}`;
      if (stamp !== signStamp) {
        signStamp = stamp;
        paintSign(signCtx, 768, 192, signFrame);
        signTex.needsUpdate = true;
      }

      const inK = Math.min(1, t / 1.1);
      group.position.y = (1 - inK) * -0.12;

      // The frame object carries the room's own state too, so a gate can wait
      // for a page turn without depending on a second handle existing.
      if (window.__room07?.owner === owner) {
        const now0 = uiRef.current;
        window.__room07.state = { mode: now0.mode, spread: now0.spread, angle: now0.angle, cartId: now0.cartId ?? null, walk: +walk.p.toFixed(3) };
      }
      const r0 = performance.now();
      renderer.render(scene, camera);
      renderMs += performance.now() - r0;
      fpsN += 1;
      if (now - fpsT >= 800) {
        const span = now - fpsT;
        const fps = Math.round((fpsN * 1000) / span);
        // No adaptive resolution: the pixel ratio stays at the native ratio
        // (up to 2x) and motion stays on. Fewer draws and baked light are the
        // speed tools; a soft frame is not hidden by shrinking the buffer.
        const tris = renderer.info.render.triangles;
        const out = {
          owner, fps, calls: renderer.info.render.calls, tris, triangles: tris,
          dpr: renderer.getPixelRatio(), want: wantRatio, target: roomTarget,
          buffer: [renderer.domElement.width, renderer.domElement.height],
          gpuMs: +(renderMs / fpsN).toFixed(2), ready: true,
        };
        renderMs = 0;
        setUi((st) => ({ ...st, ...out }));
        window.__room07 = out;
        fpsT = now; fpsN = 0;
      }
      if (frame === 3) setUi((st) => ({ ...st, ready: true }));
    }
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerleave", onLeave);
      ro.disconnect();
      shell.geometry.dispose(); shell.material.dispose();
      bookGeo.dispose(); bookMat.dispose(); books.dispose();
      cartGeo.dispose(); cartMat.dispose(); carts.dispose();
      screen.geometry.dispose(); screen.material.dispose(); screenTex.dispose();
      sign.geometry.dispose(); sign.material.dispose(); signTex.dispose();
      door.geometry.dispose(); door.material.dispose();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      renderer.domElement.remove();
      if (window.__room07?.owner === owner) delete window.__room07;
      if (window.__room07Pick === pickHandle) delete window.__room07Pick;
      if (window.__room07State === stateHandle) delete window.__room07State;
    };
  }, [inStudio]);

  /* In the penthouse the room takes the keyboard when it opens, and takes it
     back when the control or card that held it goes away. */
  const pcEscape = useRef(null);
  const keepFocus = useCallback(() => {
    const at = document.activeElement;
    if (at === document.body || (root.current?.contains(at) && !at.getClientRects().length)) root.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (inStudio) root.current?.focus({ preventScroll: true });
  }, [inStudio]);
  useEffect(() => {
    if (inStudio) keepFocus();
  }, [inStudio, keepFocus, ui.mode]);

  /* The same five actions the pointer reaches, for a keyboard and a thumb. */
  const run = (id) => {
    if (id === "exit") { exitRef.current?.(); return; }
    // The desk is reached by walking the route; the doorway button walks back.
    walkRef.current.target = id === "doorway" ? 0 : 1;
    setUi((s) => {
      if (id === "books") return { ...s, mode: "book", book: BOOKS[0], spread: 0, cart: null, cartId: null, hover: BOOKS[0].title };
      if (id === "cartridges") return { ...s, mode: "cart", cart: CARTRIDGES[0], cartId: 0, angle: 0, book: null, hover: CARTRIDGES[0].title };
      if (id === "console") return { ...s, mode: "console", hover: "console screen" };
      if (id === "sign") return { ...s, mode: "sign", hover: "station sign" };
      return { ...s, mode: "room", book: null, cart: null, cartId: null, angle: 0, spread: 0, hover: "" };
    });
  };
  const close = () => setUi((s) => ({ ...s, mode: "room", book: null, cart: null, cartId: null, angle: 0, spread: 0, hover: "" }));

  const { ready, hover, mode, book, spread, cart, cartId, angle, fps, calls, tris } = ui;

  /* Three ways to fill the screen, one key. F cycles windowed → borderless →
     fullscreen; Shift+F also writes the mode down, so only a mode a person
     chose to remember comes back after a reload. The canvas and its renderer
     are never touched: only the box around them changes. */
  const shown = shownDisplay({ mode: display, fullscreen });
  const cycle = (remember) => {
    setDisplay((current) => {
      const next = nextDisplay(current);
      if (next === "fullscreen") enterFullscreen(root.current).then((ok) => setFullscreen(ok));
      else exitFullscreen(root.current);
      if (remember) saveDisplay(typeof window === "undefined" ? null : window.localStorage, next);
      return next;
    });
  };

  /* F belongs to the room while the room is the window in front. A listener on
     the room's own box only hears keys when focus is already inside it, and the
     desk keeps focus on its chrome, so the key is heard at the window and the
     focused-window check decides whether it is ours. */
  useEffect(() => {
    const onKey = (ev) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(ev.target?.tagName) || ev.target?.isContentEditable) return;
      if (ev.key.toLowerCase() !== "f" || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const frame = root.current?.closest(".desk-win");
      if (frame && frame.getAttribute("data-focused") !== "true") return;
      ev.preventDefault();
      cycle(ev.shiftKey);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <div
      ref={root}
      data-display={shown}
      className={styles.room}
      data-room="room07"
      data-ready={ready ? "true" : "false"}
      data-mode={mode}
      data-spread={spread}
      data-angle={angle}
      data-cart={cartId ?? ""}
      onKeyDownCapture={(ev) => {
        // One handler, in the capture phase: React runs both its capture and
        // its bubble listeners on the same root, so stopping the event in a
        // capture handler would also stop a bubble handler. The action happens
        // here, and the desk never sees the keys the room uses — it closes the
        // top window on Escape, which must not close the room under a book.
        const key = ev.key.toLowerCase();
        // The PC reads its own keys, so D steers a block. Escape is passed to it
        // by hand: left to bubble, it would also close the desktop window.
        if (inStudio && uiRef.current.mode === "console") {
          if (key !== "escape") return;
          ev.preventDefault();
          ev.stopPropagation();
          if (!ev.repeat) pcEscape.current?.();
          return;
        }
        const isArrow = key === "arrowright" || key === "arrowleft";
        const isWalk = key === "w" || key === "arrowup" || key === "arrowdown";
        const control = CONTROLS.find((c) => c.key === key);
        const exitKey = key === "e" && Boolean(exitRef.current);
        const ours = key === "escape" || exitKey || Boolean(control) || (isArrow && uiRef.current.mode !== "room") || (isWalk && uiRef.current.mode === "room");
        if (!ours) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (key === "escape") {
          // Escape closes what is on top. With nothing open, that is the room.
          if (inStudio && uiRef.current.mode === "room") { if (!ev.repeat) run("exit"); } else close();
          return;
        }
        if (exitKey) { run("exit"); return; }
        if (control) { run(control.id); return; }
        if (isWalk) {
          walkRef.current.target = key === "arrowdown" ? 0 : 1;
          return;
        }
        const s = uiRef.current;
        if (s.mode === "book" && s.book) {
          setUi((st) => ({ ...st, spread: Math.min(s.book.spreads.length - 1, Math.max(0, st.spread + (key === "arrowright" ? 1 : -1))) }));
        }
        if (s.mode === "cart" && s.cart) {
          setUi((st) => ({ ...st, angle: st.angle + (key === "arrowright" ? Math.PI / 2 : -Math.PI / 2) }));
        }
      }}
      tabIndex={-1}
    >
      <div ref={host} className={styles.canvas} role="img" aria-label="Room 03: the streamer room. A desk with a working monitor, a shelf of books, cartridges, two retro consoles and a station sign." />
      <div className={styles.frame} aria-hidden="true" />
      <header className={styles.bar}>
        <span>room 03 / streamer room</span>
        <span>{fps} fps · {calls} draws · {tris} tris</span>
      </header>
      <footer className={styles.hud}>
        <h2 className={styles.name}>{hover || (book ? book.title : cart ? cart.title : "ROOM 03 · streamer room")}</h2>
        <p className={styles.hint}>
          {book ? "arrow keys turn the page · Esc closes the book"
            : cart ? "arrow keys turn it · Back puts it in its slot"
            : inStudio ? "E returns to the studio · W walks to the desk · ↓ steps back"
            : "click a book, a cartridge, the console, the sign or the exit door · E exits to Kanda Street · W walks to the desk · ↓ steps back"}
        </p>
      </footer>

      <nav className={styles.controls} aria-label="Room 03 controls">
        <button type="button" className={styles.control} data-control="display" onClick={(ev) => cycle(ev.shiftKey)} title="F cycles windowed, borderless and fullscreen · Shift+F remembers it">
          {shown === "windowed" ? "DISPLAY F" : shown === "borderless" ? "BORDERLESS F" : "FULLSCREEN F"}
        </button>
        {CONTROLS.map((control) => (
          <button
            key={control.id}
            type="button"
            className={styles.control}
            data-control={control.id}
            onClick={() => run(control.id)}
          >
            {control.label}
            <kbd aria-hidden="true">{control.key.toUpperCase()}</kbd>
          </button>
        ))}
        {exitRef.current ? (
          <button type="button" className={styles.control} data-control="exit" data-cta="primary" onClick={() => run("exit")}>
            {inStudio ? "Return to studio" : "Exit to street"}
            <kbd aria-hidden="true">E</kbd>
          </button>
        ) : null}
      </nav>

      {book ? (
        <div className={styles.spread} data-open="true" role="dialog" aria-label={`${book.title}, spread ${spread + 1} of ${book.spreads.length}`}>
          <p className={styles.cardKicker}>{book.title} · spread {spread + 1} of {book.spreads.length}</p>
          <div className={styles.pages}>
            <article><h3>{book.spreads[spread].left.head}</h3><p>{book.spreads[spread].left.body}</p></article>
            <div className={styles.gutter} aria-hidden="true" />
            <article><h3>{book.spreads[spread].right.head}</h3><p>{book.spreads[spread].right.body}</p></article>
          </div>
          <div className={styles.controls}>
            <button type="button" className={styles.control} onClick={() => setUi((s) => ({ ...s, spread: Math.max(0, s.spread - 1) }))} disabled={spread === 0}>Previous page</button>
            <button type="button" className={styles.control} onClick={() => setUi((s) => ({ ...s, spread: Math.min(book.spreads.length - 1, s.spread + 1) }))} disabled={spread === book.spreads.length - 1}>Next page</button>
            <button type="button" className={styles.control} onClick={close}>Close the book</button>
          </div>
          <p className={styles.leaf} aria-hidden="true" style={{ transform: `rotateY(${leafAt(spread / Math.max(1, book.spreads.length - 1)).rotateY}rad)` }} />
        </div>
      ) : null}

      {cart ? (
        <div className={styles.card} data-open="true" role="dialog" aria-label={`${cart.title}, cartridge in the hand`}>
          <p className={styles.cardKicker}>cartridge · {cart.title}</p>
          <h2>{cart.title}</h2>
          <p>{cart.note}</p>
          <p className={styles.cardMeta}>turned {((Math.round((angle * 180) / Math.PI) % 360) + 360) % 360}° of 360°</p>
          <div className={styles.controls}>
            <button type="button" className={styles.control} onClick={() => setUi((s) => ({ ...s, angle: s.angle - Math.PI / 4 }))}>Turn left</button>
            <button type="button" className={styles.control} onClick={() => setUi((s) => ({ ...s, angle: s.angle + Math.PI / 4 }))}>Turn right</button>
            <button type="button" className={styles.control} onClick={close}>Put it back</button>
          </div>
        </div>
      ) : null}

      {/* The monitor switched on: the PC's own panel, over the room. The room's
          canvas keeps rendering behind it, so closing a game returns to a live
          scene at the same spot. */}
      {mode === "console" ? <Arcade onExit={close} escapeRef={inStudio ? pcEscape : null} onFocusLost={inStudio ? keepFocus : null} /> : null}

      {mode === "sign" ? (
        <div className={styles.card} data-open="true" role="dialog" aria-label="The station sign">
          <p className={styles.cardKicker}>station sign</p>
          <h2>{SIGN_ROWS[0][0]} · {SIGN_ROWS[0][1]}</h2>
          <p>{SIGN_ROWS[1][0]} · {SIGN_ROWS[1][1]} · {SIGN_ROWS[1][2]}</p>
          <p className={styles.cardMeta}>It holds a line, wipes to the next, and never goes dark while it changes.</p>
          <div className={styles.controls}><button type="button" className={styles.control} onClick={close}>Back to the room</button></div>
        </div>
      ) : null}

      <div className={styles.loading} data-done={ready ? "true" : "false"} aria-hidden={ready}><span>lighting the room</span></div>
      <ul className={styles.parts}>
        <li>room shell</li>
        <li>books</li>
        <li>cartridges</li>
        <li>consoles</li>
        <li>sign</li>
      </ul>
      <p className={styles.accent} aria-hidden="true">accent {ACCENT}</p>
    </div>
  );
}
