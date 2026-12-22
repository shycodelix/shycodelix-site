"use client";
// Keep the selected lane in the URL without adding a history entry for each filter.
import { useEffect, useState } from "react";
import { caseStudies } from "./case-studies";
import Reveal from "../../components/Reveal";
import { FILTERS, WORK_ROWS } from "./rows";
import { indexRows } from "../../lib/editorial-index.js";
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
  useEffect(() => {
    setLane(readLane());
  }, []);

  const choose = (next) => {
    setLane(next);
    try {
      const url = new URL(window.location.href);
      if (next === ALL) url.searchParams.delete("lane");
      else url.searchParams.set("lane", next);
      history.replaceState(null, "", url);
    } catch {}
  };

  const rows = indexRows(lane === ALL ? WORK_ROWS : WORK_ROWS.filter((row) => row.lanes.includes(lane)));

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
        <>
        <div className="wx-head" aria-hidden="true">
          <span>No.</span>
          <span>Project</span>
          <span>Discipline</span>
          <span>Study</span>
        </div>
        <ol className="wx-rows">
          {rows.map((row) => {
            const preview = previewOf(row.slug);
            return <Reveal as="li" key={row.slug} delay={Math.min(Number(row.position) - 1, 8) * 35}>
              <a className="wx-row" href={`/work/${row.slug}/`}>
                <span className="wx-row-preview" data-art={preview.fit}>
                  <img src={preview.src} alt="" loading="lazy" decoding="async" style={{ objectPosition: preview.focus || "center" }} />
                </span>
                <span className="wx-row-n" aria-hidden="true">{row.position}</span>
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
        </>
      )}

      <p className="ed-note" style={{ marginTop: "2rem" }}>
        <a data-cta="primary" href={`mailto:${HOME_EMAIL}?subject=Let%27s%20work%20together`}>start a project — {HOME_EMAIL}</a>
      </p>
    </>
  );
}
