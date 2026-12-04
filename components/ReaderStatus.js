"use client";
import { useEffect, useState } from "react";

/* ---------------------------------------------------------------------------
   The rail's status pill.

   A hiring page that says "available now" should also say what time it is where
   the person answering lives: 3am in Cebu is the difference between a reply now
   and a reply tomorrow. The visitor's clock is the only clock in the document,
   so it is converted to UTC+8 here rather than trusted from a server.

   Rendered as "--:--" on the server and filled in after mount, so a static
   export never hydrates a different string from the one it shipped.
   --------------------------------------------------------------------------- */

const CEBU_OFFSET_MIN = 480; // UTC+8, no daylight saving to worry about

function cebuTime(now) {
  return new Date(now.getTime() + (now.getTimezoneOffset() + CEBU_OFFSET_MIN) * 60000);
}

const pad = (n) => String(n).padStart(2, "0");

export default function ReaderStatus() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    // Half a minute is enough for a minute clock, and it is one timer, not a
    // frame loop: a ticking clock must never cost a frame of the reader.
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  const local = now ? cebuTime(now) : null;
  const clock = local ? `${pad(local.getHours())}:${pad(local.getMinutes())}` : "--:--";

  return (
    <p className="rd-status" title="Cebu time, UTC+8">
      <span className="rd-status-dot" aria-hidden="true" />
      <span className="rd-status-place">Mandaue, PH</span>
      <time className="rd-status-time" dateTime={local ? local.toISOString() : undefined}>{clock}</time>
      <span className="rd-status-zone">GMT+8</span>
    </p>
  );
}
