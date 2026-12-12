"use client";
import { useEffect, useRef, useState } from "react";
import { subscribeDrift } from "./pointerDrift";

// The marquee is the impression; the credits list below it is the record. Same
// array, so a role can never drift out of sync with the logo above it.
const ITEMS = [
  // The Red Bull Wings Cup 2026 group first: one event, three organisations,
  // one description of the work. Everything below it is the rest of the record.
  { label: "Red Bull", note: "League operations, logistics & events producer · Red Bull Wings Cup 2026", logo: "/brands/red-bull.svg", width: 225, height: 36 },
  { label: "Mineski Philippines", note: "League operations, logistics & events producer · Red Bull Wings Cup 2026", logo: "/brands/mineski-philippines.png", width: 1707, height: 1707 },
  { label: "Webmasters Esports", note: "League operations, logistics & events producer · Red Bull Wings Cup 2026", logo: "/brands/webmasters-esports.png", width: 470, height: 646 },
  { label: "Avante Esports", note: "Founder & CEO", logo: "/brands/avante-esports.png", width: 210, height: 263, ink: "dark" },
  { label: "Ascendant Group", note: "Co-founder · sports, esports & events production" },
  { label: "PUBG Mobile Esports", note: "Short-form video editor · global social campaign", logo: "/brands/pubg-mobile.png", width: 455, height: 268 },
  { label: "Tencent Games", note: "Campaign partner", logo: "/brands/tencent-games.png", width: 174, height: 82 },
  { label: "VNG Corporation", note: "Editing · Mar 2023 – Mar 2024", logo: "/brands/vng-corporation.png", width: 1441, height: 285 },
  // lilith has no logo of her own, so the strip sets her name as text.
  { label: "lilith", note: "Creator edits" },
  { label: "Drippy Lab", note: "VALORANT team manager", logo: "/brands/drippy-lab.png", width: 2551, height: 681 },
  { label: "BOOM Esports", note: "Assistant team manager, Dota 2 · The International 2022", logo: "/brands/boom-esports.png", width: 600, height: 802 },
  { label: "AcadArena", note: "Senior event marshal · CONQuest / Campus ACES", logo: "/brands/acadarena.png", width: 183, height: 66 },
];

// The wall's marks and names that the strip did not carry yet. The strip is the
// same record as the wall, so a brand cannot be on one and missing from the
// other. A name with no file is set as text, exactly as the wall sets it.
const WALL_EXTRA = [
  { label: "Amazon", note: "Client roster", logo: "/brands/amazon.svg", width: 24, height: 24, ink: "dark" },
  { label: "DoorDash", note: "Client roster", logo: "/brands/doordash.svg", width: 24, height: 24, ink: "dark" },
  { label: "McDonald's", note: "Client roster", logo: "/brands/mcdonalds.svg", width: 24, height: 24, ink: "dark" },
  { label: "Glitch Agency", note: "Client roster" },
  { label: "AXA Philippines", note: "Client roster" },
  { label: "Whatnot", note: "Client roster" },
  { label: "Abaddon Esports", note: "Client roster" },
  { label: "Lionne Esports", note: "Client roster" },
  { label: "Polaris Esports", note: "Client roster" },
  { label: "UNITY Productions", note: "Client roster" },
  { label: "Alorica", note: "Client roster" },
  { label: "IntouchCX", note: "Client roster" },
  { label: "Nooga Taxi", note: "Client roster" },
  { label: "Gazoop", note: "Client roster" },
];

const ALL = [...ITEMS, ...WALL_EXTRA];

// The marquee and credits list carry the same record: the strip is the motion,
// the list is the readable reference. The strip leans with the hand and with the
// scroll velocity the shared drift publishes, so the strip is not a loop playing
// beside the page — it moves with it.
export default function ReaderTicker() {
  const root = useRef(null);
  const card = useRef(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(null);

  // The credit list is the readable half of the strip, so the hand gets a card
  // instead of a tooltip: the logo, the name and the role, following the
  // pointer. Mouse only, and positioned through the element rather than through
  // React so a move does not re-render the list.
  function placeBrand(event) {
    const el = card.current;
    if (!el) return;
    el.style.setProperty("--rd-brand-x", `${event.clientX}px`);
    el.style.setProperty("--rd-brand-y", `${event.clientY}px`);
  }

  function showBrand(event, item) {
    if (event.pointerType !== "mouse") return;
    placeBrand(event);
    setHovered((current) => (current && current.label === item.label ? current : item));
  }

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const stop = subscribeDrift(({ x, vy }) => {
      el.style.setProperty("--rd-strip-x", `${(x * 1.8).toFixed(2)}px`);
      el.style.setProperty("--rd-strip-skew", `${(vy * 0.05).toFixed(2)}deg`);
    });

    // The strip sits below the case-study rows, so for most of the read it is
    // off screen. Stopping it there costs nothing and leaves it running the
    // moment it is scrolled back to. The section carries the flag; the
    // stylesheet stops the track.
    const host = el.parentElement;
    const io = new IntersectionObserver(
      ([entry]) => host?.setAttribute("data-inview", entry.isIntersecting ? "true" : "false"),
      { rootMargin: "120px" }
    );
    if (host) io.observe(host);

    return () => {
      stop();
      io.disconnect();
      host?.removeAttribute("data-inview");
      el.style.removeProperty("--rd-strip-x");
      el.style.removeProperty("--rd-strip-skew");
    };
  }, []);

  return (
    <section
      id="brands"
      className="rd-brands"
      aria-labelledby="rd-brands-title"
      data-paused={paused ? "true" : "false"}
    >
      <div className="rd-brands-head">
        <div className="rd-brands-copy">
          <h2 id="rd-brands-title">Brands &amp; collaborators</h2>
          <p>Work across esports, live events and creator media.</p>
        </div>
        {/* Touch has no hover, so the strip needs a way to be held still that
            does not depend on a pointer. One control, one state. */}
        <button
          type="button"
          className="rd-strip-toggle"
          aria-pressed={paused}
          onClick={() => setPaused((on) => !on)}
        >
          {paused ? "Play strip" : "Pause strip"}
        </button>
      </div>
      <div className="rd-ticker" ref={root} aria-hidden="true">
        <div className="rd-strip">
          <div className="rd-track">
            {[0, 1].map((k) => (
              <span key={k}>
                {ALL.map((item) => (
                  <b key={`${item.label}-${k}`}>
                    {item.logo ? (
                      <img
                        className={item.ink === "light" ? "rd-brand-logo ink-light" : "rd-brand-logo ink-dark"}
                        src={item.logo}
                        alt=""
                        width={item.width}
                        height={item.height}
                        loading="eager"
                        decoding="async"
                      />
                    ) : item.label}
                  </b>
                ))}
              </span>
            ))}
          </div>
        </div>
      </div>
      <ul className="rd-credits" aria-label="Credits">
        {ALL.map((item) => (
          <li
            key={item.label}
            onPointerEnter={(event) => showBrand(event, item)}
            onPointerMove={placeBrand}
            onPointerLeave={() => setHovered(null)}
          >
            <span className="rd-credit-brand">
              {item.logo ? (
                <img
                  className="rd-brand-logo"
                  src={item.logo}
                  alt={item.label}
                  width={item.width}
                  height={item.height}
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <b>{item.label}</b>
              )}
            </span>
            <span className="rd-credit-role">{item.note}</span>
          </li>
        ))}
      </ul>
      <div className="rd-brand-preview" ref={card} data-on={hovered ? "true" : "false"} aria-hidden="true">
        {hovered && (
          <>
            {hovered.logo && <img className="rd-brand-logo" src={hovered.logo} alt="" />}
            <b>{hovered.label}</b>
            <span>{hovered.note}</span>
          </>
        )}
      </div>
    </section>
  );
}
