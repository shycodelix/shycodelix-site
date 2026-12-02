"use client";
import { useEffect, useRef } from "react";
import { onGsapTick } from "./gsapTick";
import { onScrollTick } from "./scrollTick";
import { subscribeDrift } from "./pointerDrift";

/* ---------------------------------------------------------------------------
   The reader's ground.

   One fixed 2D canvas behind everything the reader reads, animated on the same
   GSAP clock as Lenis and the scroll scrub, and driven by three inputs:

   - scroll: progress through the document lifts the field and drags the colour
     pools with it, so the page has a horizon rather than a wallpaper;
   - pointer: the shared drift leans the pools and lengthens the streaks;
   - destination: data-rd-tab on the page root (set by the rail) switches the
     palette and the drawing language — rules for work, a constellation for
     about, rings for the lab — crossfaded rather than cut.

   Cost is kept honest by drawing the soft colour layer at a third or a quarter
   of the viewport and scaling it up: radial gradients are the expensive part of
   a full-bleed canvas, and the upscale is invisible on a blur. The streaks and
   the constellation are drawn at full resolution, as strokes.
   --------------------------------------------------------------------------- */

const TAB_PALETTES = {
  work: { a: [255, 74, 0], b: [255, 158, 64] },
  about: { a: [22, 88, 255], b: [116, 160, 255] },
  lab: { a: [0, 186, 150], b: [255, 96, 40] },
};

// The section on screen tints the destination's second hue, so scrolling the
// record shifts the field without the three destinations losing their colour.
const ZONE_TINT = {
  work: [255, 74, 0],
  skills: [255, 140, 40],
  verified: [60, 110, 255],
  experience: [96, 110, 210],
  career: [130, 150, 210],
  about: [22, 88, 255],
  avante: [255, 90, 60],
  setup: [30, 160, 130],
  lab: [0, 186, 150],
  contact: [255, 74, 0],
};

const ZONE_IDS = Object.keys(ZONE_TINT);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (from, to, t) => from + (to - from) * t;
const mix = (from, to, t) => [
  lerp(from[0], to[0], t),
  lerp(from[1], to[1], t),
  lerp(from[2], to[2], t),
];

export default function ReaderField() {
  const wrap = useRef(null);

  useEffect(() => {
    const host = wrap.current;
    const canvas = host?.querySelector("canvas");
    const root = document.querySelector(".page.rd");
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!host || !canvas || !root || !ctx) return;

    // The soft layer: radial gradients painted small, then blitted up.
    const low = document.createElement("canvas");
    const lowCtx = low.getContext("2d");
    if (!lowCtx) return;

    // Grain: three noise tiles, generated once and cycled a few frames apart, so
    // the field has a texture instead of the soft-focus look a pure gradient
    // gives. Nothing is regenerated per frame.
    const makeGrain = (size = 128) => {
      const tile = document.createElement("canvas");
      tile.width = size;
      tile.height = size;
      const tileCtx = tile.getContext("2d");
      if (!tileCtx) return tile;
      const image = tileCtx.createImageData(size, size);
      for (let i = 0; i < image.data.length; i += 4) {
        const v = Math.random() * 255;
        image.data[i] = v;
        image.data[i + 1] = v;
        image.data[i + 2] = v;
        image.data[i + 3] = 255;
      }
      tileCtx.putImageData(image, 0, 0);
      return tile;
    };
    const grainPatterns = [makeGrain(), makeGrain(), makeGrain()].map((tile) => ctx.createPattern(tile, "repeat"));

    let width = 1;
    let height = 1;
    let lowW = 1;
    let lowH = 1;
    let scrollRange = 1;
    let scrollProgress = 0;
    let time = 0;
    let pulse = 0;
    let amp = 0.9;
    let zone = "work";
    let tab = root.getAttribute("data-rd-tab") || "work";
    let lastMeasureY = Number.NEGATIVE_INFINITY;

    const pointer = { x: 0, y: 0, vx: 0, vy: 0 };
    const colour = { a: [...TAB_PALETTES.work.a], b: [...TAB_PALETTES.work.b] };
    const target = { a: [...TAB_PALETTES.work.a], b: [...TAB_PALETTES.work.b] };
    const weights = { work: 1, about: 0, lab: 0 };

    // A phone draws fewer streaks and fewer constellation nodes. The field reads
    // the same either way; this is the difference between a wash that moves and
    // one that costs a frame budget it does not have.
    const narrow = (window.innerWidth || 0) < 560;
    const streaks = Array.from({ length: narrow ? 26 : 54 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.00014 + Math.random() * 0.00042,
      length: 0.006 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
      weight: 0.35 + Math.random() * 0.65,
    }));

    const nodes = Array.from({ length: narrow ? 12 : 18 }, (_, i) => ({
      x: 0.1 + ((i * 0.6180339) % 1) * 0.8,
      y: 0.12 + ((i * 0.381966) % 1) * 0.76,
      phase: i * 0.83,
    }));

    const rgba = (rgb, alpha) => {
      const a = Number.isFinite(alpha) ? clamp(alpha, 0, 1) : 0;
      return `rgba(${rgb[0] | 0}, ${rgb[1] | 0}, ${rgb[2] | 0}, ${a.toFixed(3)})`;
    };

    const paletteFor = (nextTab, nextZone) => {
      const base = TAB_PALETTES[nextTab] || TAB_PALETTES.work;
      const tint = ZONE_TINT[nextZone] || ZONE_TINT.work;
      target.a = [base.a[0], base.a[1], base.a[2]];
      target.b = mix(base.b, tint, 0.45);
    };

    const resize = () => {
      width = window.innerWidth || 1;
      height = window.innerHeight || 1;
      // Phone pixels buy nothing on a blurred wash, so the small screen draws at
      // a lower ratio than the desktop one and keeps the same frame budget.
      const cap = width < 560 ? 1.25 : 1.5;
      const dpr = Math.min(window.devicePixelRatio || 1, cap);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const divisor = width < 560 ? 3 : 4;
      lowW = Math.max(48, Math.round(width / divisor));
      lowH = Math.max(48, Math.round(height / divisor));
      low.width = lowW;
      low.height = lowH;
    };

    // The reading surface decides how strongly the field may push against its
    // own ink (see --rd-field-alpha in ReaderField.css).
    const readSurface = () => {
      const value = parseFloat(getComputedStyle(root).getPropertyValue("--rd-field-alpha"));
      amp = Number.isFinite(value) && value > 0 ? clamp(value, 0.2, 1) : 0.9;
    };

    const measure = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      if (Math.abs(y - lastMeasureY) < 28) return;
      lastMeasureY = y;
      const doc = document.documentElement;
      scrollRange = Math.max(1, doc.scrollHeight - doc.clientHeight);

      const centre = height / 2;
      let found = "";
      ZONE_IDS.forEach((id) => {
        if (found) return;
        const el = document.getElementById(id);
        if (!el || !root.contains(el)) return;
        const box = el.getBoundingClientRect();
        if (box.top <= centre && box.bottom >= centre) found = id;
      });
      if (found && found !== zone) {
        zone = found;
        paletteFor(tab, zone);
      }
    };

    const blobAt = (fx, fy, fr, rgb, alpha) => {
      if (alpha <= 0.004) return;
      const x = clamp(fx, -0.35, 1.35) * lowW;
      const y = clamp(fy, -0.35, 1.35) * lowH;
      const radius = Math.max(8, fr * lowW);
      const gradient = lowCtx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, rgba(rgb, alpha));
      gradient.addColorStop(0.55, rgba(rgb, alpha * 0.36));
      gradient.addColorStop(1, rgba(rgb, 0));
      lowCtx.fillStyle = gradient;
      lowCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };

    // work — a moving set of vertical rules, the page's own column grid.
    const drawRules = (weight, driftX) => {
      const alpha = 0.11 * amp * weight;
      if (alpha < 0.004) return;
      const gap = Math.max(62, width / 14);
      const shift = (time * 0.18 + scrollProgress * gap * 4) % gap;
      ctx.strokeStyle = rgba(colour.b, alpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -gap + shift + driftX * 0.4; x < width + gap; x += gap) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      ctx.stroke();
    };

    // about — a constellation that breathes, joined while the nodes are close.
    const drawNodes = (weight, driftX, driftY) => {
      const alpha = 0.24 * amp * weight;
      if (alpha < 0.004) return;
      const points = nodes.map((node) => ({
        x: (node.x + Math.sin(time * 0.00031 + node.phase) * 0.012) * width + driftX * 0.5,
        y: (node.y + Math.cos(time * 0.00027 + node.phase) * 0.01) * height + driftY * 0.5,
      }));

      ctx.strokeStyle = rgba(colour.b, alpha * 0.55);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
          const from = points[i];
          const to = points[j];
          if (Math.hypot(from.x - to.x, from.y - to.y) < 230) {
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
          }
        }
      }
      ctx.stroke();

      ctx.fillStyle = rgba(colour.a, alpha);
      points.forEach((point, i) => {
        const radius = 1.4 + Math.sin(time * 0.0011 + i) * 0.5;
        ctx.beginPath();
        ctx.arc(point.x, point.y, Math.max(0.6, radius), 0, Math.PI * 2);
        ctx.fill();
      });
    };

    // lab — rings leaving a centre that sits under the copy, like a monitor hum.
    const drawRings = (weight, driftX, driftY) => {
      const alpha = 0.16 * amp * weight;
      if (alpha < 0.004) return;
      const cx = width * 0.5 + driftX * 0.6;
      const cy = height * 0.62 + driftY * 0.6;
      const reach = Math.max(width, height) * 1.15;
      ctx.lineWidth = 1;
      for (let ring = 0; ring < 5; ring += 1) {
        const radius = ((time * 0.22 + ring * 240) % reach) + 40;
        const fade = alpha * clamp(1 - radius / (reach * 1.25), 0, 1);
        if (fade < 0.004) continue;
        ctx.strokeStyle = rgba(colour.a, fade);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const draw = (_tick, delta) => {
      // A backgrounded tab keeps its ticker; nothing behind a hidden page is
      // worth a frame, and the field is a full-viewport redraw every time.
      if (document.hidden) return;
      const step = Math.min(delta || 16.67, 48) / 16.67;
      time += step;

      const nextTab = root.getAttribute("data-rd-tab") || "work";
      if (nextTab !== tab) {
        tab = nextTab;
        paletteFor(tab, zone);
        pulse = 1;
      }
      pulse = Math.max(0, pulse - step * 0.02);

      const ease = 0.05;
      for (let i = 0; i < 3; i += 1) {
        colour.a[i] = lerp(colour.a[i], target.a[i], ease);
        colour.b[i] = lerp(colour.b[i], target.b[i], ease);
      }
      weights.work = lerp(weights.work, tab === "work" ? 1 : 0, 0.06);
      weights.about = lerp(weights.about, tab === "about" ? 1 : 0, 0.06);
      weights.lab = lerp(weights.lab, tab === "lab" ? 1 : 0, 0.06);

      const y = window.scrollY || window.pageYOffset || 0;
      scrollProgress = clamp(y / scrollRange, 0, 1);

      const driftX = pointer.x * 2.2;
      const driftY = pointer.y * 2.2;
      const sway = Math.sin(time * 0.00042);
      const roll = Math.cos(time * 0.00033);
      const sway2 = Math.sin(time * 0.00027 + 1.7);

      lowCtx.clearRect(0, 0, lowW, lowH);
      blobAt(
        0.3 + sway * 0.07 + (driftX / width) * 0.18,
        0.26 + scrollProgress * 0.32 + roll * 0.05 + (driftY / height) * 0.18,
        0.82,
        colour.a,
        0.34 * amp
      );
      blobAt(
        0.76 - roll * 0.06 - (driftX / width) * 0.14,
        0.7 - scrollProgress * 0.24 + sway * 0.06 - (driftY / height) * 0.14,
        0.74,
        colour.b,
        0.26 * amp
      );
      blobAt(
        0.52 + sway2 * 0.15,
        0.48 - scrollProgress * 0.1 + sway2 * 0.04,
        0.52,
        [(colour.a[0] + colour.b[0]) / 2, (colour.a[1] + colour.b[1]) / 2, (colour.a[2] + colour.b[2]) / 2],
        0.18 * amp
      );

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(low, 0, 0, width, height);

      // The destination changed: one ring leaves the centre of the page.
      if (pulse > 0.01) {
        const radius = (1 - pulse) * Math.max(width, height) * 0.9 + 20;
        ctx.strokeStyle = rgba(colour.a, 0.3 * pulse * amp);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(width * 0.5 + driftX * 0.5, height * 0.45 + driftY * 0.5, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Streaks: short strokes carried by a flow field, longer when the wheel
      // is moving, so the field answers the scroll as well as the hand.
      const stretch = 0.65 + Math.min(2.4, Math.abs(pointer.vy) / 16);
      streaks.forEach((streak) => {
        const angle = Math.sin(streak.x * 6.1 + streak.y * 3.7 + time * 0.00046 + streak.phase) * Math.PI * 1.35;
        streak.x += Math.cos(angle) * streak.speed * step;
        streak.y += Math.sin(angle) * streak.speed * step - 0.00004 * step;
        if (streak.x < -0.05) streak.x += 1.1;
        if (streak.x > 1.05) streak.x -= 1.1;
        if (streak.y < -0.05) streak.y += 1.1;
        if (streak.y > 1.05) streak.y -= 1.1;

        const x = streak.x * width + driftX * 0.6;
        const yy = streak.y * height + driftY * 0.6;
        const length = (10 + streak.length * 220) * stretch;
        ctx.strokeStyle = rgba(colour.b, (0.09 + 0.14 * streak.weight) * amp);
        ctx.lineWidth = 0.55 + streak.weight * 0.7;
        ctx.beginPath();
        ctx.moveTo(x, yy);
        ctx.lineTo(x - Math.cos(angle) * length, yy - Math.sin(angle) * length);
        ctx.stroke();
      });

      drawRules(weights.work, driftX);
      drawNodes(weights.about, driftX, driftY);
      drawRings(weights.lab, driftX, driftY);

      // Film grain, on the same clock: three tiles cycled every few frames and
      // offset by the scroll and the hand, so the texture moves with the page.
      // Phones skip it — a full-viewport overlay blend is the one thing in this
      // file that costs more than it gives on a small screen.
      if (width >= 560) {
        const pattern = grainPatterns[Math.floor(time / 3) % grainPatterns.length];
        if (pattern) {
          const ox = -((scrollProgress * 220 + time * 0.7) % 128);
          const oy = -((pointer.y * 4 + time * 0.3) % 128);
          ctx.save();
          ctx.globalCompositeOperation = "overlay";
          ctx.globalAlpha = 0.14 * amp;
          ctx.translate(ox, oy);
          ctx.fillStyle = pattern;
          ctx.fillRect(-128, -128, width + 256, height + 256);
          ctx.restore();
        }
      }

      ctx.globalCompositeOperation = "source-over";
    };

    resize();
    readSurface();
    measure();
    paletteFor(tab, zone);

    const stopDrift = subscribeDrift(({ x, y, vx, vy }) => {
      pointer.x = x;
      pointer.y = y;
      pointer.vx = vx;
      pointer.vy = vy;
    });

    const stopScroll = onScrollTick(measure);

    const surfaceWatch = new MutationObserver(readSurface);
    surfaceWatch.observe(root, { attributes: true, attributeFilter: ["data-rd-theme", "data-size", "data-rd-field"] });

    const onResize = () => {
      resize();
      readSurface();
      lastMeasureY = Number.NEGATIVE_INFINITY;
      measure();
    };
    addEventListener("resize", onResize);

    const stopTick = onGsapTick(draw);

    return () => {
      stopTick();
      stopDrift();
      stopScroll();
      surfaceWatch.disconnect();
      removeEventListener("resize", onResize);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  return (
    <div ref={wrap} className="rd-field" aria-hidden="true">
      <canvas />
    </div>
  );
}
