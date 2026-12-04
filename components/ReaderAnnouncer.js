"use client";
import { useEffect, useState } from "react";
import { READER_TABS } from "./readerTabs";

/* ---------------------------------------------------------------------------
   Where the reader just landed, said out loud.

   The rail switches destination without a page load, so nothing in the document
   tells a screen reader that the page under it changed — the reader simply finds
   themselves somewhere else, with no announcement and no title change. This is a
   polite live region that reads the destination's own label and hint from
   READER_TABS the moment `data-rd-tab` moves, and says nothing on the first
   paint (the rail's opening state is not a change).
   --------------------------------------------------------------------------- */

export default function ReaderAnnouncer() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    const root = document.querySelector(".page.rd");
    if (!root) return undefined;
    let first = true;
    const say = () => {
      const tab = root.getAttribute("data-rd-tab") || "";
      // The first paint stamps the rail's opening destination; announcing that
      // would describe the page the visitor just arrived at as a navigation.
      if (first) {
        first = false;
        return;
      }
      const item = READER_TABS.find((entry) => entry.id === tab);
      setMessage(item ? `${item.label} — ${item.hint}` : "");
    };
    const observer = new MutationObserver(say);
    observer.observe(root, { attributes: true, attributeFilter: ["data-rd-tab"] });
    return () => observer.disconnect();
  }, []);

  return (
    <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </p>
  );
}
