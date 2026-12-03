"use client";
import { useEffect, useState } from "react";

/* ---------------------------------------------------------------------------
   When the record last changed.

   next.config.mjs stamps the build with the mtime of the files the content
   lives in (`CONTENT_STAMP`), not with the moment of the build, so the date a
   visitor reads is the date something actually changed. That value already
   feeds the case studies' JSON-LD; this is the same fact on the page, in the
   place a reader looks for provenance.

   It is relative ("3d ago") because that is the useful form, so it has to run
   in the browser: the server renders the same phrase computed from the build
   moment, and the first client render corrects it. `suppressHydrationWarning`
   is the one element that changes text on mount by design.
   --------------------------------------------------------------------------- */

const STAMP = process.env.CONTENT_STAMP || "";
const BUILT = Date.parse(STAMP);
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

function phrase(iso, now) {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "";
  const delta = Math.max(0, now - then);
  if (delta < MINUTE) return "just now";
  const minutes = Math.round(delta / MINUTE);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(delta / DAY);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.round(months / 12)}y ago`;
}

export default function Freshness({ className = "" }) {
  const [now, setNow] = useState(null);

  useEffect(() => {
    if (!Number.isFinite(BUILT)) return undefined;
    setNow(Date.now());
    // One minute is the resolution the phrase has: a clock that ticks faster
    // than it can say anything is a timer nobody needs.
    const clock = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(clock);
  }, []);

  if (!Number.isFinite(BUILT) || !STAMP) return null;

  const at = now ?? BUILT;
  return (
    <p className={`rd-freshness ${className}`.trim()}>
      <i aria-hidden="true" />
      <span>
        Record updated{" "}
        <time dateTime={STAMP} title={new Date(BUILT).toISOString()} suppressHydrationWarning>
          {phrase(STAMP, at)}
        </time>
      </span>
    </p>
  );
}
