"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { caseStudies, caseStudyOrder } from "./case-studies";
import { ALL, disciplineFrom, filterNames, readingMinutes, searched, visibleStudies, yearOf } from "../../lib/work";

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
  // The disciplines, the search and the studies one shows are decided outside
  // this component (`lib/work.js`), so the index holds two states of its own —
  // the chosen filter and the search — and the rest has a test.
  const studies = caseStudyOrder.map((slug) => caseStudies[slug]).filter(Boolean);
  const filters = filterNames(studies);
  const visible = searched(visibleStudies(studies, active), query);
  const field = useRef(null);

  // The filter and the search are places, not moments: a filtered index can be
  // shared and survives a reload. They are read from the address rather than
  // from a hook, so the static export has nothing to wrap in a boundary, and
  // written back with `replaceState` so neither is a history entry of its own.
  useEffect(() => {
    try {
      const typed = new URLSearchParams(window.location.search).get("q");
      if (typed) setQuery(typed);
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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (filter) => {
    setActive(filter);
    try {
      const url = new URL(window.location.href);
      if (filter === ALL) url.searchParams.delete("discipline");
      else url.searchParams.set("discipline", filter);
      history.replaceState(null, "", url);
    } catch {}
  };

  const search = (value) => {
    setQuery(value);
    try {
      const url = new URL(window.location.href);
      if (value.trim()) url.searchParams.set("q", value.trim());
      else url.searchParams.delete("q");
      history.replaceState(null, "", url);
    } catch {}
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
      </div>
      <div className="rd-work-filter" role="group" aria-label="Filter work by discipline">
        {filters.map((filter) => (
          <button
            type="button"
            key={filter}
            aria-pressed={active === filter}
            onClick={() => choose(filter)}
          >
            {filter}
          </button>
        ))}
        <span className="rd-work-filter-count" aria-live="polite">{visible.length} {visible.length === 1 ? "story" : "stories"}</span>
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
              onPointerMove={trackPointer}
              onPointerLeave={clearPointer}
            >
              <span className="cs-index-image">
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
                {cs.lead.logo && <img className="cs-index-logo" src={cs.lead.logo} alt="" aria-hidden="true" loading="lazy" />}
                <span className="cs-index-badge">Case study</span>
                <span className="cs-index-hover" aria-hidden="true">Open story <i>↗</i></span>
              </span>
              <span className="cs-index-in">
                <span className="cs-index-kicker">{cs.kicker}</span>
                <span className="cs-index-title">{cs.title}</span>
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
    </>
  );
}
