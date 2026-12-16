"use client";
/* AVANTE_OPEN_WORLD.EXE — the in-desk web build of the open world.
   A small top-down night district drawn on one canvas: free roam in the coupe
   with WASD/arrows or the 44 px touch pad, wet streets, lit windows, rain.
   It is launched only from the Library tile for AVANTE OPEN WORLD. */

import { useEffect, useRef, useState } from "react";
import { isTopWindow } from "../desktopFocus";

const ACCENT = "#FE3C01";
const CELL = 112;
const ROAD = 25;
const CAR_R = 7;
const MAX_SPEED = 168;

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function isRoad(x, y) {
  const rx = ((x % CELL) + CELL) % CELL;
  const ry = ((y % CELL) + CELL) % CELL;
  return rx < ROAD || rx > CELL - ROAD || ry < ROAD || ry > CELL - ROAD;
}

function inBuilding(x, y) {
  if (isRoad(x, y)) return false;
  const rx = (((x % CELL) + CELL) % CELL) - CELL / 2;
  const ry = (((y % CELL) + CELL) % CELL) - CELL / 2;
  const half = (CELL - ROAD * 2) / 2 - 5;
  return Math.abs(rx) < half && Math.abs(ry) < half;
}

function blocked(x, y) {
  return inBuilding(x + CAR_R, y) || inBuilding(x - CAR_R, y) || inBuilding(x, y + CAR_R) || inBuilding(x, y - CAR_R);
}

export default function AvanteOpenWorld() {
  const root = useRef(null);
  const canvas = useRef(null);
  const held = useRef({ up: false, down: false, left: false, right: false });
  const [hud, setHud] = useState({ speed: 0, district: "KANDA · 07", metres: 0 });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return undefined;
    const ctx = el.getContext("2d");
    if (!ctx) return undefined;
    const car = { x: 0, y: 0, heading: 0, speed: 0, distance: 0 };
    const cam = { x: 0, y: 0 };
    let w = 1;
    let h = 1;
    let dpr = 1;
    const fit = () => {
      const box = el.getBoundingClientRect();
      w = Math.max(1, Math.round(box.width));
      h = Math.max(1, Math.round(box.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();

    const onKey = (event, down) => {
      if (!isTopWindow(root.current)) return;
      const key = event.key.toLowerCase();
      if (key === "w" || key === "arrowup") { held.current.up = down; event.preventDefault(); }
      else if (key === "s" || key === "arrowdown") { held.current.down = down; event.preventDefault(); }
      else if (key === "a" || key === "arrowleft") { held.current.left = down; event.preventDefault(); }
      else if (key === "d" || key === "arrowright") { held.current.right = down; event.preventDefault(); }
    };
    const kd = (event) => onKey(event, true);
    const ku = (event) => onKey(event, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    let raf = 0;
    let last = performance.now();
    let hidden = false;
    let publish = 0;
    const onVis = () => {
      hidden = document.hidden;
      if (!hidden) last = performance.now();
    };
    document.addEventListener("visibilitychange", onVis);

    function draw(now) {
      raf = requestAnimationFrame(draw);
      if (hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const input = held.current;
      const throttle = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      car.speed += throttle * (car.speed < 0 ? 220 : 150) * dt;
      if (!throttle) car.speed *= Math.max(0, 1 - 1.9 * dt);
      car.speed = Math.max(-MAX_SPEED * 0.45, Math.min(MAX_SPEED, car.speed));
      if (Math.abs(car.speed) > 4) {
        car.heading += steer * 2.4 * dt * Math.sign(car.speed) * Math.min(1, Math.abs(car.speed) / 70 + 0.35);
      }
      const nx = car.x + Math.sin(car.heading) * car.speed * dt;
      const ny = car.y + Math.cos(car.heading) * car.speed * dt;
      if (!blocked(nx, car.y)) car.x = nx;
      if (!blocked(car.x, ny)) car.y = ny;
      car.distance += Math.abs(car.speed) * dt * 0.04;
      cam.x += (car.x - cam.x) * Math.min(1, dt * 5);
      cam.y += (car.y - cam.y) * Math.min(1, dt * 5);

      ctx.fillStyle = "#07090c";
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2 - cam.x, h / 2 - cam.y);
      const gx0 = Math.floor((cam.x - w / 2) / CELL) - 1;
      const gx1 = Math.ceil((cam.x + w / 2) / CELL) + 1;
      const gy0 = Math.floor((cam.y - h / 2) / CELL) - 1;
      const gy1 = Math.ceil((cam.y + h / 2) / CELL) + 1;
      // roads
      ctx.fillStyle = "#11151b";
      for (let gx = gx0; gx <= gx1; gx += 1) ctx.fillRect(gx * CELL - ROAD, gy0 * CELL, ROAD * 2, (gy1 - gy0 + 1) * CELL);
      for (let gy = gy0; gy <= gy1; gy += 1) ctx.fillRect(gx0 * CELL, gy * CELL - ROAD, (gx1 - gx0 + 1) * CELL, ROAD * 2);
      // lane marks
      ctx.strokeStyle = "rgba(242,234,214,.18)";
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 12]);
      for (let gx = gx0; gx <= gx1; gx += 1) {
        ctx.beginPath(); ctx.moveTo(gx * CELL, gy0 * CELL); ctx.lineTo(gx * CELL, (gy1 + 1) * CELL); ctx.stroke();
      }
      for (let gy = gy0; gy <= gy1; gy += 1) {
        ctx.beginPath(); ctx.moveTo(gx0 * CELL, gy * CELL); ctx.lineTo((gx1 + 1) * CELL, gy * CELL); ctx.stroke();
      }
      ctx.setLineDash([]);
      // blocks and windows
      const half = (CELL - ROAD * 2) / 2 - 5;
      for (let gx = gx0; gx <= gx1; gx += 1) {
        for (let gy = gy0; gy <= gy1; gy += 1) {
          const bx = gx * CELL + ROAD + 5;
          const by = gy * CELL + ROAD + 5;
          ctx.fillStyle = hash(gx, gy) > 0.72 ? "#1d232c" : "#171c23";
          ctx.fillRect(bx, by, half * 2, half * 2);
          ctx.strokeStyle = "rgba(242,234,214,.12)";
          ctx.lineWidth = 1;
          ctx.strokeRect(bx + 0.5, by + 0.5, half * 2 - 1, half * 2 - 1);
          for (let r = 0; r < 4; r += 1) {
            for (let c = 0; c < 4; c += 1) {
              if (hash(gx * 13 + c, gy * 17 + r) < 0.42) continue;
              ctx.fillStyle = hash(gx + c * 3, gy + r * 5) > 0.55 ? "#f2ead6" : ACCENT;
              ctx.globalAlpha = 0.32 + hash(gx + c, gy + r) * 0.28;
              ctx.fillRect(bx + 6 + c * ((half * 2 - 12) / 4), by + 6 + r * ((half * 2 - 12) / 4), 4, 5);
              ctx.globalAlpha = 1;
            }
          }
        }
      }
      // rain
      ctx.strokeStyle = "rgba(242,234,214,.2)";
      ctx.lineWidth = 1;
      const t = now / 1000;
      for (let i = 0; i < 46; i += 1) {
        const rx = ((i * 97 + t * 180) % (w + 80)) - 40 - (w / 2 - cam.x);
        const ry = ((i * 53 + t * 420) % (h + 60)) - 30 - (h / 2 - cam.y);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 9); ctx.stroke();
      }
      // car
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(-car.heading);
      ctx.fillStyle = "rgba(254,60,1,.16)";
      ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-26, 24); ctx.lineTo(26, 24); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f2ead6";
      ctx.fillRect(-7, -12, 14, 24);
      ctx.fillStyle = "#0b0d10";
      ctx.fillRect(-5, -6, 10, 10);
      ctx.fillStyle = ACCENT;
      ctx.fillRect(-7, 10, 14, 3);
      ctx.restore();
      ctx.restore();

      if (now - publish > 180) {
        publish = now;
        const cell = Math.floor(car.y / CELL);
        setHud({
          speed: Math.round(Math.abs(car.speed) * 0.62),
          district: `KANDA · ${String(((Math.floor(car.x / CELL) + cell) % 90 + 90) % 90).padStart(2, "0")}`,
          metres: Math.round(car.distance),
        });
      }
    }
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const press = (dir) => ({
    onPointerDown: (event) => { event.preventDefault(); held.current[dir] = true; },
    onPointerUp: () => { held.current[dir] = false; },
    onPointerLeave: () => { held.current[dir] = false; },
    onPointerCancel: () => { held.current[dir] = false; },
  });

  return (
    <div className="app-shell aow" ref={root} data-app="aow">
      <header className="aow-head">
        <span>AVANTE_OPEN_WORLD.EXE</span>
        <span>{hud.district} · {hud.speed} km/h · {hud.metres} m</span>
      </header>
      <div className="aow-stage">
        <canvas ref={canvas} className="aow-canvas" aria-label="Avante Open World: a night city district driven in the coupe." />
        <div className="aow-pad" aria-label="Open World controls">
          <button type="button" aria-label="Accelerate" {...press("up")}>▲</button>
          <button type="button" aria-label="Steer left" {...press("left")}>◀</button>
          <button type="button" aria-label="Brake" {...press("down")}>▼</button>
          <button type="button" aria-label="Steer right" {...press("right")}>▶</button>
        </div>
      </div>
      <p className="aow-line">Free roam in the night district · WASD or arrows · touch pad · <b>Esc</b> closes the window</p>
    </div>
  );
}
