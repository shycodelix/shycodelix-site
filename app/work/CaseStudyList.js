"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { caseStudies, caseStudyOrder } from "./case-studies";
import { ALL, countOf, disciplineFrom, filterNames, matchParts, readingMinutes, searched, visibleStudies, yearOf } from "../../lib/work";

function trackPointer(event) {
  if (event.pointerType !== "mouse") return;
  const bounds = event.currentTarget.getBoundingClientRect();
  const nx = (event.clientX - bounds.left) / bounds.width - 0.5;
  const ny = (event.clientY - bounds.top) / bounds.height - 0.5;
  event.currentTarget.style.setProperty("--spot-x", `${((event.clientX - bounds.left) / bounds.width * 100).toFixed(1)}%`);
  event.currentTarget.style.setProperty("--spot-y", `${((event.clientY - bounds.top) / bounds.height * 100).toFixed(1)}%`);
  // The row leans a few pixels towards the hand, so a project answers before it
  // is clicked. It is a pull, not a jump: the list keeps its own grid.
  event.currentTarget.style.setProperty("--pull-x", `${(nx * 9).toFixed(2)}px`);
  event.currentTarget.style.setProperty("--pull-y", `${(ny * 5).toFixed(2)}px`);
}

function clearPointer(event) {
  event.currentTarget.style.removeProperty("--spot-x");
  event.currentTarget.style.removeProperty("--spot-y");
  event.currentTarget.style.removeProperty("--pull-x");
  event.currentTarget.style.removeProperty("--pull-y");
}


export default function CaseStudyList({ className = "cs-index" }) {
  const [active, setActive] = useState(ALL);
  const [query, setQuery] = useState("");
  // The floating preview: the row's own picture, following the hand on a
  // desktop. It is the one motion on this list that a reduced-motion visitor
  // never sees — the row already carries the picture, so nothing is lost.
  const [preview, setPreview] = useState(null);
  const previewCard = useRef(null);
  const follow = useRef({ x: 0, y: 0, tx: 0, ty: 0, on: false, still: false });
  // The disciplines, the search and the studies one shows are decided outside
  // this component (`lib/work.js`), so the index holds two states of its own —
  // the chosen filter and the search — and the rest has a test.
  const studies = caseStudyOrder.map((slug) => caseStudies[slug]).filter(Boolean);
  const filters = filterNames(studies);
  const visible = searched(visibleStudies(studies, active), query);
  const field = useRef(null);
  const filterGroup = useRef(null);
  const writeClock = useRef(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { follow.current.still = motion.matches; if (motion.matches) setPreview(null); };
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  // One rAF loop for the card, not one per pointer event: the card chases the
  // pointer with a spring-ish ease and the pointer only writes a target.
  useEffect(() => {
    if (!preview) return undefined;
    const point = follow.current;
    let raf = 0;
    const tick = () => {
      const card = previewCard.current;
      if (!card) return;
      point.x += (point.tx - point.x) * 0.18;
      point.y += (point.ty - point.y) * 0.18;
      card.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0) translate(-14%, -50%)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [preview]);

  const showPreview = (cs) => (event) => {
    if (event.pointerType !== "mouse") return;
    // A study with no archive frame has no picture to follow the hand with.
    if (!cs.lead) return;
    const point = follow.current;
    if (point.still) return;
    point.tx = event.clientX;
    point.ty = event.clientY;
    if (!point.on) {
      point.on = true;
      point.x = event.clientX;
      point.y = event.clientY;
    }
    setPreview((prev) => (prev && prev.src === cs.lead.src ? prev : { src: cs.lead.src, kicker: cs.kicker, title: cs.title }));
  };

  const hidePreview = () => {
    follow.current.on = false;
    setPreview(null);
  };

  // The filter and the search are places, not moments: a filtered index can be
  // shared and survives a reload. They are read from the address rather than
  // from a hook, so the static export has nothing to wrap in a boundary, and
  // written back with `replaceState` so neither is a history entry of its own.
  useEffect(() => {
    try {
      const typed = new URLSearchParams(window.location.search).get("q");
      if (typed) {
        setQuery(typed);
      } else {
        // The search outlives the page for this visit: a story's `Work` link
        // comes back to the index, and it should come back to the same search.
        const kept = sessionStorage.getItem("rd-work-q");
        if (kept) setQuery(kept);
      }
      const chosen = disciplineFrom(window.location.search, filters);
      if (chosen) {
        setActive(chosen);
      } else if (new URLSearchParams(window.location.search).has("discipline")) {
        // An unknown `?discipline=` is not a filter: the list shows everything,
        // and the address is rewritten so a copied link says what is actually on
        // screen rather than pointing at a discipline that never existed.
        const url = new URL(window.location.href);
        url.searchParams.delete("discipline");
        history.replaceState(null, "", url);
      }
    } catch {}
  }, []);

  const choose = (filter) => {
    setActive(filter);
    try {
      const url = new URL(window.location.href);
      if (filter === ALL) url.searchParams.delete("discipline");
      else url.searchParams.set("discipline", filter);
      history.replaceState(null, "", url);
    } catch {}
  };

  // The field answers as it is typed, but the address is written at the pace a
  // visitor types rather than once per keystroke, and the search is kept for the
  // visit so a story's `Work` link comes back to it.
  const search = (value) => {
    setQuery(value);
    clearTimeout(writeClock.current);
    writeClock.current = setTimeout(() => {
      try {
        const url = new URL(window.location.href);
        if (value.trim()) url.searchParams.set("q", value.trim());
        else url.searchParams.delete("q");
        history.replaceState(null, "", url);
        if (value.trim()) sessionStorage.setItem("rd-work-q", value.trim());
        else sessionStorage.removeItem("rd-work-q");
      } catch {}
    }, 240);
  };

  // `/` reaches the field the way every search box on a page does, and only when
  // the visitor is not already typing somewhere.
  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "");
      if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        field.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The disciplines are one control with one tab stop: the arrows move between
  // them the way a radio group does, rather than asking for eight tab presses.
  const onFilterKey = (event) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const at = filters.indexOf(active);
    const next = event.key === "Home"
      ? filters[0]
      : event.key === "End"
        ? filters[filters.length - 1]
        : filters[(at + (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) + filters.length) % filters.length];
    choose(next);
    filterGroup.current?.querySelectorAll("button")[filters.indexOf(next)]?.focus();
  };

  return (
    <>
      <div className="rd-work-search">
        <label htmlFor="rd-work-query">Search the work</label>
        <input
          id="rd-work-query"
          ref={field}
          type="search"
          value={query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            search("");
          }}
          placeholder="Client, discipline, year…"
          autoComplete="off"
        />
        <kbd aria-hidden="true">/</kbd>
        {query && (
          <button type="button" className="rd-work-search-clear" onClick={() => search("")}>
            Clear
          </button>
        )}
      </div>
      <div
        className="rd-work-filter"
        role="group"
        aria-label="Filter work by discipline"
        ref={filterGroup}
        onKeyDown={onFilterKey}
      >
        {filters.map((filter) => (
          <button
            type="button"
            key={filter}
            data-filter={filter}
            tabIndex={active === filter ? 0 : -1}
            aria-pressed={active === filter}
            onClick={() => choose(filter)}
          >
            {filter}
            <span className="rd-work-filter-n" aria-hidden="true">{countOf(studies, filter)}</span>
          </button>
        ))}
        <span className="rd-work-filter-count" aria-live="polite">
          {visible.length === studies.length
            ? `${visible.length} ${visible.length === 1 ? "story" : "stories"}`
            : `${visible.length} of ${studies.length} stories`}
        </span>
      </div>
      {visible.length === 0 && (
        <p className="cs-empty">
          {query.trim() ? `Nothing matches “${query.trim()}”` : `No studies in ${active}`} yet.{" "}
          <button type="button" onClick={() => { search(""); choose(ALL); }}>Show all work</button>
        </p>
      )}
      <ol className={className}>
        {visible.map((cs) => (
          <li key={cs.slug}>
            <Link
              className="cs-index-item"
              href={`/work/${cs.slug}`}
              onPointerMove={(event) => { trackPointer(event); showPreview(cs)(event); }}
              onPointerLeave={(event) => { clearPointer(event); hidePreview(); }}
            >
              <span className="cs-index-image">
                {cs.lead ? (
                  <img
                    src={cs.lead.src}
                    srcSet={cs.lead.srcSet}
                    sizes="(max-width: 48rem) 42vw, 55vw"
                    alt={cs.lead.alt}
                    width={cs.lead.width || 1600}
                    height={cs.lead.height || Math.round((cs.lead.width || 1600) / cs.lead.ar)}
                    style={cs.lead.objectPosition ? { objectPosition: cs.lead.objectPosition } : undefined}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  // No archive frame on record: a typographic plate, not
                  // another organisation's photograph.
                  <span className="cs-index-plate" aria-hidden="true">{cs.slug.slice(0, 2).toUpperCase()}</span>
                )}
                {cs.lead?.logo && <img className="cs-index-logo" src={cs.lead.logo} alt="" aria-hidden="true" loading="lazy" />}
                <span className="cs-index-badge">Case study</span>
                <span className="cs-index-hover" aria-hidden="true">Open story <i>↗</i></span>
              </span>
              <span className="cs-index-in">
                <span className="cs-index-kicker">{cs.kicker}</span>
                <span className="cs-index-title">
                  {/* The row says why it matched, not only that it did. */}
                  {matchParts(cs.title, query).map((part, i) =>
                    part.match ? <mark key={i}>{part.text}</mark> : part.text
                  )}
                </span>
                <span className="cs-index-stand">{cs.standfirst}</span>
                <span className="cs-index-meta cs-mono">
                  {cs.meta.slice(0, 2).map(([label, value]) => (
                    <span key={label}>{label}: {value}</span>
                  ))}
                  <span>
                    {readingMinutes(cs)} min read
                    {yearOf(cs) && !cs.meta.slice(0, 2).some(([label]) => label === "Year") ? ` · ${yearOf(cs)}` : ""}
                  </span>
                </span>
                <span className="rd-study-tags">
                  {(cs.tags || cs.disciplines || []).map((tag) => <span key={tag}>{tag}</span>)}
                </span>
                <span className="cs-index-go">Read case study</span>
              </span>
              <span className="cs-index-arrow" aria-hidden="true">↗</span>
            </Link>
            <details className="cs-index-details">
              <summary>Expand project notes <span aria-hidden="true">+</span></summary>
              <div>
                <p>{cs.standfirst}</p>
                <dl>
                  {cs.meta.slice(0, 3).map(([label, value]) => (
                    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                  ))}
                </dl>
                <Link href={`/work/${cs.slug}`}>Open full case study</Link>
              </div>
            </details>
          </li>
        ))}
      </ol>
      {preview && (
        <div ref={previewCard} className="cs-hover-card" aria-hidden="true">
          <img src={preview.src} alt="" loading="lazy" decoding="async" />
          <span>{preview.kicker}</span>
          <b>{preview.title}</b>
        </div>
      )}
    </>
  );
}
