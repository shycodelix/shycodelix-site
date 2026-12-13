"use client";
/* Room 07 — the streamer room, on the five MengTo skills in
   docs/room07-skills/. One three.js scene, one module.

   Speed is the brief: every static surface is merged into ONE mesh with baked
   vertex colour and a MeshBasicMaterial (no lights, no shadow maps, no post
   stack). Books and cartridges are two InstancedMeshes. The console screen and
   the station sign are two 256-px CanvasTextures. Seven draw calls, ~10k
   triangles, no per-frame allocation. */

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import styles from "./Room07.module.css";

const ACCENT = "#FE3C01";
const BOOKS = [
  { title: "NIGHT SHIFT", line: "The desk by the window, a receiver tuned to the 23:40." },
  { title: "KANDA, 02:14", line: "The last train leaves. The sign above the desk keeps time." },
  { title: "PLATFORM 3", line: "Five objects, one lamp, and the platform light on the sill." },
  { title: "ROOM 07", line: "On air: the room where the stream starts." },
];
const CARTRIDGES = [
  { title: "CAVE FLYER", note: "1989 · 8-bit · side-scrolling flight, one button." },
  { title: "TRACK DAY", note: "1992 · 16-bit · isometric racing, four tracks." },
  { title: "STAR POST", note: "1995 · 32-bit · a delivery run between stations." },
];
const ROWS = [
  ["KANDA", "23:40 · LAST TRAIN", "14°C · AQI 32"],
  ["KANDA", "00:06 · PLATFORM 3", "13°C · AQI 29"],
];

function buildShell() {
  const pos = [];
  const col = [];
  const idx = [];
  const push = (x, y, z, c) => { pos.push(x, y, z); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; };
  const shade = (base, k) => [base[0] * k, base[1] * k, base[2] * k];

  function boxAt(cx, cy, cz, sx, sy, sz, base) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const faces = [
      [[-1, 0, 0], 0.72], [[1, 0, 0], 0.62], [[0, 1, 0], 1.0], [[0, -1, 0], 0.35],
      [[0, 0, 1], 0.86], [[0, 0, -1], 0.5],
    ];
    for (const [, k] of faces) {
      const c = shade(base, k);
      const v = [
        push(cx - hx, cy - hy, cz + hz, c), push(cx + hx, cy - hy, cz + hz, c),
        push(cx + hx, cy + hy, cz + hz, c), push(cx - hx, cy + hy, cz + hz, c),
        push(cx - hx, cy - hy, cz - hz, c), push(cx + hx, cy - hy, cz - hz, c),
        push(cx + hx, cy + hy, cz - hz, c), push(cx - hx, cy + hy, cz - hz, c),
      ];
      idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
      idx.push(v[5], v[4], v[7], v[5], v[7], v[6]);
      idx.push(v[4], v[0], v[3], v[4], v[3], v[7]);
      idx.push(v[1], v[5], v[6], v[1], v[6], v[2]);
      idx.push(v[3], v[2], v[6], v[3], v[6], v[7]);
      idx.push(v[4], v[5], v[1], v[4], v[1], v[0]);
    }
  }
  const W = 4.2, D = 3.6, H = 2.7;
  boxAt(0, -0.05, 0, W, 0.1, D, [0.16, 0.12, 0.09]);
  boxAt(0, H + 0.05, 0, W, 0.1, D, [0.07, 0.07, 0.07]);
  boxAt(-W / 2 - 0.05, H / 2, 0, 0.1, H, D, [0.19, 0.18, 0.16]);
  boxAt(W / 2 + 0.05, H / 2, 0, 0.1, H, D, [0.15, 0.14, 0.12]);
  boxAt(0, H / 2, -D / 2 - 0.05, W, H, 0.1, [0.21, 0.19, 0.16]);
  boxAt(0, 0.045, -D / 2 + 0.03, W - 0.12, 0.09, 0.02, [0.08, 0.08, 0.07]);
  boxAt(0.2, 0.002, -0.4, 2.4, 0.01, 1.7, [0.17, 0.14, 0.13]);
  boxAt(-W / 2 + 0.03, 1.55, -0.35, 0.06, 1.6, 2.3, [0.09, 0.09, 0.08]);
  boxAt(-W / 2 + 0.05, 1.55, -0.35, 0.04, 1.4, 2.1, [0.62, 0.74, 0.85]);
  boxAt(-W / 2 + 0.14, 0.94, -0.35, 0.24, 0.06, 2.2, [0.11, 0.1, 0.09]);
  boxAt(-W / 2 + 0.07, 1.55, -0.35, 0.03, 1.42, 0.04, [0.08, 0.08, 0.07]);
  boxAt(0.55, 0.76, -1.5, 1.5, 0.05, 0.62, [0.28, 0.19, 0.14]);
  boxAt(-0.16, 0.38, -1.5, 0.05, 0.76, 0.05, [0.09, 0.09, 0.08]);
  boxAt(1.26, 0.38, -1.5, 0.05, 0.76, 0.05, [0.09, 0.09, 0.08]);
  boxAt(0.55, 0.78, -1.2, 1.52, 0.03, 0.03, [0.55, 0.57, 0.58]);
  boxAt(0.55, 0.45, -0.72, 0.5, 0.06, 0.5, [0.13, 0.12, 0.11]);
  boxAt(0.55, 0.24, -0.72, 0.06, 0.42, 0.06, [0.1, 0.1, 0.09]);
  boxAt(0.55, 0.72, -0.95, 0.5, 0.5, 0.05, [0.14, 0.13, 0.12]);
  boxAt(-0.6, 1.28, -1.72, 1.15, 0.032, 0.26, [0.24, 0.17, 0.12]);
  boxAt(1.5, 1.58, -1.3, 0.19, 0.24, 0.19, [0.28, 0.22, 0.16]);
  boxAt(1.5, 1.48, -1.3, 0.07, 0.07, 0.07, [1, 0.85, 0.62]);
  boxAt(0.86, 0.845, -1.62, 0.36, 0.14, 0.3, [0.78, 0.76, 0.7]);
  boxAt(0.86, 0.9, -1.585, 0.3, 0.05, 0.02, [0.06, 0.06, 0.06]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function paintSign(g, row, w, h) {
  g.fillStyle = "#0b0d10"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#f4ead1"; g.fillRect(8, 8, w - 16, h - 16);
  g.fillStyle = "#16130f";
  g.font = `700 ${Math.round(h * 0.42)}px sans-serif`;
  g.fillText(row[0], w * 0.06, h * 0.56);
  g.font = `600 ${Math.round(h * 0.2)}px sans-serif`;
  g.fillText(row[1], w * 0.44, h * 0.42);
  g.font = `400 ${Math.round(h * 0.16)}px sans-serif`;
  g.fillText(row[2], w * 0.44, h * 0.68);
  g.fillStyle = ACCENT; g.fillRect(w * 0.06, h * 0.72, w * 0.16, h * 0.07);
}

export default function Room07() {
  const host = useRef(null);
  const [ui, setUi] = useState({ ready: false, hover: "", held: "", book: null, cart: null, fps: 0, calls: 0, tris: 0 });

  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1110);
    const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 24);
    const base = new THREE.Vector3(0.1, 1.62, 1.55);
    const look = new THREE.Vector3(0.15, 1.32, -1.8);
    camera.position.copy(base);
    camera.lookAt(look);

    const shell = new THREE.Mesh(buildShell(), new THREE.MeshBasicMaterial({ vertexColors: true }));
    const group = new THREE.Group();
    group.add(shell);

    const bookGeo = new THREE.BoxGeometry(0.075, 0.22, 0.16);
    const bookMat = new THREE.MeshBasicMaterial();
    const books = new THREE.InstancedMesh(bookGeo, bookMat, BOOKS.length);
    books.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const tints = [0x7a2b1c, 0x233c4a, 0x4a3d20, 0x5a2f3a];
    const m4 = new THREE.Matrix4();
    BOOKS.forEach((_, i) => {
      books.setColorAt(i, new THREE.Color(tints[i]));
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
    const cartBase = CARTRIDGES.map((_, i) => ({ x: -0.02 + i * 0.05, y: 0.8 + i * 0.055, z: -1.3 + i * 0.02 }));
    CARTRIDGES.forEach((_, i) => {
      carts.setColorAt(i, new THREE.Color([0xb8b1a0, 0x40484f, 0x6e5c4a][i]));
      m4.makeRotationFromEuler(new THREE.Euler(0.04 * i, 0.06 * i, 0));
      m4.setPosition(cartBase[i].x, cartBase[i].y, cartBase[i].z);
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

    scene.add(group);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(0, 0);
    const targets = [books, carts, sign, screen];
    let hover = "";
    let held = -1;
    const drift = { x: 0, y: 0, sx: 0, sy: 0 };
    const lift = { v: 0, target: 0 };
    const euler = new THREE.Euler();

    const pick = (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(targets, false)[0];
      if (!hit) return null;
      if (hit.object === books) return { kind: "book", id: hit.instanceId };
      if (hit.object === carts) return { kind: "cart", id: hit.instanceId };
      if (hit.object === sign) return { kind: "sign", id: 0 };
      return { kind: "console", id: 0 };
    };
    // For scripts/workbench-browser.mjs: the same ray the pointer uses, with
    // the object's name, so a sweep can prove every object is reachable.
    window.__room07Pick = (x, y) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(targets, false)[0];
      if (!hit) return null;
      if (hit.object === books) return `book:${BOOKS[hit.instanceId].title}`;
      if (hit.object === carts) return `cartridge:${CARTRIDGES[hit.instanceId].title}`;
      if (hit.object === sign) return "station sign";
      return "console screen";
    };
    const label = (p) => (p ? (p.kind === "book" ? BOOKS[p.id].title : p.kind === "cart" ? CARTRIDGES[p.id].title : p.kind === "sign" ? "station sign" : "console screen") : "");

    let lastPick = 0;
    const onMove = (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      drift.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
      drift.y = ((ev.clientY - r.top) / r.height) * 2 - 1;
      const now = performance.now();
      if (now - lastPick < 70) return;
      lastPick = now;
      const next = label(pick(ev));
      if (next !== hover) {
        hover = next;
        setUi((s) => ({ ...s, hover: next }));
        renderer.domElement.style.cursor = next ? "pointer" : "grab";
      }
    };
    const onDown = (ev) => {
      const p = pick(ev);
      if (!p) { held = -1; lift.target = 0; setUi((s) => ({ ...s, held: "", book: null, cart: null })); return; }
      if (p.kind === "book") { held = -1; lift.target = 0; setUi((s) => ({ ...s, book: BOOKS[p.id], cart: null, held: BOOKS[p.id].title })); }
      else if (p.kind === "cart") { held = p.id; lift.target = 1; setUi((s) => ({ ...s, cart: CARTRIDGES[p.id], book: null, held: CARTRIDGES[p.id].title })); }
      else setUi((s) => ({ ...s, held: p.kind === "sign" ? "station sign" : "console" }));
    };
    const onLeave = () => { drift.x = 0; drift.y = 0; hover = ""; setUi((s) => ({ ...s, hover: "" })); };
    const onKey = (ev) => { if (ev.key === "Escape") { held = -1; lift.target = 0; setUi((s) => ({ ...s, held: "", book: null, cart: null })); } };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerleave", onLeave);
    window.addEventListener("keydown", onKey);

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setPixelRatio(window.devicePixelRatio || 1);
      renderer.setSize(w, h, true);
      camera.aspect = w / h;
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
    let t = 0;
    let renderMs = 0;
    const onVis = () => {
      hidden = document.hidden;
      cancelAnimationFrame(raf);
      if (!hidden) { last = performance.now(); fpsT = last; fpsN = 0; raf = requestAnimationFrame(tick); }
    };

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      t += dt;
      frame += 1;

      drift.sx += (drift.x * 0.14 - drift.sx) * Math.min(1, dt * 3.2);
      drift.sy += (drift.y * 0.06 - drift.sy) * Math.min(1, dt * 3.2);
      camera.position.set(
        base.x + drift.sx + Math.sin(t * 0.35) * 0.03,
        base.y + drift.sy + Math.sin(t * 0.5) * 0.012,
        base.z - Math.abs(drift.sx) * 0.05,
      );
      camera.lookAt(look);

      // the held cartridge rises on a damped spring
      lift.v += (lift.target - lift.v) * Math.min(1, dt * 6);
      if (held >= 0) {
        const b = cartBase[held];
        euler.set(0.04 * held, 0.06 * held + lift.v * 0.9, 0);
        m4.makeRotationFromEuler(euler);
        m4.setPosition(b.x, b.y + lift.v * 0.24, b.z);
        carts.setMatrixAt(held, m4);
        carts.instanceMatrix.needsUpdate = true;
      }

      if (frame % 15 === 0) {
        sg.fillStyle = "#08130f"; sg.fillRect(0, 0, 256, 160);
        sg.fillStyle = "#6fe8a0"; sg.font = "700 20px monospace"; sg.fillText("SHY-01  READY", 14, 26);
        sg.fillStyle = "#2a6a4e"; sg.fillRect(14, 42, 228, 2);
        sg.fillStyle = "#bdf7d6"; sg.font = "400 13px monospace";
        sg.fillText("TRACK 04  " + String(Math.floor(t) % 60).padStart(2, "0"), 14, 66);
        sg.fillText("CART  " + (held >= 0 ? CARTRIDGES[held].title : "NONE"), 14, 86);
        sg.fillStyle = ACCENT; sg.fillRect(14, 104, 60 + (Math.round(t * 30) % 120), 4);
        screenTex.needsUpdate = true;
      }
      if (frame % 30 === 0) {
        paintSign(signCtx, ROWS[Math.sin(t * 0.35) > 0.6 ? 1 : 0], 768, 192);
        signTex.needsUpdate = true;
      }

      const inK = Math.min(1, t / 1.1);
      group.position.y = (1 - inK) * -0.12;

      const r0 = performance.now();
      renderer.render(scene, camera);
      renderMs += performance.now() - r0;
      fpsN += 1;
      if (now - fpsT >= 800) {
        const span = now - fpsT;
        const out = { fps: Math.round((fpsN * 1000) / span), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, triangles: renderer.info.render.triangles, dpr: renderer.getPixelRatio(), gpuMs: +(renderMs / fpsN).toFixed(2), ready: true };
        renderMs = 0;
        setUi((s) => ({ ...s, ...out }));
        window.__room07 = out;
        fpsT = now; fpsN = 0;
      }
      if (frame === 3) setUi((s) => ({ ...s, ready: true }));
    }
    raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKey);
      ro.disconnect();
      shell.geometry.dispose(); shell.material.dispose();
      bookGeo.dispose(); bookMat.dispose(); books.dispose();
      cartGeo.dispose(); cartMat.dispose(); carts.dispose();
      screen.geometry.dispose(); screen.material.dispose(); screenTex.dispose();
      sign.geometry.dispose(); sign.material.dispose(); signTex.dispose();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      renderer.domElement.remove();
      delete window.__room07;
      delete window.__room07Pick;
    };
  }, []);

  const { ready, hover, held, book, cart, fps, calls, tris } = ui;
  return (
    <div className={styles.room} data-room="room07" data-ready={ready ? "true" : "false"}>
      <div ref={host} className={styles.canvas} role="img" aria-label="Room 07: the streamer room. A desk, a shelf of books, cartridges, a console and a station sign." />
      <div className={styles.frame} aria-hidden="true" />
      <header className={styles.bar}>
        <span>room 07 / streamer room</span>
        <span>{fps} fps · {calls} draws · {tris} tris</span>
      </header>
      <footer className={styles.hud}>
        <h2 className={styles.name}>{held || hover || "ROOM 07 · streamer room"}</h2>
        <p className={styles.hint}>
          {book ? "a book opens in your hand · Esc to close"
            : cart ? `${cart.note} · Esc to put it back`
            : "click a book to open it · click a cartridge to pick it up · Esc to put it back"}
        </p>
      </footer>
      <div className={styles.card} data-open={book || cart ? "true" : "false"}>
        <p className={styles.cardKicker}>{book ? "book" : cart ? "cartridge" : ""}</p>
        <h2>{book ? book.title : cart ? cart.title : ""}</h2>
        <p>{book ? book.line : cart ? cart.note : ""}</p>
      </div>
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
