"use client";
import { useEffect } from "react";

/* ---------------------------------------------------------------------------
   The date on the printed sheet

   A sheet has no URL bar and no date unless something puts one there, and print
   CSS cannot read the clock. This listens for the print and writes the day into
   the line the reader's print index already carries on paper only: the screen
   keeps the host alone, so the first paint and the export still agree.
   --------------------------------------------------------------------------- */

const host = "shy-jble.freemilk.app";

export default function PrintDate() {
  useEffect(() => {
    const stamp = () => {
      const line = document.querySelector(".rd-print-here");
      if (!line) return;
      const when = new Date().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
      line.textContent = `${host} · printed ${when}`;
    };
    window.addEventListener("beforeprint", stamp);
    return () => window.removeEventListener("beforeprint", stamp);
  }, []);

  return null;
}
