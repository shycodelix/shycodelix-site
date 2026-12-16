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

  function toggle() {
    const next = !paused;
    document.documentElement.toggleAttribute("data-yx-paused", next);
    try { window.localStorage.setItem(KEY, next ? "paused" : "playing"); } catch {}
    setPaused(next);
  }

  return (
    <button className="yx-motion-switch" type="button" aria-pressed={paused} onClick={toggle}>
      <span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span> Background motion
    </button>
  );
}
