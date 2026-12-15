"use client";
/* The game library. Dark, quiet, Steam-shaped: a grid of games on the left, the
   selected game's panel on the right, a search field over both. Play starts the
   real thing — the desk app, in its own window, or the world in this one.

   This is the only door into the world. There is no launcher button, deep route
   or nav entry anywhere else, and no tile that "previews": a tile opens an app
   or it is not in the list (lib/desktop/library.js proves that in the gate).
*/

import { useMemo, useRef, useState } from "react";
import ShyIcon from "../ShyIcon";
import { LIBRARY, searchLibrary, selectedOf, playTarget, bestOf } from "../../lib/desktop/library.js";

export default function Library({ ctx }) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(LIBRARY[0]?.id || "");
  const grid = useRef(null);

  const rows = useMemo(() => searchLibrary(query, LIBRARY), [query]);
  const selected = selectedOf(rows, picked);
  const best = bestOf(ctx?.libraryBest, selected?.id);

  const play = (row) => {
    const target = playTarget(row);
    if (!target) return;
    // The world is the room, and the room is the desk's own app: it opens as a
    // window here, so closing it lands back on the desk, not on a route.
    ctx?.openApp?.(target.id, {});
  };

  return (
    <div className="lib">
      <div className="lib-bar">
        <label className="lib-search">
          <ShyIcon name="search" size="0.9em" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && rows.length) {
                event.preventDefault();
                if (rows.length === 1) play(rows[0]);
              }
            }}
            placeholder="Search the library"
            aria-label="Search the library"
          />
        </label>
        <span className="lib-count">{rows.length} of {LIBRARY.length}</span>
      </div>

      <div className="lib-body">
        <ul className="lib-grid" ref={grid} aria-label="Games">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className="lib-tile"
                aria-pressed={selected?.id === row.id}
                data-world={row.world ? "true" : "false"}
                onClick={() => setPicked(row.id)}
                onDoubleClick={() => play(row)}
              >
                <span className="lib-cover" aria-hidden="true">
                  {/* The stills are the site's own DPR 2 captures served at native
                      size; the tile crops, it never scales a bitmap up. */}
                  <img src={row.cover} alt="" width="320" height="180" loading="lazy" />
                </span>
                <span className="lib-title">{row.title}</span>
                <span className="lib-line">{row.line}</span>
              </button>
            </li>
          ))}
        </ul>

        {selected ? (
          <section className="lib-panel" aria-label={`${selected.title} details`}>
            <p className="lib-kicker">{selected.world ? "open world" : "game"}</p>
            <h3 className="lib-name">{selected.title}</h3>
            <p className="lib-note">{selected.note}</p>
            <p className="lib-meta">
              {selected.tags.join(" · ")}
              {best ? ` · best ${best}` : ""}
            </p>
            <div className="lib-actions">
              <button type="button" className="shy-btn lib-play" data-size="lg" onClick={() => play(selected)}>
                <ShyIcon name="play" size="0.9em" /> Play
              </button>
              {rows.length === 0 ? <p className="app-muted">Nothing matches “{query}”.</p> : null}
            </div>
            {selected.world ? (
              <p className="lib-hint">Opens the penthouse in this window. Esc returns to the desk.</p>
            ) : null}
          </section>
        ) : (
          <section className="lib-panel">
            <p className="app-muted">No games match “{query}”.</p>
          </section>
        )}
      </div>

      <p className="lib-credit">covers: this site&apos;s own DPR 2 stills · games: this repo</p>
    </div>
  );
}
