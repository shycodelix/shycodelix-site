"use client";
/* ---------------------------------------------------------------------------
   WorkIndex — the `/work` rows, absorbed from the reference.

   A row is the project name, the client under it, the tag list, then `Case
   Study`. No images: the reference's index is text, and text is what makes it
   scannable. The filter is the reference's four lanes; the chosen lane lives in
   the address (`?lane=`), so a filtered index can be shared and survives a
   reload, and it is written back with `replaceState` so it is not a history
   entry of its own.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";
import { caseStudies } from "./case-studies";
import Reveal from "../../components/Reveal";
import { FILTERS, WORK_ROWS } from "./rows";
import { HOME_EMAIL, HOME_WORKS } from "../../lib/home-data";

const ALL = "all work";

function previewOf(slug) {
  const work = HOME_WORKS.find((entry) => entry.slug === slug);
  if (work) return { src: work.media, focus: work.mediaFocus, fit: work.mediaFit };
  const lead = caseStudies[slug]?.lead;
  return { src: lead?.src || `/og/${slug}.png`, focus: lead?.focus };
}

function readLane() {
  try {
    const asked = new URLSearchParams(window.location.search).get("lane");
    return FILTERS.some((filter) => filter.key === asked) ? asked : ALL;
  } catch {
    return ALL;
  }
}

export default function WorkIndex() {
  const [lane, setLane] = useState(ALL);
  const followerRef = useRef(null);
  const followState = useRef({ x: -1000, y: -1000, tx: -1000, ty: -1000, raf: 0 });

  useEffect(() => {
    setLane(readLane());
  }, []);

  // The cursor-following preview: a transform-only lerp on one rAF, off on
  // touch only — motion always plays for a fine pointer. The reference has
  // no cursor preview — its hover is the squash-and-stretch media layer
  // inside the row — so this is ours, timed to its 200 ms spring.
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return undefined;
    const s = followState.current;
    const step = () => {
      s.x += (s.tx - s.x) * 0.18;
      s.y += (s.ty - s.y) * 0.18;
      if (followerRef.current) {
        followerRef.current.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
      }
      s.raf = requestAnimationFrame(step);
    };
    const move = (event) => {
      s.tx = event.clientX;
      s.ty = event.clientY;
    };
    window.addEventListener("pointermove", move, { passive: true });
    s.raf = requestAnimationFrame(step);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(s.raf);
    };
  }, []);

  const showFollower = (index) => {
    const el = followerRef.current;
    if (!el) return;
    el.dataset.shown = index >= 0 ? "yes" : "no";
    el.querySelectorAll("[data-follow-cell]").forEach((cell, i) => {
      cell.dataset.active = i === index ? "yes" : "no";
    });
  };

  const choose = (next) => {
    setLane(next);
    try {
      const url = new URL(window.location.href);
      if (next === ALL) url.searchParams.delete("lane");
      else url.searchParams.set("lane", next);
      history.replaceState(null, "", url);
    } catch {}
  };

  const rows = lane === ALL ? WORK_ROWS : WORK_ROWS.filter((row) => row.lanes.includes(lane));

  return (
    <>
      <div className="wx-filter" role="group" aria-label="Filter work">
        <button type="button" aria-pressed={lane === ALL} onClick={() => choose(ALL)}>
          All work
        </button>
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            aria-pressed={lane === filter.key}
            onClick={() => choose(filter.key)}
          >
            {filter.label}
          </button>
        ))}
        <span className="ed-note" aria-live="polite" style={{ margin: 0 }}>
          {rows.length} of {WORK_ROWS.length}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="wx-empty">
          Nothing in this lane yet. <button type="button" onClick={() => choose(ALL)}>Show all work</button>
        </p>
      ) : (
        <ol className="wx-rows">
          {rows.map((row, index) => {
            const preview = previewOf(row.slug);
            return <Reveal as="li" key={row.slug} delay={Math.min(index, 8) * 35}>
              <a
                className="wx-row"
                href={`/work/${row.slug}/`}
                onMouseEnter={() => showFollower(index)}
                onMouseLeave={() => showFollower(-1)}
                onFocus={() => showFollower(index)}
                onBlur={() => showFollower(-1)}
              >
                <span className="wx-row-preview" data-art={preview.fit}>
                  <img src={preview.src} alt="" loading="lazy" decoding="async" style={{ objectPosition: preview.focus || "center" }} />
                </span>
                <span className="wx-row-n" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <span className="wx-name" style={{ viewTransitionName: `case-${row.slug}` }}>
                    <span className="wx-paren" data-side="l" aria-hidden="true">(</span>
                    {row.name}
                    <span className="wx-paren" data-side="r" aria-hidden="true">)</span>
                  </span>
                  <span className="wx-underline" aria-hidden="true" />
                  <span className="wx-client">{row.client}</span>
                </span>
                <span className="wx-tags">{row.tags.join(" · ")}</span>
                <span className="wx-go">Case Study</span>
              </a>
            </Reveal>;
          })}
        </ol>
      )}

      <p className="ed-note" style={{ marginTop: "2rem" }}>
        <a data-cta="primary" href={`mailto:${HOME_EMAIL}?subject=Let%27s%20work%20together`}>start a project — {HOME_EMAIL}</a>
      </p>

      {/* The cursor follower: one cell per row, transform only, hidden on
          touch and under reduced motion (the sheet owns that). Media is the
          row's own archive frame at native resolution — never a derivative. */}
      <div ref={followerRef} className="follow-box" data-shown="no" aria-hidden="true">
        {rows.map((row) => {
          const preview = previewOf(row.slug);
          return <span key={row.slug} className="follow-cell" data-follow-cell data-active="no">
            <img src={preview.src} data-art={preview.fit} alt="" width={1600} height={1000} loading="lazy" decoding="async" style={{ objectPosition: preview.focus || "center" }} />
          </span>;
        })}
      </div>
    </>
  );
}
