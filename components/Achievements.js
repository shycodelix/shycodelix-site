"use client";
import { useEffect, useState } from "react";
import { all } from "./achievements";

/* ---------------------------------------------------------------------------
   ACHIEVEMENTS.EXE

   The record of every secret in the shell. A secret that has not been found is
   listed as `???` rather than hidden, so there is a visible number to chase and
   a reason to open the windows you would otherwise skip.
   --------------------------------------------------------------------------- */

function when(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Achievements({ beep }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    setItems(all());
    beep(660);
  }, [beep]);

  const found = items.filter((item) => item.at).length;

  return (
    <div className="px-game achievements">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>ACHIEVEMENTS.EXE</b>
        <span>{found} / {items.length} found</span>
      </div>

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

      <p className="px-help">
        Every secret is kept in this browser only, and nothing is added for
        something that was only opened once. Clear site data and they are gone.
      </p>
    </div>
  );
}
