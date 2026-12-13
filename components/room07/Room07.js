"use client";
/* ROOM 07 — the streamer room, rebuilt from the five MengTo skills in
   docs/room07-skills/. It fills the desk window with the scene and floats the
   interface over it, the way mengto.com frames Room 07 (refs/mengto/).

   The room state (player breath, prop lift springs) runs on the engine's room
   step in packages/avante-engine/src/room.js, so a lift can be interrupted and
   still settle, and the tests can hold the numbers still. */

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createScene } from "./scene.js";
import { createBooks } from "./books.js";
import { createCartridges } from "./cartridges.js";
import { createConsoles } from "./consoles.js";
import { createSign } from "./sign.js";
import { frontmost, PICKABLES } from "./geometry.js";
import { createRoom, stepRoom, box } from "../../packages/avante-engine/src/room.js";
import styles from "./Room07.module.css";

const LABELS = {
  "book-a": "book one",
  "book-b": "book two",
  "cartridge-gold": "cartridge",
  "console-front": "SHY-01",
  "console-top": "SHY-02",
  sign: "station sign",
  window: "platform window",
};

const SKILLS = [
  ["room shell", "build-a-cyberpunk-room"],
  ["books", "build-readable-3d-books"],
  ["cartridges", "inspect-game-cartridges"],
  ["consoles", "model-retro-consoles"],
  ["sign", "animate-a-station-sign"],
];

export default function Room07() {
  const hostRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState("");
  const [held, setHeld] = useState("");
  const [readout, setReadout] = useState({ fps: 0, calls: 0 });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(window.devicePixelRatio || 1); // native, no downscale
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = false; // the room reads by light pools and contact shadows baked into the materials
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1110);
    scene.fog = new THREE.Fog(0x0f1110, 4.2, 8.5);

    const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 30);
    const base = new THREE.Vector3(0.1, 1.62, 1.42);
    const look = new THREE.Vector3(0.15, 1.34, -1.8);
    camera.position.copy(base);
    camera.lookAt(look);

    const shell = createScene(THREE);
    const books = createBooks(THREE);
    const cartridges = createCartridges(THREE);
    const consoles = createConsoles(THREE);
    const sign = createSign(THREE);
    const roomGroup = new THREE.Group();
    roomGroup.add(shell.group, books.group, cartridges.group, consoles.group, sign.group);
    scene.add(roomGroup);

    // Ambient lift so the shell reads before the practicals reach it.
    scene.add(new THREE.HemisphereLight(0xb9cad9, 0x2a2118, 1.15));
    const bounce = new THREE.DirectionalLight(0xffe8c8, 0.65);
    bounce.position.set(1.2, 2.4, 1.2);
    scene.add(bounce);
    const fill = new THREE.PointLight(0xdfe8ff, 0.7, 6, 2);
    fill.position.set(-1.2, 2.2, 0.6);
    scene.add(fill);

    // The engine's room step owns the state: breath and the lift springs.
    const room = createRoom({
      boxes: [
        box([-2.2, 0, -1.9], [2.2, 0.02, 1.9], "floor"),
        box([-2.15, 0, -1.9], [-2.05, 2.7, 1.9], "wall-west"),
        box([2.05, 0, -1.9], [2.15, 2.7, 1.9], "wall-east"),
        box([-2.2, 0, -1.95], [2.2, 2.7, -1.85], "wall-north"),
        box([-2.2, 0, 1.85], [2.2, 2.7, 1.95], "wall-south"),
        box([-0.2, 0, -1.8], [1.3, 0.8, -1.2], "desk"),
        box([-1.9, 0, -2.05], [-0.8, 0.62, -0.05], "bed"),
      ],
      eye: 1.62,
    });
    const lifts = new Map();
    for (const id of ["book-a", "book-b", "cartridge-gold"]) {
      lifts.set(id, { value: 0, velocity: 0, target: 0, stiffness: 42, damping: 9 });
    }
    room.lifts = [...lifts.values()];

    // Pick targets: books, cartridges, consoles and the sign housing.
    const targets = [
      ...books.books.map((b, i) => ({ id: i === 0 ? "book-a" : "book-b", mesh: b.pick, book: b.id })),
      ...cartridges.cases.map((c) => ({ id: c.id, mesh: c.shell })),
      ...consoles.picks.map((mesh, i) => ({ id: consoles.ids[i], mesh })),
      ...sign.picks.map((mesh) => ({ id: "sign", mesh })),
    ].filter((t) => t.mesh && PICKABLES.includes(t.id));

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(0, 0);
    const drift = { x: 0, y: 0 };
    const drag = { active: false, x: 0, y: 0, moved: 0, yaw: 0, pitch: 0 };
    let heldId = "";
    let hoverId = "";
    let frame = 0;
    let last = performance.now();
    let elapsed = 0;
    let raf = 0;
    let lastPick = 0;
    let fpsAcc = performance.now();
    let fpsCount = 0;
    let didReady = false;

    function pick(ev) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster
        .intersectObjects(targets.map((t) => t.mesh), true)
        .map((h) => {
          const owner = targets.find((t) => {
            let n = h.object;
            while (n && n !== t.mesh) n = n.parent;
            return n === t.mesh;
          });
          return { id: owner?.id || "", distance: h.distance, pass: false };
        });
      return frontmost(hits);
    }

    // The same raycast the pointer uses, exposed for the browser flow: a grid
    // of real client points proves which objects a visitor can reach without
    // depending on how fast React can paint a hover label.
    window.__room07Pick = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(nx, ny);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster
        .intersectObjects(targets.map((t) => t.mesh), true)
        .map((h) => {
          const owner = targets.find((t) => {
            let n = h.object;
            while (n && n !== t.mesh) n = n.parent;
            return n === t.mesh;
          });
          return { id: owner?.id || "", distance: h.distance, pass: false };
        });
      return frontmost(hits)?.id || "";
    };

    const onPointerMove = (ev) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((ev.clientY - rect.top) / rect.height) * 2 - 1;
      drift.x = nx;
      drift.y = ny;
      if (drag.active) {
        drag.yaw += (ev.clientX - drag.x) * 0.004;
        drag.pitch = Math.max(-0.3, Math.min(0.3, drag.pitch + (ev.clientY - drag.y) * 0.003));
        drag.moved += Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y);
        drag.x = ev.clientX;
        drag.y = ev.clientY;
        if (heldId.startsWith("cartridge")) {
          cartridges.drag(cartridges.cases.find((c) => c.id === heldId), ev.movementX || 1, ev.movementY || 0);
        }
      }
      const now = performance.now();
      if (now - lastPick > 60) {
        lastPick = now;
        const hit = pick(ev);
        const id = hit?.id || "";
        if (id !== hoverId) {
          hoverId = id;
          setHovered(id ? LABELS[id] || id : "");
          renderer.domElement.style.cursor = id ? "pointer" : "grab";
        }
      }
    };

    const onPointerDown = (ev) => {
      drag.active = true;
      drag.x = ev.clientX;
      drag.y = ev.clientY;
      drag.moved = 0;
      renderer.domElement.setPointerCapture?.(ev.pointerId);
    };

    const onPointerUp = (ev) => {
      drag.active = false;
      renderer.domElement.releasePointerCapture?.(ev.pointerId);
      if (drag.moved > 10) return;
      const hit = pick(ev);
      const id = hit?.id || "";
      if (!id) return;
      if (id === heldId) {
        heldId = "";
        setHeld("");
        return;
      }
      heldId = id;
      setHeld(id);
    };

    const onKey = (ev) => {
      if (ev.key === "Escape") {
        heldId = "";
        setHeld("");
      }
      if (ev.key === "ArrowRight" && heldId.startsWith("book")) books.turn(heldId);
      if (ev.key === "ArrowLeft" && heldId.startsWith("book")) books.turn(heldId);
    };

    const onLeave = () => {
      drift.x = 0;
      drift.y = 0;
      drag.active = false;
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("keydown", onKey);

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(window.devicePixelRatio || 1);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;
      frame += 1;
      window.__r07Frames = frame;

      // Engine step: breath, and the spring that lifts each held prop.
      for (const l of lifts.values()) l.target = heldId && (heldId === "book-a" || heldId === "book-b" || heldId === "cartridge-gold") ? 1 : 0;
      stepRoom(room, { move: { x: 0, z: 0 } }, dt);

      shell.update(elapsed);
      sign.update(elapsed);
      consoles.update(elapsed);
      books.update(dt, heldId.startsWith("book") ? (heldId === "book-a" ? "book-0" : "book-1") : "");
      cartridges.update(dt, heldId);

      // Camera: a small drift with the pointer, plus the room's own breath.
      const breath = Math.sin(room.elapsed * 1.1) * 0.006;
      camera.position.x += (base.x + drift.x * 0.16 + drag.yaw - camera.position.x) * Math.min(1, dt * 3.5);
      camera.position.y += (base.y + breath - drift.y * 0.06 + drag.pitch * 0.2 - camera.position.y) * Math.min(1, dt * 3.5);
      camera.position.z += (base.z - Math.abs(drift.x) * 0.04 - camera.position.z) * Math.min(1, dt * 2.2);
      camera.lookAt(look);

      renderer.render(scene, camera);
      fpsCount += 1;
      if (now - fpsAcc >= 750) {
        setReadout({ fps: Math.round((fpsCount * 1000) / (now - fpsAcc)), calls: renderer.info.render.calls });
        window.__room07 = {
          host,
          fps: Math.round((fpsCount * 1000) / (now - fpsAcc)),
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          dpr: renderer.getPixelRatio(),
          ready: true,
        };
        fpsAcc = now;
        fpsCount = 0;
      }
      if (!didReady && frame > 2) {
        didReady = true;
        setReady(true);
      }
    }
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKey);
      // No context leak on route change: free every GPU resource we made.
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            for (const key of ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap"]) m[key]?.dispose?.();
            m.dispose?.();
          }
        }
      });
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.remove();
      if (window.__room07?.host === host) delete window.__room07;
      delete window.__room07Pick;
    };
  }, []);

  return (
    <div className={styles.room} data-room="room07" data-ready={ready ? "true" : "false"}>
      <div ref={hostRef} className={styles.canvas} aria-label="Room 07: the streamer room" role="img" />
      <div className={styles.vignette} aria-hidden="true" />
      <header className={styles.hudTop}>
        <p className={styles.eyebrow}>Room 07 / streamer room</p>
        <h2 className={styles.title}>shy* on air</h2>
        <ul className={styles.skills}>
          {SKILLS.map(([label, skill]) => (
            <li key={skill}>{label}</li>
          ))}
        </ul>
      </header>
      <footer className={styles.hudBottom}>
        <p className={styles.hint}>
          {held ? `${LABELS[held] || held} in hand · drag to turn · Esc to put back` : hovered ? `pick up ${hovered}` : "drag to look · click an object to pick it up"}
        </p>
        <p className={styles.readout}>
          <span>{readout.fps} fps</span>
          <span>{readout.calls} draws</span>
          <span className={styles.dot} aria-hidden="true" /> accent #FE3C01
        </p>
      </footer>
      <div className={styles.loading} data-done={ready ? "true" : "false"} aria-hidden={ready}>
        <span>lighting the room</span>
      </div>
    </div>
  );
}
