"use client";
/* ---------------------------------------------------------------------------
   CreatorLab — the instant Desktop OS pull-up.

   The trigger opens the Liquid Glass Desktop OS (Terminal.app + Ava, System
   Settings, the tools and the games) in a full-viewport frame with no
   confirmation step: the desk mounts straight into its shell, so the overlay
   is the launcher. Esc or Close tears the frame down and hands the page back,
   scroll position intact. The 8-bit look stays behind the desk's own System
   Settings (default off); PSX stays behind the Open World's pause settings.
   --------------------------------------------------------------------------- */
import { useEffect, useState } from "react";
import { Button } from "./ShyUI";

export default function CreatorLab({ label = "lab", variant = "button" }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const trigger = variant === "link" ? (
    <button type="button" className="cr-nav-lab" onClick={() => setOpen(true)}>{label}</button>
  ) : (
    <Button tone="quiet" onClick={() => setOpen(true)}>{label}</Button>
  );

  return (
    <>
      {trigger}
      {open ? (
        <div className="cr-lab" role="dialog" aria-modal="true" aria-label="Desktop OS">
          <div className="cr-lab-bar">
            <span className="cr-mono">Desktop OS — Terminal.app with Ava, System Settings, the tools and the games. Esc or Close returns to the site.</span>
            <button type="button" className="shy-btn press" data-tone="quiet" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <iframe className="cr-lab-frame" src="/os/desktop/" title="shycodelix Desktop OS" allow="fullscreen" />
        </div>
      ) : null}
    </>
  );
}
