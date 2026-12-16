"use client";
/* The lab app and the lab folder in Finder: one flat grid, one set of tiles.
   Each tile shows its real file from public/media/, the file name and the
   timestamp; hover lifts the thumb and draws the accent edge, and the grid
   loads in a stagger and reveals each tile as it scrolls into view. */

import { useEffect, useRef, useState } from "react";
import { LAB_FILES, labStamp } from "../../lib/desktop/lab.js";

function Thumb({ file }) {
  if (file.kind === "video") {
    return (
      <video className="lab-media" src={file.src} muted loop playsInline preload="metadata" aria-hidden="true" />
    );
  }
  return <img className="lab-media" src={file.src} alt="" width="60" height="60" loading="lazy" />;
}

export default function Lab({ ctx, embedded = false, onOpen }) {
  const gridRef = useRef(null);
  const [stamp, setStamp] = useState("");
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    setStamp(labStamp());
  }, []);

  /* Tiles are visible without JS; once mounted, each one reveals as it enters
     the scroll box, with the initial screen staggered by its index. */
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;
    const tiles = [...grid.querySelectorAll(".lab-file")];
    if (typeof IntersectionObserver === "undefined") {
      tiles.forEach((tile) => tile.setAttribute("data-in", "true"));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-in", "true");
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "32px" },
    );
    tiles.forEach((tile) => io.observe(tile));
    setArmed(true);
    return () => io.disconnect();
  }, []);

  const open = (file) => {
    if (onOpen) return onOpen(file);
    ctx?.openApp?.("preview", { path: file.src, title: file.name });
  };

  return (
    <section className="lab-app" data-embedded={embedded ? "true" : "false"} aria-label="lab media">
      <header className="lab-heading">
        <div>
          <p className="lab-kicker">lab folder</p>
          <h2 className="lab-title">
            lab<span aria-hidden="true">*</span>
          </h2>
        </div>
        <p className="lab-stamp" aria-label="Current lab timestamp">
          {stamp}
        </p>
      </header>

      <div className="lab-grid" ref={gridRef} data-armed={armed ? "true" : "false"} aria-label="lab folder">
        {LAB_FILES.map((file, index) => (
          <button
            type="button"
            key={file.name}
            className="lab-file"
            data-kind={file.kind}
            style={{ "--lab-i": index }}
            title={`${file.name} · ${file.stamp}`}
            onClick={() => open(file)}
          >
            <span className="lab-thumb" aria-hidden="true">
              <Thumb file={file} />
            </span>
            <span className="lab-name">{file.name}</span>
            <span className="lab-file-time">{file.stamp}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
