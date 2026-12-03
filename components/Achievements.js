"use client";
import { useEffect, useState } from "react";
import { all } from "./achievementStore";

/* ---------------------------------------------------------------------------
   ACHIEVEMENTS.EXE

   The record of every secret in the shell. A secret that has not been found is
   listed as `???` rather than hidden, so there is a visible number to chase and
   a reason to open the windows you would otherwise skip.

   Three states, because the list is read from storage: reading it, found
   nothing, found something. A first paint of "0 of 0" was a lie about an empty
   log rather than an empty log, and the window has to say which it is.
   --------------------------------------------------------------------------- */

function when(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Achievements({ beep }) {
  // null until the record has been read.
  const [items, setItems] = useState(null);
  // all / found / locked: a list this long is read in passes.
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    setItems(all());
    beep(660);
  }, [beep]);

  const found = items ? items.filter((item) => item.at).length : 0;
  const shown = items
    ? items.filter((item) => (filter === "all" ? true : filter === "found" ? !!item.at : !item.at))
    : [];

  return (
    <div className="px-game achievements">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>ACHIEVEMENTS.EXE</b>
        <span>{items ? `${found} / ${items.length} found` : "reading…"}</span>
      </div>

      {items === null ? (
        <p className="px-help">Reading the record&hellip;</p>
      ) : (
        <>
          <div className="px-modes" role="group" aria-label="Filter achievements">
            {[["all", "All"], ["found", "Found"], ["locked", "Locked"]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`px-chip ${filter === key ? "on" : ""}`}
                aria-pressed={filter === key}
                onClick={() => { setFilter(key); beep(520); }}
              >
                {label}
              </button>
            ))}
          </div>

          {found === 0 && (
            <p className="px-help">
              Nothing found yet: every secret is still a ??? above, and the first
              one is waiting in a window you would not normally open.
            </p>
          )}

          {shown.length === 0 ? (
            <p className="px-help">
              {filter === "found" ? "Nothing found yet — the Locked list is where the hunt is." : "Everything is found. There is nothing left to chase."}
            </p>
          ) : (
            <ol className="achievements-list">
              {shown.map((item, i) => (
                <li key={item.id} data-found={item.at ? "true" : "false"}>
                  <span className="achievements-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <b>{item.at ? item.title : "???"}</b>
                    <em>{item.at ? item.note : "Hidden until found."}</em>
                  </div>
                  <span className="achievements-when">{when(item.at)}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      <p className="px-help">
        Every secret is kept in this browser only, and nothing is added for
        something that was only opened once. Clear site data and they are gone.
      </p>
    </div>
  );
}
