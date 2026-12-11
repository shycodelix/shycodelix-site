"use client";
/* AVANTE_OPEN_WORLD.EXE — the one door into Avante Open World.

   The game is the web build: it runs here, in this window, on the same engine
   the site already ships. It is not a native binary and this window never
   pretends it is. The downloadable Windows build is a real `.exe` cut by the
   `windows-build.yml` workflow and attached to the repo's latest release; the
   line under the title carries that link.

   Esc returns to the desktop: the key is taken in the capture phase, before
   the world's own Escape (pause) handler sees it, and it closes this window.
   The window lights do the same thing, because they are the desk's own. */

import { useCallback, useEffect } from "react";
import dynamic from "next/dynamic";

const RoomWalk = dynamic(() => import("./RoomWalk"), { ssr: false });

const RELEASE = "https://github.com/shycodelix/shycodelix-site/releases/latest";

export default function OpenWorldApp({ ctx, win }) {
  const close = useCallback(() => {
    if (win?.id != null && ctx?.closeWindow) ctx.closeWindow(win.id);
  }, [ctx, win]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [close]);

  return (
    <div className="ow-app">
      <div className="ow-app-frame">
        <RoomWalk embedded onExit={close} />
      </div>
      <p className="ow-app-line">
        Web build, running here. The Windows <code>.exe</code> is built by the repo's
        Windows workflow:{" "}
        <a href={RELEASE} target="_blank" rel="noreferrer">
          download AVANTE_OPEN_WORLD.EXE
        </a>
        .
      </p>
    </div>
  );
}
