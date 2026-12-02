"use client";
import { useEffect, useState } from "react";
import { all } from "./achievements";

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

  useEffect(() => {
    setItems(all());
    beep(660);
  }, [beep]);

  const found = items ? items.filter((item) => item.at).length : 0;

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
          {found === 0 && (
            <p className="px-help">
              Nothing found yet: every secret is still a ??? above, and the first
              one is waiting in a window you would not normally open.
            </p>
          )}

          <ol className="achievements-list">
            {items.map((item, i) => (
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
        </>
      )}

      <p className="px-help">
        Every secret is kept in this browser only, and nothing is added for
        something that was only opened once. Clear site data and they are gone.
      </p>
    </div>
  );
}
