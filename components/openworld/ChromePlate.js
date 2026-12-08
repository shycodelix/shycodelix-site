"use client";
import { useEffect, useRef } from "react";

/* ---------------------------------------------------------------------------
   A chrome wordmark, painted rather than clipped.

   The obvious way to build a metallic title is to clip a gradient to the
   glyphs, and it is the one way this site cannot use: both contrast sweeps
   (`scripts/contrast-audit.mjs` and `scripts/zone-text-contrast.mjs`) read
   `color`, and a transparent text fill measures as nothing at all — a wordmark
   nobody can audit is a wordmark that can go unreadable without a check
   noticing. So the plate is a canvas: decorative, `aria-hidden`, with the
   district's name kept in real text beside it.

   The chrome is three passes on one canvas: a vertical light / dark / light
   ramp for the metal, one narrow white band swept across the letterforms for
   the glint, and a hairline stroke where the reflection's edge sits. The sweep
   is the only per-frame work, and `prefers-reduced-motion` keeps the metal
   without it.

   The font is the parent's, read back with `getComputedStyle`, so the readable
   name and the metal are one declaration and cannot drift.
   --------------------------------------------------------------------------- */

export default function ChromePlate({ text, className = "" }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const parent = element?.parentElement;
    const context = element?.getContext("2d");
    if (!element || !context) return undefined;

    // Retina crispness is the point of a plate: the backing store is the CSS
    // size times the device ratio, with no cap — a 3× plate on a 3× screen is
    // the promise, so the last step is the display's own density.
    const ratio = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
    const reduce = typeof window !== "undefined"
      && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    let width = 0;
    let height = 0;

    const fontOf = () => {
      const computed = parent ? getComputedStyle(parent).font : "";
      return computed && computed.trim() ? computed : "700 24px system-ui, sans-serif";
    };

    const measure = () => {
      context.font = fontOf();
      const metrics = context.measureText(text);
      const ascent = metrics.actualBoundingBoxAscent || 0;
      const descent = metrics.actualBoundingBoxDescent || 0;
      height = Math.max(20, Math.ceil((ascent + descent) * 1.6));
      width = Math.max(60, Math.ceil(metrics.width * 1.04));
      element.width = Math.max(1, Math.round(width * ratio));
      element.height = Math.max(1, Math.round(height * ratio));
      element.style.width = `${width}px`;
      element.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.textBaseline = "middle";
      context.textAlign = "left";
    };

    const paint = (phase = 0) => {
      context.clearRect(0, 0, width, height);
      context.font = fontOf();
      context.textBaseline = "middle";
      context.textAlign = "left";
      const middle = height / 2;

      // The metal: sky along the top edge, a dark equator, the floor's light.
      const metal = context.createLinearGradient(0, 0, 0, height);
      metal.addColorStop(0, "#fdfefe");
      metal.addColorStop(0.34, "#cfd8e6");
      metal.addColorStop(0.5, "#5c6b80");
      metal.addColorStop(0.64, "#9fb0c6");
      metal.addColorStop(1, "#eef3fa");
      context.fillStyle = metal;
      context.fillText(text, 0, middle);

      if (!reduce) {
        // One band crossing the whole width per cycle, clipped to the letters by
        // `source-atop`, so the light never paints the empty space around them.
        const travel = width * 2.2;
        const x = -width * 0.6 + ((phase % 1) * travel);
        const sheen = context.createLinearGradient(x - width * 0.28, 0, x + width * 0.28, height * 0.5);
        sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
        sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.6)");
        sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
        context.globalCompositeOperation = "source-atop";
        context.fillStyle = sheen;
        context.fillRect(0, 0, width, height);
        context.globalCompositeOperation = "source-over";
      }

      context.strokeStyle = "rgba(255, 255, 255, 0.2)";
      context.lineWidth = 1;
      context.strokeText(text, 0, middle);
    };

    measure();
    paint(0);

    let frame = 0;
    let started = 0;
    const step = (now) => {
      if (!started) started = now;
      paint(((now - started) / 2600) % 1);
      frame = requestAnimationFrame(step);
    };
    if (!reduce) frame = requestAnimationFrame(step);

    // A webfont that lands after mount is a different width: measure again.
    document.fonts?.ready?.then(() => {
      measure();
      paint(0);
    }).catch(() => {});

    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  }, [text]);

  return <canvas ref={canvas} className={className ? `rw-chrome ${className}` : "rw-chrome"} aria-hidden="true" />;
}