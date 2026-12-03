"use client";
import { useEffect, useRef } from "react";
import { motionForSection } from "./readerMotion";

/* ---------------------------------------------------------------------------
   The section field.

   One canvas, three layers of blocks, and a rhythm taken from the section's own
   record in `readerMotion.js`. Everything is drawn on a four-pixel grid with
   smoothing off, so it reads as pixels rather than as a blur — the same reason
   the site's sprites use `image-rendering: pixelated`.

   It is cheap on purpose: 24–34 blocks, a twenty-frame beat, no per-frame
   layout, and the loop parks itself when the strip is off-screen or the tab is
   hidden. The reader's own field switch (`data-rd-field="quiet"`) shortens every
   travel rather than stopping the drawing, which is the same rule the rest of
   the page follows.
   --------------------------------------------------------------------------- */

const GRID = 4;

export default function MotionSprites({ section = "lab", className = "" }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return undefined;
    const context = element.getContext("2d");
    if (!context) return undefined;

    const config = motionForSection(section).field;
    const root = document.querySelector(".page.rd");
    const ratio = Math.min(2, window.devicePixelRatio || 1);

    let width = 0;
    let height = 0;
    let motes = [];
    let frame = 0;
    let seen = true;
    let running = true;

    const snap = (value) => Math.round(value / GRID) * GRID;

    function seed() {
      motes = Array.from({ length: config.density }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 2 + Math.floor(Math.random() * 3) * 2,
        speed: 0.2 + Math.random() * 0.8,
        depth: 0.25 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function resize() {
      const box = element.getBoundingClientRect();
      width = Math.max(1, Math.round(box.width));
      height = Math.max(1, Math.round(box.height));
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.imageSmoothingEnabled = false;
      seed();
    }

    function draw(time) {
      if (!running) return;
      frame = requestAnimationFrame(draw);
      if (!seen || document.hidden) return;

      const damp = root?.getAttribute("data-rd-field") === "quiet" ? 0.35 : 1;
      const scrolled = (window.scrollY || 0) * 0.06;
      const span = height + GRID * 4;

      context.clearRect(0, 0, width, height);
      context.fillStyle = "#0b0912";
      context.fillRect(0, 0, width, height);

      for (const mote of motes) {
        const travel = (mote.y - scrolled * mote.depth + time * 0.02 * config.speed * mote.speed * damp) % span;
        const y = ((travel % span) + span) % span - GRID * 2;
        const x = mote.x + Math.sin(time * 0.0004 + mote.phase) * 10 * mote.depth * damp;
        context.fillStyle = mote.depth > 0.72 ? config.mote : config.dust;
        context.fillRect(snap(x), snap(y), mote.size, mote.size);
      }

      // A beat, not a wave: four blocks, one lit at a time, one step every
      // `config.beat` milliseconds. A ramp would read as a loading bar.
      const beat = Math.floor(time / config.beat) % 5;
      context.fillStyle = config.accent;
      for (let step = 0; step < 5; step += 1) {
        const lit = step === beat ? 1 : 0.22;
        context.globalAlpha = lit;
        context.fillRect(width - (5 - step) * GRID * 3 - GRID, height - GRID * 3, GRID * 2, GRID * 2);
      }
      context.globalAlpha = 1;
    }

    resize();
    frame = requestAnimationFrame(draw);

    const observer = new IntersectionObserver((entries) => {
      seen = entries.some((entry) => entry.isIntersecting);
    }, { rootMargin: "120px" });
    observer.observe(element);

    const watcher = new ResizeObserver(() => resize());
    watcher.observe(element);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      watcher.disconnect();
    };
  }, [section]);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
