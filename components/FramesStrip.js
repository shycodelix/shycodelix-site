"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* The career photos already scroll with a wheel, a trackpad and a thumb; what
   they lacked was a mouse grab. This adds the grab and makes the release a
   throw: read the last 80ms of movement, coast on that velocity for 240ms
   (capped, so one hard flick cannot skip the whole strip), then land the
   nearest frame in the middle.

   The strip keeps its own scroll-snap. It is switched off only while dragging,
   because a mandatory snap retargets the strip under the pointer and the drag
   stalls; it comes back once the landing settles. */
const SAMPLE_MS = 80;
const COAST_MS = 240;
const MAX_COAST = 900;
const SLOP = 6;

const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

/** The scrollLeft that centres `node` inside `el`. */
function centreOf(el, node) {
  const box = el.getBoundingClientRect();
  const shot = node.getBoundingClientRect();
  return shot.left - box.left + el.scrollLeft + shot.width / 2 - el.clientWidth / 2;
}

export default function FramesStrip({ children }) {
  const strip = useRef(null);
  const drag = useRef(null);
  const landing = useRef(null); // the pending snap restore of a throw in flight

  useEffect(() => () => landing.current && clearTimeout(landing.current.timer), []);

  useEffect(() => {
    const el = strip.current;
    if (!el || window.matchMedia("(max-width: 48rem)").matches) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 1) return;

    gsap.registerPlugin(ScrollTrigger);
    el.classList.add("is-scroll-driven");
    const ctx = gsap.context(() => {
      gsap.to(el, {
        scrollLeft: () => el.scrollWidth - el.clientWidth,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top top+=72",
          end: () => `+=${Math.max(el.scrollWidth - el.clientWidth, window.innerHeight)}`,
          pin: el,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
    }, el);
    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      el.classList.remove("is-scroll-driven");
    };
  }, []);

  // Snap comes back once the throw has landed: on scrollend, or on a timer for
  // browsers that never fire it. Grabbing again calls this first.
  function restoreSnap(el) {
    const pending = landing.current;
    landing.current = null;
    if (pending) {
      clearTimeout(pending.timer);
      el.removeEventListener("scrollend", pending.end);
    }
    el.classList.remove("is-drag");
  }

  function onPointerDown(e) {
    const el = strip.current;
    if (!el || e.pointerType === "touch" || e.button !== 0) return;
    if (el.scrollWidth <= el.clientWidth + 1) return;
    restoreSnap(el);
    el.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, moved: 0, samples: [[performance.now(), el.scrollLeft]] };
    el.classList.add("is-drag");
  }

  function onPointerMove(e) {
    const el = strip.current;
    const d = drag.current;
    if (!el || !d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    el.scrollLeft = d.left - dx;
    d.samples.push([performance.now(), el.scrollLeft]);
    const now = performance.now();
    while (d.samples.length > 1 && now - d.samples[0][0] > SAMPLE_MS) d.samples.shift();
  }

  function onPointerCancel() {
    drag.current = null;
    if (strip.current) restoreSnap(strip.current);
  }

  function onPointerUp(e) {
    const el = strip.current;
    const d = drag.current;
    if (!el || !d || e.pointerId !== d.id) return;
    drag.current = null;
    if (el.hasPointerCapture?.(d.id)) el.releasePointerCapture(d.id);

    // A click, not a drag: leave the strip where it is.
    if (d.moved <= SLOP) {
      restoreSnap(el);
      return;
    }

    // The samples cover the last SAMPLE_MS only, so a pause before release leaves nothing to coast on.
    const [first] = d.samples;
    const last = d.samples[d.samples.length - 1];
    const dt = last[0] - first[0];
    const coast = dt < 8 ? 0 : clamp(((last[1] - first[1]) / dt) * COAST_MS, -MAX_COAST, MAX_COAST);

    const wanted = el.scrollLeft + coast;
    let target = wanted;
    let nearest = Infinity;
    el.querySelectorAll(".rd-shot").forEach((shot) => {
      const centre = centreOf(el, shot);
      const gap = Math.abs(centre - wanted);
      if (gap < nearest) {
        nearest = gap;
        target = centre;
      }
    });

    el.scrollTo({ left: clamp(target, 0, el.scrollWidth - el.clientWidth), behavior: "smooth" });
    const end = () => restoreSnap(el);
    landing.current = { end, timer: setTimeout(end, 900) };
    el.addEventListener("scrollend", end, { once: true });
  }

  // The strip is one row of frames, so the arrow keys walk it. While the strip
  // is pinned to the page scroll, the document's own keys are what move it; the
  // handler steps aside rather than fighting the scrub.
  function onKeyDown(e) {
    const el = strip.current;
    if (!el) return;
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step || el.classList.contains("is-scroll-driven")) return;
    const shots = Array.from(el.querySelectorAll(".rd-shot"));
    if (!shots.length) return;
    e.preventDefault();
    const middle = el.scrollLeft + el.clientWidth / 2;
    let current = 0;
    let nearest = Infinity;
    shots.forEach((shot, i) => {
      const gap = Math.abs(centreOf(el, shot) - middle);
      if (gap < nearest) {
        nearest = gap;
        current = i;
      }
    });
    const next = shots[clamp(current + step, 0, shots.length - 1)];
    el.scrollTo({
      left: clamp(centreOf(el, next), 0, el.scrollWidth - el.clientWidth),
      behavior: "smooth",
    });
  }

  return (
    <div
      className="rd-frames-strip"
      ref={strip}
      role="group"
      aria-label="Teams and people"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
    </div>
  );
}
