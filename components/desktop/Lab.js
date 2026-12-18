"use client";
/* The lab app and the lab folder in Finder: one flat grid, one set of tiles.
   Each tile shows its real file from public/media/, the file name and the
   timestamp; hover lifts the thumb and draws the accent edge, and the grid
   loads in a stagger and reveals each tile as it scrolls into view. */

import { useEffect, useRef, useState } from "react";
import { WORLD_TITLE } from "../../lib/penthouse/identity.js";
import { LAB_FILES, labStamp } from "../../lib/desktop/lab.js";

function Thumb({ file, desktop }) {
  if (desktop) {
    const stem = file.name.replace(/\.[^.]+$/, "");
    return <img className="lab-media" src={`/media/lab-thumbs/${stem}.webp`} alt="" width="60" height="60" decoding="async" />;
  }
  if (file.kind === "video") {
    return (
      <video className="lab-media" src={file.src} muted loop playsInline preload="metadata" aria-hidden="true" />
    );
  }
  return <img className="lab-media" src={file.src} alt="" width="60" height="60" loading="lazy" />;
}

export default function Lab({ ctx, embedded = false, desktop = false, onOpen }) {
  const gridRef = useRef(null);
  const [stamp, setStamp] = useState("");
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    setStamp(labStamp());
  }, []);

  /* Tiles are visible without JS; once mounted, each one reveals as it enters
     the scroll box, with the initial screen staggered by its index. */
  useEffect(() => {
    if (desktop) return undefined;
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
  }, [desktop]);

  const open = (file, trigger) => {
    if (onOpen) return onOpen(file, trigger);
    ctx?.openApp?.("preview", { path: file.src, title: file.name });
  };

  return (
    <section className="lab-app" data-embedded={embedded ? "true" : "false"} data-layout={desktop ? "desktop" : "folder"} aria-label="lab media">
      {desktop ? <span className="lab-desktop-art" aria-hidden="true">✳</span> : null}
      <header className="lab-heading">
        <div>
          <p className="lab-kicker">{desktop ? "shycodelix / experiments" : "lab folder"}</p>
          <h2 className="lab-title">
            lab<span aria-hidden="true">*</span>
          </h2>
        </div>
        {desktop ? <div className="lab-desktop-links">
          <nav aria-label="Portfolio">
            <a href="/">Home</a><a href="/work/">Work</a><a href="/about/">About</a>
          </nav>
          <p className="lab-stamp">{LAB_FILES.length} files · select to preview</p>
        </div> : (
          <p className="lab-stamp" aria-label="Current lab timestamp">{stamp}</p>
        )}
      </header>

      {desktop && <a className="lab-kanda" href="/penthouse/">
        <img src="/covers/streamer-room.svg" alt="" width={96} height={54} />
        <span><strong>{WORLD_TITLE}</strong><small>Open game · full viewport</small></span>
      </a>}

      <div className="lab-grid" ref={gridRef} data-armed={armed ? "true" : "false"} aria-label="lab folder">
        {LAB_FILES.map((file, index) => (
          <button
            type="button"
            key={file.name}
            className="lab-file"
            data-kind={file.kind}
            style={{ "--lab-i": index }}
            title={`${file.name} · ${file.stamp}`}
            onClick={(event) => open(file, event.currentTarget)}
          >
            <span className="lab-thumb" aria-hidden="true">
              <Thumb file={file} desktop={desktop} />
            </span>
            <span className="lab-name">{file.name}</span>
            <span className="lab-file-time">{file.stamp}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
