"use client";
/* The game library. Dark, quiet, Steam-shaped: a grid of cover tiles on the
   left, the selected game's panel on the right, a search field over both.
   Every tile carries its name, one-line description, version, a Play/Playing
   state and one clear Launch button that opens the real app window at once.

   lib/desktop/library.js proves every row maps to a real app and a real file;
   no tile previews and no link is dead.
*/

import { useMemo, useState } from "react";
import ShyIcon from "../ShyIcon";
import { LIBRARY, searchLibrary, selectedOf, playTarget, bestOf, installedCount, tileState } from "../../lib/desktop/library.js";

export default function Library({ ctx }) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(LIBRARY[0]?.id || "");

  const rows = useMemo(() => searchLibrary(query, LIBRARY), [query]);
  const selected = selectedOf(rows, picked);
  const best = bestOf(ctx?.libraryBest, selected?.id);
  const installed = installedCount();
  const windows = ctx?.windows || [];

  const play = (row) => {
    const target = playTarget(row);
    if (!target) return;
    // Direct launch: the app opens in its own window on the desk, in one click.
    ctx?.openApp?.(target.id, target.path ? { path: target.path } : {});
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
        <span className="lib-count">{installed} installed · showing {rows.length} of {LIBRARY.length}</span>
      </div>

      <div className="lib-body">
        <ul className="lib-grid" aria-label="Games">
          {rows.map((row, index) => {
            const state = tileState(row, windows);
            return (
              <li key={row.id}>
                <article className="lib-tile" data-running={state === "Playing" ? "true" : "false"} style={{ "--lib-i": index }}>
                  <button
                    type="button"
                    className="lib-pick"
                    aria-pressed={selected?.id === row.id}
                    aria-label={`${row.title}, version ${row.version}`}
                    onClick={() => setPicked(row.id)}
                    onDoubleClick={() => play(row)}
                  >
                    <span className="lib-cover" aria-hidden="true">
                      <img src={row.cover} alt="" width="320" height="180" loading="lazy" />
                    </span>
                  </button>
                  <div className="lib-info">
                    <h3 className="lib-title">{row.title}</h3>
                    <p className="lib-line">{row.line}</p>
                    <p className="lib-meta">
                      <span>v{row.version}</span>
                      <span className="lib-state" data-state={state === "Playing" ? "playing" : "play"}>{state}</span>
                    </p>
                    <button
                      type="button"
                      className="shy-btn lib-launch"
                      data-size="sm"
                      aria-label={`Launch ${row.title}`}
                      onClick={() => play(row)}
                    >
                      <ShyIcon name="play" size="0.9em" /> Launch
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>

        {selected ? (
          <section className="lib-panel" aria-label={`${selected.title} details`}>
            <p className="lib-kicker">{selected.world ? "indoor world" : selected.tags[0]}</p>
            <h3 className="lib-name">{selected.title}</h3>
            <p className="lib-note">{selected.note}</p>
            <p className="lib-meta">
              v{selected.version} · {selected.tags.join(" · ")}
              {best ? ` · best ${best}` : ""}
            </p>
            <div className="lib-actions">
              <button type="button" className="shy-btn lib-play" data-size="lg" onClick={() => play(selected)}>
                <ShyIcon name="play" size="0.9em" /> Launch {selected.title}
              </button>
              {rows.length === 0 ? <p className="app-muted">Nothing matches “{query}”.</p> : null}
            </div>
            <p className="lib-hint">
              {tileState(selected, windows) === "Playing" ? "Running on this desk now." : "Opens a real window on this desk in one click."}
            </p>
          </section>
        ) : (
          <section className="lib-panel">
            <p className="app-muted">No games match “{query}”.</p>
          </section>
        )}
      </div>

      <p className="lib-credit">covers: this site&apos;s own art and clipfarm screenshots (MIT) · {installed} games installed · every tile launches a real window</p>
    </div>
  );
}
