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
import { useEffect, useState } from "react";
import Reveal from "../../components/Reveal";
import { FILTERS, WORK_ROWS } from "./rows";

const ALL = "all work";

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
          {rows.map((row, index) => (
            <Reveal as="li" key={row.slug} delay={Math.min(index, 8) * 35}>
              <a className="wx-row" href={`/work/${row.slug}/`}>
                <span className="wx-row-n" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <span className="wx-name">{row.name}</span>
                  <span className="wx-client">{row.client}</span>
                </span>
                <span className="wx-tags">{row.tags.join(" · ")}</span>
                <span className="wx-go">Case Study</span>
              </a>
            </Reveal>
          ))}
        </ol>
      )}
    </>
  );
}
