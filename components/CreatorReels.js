"use client";
/* ---------------------------------------------------------------------------
   CreatorReels — the 9:16 showcase on the creator home.

   A grid of vertical cards; a card opens a modal that plays the reel in place
   (an Instagram or YouTube embed, mounted only while the modal is open, so
   closing it stops the playback). Covers are typographic unless the entry
   carries a `poster` file under public/.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";
import ShyIcon from "./ShyIcon";

const PLATFORM_LABEL = { instagram: "Instagram Reels", youtube: "YouTube Shorts" };

function embedFor(entry) {
  if (entry.platform === "instagram") return `https://www.instagram.com/reel/${entry.id}/embed`;
  return `https://www.youtube-nocookie.com/embed/${entry.id}?autoplay=1&playsinline=1&rel=0`;
}

function pageFor(entry) {
  if (entry.url) return entry.url;
  return entry.platform === "instagram"
    ? `https://www.instagram.com/reel/${entry.id}/`
    : `https://www.youtube.com/watch?v=${entry.id}`;
}

function Cover({ entry }) {
  if (entry.poster) return <img className="cr-reel-poster" src={entry.poster} alt="" loading="lazy" />;
  return <span className="cr-reel-cover" aria-hidden="true"><b>{entry.title}</b></span>;
}

function ReelCard({ entry, onOpen }) {
  return (
    <button type="button" className="cr-reel press" onClick={onOpen}>
      <span className="cr-reel-frame">
        <Cover entry={entry} />
        <span className="cr-reel-play" aria-hidden="true"><ShyIcon name="play" size="1em" /></span>
      </span>
      <span className="cr-reel-meta">
        <span className="cr-reel-platform">{PLATFORM_LABEL[entry.platform] || entry.platform}</span>
        {entry.views ? <span className="cr-reel-views">{entry.views}</span> : null}
      </span>
      <span className="cr-reel-title">{entry.title}</span>
    </button>
  );
}

function ReelModal({ entry, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="cr-modal" onClick={onClose}>
      <div
        className="cr-modal-in"
        role="dialog"
        aria-modal="true"
        aria-label={entry.title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cr-modal-actions">
          <a className="cr-modal-open" href={pageFor(entry)} target="_blank" rel="noreferrer">
            {PLATFORM_LABEL[entry.platform] || entry.platform} <ShyIcon name="arrow-ne" size="0.9em" />
          </a>
          <button type="button" ref={closeRef} className="shy-btn press" data-tone="quiet" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="cr-modal-frame">
          <iframe
            src={embedFor(entry)}
            title={entry.title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}

export default function CreatorReels({ featured, rail, hasToken = false }) {
  const [open, setOpen] = useState(null);
  const pinned = featured.filter((entry) => entry.platform === "instagram");
  return (
    <>
      <div className="cr-reel-row">
        {featured.map((entry) => (
          <ReelCard key={`${entry.platform}-${entry.id}`} entry={entry} onOpen={() => setOpen(entry)} />
        ))}
        {rail.map((entry) => (
          <ReelCard key={`${entry.platform}-${entry.id}`} entry={entry} onOpen={() => setOpen(entry)} />
        ))}
      </div>
      <p className="cr-reel-note">
        Tap a card to play it right here. The full feed lives at{" "}
        <a href="https://www.instagram.com/shycodelix/" target="_blank" rel="noreferrer">@shycodelix</a>
        {pinned.length
          ? "."
          : hasToken
            ? " — no Instagram slot is pinned yet; the next sync fills them."
            : " — INSTAGRAM_ACCESS_TOKEN is not set, so the stored list is what ships. No count is guessed."}
        {" "}The Shorts counts are the numbers as last read, not a stored total.
      </p>
      {open ? <ReelModal entry={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
