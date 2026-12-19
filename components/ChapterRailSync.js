"use client";

import { useEffect } from "react";

/* Keeps the static chapter rail in step with the section currently being read.
   The rail itself stays server-rendered and every link is a plain anchor; this
   only mirrors scroll position into `data-active`/`aria-current`. */
export default function ChapterRailSync({ sections }) {
  useEffect(() => {
    const links = new Map(
      sections.map((n) => [String(n), document.querySelector(`.st-chapters a[href="#st-sec-${n}"]`)]),
    );
    const targets = sections
      .map((n) => document.getElementById(`st-sec-${n}`))
      .filter(Boolean);
    if (!targets.length) return undefined;

    const setActive = (id) => {
      for (const [key, link] of links) {
        if (!link) continue;
        if (key === id) {
          link.dataset.active = "true";
          link.setAttribute("aria-current", "true");
        } else {
          delete link.dataset.active;
          link.removeAttribute("aria-current");
        }
      }
    };

    const pick = () => {
      const line = window.innerHeight * 0.5;
      let current = targets[0]?.id || "";
      for (const target of targets) {
        if (target.getBoundingClientRect().top <= line) current = target.id;
      }
      if (current) setActive(current.replace(/^st-sec-/, ""));
    };
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(pick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    const onHash = () => {
      const id = window.location.hash.replace(/^#st-sec-/, "");
      if (links.has(id)) setActive(id);
    };
    window.addEventListener("hashchange", onHash);
    onHash();
    pick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onHash);
    };
  }, [sections]);

  return null;
}
