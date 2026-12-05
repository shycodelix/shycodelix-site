"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import { useEffect, useRef, useState } from "react";
import ReaderKeys from "./ReaderKeys";
import ReaderStatus from "./ReaderStatus";
import { publishLenisVelocityOnScrollTick } from "./scrollTick";
import { READER_MOTION } from "./readerMotion";
import { READER_TABS, setReaderTab, syncReaderTab, tabForSection } from "./readerTabs";

const SECTION_IDS = ["work", "about", "verified", "experience", "skills", "avante", "career", "setup", "lab", "contact"];

/* How long a clicked destination holds the rail while Lenis travels to it. The
   observer is still firing for the section being left, and without the lock the
   active tab snaps back to it mid-flight. */
const LOCK_MS = 1500;

/* The rail is the reader's whole navigation: the mark, the three destinations
   with their index numbers, the chapter each one opens, and a progress hairline
   that runs the full width of the page foot. It also publishes the destination
   to the page root, which is how the canvas field, the section accents and the
   indicator stay in step. */
export default function Nav() {
  const [tab, setTab] = useState("work");
  const bar = useRef(null);
  const tabs = useRef(null);
  const rail = useRef(null);
  const lock = useRef({ tab: "", until: 0 });
  const saved = useRef(0);
  const lenis = useLenis();
  const router = useRouter();

  // Publish Lenis velocity for the atmosphere and pointer-responsive layers.
  // The reader scrolls vertically, so the shared drift bus carries [0, velocity].
  // The same handle is published for the command palette, so a jump from the
  // palette travels on the reader's one smooth-scroll engine rather than a
  // second one mounted beside it.
  useEffect(() => {
    if (!lenis || typeof window === "undefined") return undefined;
    window.__rdScrollTo = (target, options = {}) => {
      const destination = typeof target === "string" && !target.startsWith("#") ? `#${target}` : target;
      return lenis.scrollTo(destination, { duration: READER_MOTION.navigation.aboutScroll, ...options });
    };
    // A reload lands where the reader stopped, unless a link asked for a
    // section: a hash or a `?section=` is a request for that chapter, not for
    // the last one. The address wins over the saved progress because it is the
    // newer thing — the visitor just clicked a link that names a place.
    if (!window.location.hash) {
      let asked = null;
      try { asked = new URLSearchParams(window.location.search).get("section"); } catch {}
      if (asked && READER_TABS.some((item) => item.id === asked)) {
        requestAnimationFrame(() => lenis.scrollTo("#" + asked, { immediate: true }));
        setTab(asked);
        setReaderTab(asked);
      } else {
        try {
          const progress = Number(sessionStorage.getItem("rd-progress"));
          if (progress > 0.04 && progress < 0.98) {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (max > 400) requestAnimationFrame(() => lenis.scrollTo(progress * max, { immediate: true }));
          }
        } catch {}
      }
    }
    const stop = publishLenisVelocityOnScrollTick(() => [0, lenis.velocity]);
    return () => {
      delete window.__rdScrollTo;
      stop();
    };
  }, [lenis]);

  useEffect(() => {
    syncReaderTab(tab);
  }, []);

  // The reader is one page with three chapters, so the title is the only place
  // a bookmark is labelled: the chapter on screen names itself there.
  useEffect(() => {
    const item = READER_TABS.find((entry) => entry.id === tab);
    if (item) document.title = `${item.hint} — shycodelix`;
  }, [tab]);

  function go(event, id) {
    setTab(id);
    setReaderTab(id);
    lock.current = { tab: id, until: performance.now() + LOCK_MS };
    if (!lenis) return;
    event.preventDefault();
    lenis.scrollTo("#" + id, { duration: READER_MOTION.navigation.aboutScroll });
  }

  // Progress hairline and the destination the viewport is actually inside.
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
      // Written at most once a second: a listener that writes storage on every
      // frame is a listener that costs a frame. It is per visit, not per reader.
      const now = performance.now();
      if (now - saved.current < 900) return;
      saved.current = now;
      try { sessionStorage.setItem("rd-progress", String(max > 0 ? h.scrollTop / max : 0)); } catch {}
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });

    const seen = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => seen.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0));
      const current = [...seen.entries()].filter(([, ratio]) => ratio > 0).sort((a, b) => b[1] - a[1])[0];
      if (!current) return;
      const next = tabForSection(current[0]);

      const held = lock.current;
      if (held.tab && performance.now() < held.until) {
        if (next !== held.tab) return;
        lock.current = { tab: "", until: 0 };
      }

      setTab((previous) => (previous === next ? previous : next));
      setReaderTab(next);
    }, { rootMargin: "-42% 0px -42% 0px", threshold: [0, 0.2, 0.45, 0.7, 1] });

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });

    return () => {
      removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  // The indicator glides between destinations, so it has to know where the
  // active label actually sits — the three labels do not share a width.
  useEffect(() => {
    const host = tabs.current;
    if (!host) return;

    const place = () => {
      const current = host.querySelector('a[aria-current="true"]');
      if (!current) return;
      host.style.setProperty("--rd-tab-x", `${current.offsetLeft}px`);
      host.style.setProperty("--rd-tab-w", `${current.offsetWidth}px`);
    };

    const frame = requestAnimationFrame(place);
    addEventListener("resize", place);
    document.fonts?.ready.then(place).catch(() => {});

    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", place);
    };
  }, [tab]);

  // A soft light follows the hand along the rail, and the three destinations
  // lean with it. They lean together, on the row: pulling one tab on its own
  // would slide it out from under the indicator, which is placed from the layout
  // box and not from the transform.
  function spotlight(event) {
    if (event.pointerType !== "mouse") return;
    const host = rail.current;
    if (!host) return;
    const box = host.getBoundingClientRect();
    host.style.setProperty("--rd-rail-mx", `${(((event.clientX - box.left) / box.width) * 100).toFixed(1)}%`);
    const row = tabs.current;
    const rowBox = row?.getBoundingClientRect();
    if (!row || !rowBox?.width || !rowBox.height) return;
    const nx = (event.clientX - (rowBox.left + rowBox.width / 2)) / (rowBox.width / 2);
    const ny = (event.clientY - (rowBox.top + rowBox.height / 2)) / (rowBox.height / 2);
    const clamp = (n) => Math.max(-1, Math.min(1, n));
    row.style.setProperty("--rd-rail-pull-x", `${(clamp(nx) * 5).toFixed(2)}px`);
    row.style.setProperty("--rd-rail-pull-y", `${(clamp(ny) * 2.5).toFixed(2)}px`);
  }

  function rest() {
    const row = tabs.current;
    row?.style.removeProperty("--rd-rail-pull-x");
    row?.style.removeProperty("--rd-rail-pull-y");
  }

  const hint = READER_TABS.find((item) => item.id === tab)?.hint || "";

  // The rail is one row of destinations, so the arrow keys walk it the way a
  // tablist would. Focus moves with the destination rather than staying behind
  // on the label that was left.
  function onKeyDown(event) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const order = READER_TABS.map((item) => item.id);
    const from = order.indexOf(tab);
    const next = order[((from < 0 ? 0 : from) + step + order.length) % order.length];
    const anchor = tabs.current?.querySelector(`a[data-tab="${next}"]`);
    anchor?.focus();
    setTab(next);
    setReaderTab(next);
    lock.current = { tab: next, until: performance.now() + LOCK_MS };
    if (lenis) lenis.scrollTo("#" + next, { duration: READER_MOTION.navigation.aboutScroll });
  }

  // The rail moves one destination at a time. [ and ] do the same from anywhere
  // on the page, which is the pair a reader's left hand reaches for without
  // leaving the copy. R opens the room the rail's door points at, because a
  // door a reader can only click is a door a keyboard cannot use. Inside a field
  // these type their own characters, as they should.
  useEffect(() => {
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        router.push("/os/?mode=room");
        return;
      }
      const step = event.key === "]" ? 1 : event.key === "[" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const order = READER_TABS.map((item) => item.id);
      const from = order.indexOf(tab);
      const next = order[((from < 0 ? 0 : from) + step + order.length) % order.length];
      setTab(next);
      setReaderTab(next);
      lock.current = { tab: next, until: performance.now() + LOCK_MS };
      if (lenis) lenis.scrollTo("#" + next, { duration: READER_MOTION.navigation.aboutScroll });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lenis, tab, router]);

  return (
    <>
      <div className="rd-progress" aria-hidden="true"><i ref={bar} /></div>
      <nav
        ref={rail}
        className="rd-rail"
        data-tab={tab}
        aria-label="Primary navigation"
        onPointerMove={spotlight}
        onPointerLeave={rest}
      >
        <a className="rd-rail-mark" href="#content" aria-label="shy* — top of the reader">
          shy<span aria-hidden="true">*</span>
        </a>

        {/* The palette exists on every route and its footer names the keys;
            the rail is where a visitor looks for a way in, so the chip lives
            here too. It is a button, not decor: it opens the same palette. */}
        <button type="button" className="rd-rail-kbd" onClick={() => window.dispatchEvent(new CustomEvent("rd:palette"))}>
          <kbd aria-hidden="true">⌘K</kbd>
          <span className="sr-only">Open the command palette</span>
        </button>

        <div className="rd-rail-tabs" ref={tabs} onKeyDown={onKeyDown}>
          <span className="rd-rail-indicator" aria-hidden="true" />
          {READER_TABS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              data-tab={item.id}
              aria-current={tab === item.id ? "true" : undefined}
              onClick={(event) => go(event, item.id)}
            >
              <span className="rd-rail-num" aria-hidden="true">{item.index}</span>
              <span className="rd-rail-label">{item.label}</span>
            </a>
          ))}
        </div>

        <p className="rd-rail-hint" key={tab} aria-hidden="true">{hint}</p>

        {/* The end of the row answers the two questions the rail's destinations
            cannot: what time it is where the reply comes from, and how to get
            into the room without scroll-hunting for it. */}
        <div className="rd-rail-actions">
          <ReaderStatus />
          <button
            type="button"
            className="rd-rail-key"
            onClick={() => window.dispatchEvent(new Event("rd:palette"))}
            aria-label="⌘K — Open the command palette"
            title="Command palette"
          >
            <kbd aria-hidden="true">⌘</kbd>K
          </button>
          {/* The door is the only way into the room from here, so it stays on
              every width. On a phone it drops to "Room" rather than vanishing:
              the long label is what there is no space for, not the door. */}
          <Link
            className="rd-rail-room"
            href="/os/?mode=room"
            prefetch={false}
            title="Enter the 3D room — press R"
            aria-label="Enter 3D room — Room — press R"
          >
            <span className="rd-rail-room-long">Enter 3D room</span>
            <span className="rd-rail-room-short" aria-hidden="true">Room</span>
            <kbd className="rd-rail-room-key" aria-hidden="true">R</kbd>
          </Link>
        </div>
      </nav>
      {/* Four shortcuts and one place that lists them: ? opens it. */}
      <ReaderKeys />
    </>
  );
}
