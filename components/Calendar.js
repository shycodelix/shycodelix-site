"use client";
import { useEffect, useMemo, useState } from "react";
import { clips } from "../app/videos";

/* ---------------------------------------------------------------------------
   CALENDAR.EXE

   The one thing a 2001 tray clock always had behind it: a month. It reads the
   edits archive that already exists (`app/videos.js`), so a month with clips is
   the month you actually streamed, and a clip is one link to Drive. Nothing is
   fetched, and the calendar is built from the dates the browser already knows.
   --------------------------------------------------------------------------- */

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = ["S", "M", "T", "W", "T", "F", "S"];

export default function Calendar() {
  const [cursor, setCursor] = useState(() => new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const label = `${SHORT[month]} ${year}`;
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const isThisMonth = today.getFullYear() === year && today.getMonth() === month;
  const monthClips = useMemo(() => clips.filter((clip) => clip.month === label), [label]);
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  // One step for the two buttons and the two keys: a calendar that can only be
  // turned by clicking one of two arrows is a calendar with one hand tied.
  const step = (delta) => setCursor((date) => new Date(date.getFullYear(), date.getMonth() + delta, 1));

  useEffect(() => {
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="px-game cal">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>CALENDAR.EXE</b>
        <span>{monthClips.length} clips</span>
      </div>

      <div className="cal-head">
        <button type="button" className="px-btn" aria-label="Previous month" onClick={() => step(-1)}>
          &lsaquo;
        </button>
        <p className="cal-month" aria-live="polite">{LONG[month]} {year}</p>
        <button type="button" className="px-btn" aria-label="Next month" onClick={() => step(1)}>
          &rsaquo;
        </button>
        {/* Browsing back a year is the one way to lose today: the way back is
            the one thing the two arrows cannot offer, so it gets a button. */}
        <button type="button" className="px-btn" onClick={() => setCursor(new Date())} disabled={isThisMonth}>
          Today
        </button>
      </div>

      <table className="cal-grid">
        <caption className="sr-only">{LONG[month]} {year} — the month&rsquo;s edits are listed below</caption>
        <thead>
          <tr>{WEEK.map((day, i) => <th key={i} scope="col" aria-label={day}>{day}</th>)}</tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4, 5].map((week) => {
            const row = cells.slice(week * 7, week * 7 + 7);
            if (!row.some((day) => day)) return null;
            return (
              <tr key={week}>
                {Array.from({ length: 7 }, (_, i) => {
                  const day = row[i];
                  const isToday = !!day && isThisMonth && day === today.getDate();
                  return (
                    <td key={i} data-today={isToday ? "true" : "false"}>
                      {day || ""}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>

      {monthClips.length ? (
        <ul className="cal-clips">
          {monthClips.map((clip) => (
            <li key={clip.id}>
              <a href={`https://drive.google.com/file/d/${clip.id}/view`} target="_blank" rel="noreferrer">
                {clip.title} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-help">Nothing archived in {label}. The archive only keeps what was uploaded.</p>
      )}

      <p className="px-help">
        The month is the one the edits landed in, from `app/videos.js`; the days
        are this browser's own calendar. Nothing is fetched to draw it.
      </p>
    </div>
  );
}
