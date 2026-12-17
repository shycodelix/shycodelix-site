"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const KEY = "shy.background-motion";

export default function MotionSwitch() {
  const path = usePathname();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let stored = false;
    try { stored = window.localStorage.getItem(KEY) === "paused"; } catch {}
    document.documentElement.toggleAttribute("data-yx-paused", stored);
    setPaused(stored);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver((entries) => {
      for (const item of entries) item.target.toggleAttribute("data-yx-offscreen", !item.isIntersecting);
    }, { rootMargin: "80px" });
    document.querySelectorAll(".yx-field").forEach((field) => io.observe(field));
    return () => io.disconnect();
  }, [path]);

  useEffect(() => {
    if (!document.querySelector('.yx-track')) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const videos = document.querySelectorAll("video.ho-reel");
    function sync() {
      for (const video of videos) {
        const stop = preference.matches || paused;
        video.autoplay = !stop;
        if (stop) video.pause();
        else video.play().catch(() => {});
      }
    }
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, [path, paused]);

  function toggle() {
    const next = !paused;
    document.documentElement.toggleAttribute("data-yx-paused", next);
    try { window.localStorage.setItem(KEY, next ? "paused" : "playing"); } catch {}
    setPaused(next);
  }

  return (
    <button className="yx-motion-switch" type="button" aria-label="Background motion" aria-pressed={paused} onClick={toggle}>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M5 3v10l8-5z" /> : <path d="M4 3h3v10H4zm5 0h3v10H9z" />}
      </svg>
      <span data-yx-label>Background motion</span>
    </button>
  );
}
