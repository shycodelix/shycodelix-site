"use client";
import { useEffect, useRef } from "react";
import { mascot, PAL } from "../app/sprites";

/* ---------------------------------------------------------------------------
   SCREEN_SAVER.SYS

   Four savers, the way a 2001 machine had four: flying toasters, a starfield,
   the logo bouncing off the edges, and rain of characters. The canvas is one
   full-viewport drawing, and any key or click wakes the machine.

   Nothing is a video and nothing is downloaded: the toasters are rectangles on
   the one clock, and the logo is the same pixel face the boot screen uses.
   --------------------------------------------------------------------------- */

export const SAVERS = [
  ["toasters", "Flying toasters"],
  ["stars", "Starfield"],
  ["logo", "Bouncing logo"],
  ["matrix", "Matrix rain"],
  ["mystify", "Mystify"],
];

const LABEL = Object.fromEntries(SAVERS);
const GLYPHS = "01SHYCDELIX*+";

function paint(ctx, art, x, y, scale) {
  art.trim().split("\n").forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      const colour = PAL[ch];
      if (!colour) return;
      ctx.fillStyle = colour;
      ctx.fillRect(x + rx * scale, y + ry * scale, scale, scale);
    });
  });
}

export default function Screensaver({ mode = "stars", onExit }) {
  const canvas = useRef(null);
  const root = useRef(null);

  // An overlay takes the keyboard with it and gives it back.
  useEffect(() => {
    const from = document.activeElement;
    const el = root.current;
    if (el) el.focus({ preventScroll: true });
    return () => {
      if (from && from.isConnected) from.focus({ preventScroll: true });
    };
  }, []);

  // Any key or a click ends it, as a real screen saver would. Capture, and stop
  // the event: the desktop's own shortcuts (Esc closing a window, F1, the Konami
  // code) must not also fire on the key that woke the machine.
  useEffect(() => {
    const end = (event) => {
      event.preventDefault();
      event.stopPropagation();
      onExit();
    };
    window.addEventListener("keydown", end, true);
    window.addEventListener("pointerdown", end, true);
    return () => {
      window.removeEventListener("keydown", end, true);
      window.removeEventListener("pointerdown", end, true);
    };
  }, [onExit]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el && el.getContext("2d");
    if (!el || !ctx) return undefined;

    let raf = 0;
    let w = 0;
    let h = 0;
    let last = performance.now();
    const grain = Math.min(window.devicePixelRatio || 1, 2);

    const size = () => {
      w = el.clientWidth || window.innerWidth;
      h = el.clientHeight || window.innerHeight;
      el.width = Math.round(w * grain);
      el.height = Math.round(h * grain);
      ctx.setTransform(grain, 0, 0, grain, 0, 0);
    };
    size();

    // Each saver keeps its own little world, and only one is ever built.
    let world = null;

    if (mode === "toasters") {
      world = Array.from({ length: 12 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 30 + Math.random() * 46,
        vy: 18 + Math.random() * 30,
        phase: Math.random() * Math.PI * 2,
      }));
    } else if (mode === "stars") {
      world = Array.from({ length: 140 }, () => ({
        a: Math.random() * Math.PI * 2,
        r: Math.random(),
        s: 0.1 + Math.random() * 0.35,
      }));
    } else if (mode === "logo") {
      world = { x: w / 2, y: h / 2, vx: 150, vy: 112 };
    } else if (mode === "mystify") {
      // Four lines, each with its own bounce, and a trail behind each one.
      world = [0, 1, 2, 3].map(() => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 120),
        vy: (Math.random() < 0.5 ? -1 : 1) * (80 + Math.random() * 110),
        trail: [],
      }));
    } else {
      const cell = 20;
      world = Array.from({ length: Math.ceil(w / cell) + 1 }, (_, i) => ({
        x: i * cell,
        y: Math.random() * h,
        s: 46 + Math.random() * 96,
        chars: Array.from({ length: 16 }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]),
      }));
    }

    // Under reduced motion the saver draws its first frame and parks: the joke
    // is the window, not the movement. A hidden tab parks it for the same
    // reason — no one is looking at the screen it is animating for.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (now) => {
      if (!reduce) raf = requestAnimationFrame(draw);
      if (document.hidden) return;
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;

      ctx.fillStyle = "#06060b";
      ctx.fillRect(0, 0, w, h);

      if (mode === "stars") {
        const cx = w / 2;
        const cy = h / 2;
        const reach = Math.hypot(w, h) / 2;
        world.forEach((star) => {
          star.r += star.s * dt;
          if (star.r > 1.05) {
            star.r = 0.02;
            star.a = Math.random() * Math.PI * 2;
          }
          const x = cx + Math.cos(star.a) * star.r * reach;
          const y = cy + Math.sin(star.a) * star.r * reach;
          ctx.fillStyle = `rgba(207, 224, 247, ${0.22 + star.r * 0.72})`;
          ctx.fillRect(x, y, 2, 2);
        });
      } else if (mode === "toasters") {
        world.forEach((toaster) => {
          toaster.x += toaster.vx * dt;
          toaster.y += toaster.vy * dt;
          if (toaster.x > w + 60) {
            toaster.x = -60;
            toaster.y = Math.random() * h;
          }
          if (toaster.y > h + 60) {
            toaster.y = -60;
            toaster.x = Math.random() * w;
          }
          const flap = Math.sin(now * 0.008 + toaster.phase) * 5;
          ctx.fillStyle = "#b8a888";
          ctx.fillRect(toaster.x - 14, toaster.y - flap, 12, 6);
          ctx.fillRect(toaster.x + 18, toaster.y - flap, 12, 6);
          ctx.fillStyle = "#d8cdb0";
          ctx.fillRect(toaster.x - 6, toaster.y - 8, 28, 22);
          ctx.fillStyle = "#8d7f63";
          ctx.fillRect(toaster.x - 6, toaster.y - 8, 28, 3);
          ctx.fillStyle = "#3a342a";
          ctx.fillRect(toaster.x + 3, toaster.y + 16, 2, 5);
          ctx.fillRect(toaster.x + 15, toaster.y + 16, 2, 5);
        });
      } else if (mode === "logo") {
        const box = world;
        const side = 17 * 4;
        box.x += box.vx * dt;
        box.y += box.vy * dt;
        if (box.x < 10 || box.x > w - side - 10) box.vx *= -1;
        if (box.y < 10 || box.y > h - side * 0.95 - 10) box.vy *= -1;
        box.x = Math.max(10, Math.min(Math.max(10, w - side - 10), box.x));
        box.y = Math.max(10, Math.min(Math.max(10, h - side * 0.95 - 10), box.y));
        ctx.fillStyle = "rgba(207, 224, 247, 0.08)";
        ctx.fillRect(box.x - 6, box.y - 6, side + 12, side + 12);
        paint(ctx, mascot, box.x, box.y, 4);
      } else if (mode === "mystify") {
        world.forEach((line, i) => {
          line.x += line.vx * dt;
          line.y += line.vy * dt;
          if (line.x < 0 || line.x > w) line.vx *= -1;
          if (line.y < 0 || line.y > h) line.vy *= -1;
          line.x = Math.max(0, Math.min(w, line.x));
          line.y = Math.max(0, Math.min(h, line.y));
          line.trail.unshift({ x: line.x, y: line.y });
          if (line.trail.length > 48) line.trail.pop();

          const hue = Math.round((i * 64 + now * 0.02) % 360);
          ctx.lineWidth = 2;
          ctx.strokeStyle = `hsla(${hue}, 82%, 62%, 0.6)`;
          // Two polylines: the trail, and the same trail reflected, which is
          // the whole of the trick and older than this desktop.
          [1, -1].forEach((side) => {
            ctx.beginPath();
            line.trail.forEach((point, index) => {
              const x = side === 1 ? point.x : w - point.x;
              if (index === 0) ctx.moveTo(x, point.y);
              else ctx.lineTo(x, point.y);
            });
            ctx.stroke();
          });
        });
      } else {
        const cell = 20;
        ctx.font = "13px monospace";
        world.forEach((column) => {
          column.y += column.s * dt;
          if (column.y - 16 * cell > h) {
            column.y = -Math.random() * 200;
            column.s = 46 + Math.random() * 96;
            column.chars = column.chars.map(() => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
          }
          column.chars.forEach((ch, i) => {
            const y = column.y - i * cell;
            if (y < -cell || y > h + cell) return;
            const fade = i === 0 ? 1 : Math.max(0.08, 0.78 - i * 0.05);
            ctx.fillStyle = `rgba(57, 211, 83, ${fade})`;
            ctx.fillText(ch, column.x, y);
          });
        });
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode]);

  return (
    <div
      className="px-saver"
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${LABEL[mode] || "Screen saver"}`}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <p className="px-saver-note">
        <b>{LABEL[mode] || "Screen saver"}</b> · any key or a click wakes the machine
      </p>
    </div>
  );
}
