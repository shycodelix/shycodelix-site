"use client";

import { useEffect } from "react";

/* Keeps the static chapter rail in step with the section currently being read.
   The rail itself stays server-rendered and every link is a plain anchor; this
   mirrors scroll position into `data-active`/`aria-current` without taking
   focus, and gives the rail its keyboard path: arrows, Home and End move
   between chapter links, and Enter, Space or a click jumps to the chapter and
   moves focus to its section. Tab, Escape and every other key pass through. */

const RAIL = ".st-chapters";
const CHAPTER_LINK = `${RAIL} a[href^="#st-sec-"]`;
const SECTION_PREFIX = "st-sec-";

/* Pure: which chapter a rail key moves focus to, or null when the key is not a
   chapter move. The list wraps at both ends so every arrow has a target. */
export function chapterStep(key, index, count) {
  if (!Number.isInteger(count) || count < 1 || !Number.isInteger(index) || index < 0 || index >= count) return null;
  if (key === "ArrowRight" || key === "ArrowDown") return (index + 1) % count;
  if (key === "ArrowLeft" || key === "ArrowUp") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

/* Pure: what a key on a focused chapter link does. Space activates like Enter;
   the six movement keys step; anything else returns null and is not swallowed,
   so the rail never becomes a keyboard trap. */
export function chapterKeyAction(key, index, count) {
  if (key === " " || key === "Spacebar") return { activate: true, next: null };
  const next = chapterStep(key, index, count);
  return next === null ? null : { activate: false, next };
}

/* Pure: the chapter the rail marks active. A chapter that holds focus wins,
   so the active link and the reader's focus stay together after a jump or an
   arrow move; otherwise the section at the reading line (half the viewport) is
   active, as before. Always returns an id from `tops`, or an empty string. */
export function pickChapter({ focusedId, line, tops }) {
  if (focusedId && tops.some((top) => top.id === focusedId)) return focusedId;
  let current = tops[0]?.id || "";
  for (const top of tops) {
    if (top.top <= line) current = top.id;
  }
  return current;
}

/* Focus follows the chapter, but only into a section that is on screen and in
   the accessibility tree. A reveal section that has not been shown yet gets
   its `in` class first. A missing or hidden target leaves focus on its link. */
export function focusChapter(doc, n) {
  const target = doc?.getElementById?.(`${SECTION_PREFIX}${n}`);
  if (!target || typeof target.focus !== "function") return false;
  if (target.hidden || target.getAttribute?.("aria-hidden") === "true" || target.hasAttribute?.("inert")) return false;
  if (target.closest?.("[hidden], [inert], [aria-hidden='true']")) return false;
  if (target.classList?.contains("reveal") && !target.classList.contains("in")) target.classList.add("in");
  target.focus({ preventScroll: true });
  return doc.activeElement === target;
}

export default function ChapterRailSync({ sections }) {
  useEffect(() => {
    const rail = document.querySelector(RAIL);
    const links = new Map(
      sections.map((n) => [String(n), document.querySelector(`.st-chapters a[href="#st-sec-${n}"]`)]),
    );
    const ordered = sections.map((n) => links.get(String(n))).filter(Boolean);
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
      const focused = document.activeElement;
      let focusedId = null;
      if (focused?.classList?.contains("st-sec")) {
        const box = focused.getBoundingClientRect?.();
        if (box && box.bottom > 0 && box.top < window.innerHeight) focusedId = focused.id;
      } else {
        const link = focused?.closest?.(CHAPTER_LINK);
        if (link && ordered.includes(link)) focusedId = `${SECTION_PREFIX}${link.getAttribute("href").slice(`#${SECTION_PREFIX}`.length)}`;
      }
      const current = pickChapter({
        focusedId,
        line,
        tops: targets.map((target) => ({ id: target.id, top: target.getBoundingClientRect().top })),
      });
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

    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const link = event.target?.closest?.(CHAPTER_LINK);
      const at = ordered.indexOf(link);
      if (at < 0) return;
      const action = chapterKeyAction(event.key, at, ordered.length);
      if (!action) return;
      event.preventDefault();
      if (action.activate) {
        link.click();
        return;
      }
      setActive(String(sections[action.next]));
      ordered[action.next].focus();
    };

    // Native activation still scrolls and writes the hash; this adds the one
    // thing the anchor cannot do on its own: move reading focus to the chapter.
    const onRailClick = (event) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target?.closest?.(CHAPTER_LINK);
      if (!link) return;
      const id = link.getAttribute("href").slice(`#${SECTION_PREFIX}`.length);
      if (!links.has(id)) return;
      setActive(id);
      focusChapter(document, id);
    };

    rail?.addEventListener("keydown", onKey);
    rail?.addEventListener("click", onRailClick);

    onHash();
    pick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onHash);
      rail?.removeEventListener("keydown", onKey);
      rail?.removeEventListener("click", onRailClick);
    };
  }, [sections]);

  return null;
}
