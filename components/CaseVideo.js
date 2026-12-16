"use client";
/* ---------------------------------------------------------------------------
   CaseVideo — click-to-play case media, the reference's behaviour verbatim:
   `autoplay=false, loop=true, muted=true, controls=false`, a 50px "play" word
   overlaid at rest, and the still the file holds as its poster. The poster is
   never a smaller derivative of the video; it is the frame the file ships with,
   at native resolution.

   A study with a `lead.video` renders this in place of the still lead; a study
   with only a still keeps the still. No study borrows another's frame.
   --------------------------------------------------------------------------- */
import { useRef, useState } from "react";

export default function CaseVideo({ src, poster, posterWidth, posterHeight, alt, className = "" }) {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);

  const toggle = async () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <figure
      className={`st-play ${className}`}
      data-playing={playing ? "yes" : "no"}
      onClick={toggle}
      role="button"
      tabIndex={0}
      aria-label={playing ? "Pause video" : `Play video${alt ? ` — ${alt}` : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle();
        }
      }}
    >
      <video
        ref={video}
        src={src}
        poster={poster}
        width={posterWidth}
        height={posterHeight}
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <span className="st-play-word" aria-hidden="true">play</span>
    </figure>
  );
}
