"use client";
/* `/os` is not a place any more: the world is a window on the desktop, opened by
   the Library. A saved link, a bookmark or a search result that still
   says `/os` lands on the desktop, with the `.exe` closed — never inside the
   game. The move is a replace, so Back does not loop through here. */

import { useEffect } from "react";
import Link from "next/link";

export default function WorldRedirect() {
  useEffect(() => {
    window.location.replace("/os/desktop/");
  }, []);

  return (
    <main id="content" data-skip-target tabIndex={-1} className="page cr" style={{ padding: "64px 24px", fontFamily: "var(--ed-text, system-ui)" }}>
      <h1 style={{ fontSize: "1.4rem", margin: "0 0 8px" }}>Opening the desktop…</h1>
      <p style={{ margin: 0 }}>
        Find <b>s&amp;box</b> in the desktop Library.{" "}
        <Link href="/os/desktop/">Open the desktop</Link> if nothing happens.
      </p>
    </main>
  );
}
