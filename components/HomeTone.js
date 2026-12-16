"use client";
import { useEffect } from "react";
import { cornerPoints, invertForPoint } from "../lib/site/cornerTone";

/* Flips the four fixed corner labels to white while their corner sits over a
   full-bleed orange or black band ([data-cb-invert]), and back to ink over the
   white sections. One passive scroll/resize listener and one rAF per frame at
   most; nothing runs at rest. */
export default function HomeTone() {
  useEffect(() => {
    const labels = ["tl", "tr", "bl", "br"].map((corner) => document.querySelector(`.cb-${corner}`));
    if (labels.every((label) => !label)) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const bands = [...document.querySelectorAll("[data-cb-invert]")].map((el) => el.getBoundingClientRect());
      const points = cornerPoints(window.innerWidth, window.innerHeight);
      labels.forEach((label, i) => {
        if (!label) return;
        const [x, y] = points[["tl", "tr", "bl", "br"][i]];
        if (invertForPoint(bands, x, y)) label.setAttribute("data-invert", "true");
        else label.removeAttribute("data-invert");
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      labels.forEach((label) => label?.removeAttribute("data-invert"));
    };
  }, []);
  return null;
}
