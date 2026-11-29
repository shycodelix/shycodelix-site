"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onGsapTick } from "./gsapTick";
import { subscribeDrift } from "./pointerDrift";

const ZONES = {
  work: { a: "--rd-zone-warm", b: "--rd-zone-gold", mode: "grid" },
  about: { a: "--rd-zone-cool", b: "--rd-zone-blue", mode: "nodes" },
  verified: { a: "--rd-zone-green", b: "--rd-zone-blue", mode: "nodes" },
  experience: { a: "--rd-zone-blue", b: "--rd-zone-pink", mode: "nodes" },
  skills: { a: "--rd-zone-pink", b: "--rd-zone-gold", mode: "nodes" },
  avante: { a: "--rd-zone-pink", b: "--rd-zone-warm", mode: "wave" },
  career: { a: "--rd-zone-cool", b: "--rd-zone-blue", mode: "grid" },
  setup: { a: "--rd-zone-green", b: "--rd-zone-gold", mode: "grid" },
  lab: { a: "--rd-zone-warm", b: "--rd-zone-gold", mode: "wave" },
  contact: { a: "--rd-zone-warm", b: "--rd-zone-pink", mode: "wave" },
};

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const lerp = (a, b, t) => a + (b - a) * t;
const parseColor = (value) => {
  const parts = (value.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  return parts.length === 3 ? parts : null;
};
const rgba = (color, alpha) => `rgba(${color[0] | 0}, ${color[1] | 0}, ${color[2] | 0}, ${alpha})`;

function resolveColor(root, value, fallback) {
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;width:0;height:0;pointer-events:none;opacity:0";
  probe.style.backgroundColor = value;
  root.appendChild(probe);
  const color = parseColor(getComputedStyle(probe).backgroundColor);
  probe.remove();
  return color || fallback;
}

export default function ReaderAtmosphere() {
  const wrap = useRef(null);
  const [zone, setZone] = useState("about");
  const zoneRef = useRef(zone);
  zoneRef.current = zone;

  useEffect(() => {
    const canvas = wrap.current?.querySelector("canvas");
    const root = document.querySelector(".page.rd");
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !root || !ctx) return;

    gsap.registerPlugin(ScrollTrigger);
    let width = 1;
    let height = 1;
    let scrollProgress = 0;
    let time = 0;
    let lastZone = "";
    let fieldLift = 0;
    let fieldAmp = 1;
    let fieldTint = [255, 255, 255];
    const pointer = { x: 0, y: 0, vx: 0, vy: 0 };
    const current = { a: [128, 128, 128], b: [128, 128, 128], grid: 0, nodes: 0, wave: 0 };
    const target = { a: [128, 128, 128], b: [128, 128, 128], grid: 0, nodes: 0, wave: 0 };
    const particles = Array.from({ length: 38 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.00012 + Math.random() * 0.00028,
      size: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    }));
    const nodes = Array.from({ length: 17 }, (_, i) => ({
      x: 0.08 + ((i * 0.6180339) % 1) * 0.84,
      y: 0.1 + ((i * 0.381966) % 1) * 0.8,
      phase: i * 0.71,
      size: 0.8 + (i % 4) * 0.35,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const readSurface = () => {
      const style = getComputedStyle(root);
      fieldLift = clamp(parseFloat(style.getPropertyValue("--rd-field-lift")) || 0, 0, 1);
      fieldAmp = clamp(parseFloat(style.getPropertyValue("--rd-field-amp")) || 1, 0.05, 1);
      const tint = style.getPropertyValue("--rd-field-tint").trim() || style.backgroundColor;
      fieldTint = resolveColor(root, tint, [255, 255, 255]);
    };

    const readZone = () => {
      const nextZone = zoneRef.current;
      if (nextZone === lastZone) return;
      lastZone = nextZone;
      const palette = ZONES[nextZone] || ZONES.about;
      const a = resolveColor(root, `var(${palette.a})`, current.a);
      const b = resolveColor(root, `var(${palette.b})`, current.b);
      const liftedA = a.map((value, i) => lerp(value, fieldTint[i], fieldLift));
      const liftedB = b.map((value, i) => lerp(value, fieldTint[i], fieldLift));
      target.a = liftedA;
      target.b = liftedB;
      target.grid = palette.mode === "grid" ? 1 : 0;
      target.nodes = palette.mode === "nodes" ? 1 : 0;
      target.wave = palette.mode === "wave" ? 1 : 0;
    };

    const pool = (x, y, radius, color, alpha) => {
      if (alpha < 0.005) return;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, rgba(color, alpha));
      gradient.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    };

    const drawGrid = (weight, driftX, driftY) => {
      const alpha = 0.11 * fieldAmp * weight;
      if (alpha < 0.005) return;
      const step = Math.max(56, Math.round(width / 16));
      const shift = (time * 0.12 + scrollProgress * step * 2) % step;
      ctx.strokeStyle = rgba(current.b, alpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -step + shift + driftX; x < width + step; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = -step + shift * 0.6 + driftY; y < height + step; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
    };

    const drawNodes = (weight, driftX, driftY) => {
      const alpha = 0.2 * fieldAmp * weight;
      if (alpha < 0.005) return;
      const points = nodes.map((node) => ({
        x: node.x * width + Math.sin(time * 0.006 + node.phase) * 16 + driftX,
        y: node.y * height + Math.cos(time * 0.005 + node.phase) * 14 + driftY,
        size: node.size,
      }));
      ctx.strokeStyle = rgba(current.b, alpha * 0.62);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      points.forEach((point, i) => {
        for (let j = i + 1; j < points.length; j += 1) {
          const other = points[j];
          if (Math.hypot(point.x - other.x, point.y - other.y) < 210) {
            ctx.moveTo(point.x, point.y);
            ctx.lineTo(other.x, other.y);
          }
        }
      });
      ctx.stroke();
      ctx.fillStyle = rgba(current.a, alpha);
      points.forEach((point, i) => {
        ctx.beginPath();
        ctx.arc(point.x, point.y, point.size * (1 + Math.sin(time * 0.01 + i) * 0.18), 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const drawWave = (weight, driftY) => {
      const alpha = 0.16 * fieldAmp * weight;
      if (alpha < 0.005) return;
      ctx.strokeStyle = rgba(current.a, alpha);
      ctx.lineWidth = 1;
      for (let row = 0; row < 4; row += 1) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 12) {
          const y = height * (0.32 + row * 0.12) + Math.sin(x * 0.009 + time * 0.022 + row) * 16 + driftY;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const draw = (_time, delta = 16.67) => {
      const step = Math.min(delta || 16.67, 50) / 16.67;
      time += step;
      readZone();
      const ease = 0.035;
      current.a = current.a.map((value, i) => lerp(value, target.a[i], ease));
      current.b = current.b.map((value, i) => lerp(value, target.b[i], ease));
      current.grid = lerp(current.grid, target.grid, ease);
      current.nodes = lerp(current.nodes, target.nodes, ease);
      current.wave = lerp(current.wave, target.wave, ease);

      const driftX = pointer.x * 2.1 + pointer.vx * 0.12;
      const driftY = pointer.y * 2.1 + pointer.vy * 0.12;
      ctx.clearRect(0, 0, width, height);
      pool(width * (0.22 + Math.sin(time * 0.0013) * 0.08) + driftX, height * (0.27 + scrollProgress * 0.12) + driftY, Math.max(width, height) * 0.67, current.a, 0.12 * fieldAmp);
      pool(width * (0.8 + Math.cos(time * 0.001) * 0.07) - driftX, height * (0.72 - scrollProgress * 0.1) - driftY, Math.max(width, height) * 0.62, current.b, 0.1 * fieldAmp);
      pool(width * (0.52 + Math.sin(time * 0.0007 + 2) * 0.16), height * 0.5, Math.max(width, height) * 0.42, current.a, 0.055 * fieldAmp);

      const sweepY = height * (0.85 - scrollProgress * 0.7 + Math.sin(time * 0.001) * 0.08);
      const sweep = ctx.createLinearGradient(0, sweepY - height * 0.3, width, sweepY + height * 0.3);
      sweep.addColorStop(0, rgba(current.a, 0));
      sweep.addColorStop(0.48, rgba(current.b, 0.08 * fieldAmp));
      sweep.addColorStop(0.58, rgba(current.a, 0.065 * fieldAmp));
      sweep.addColorStop(1, rgba(current.b, 0));
      ctx.fillStyle = sweep;
      ctx.fillRect(0, 0, width, height);

      drawGrid(current.grid, driftX, driftY);
      drawNodes(current.nodes, driftX, driftY);
      drawWave(current.wave, driftY);

      ctx.lineCap = "round";
      particles.forEach((particle) => {
        const angle = Math.sin(particle.x * 7 + particle.y * 5 + time * 0.003 + particle.phase) * Math.PI;
        particle.x = (particle.x + Math.cos(angle) * particle.speed * step + 1) % 1;
        particle.y = (particle.y + Math.sin(angle) * particle.speed * step + pointer.vy * 0.000002 + 1) % 1;
        const x = particle.x * width + driftX;
        const y = particle.y * height + driftY;
        const length = 5 + particle.size * (4 + Math.min(2, Math.abs(pointer.vy) / 12));
        ctx.strokeStyle = rgba(current.a, 0.16 * fieldAmp);
        ctx.lineWidth = 0.6 + particle.size * 0.35;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - Math.cos(angle) * length, y - Math.sin(angle) * length);
        ctx.stroke();
      });
    };

    resize();
    readSurface();
    readZone();
    const stopDrift = subscribeDrift(({ x, y, vx, vy }) => {
      pointer.x = x;
      pointer.y = y;
      pointer.vx = vx;
      pointer.vy = vy;
    });

    const sections = Object.keys(ZONES)
      .map((id) => document.getElementById(id))
      .filter((section) => section && root.contains(section));
    const sectionTriggers = sections.map((section) => ScrollTrigger.create({
      trigger: section,
      start: "top center",
      end: "bottom center",
      onEnter: () => setZone(section.id),
      onEnterBack: () => setZone(section.id),
    }));
    const progressTrigger = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => { scrollProgress = self.progress; },
    });
    const syncZone = () => {
      const center = window.innerHeight / 2;
      const section = sections.find((item) => {
        const rect = item.getBoundingClientRect();
        return rect.top <= center && rect.bottom >= center;
      });
      if (section) setZone(section.id);
    };
    syncZone();

    const themeObserver = new MutationObserver(() => {
      readSurface();
      lastZone = "";
      readZone();
    });
    themeObserver.observe(root, { attributes: true, attributeFilter: ["data-rd-theme"] });
    const onResize = () => {
      resize();
      readSurface();
      lastZone = "";
      readZone();
      ScrollTrigger.refresh();
      syncZone();
    };
    addEventListener("resize", onResize);
    const stopTick = onGsapTick(draw);
    ScrollTrigger.refresh();

    return () => {
      stopTick();
      stopDrift();
      themeObserver.disconnect();
      sectionTriggers.forEach((trigger) => trigger.kill());
      progressTrigger.kill();
      removeEventListener("resize", onResize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  return (
    <div ref={wrap} className="rd-atmos" data-zone={zone} aria-hidden="true">
      <canvas />
    </div>
  );
}
