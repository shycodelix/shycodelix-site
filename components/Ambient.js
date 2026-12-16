"use client";
/* ---------------------------------------------------------------------------
   Ambient — the site's scroll-linked motion, on one requestAnimationFrame loop.

   Every page that marks an element `data-ambient="<px>"` gets a slow transform
   as it crosses the viewport. The strength is the travel in pixels at the top
   and bottom edge; the middle is at rest. Only `transform` is written, so the
   work stays on the compositor, and `will-change` is set only while an element
   is on screen (the `is-amb` class), never at rest.

   The loop is shared: one rAF for every element on the page, started when the
   first element mounts and stopped when the last one leaves or the tab is
   hidden. It reads scroll position, never layout, inside the frame: each
   element's document offset is measured once on mount and on resize.

   There is no reduced-motion branch and no device sniffing: motion always
   plays, as the site's motion contract says.
   --------------------------------------------------------------------------- */
import { useEffect } from "react";
import { offsetFor } from "../lib/ambientMath";

const items = new Set();
let raf = 0;
let vh = 0;

function measure(item) {
  const top = item.el.getBoundingClientRect().top + window.scrollY;
  items.add({ ...item, top });
}

function frame() {
  raf = 0;
  const y = window.scrollY;
  let live = 0;
  for (const item of items) {
    const p = offsetFor(y, item.top, item.h, vh);
    if (Math.abs(p) >= 1.2) {
      if (item.on) { item.on = false; item.el.classList.remove("is-amb"); }
      continue;
    }
    live += 1;
    if (!item.on) { item.on = true; item.el.classList.add("is-amb"); }
    item.el.style.transform = `translate3d(0, ${(p * item.strength).toFixed(1)}px, 0)`;
  }
  // Nothing on screen: stop asking for frames until the next scroll or resize.
  if (live) raf = requestAnimationFrame(frame);
}

function kick() {
  if (!raf && items.size && !document.hidden) raf = requestAnimationFrame(frame);
}

function onResize() {
  vh = window.innerHeight;
  for (const item of items) {
    const prev = item.el.style.transform;
    item.el.style.transform = "";
    item.top = item.el.getBoundingClientRect().top + window.scrollY;
    item.el.style.transform = prev;
  }
  kick();
}

export default function Ambient() {
  useEffect(() => {
    vh = window.innerHeight;
    const nodes = [...document.querySelectorAll("[data-ambient]")];
    for (const el of nodes) {
      const strength = Number(el.dataset.ambient) || 12;
      const item = { el, strength, h: el.getBoundingClientRect().height, top: 0, on: false };
      measure(item);
      items.add(item);
    }
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    const onHide = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); };
    document.addEventListener("visibilitychange", onHide);
    kick();
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onHide);
      cancelAnimationFrame(raf);
      raf = 0;
      for (const item of items) {
        item.el.style.transform = "";
        item.el.classList.remove("is-amb");
      }
      items.clear();
    };
  }, []);
  return null;
}
