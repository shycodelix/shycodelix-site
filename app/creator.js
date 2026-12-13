import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Link from "next/link";
import { Button } from "../components/ShyUI";
import ShyIcon from "../components/ShyIcon";
import CreatorStatement from "../components/CreatorStatement";
import YxzStatement from "../components/YxzStatement";
import CreatorReels from "../components/CreatorReels";
import { MARKS, WORDMARKS } from "./brandWall";
import CreatorBooking from "../components/CreatorBooking";
import Reveal from "../components/Reveal";
import { archive, profile } from "./data";
import { FILTERS, rowOf } from "./work/rows";
import { instagramFeatured, youTubeRail } from "../data/reels";
import "./creator.css";

/* ---------------------------------------------------------------------------
   The portfolio home, measured against yanxinzhang.com at 1440x900 on
   2026-12-13 (refs/yxz-measured-1440.json, refs/shy-measured.json).

   One editorial block: a 166/166 hero set in three hand-broken rows at the
   measured tracking, two deliberately unequal photographs pinned around the
   type, the tall "who" plate beside a 36/54 statement, then `featured work*`
   opening on its card row above the fold. Black on white, one accent: the
   measured #FE3C01. No second colour, no gradient, no glass.

   The corner labels carry the nav on every route (components/CornerBars.js);
   the home keeps them at the measured 64px bar with 15/50 padding.
   --------------------------------------------------------------------------- */

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Adam B. Aseniero",
  alternateName: "shycodelix",
  jobTitle: "Video editor, creator talent manager and content creator",
  description:
    "Short and long form that holds, creator rosters run end to end, and a live presence across five platforms. Founder of Avante Esports. Cebu, Philippines.",
  url: "https://shy-jble.freemilk.app/",
  email: "mailto:shycodelix@gmail.com",
  address: { "@type": "PostalAddress", addressLocality: "Cebu City", addressCountry: "PH" },
  worksFor: { "@type": "Organization", name: "Avante Esports" },
  sameAs: [
    "https://www.instagram.com/shycodelix/",
    "https://www.tiktok.com/@.shycodelix",
    "https://www.youtube.com/@shycodelix",
    "https://twitch.tv/shycodelix",
    "https://kick.com/shycodelix",
    "https://www.facebook.com/shycodelix/",
  ],
};

// The hero's three rows are a design decision, not a wrap. Each array is one
// line at 1440, set in 166px; the asterisk on the last line is the one accent.
const HERO_ROWS = [
  ["video", "editing"],
  ["talent", "manager"],
  [{ text: "creator", mark: "*" }],
];

// The statement under the hero: 36/54, one run of words, closing short.
const STATEMENT_WORDS = [
  "i", "cut", "short", "and", "long", "form", "that", "keeps", "people", "watching,",
  "run", "creator", "rosters", "end", "to", "end,",
  "and", "host", "and", "multistream", "my", "own", "feed.",
];

// The who plate: a face with a name and one line under it, at 199.5 x 275.4.
const WHO = {
  name: "adam b. aseniero",
  line: "editor & talent manager",
  alt: "shycodelix in the studio, looking at the camera",
};

// The featured cards are the measured, deliberately unequal sizes.
const WORK_CARDS = [
  {
    slug: "pubg-mobile",
    src: "/photos/boom-team.jpg",
    width: 1600,
    height: 901,
    alt: "The BOOM Esports Dota 2 squad on stage at The International",
    size: "wide",
  },
  {
    slug: "shycodelix-site",
    src: "/photos/studio.jpg",
    width: 1241,
    height: 1600,
    alt: "shycodelix at the editing desk, lit from the side",
    size: "tall",
  },
  {
    slug: "avante",
    src: "/photos/abaddon-team.jpg",
    width: 1600,
    height: 1066,
    alt: "The Abaddon Esports roster after a win",
    size: "square",
  },
];

const FEATURED = ["pubg-mobile", "shycodelix-site", "avante", "acadarena", "ti11"]
  .map((slug) => rowOf(slug))
  .filter(Boolean);

const CAPABILITIES = [
  {
    n: "01",
    name: "video editing & post-production",
    lead: "Cuts that hold attention on purpose: hooks that land, pacing that breathes, captions and sound that carry the joke.",
    items: [
      ["01.01", "Short-Form Reels & Shorts"],
      ["01.02", "Pacing, Hooks & Retention"],
      ["01.03", "Captions, Motion & SFX"],
      ["01.04", "Gaming & Stream Highlights"],
      ["01.05", "Event & Recap Cuts"],
      ["01.06", "Multi-Aspect Exports (9:16 / 16:9 / 1:1)"],
    ],
  },
  {
    n: "02",
    name: "creator talent management",
    lead: "Rosters that ship: sourced, onboarded, scheduled and coached, with the brand fit decided before the paperwork.",
    items: [
      ["02.01", "Talent Sourcing & Onboarding"],
      ["02.02", "Roster & Team Operations"],
      ["02.03", "Brand & Sponsorship Fit"],
      ["02.04", "Content & Release Cadence"],
      ["02.05", "Creator Coaching & Feedback"],
      ["02.06", "Cross-Team Coordination"],
    ],
  },
  {
    n: "03",
    name: "content creation & live presence",
    lead: "On camera and behind the board: series built to recur, integrations that read as content, and a chat that keeps coming back.",
    items: [
      ["03.01", "Scripting & Concepting"],
      ["03.02", "On-Camera & Commentary"],
      ["03.03", "Multistreaming (IG / TikTok / YT / Twitch / Kick)"],
      ["03.04", "Brand Integrations"],
      ["03.05", "Series & Format Building"],
      ["03.06", "Community & Trend Execution"],
    ],
  },
];

const CLIENTS = [
  "Avante Esports", "Drippy Lab", "Glitch Agency", "AXA Philippines",
  "DoorDash", "Whatnot", "Amazon", "BOOM Esports", "Tencent Games",
  "PUBG Mobile Esports", "VNG Corporation", "AcadArena", "Abaddon Esports",
  "Lionne Esports", "Polaris Esports", "UNITY Productions", "Alorica",
  "IntouchCX", "McDonald's", "Nooga Taxi", "Gazoop",
];

const SOCIALS = [
  ["Instagram", "https://www.instagram.com/shycodelix/"],
  ["TikTok", "https://www.tiktok.com/@.shycodelix"],
  ["YouTube", "https://www.youtube.com/@shycodelix"],
  ["Twitch", "https://twitch.tv/shycodelix"],
  ["Kick", "https://kick.com/shycodelix"],
  ["Facebook", "https://www.facebook.com/shycodelix/"],
];

const QUICK_ASKS = [
  ["video editing", "Project — video editing"],
  ["creator talent management", "Project — creator talent management"],
  ["brand / creator collabs", "Collab — brand or creator"],
];

function syncedReels() {
  try {
    const file = resolve(process.cwd(), "data", "reels.generated.json");
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    const pins = Array.isArray(parsed.pinned) ? parsed.pinned : [];
    const fresh = Array.isArray(parsed.synced) ? parsed.synced : [];
    const known = new Set(pins.map((reel) => reel.id));
    return [...pins, ...fresh.filter((reel) => !known.has(reel.id))];
  } catch {
    return [];
  }
}

const FEATURED_REELS = [
  ...instagramFeatured,
  ...syncedReels().filter((reel) => !instagramFeatured.some((pin) => pin.id === reel.id)),
].slice(0, 4);

export default function Creator() {
  const hasToken = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN);
  const hero = archive.me.find((photo) => photo.src === "/photos/main.jpg");

  return (
    <div className="page cr">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main id="content" data-skip-target tabIndex={-1}>

        {/* ---- the hero: one full-weight block, hand-broken ---- */}
        <section className="cr-hero" id="top">
          <p className="cr-kicker">cebu, ph — open to work</p>
          <CreatorStatement rows={HERO_ROWS} className="cr-hero-type" />

          <figure className="card card--featured cr-pin cr-pin--a">
            <div className="card-media">
              <img
                src="/photos/abaddon-team.jpg"
                width={1600}
                height={1066}
                alt="The Abaddon Esports roster together after a tournament"
                fetchPriority="high"
              />
            </div>
          </figure>

          <figure className="card card--square cr-pin cr-pin--b">
            <div className="card-media">
              <img
                src="/photos/boom-team.jpg"
                width={1600}
                height={901}
                alt="The BOOM Esports Dota 2 squad on stage"
                fetchPriority="high"
              />
            </div>
          </figure>

        </section>

        {/* ---- the statement, with the who plate beside it ---- */}
        <section className="ed-sec ed-sec--intro cr-intro" id="about">
          <figure className="cr-who">
            <div className="card card--portrait">
              <div className="card-media">
                <img src={hero.src} width={928} height={1600} alt={WHO.alt} />
              </div>
            </div>
            <figcaption>
              <b>{WHO.name}</b>
              <span>{WHO.line}</span>
            </figcaption>
          </figure>
          <div className="cr-intro-body">
            <YxzStatement words={STATEMENT_WORDS} />
            <a className="cr-pill" href={`mailto:${profile.email}?subject=${encodeURIComponent("Project — let us talk")}`}>
              start a project
            </a>
          </div>
        </section>

        {/* Hero media bleeds 37.6px past each side of the 40px gutters. */}
        <figure className="cr-bleed">
          <img src="/photos/abaddon-team.jpg" width={1600} height={1066} alt="The Abaddon Esports roster together after a tournament" fetchPriority="high" />
        </figure>

        {/* ---- the roster band: names on a loop, the reference's marquee ---- */}
        <div className="cr-ticker" aria-hidden="true">
          <div className="cr-ticker-track">
            {[...CLIENTS, ...CLIENTS].map((name, i) => (
              <span key={`${name}-${i}`} className="cr-ticker-item">
                {name}<span className="cr-ticker-dot">*</span>
              </span>
            ))}
          </div>
        </div>

        {/* ---- featured work* ---- */}
        <section id="work" className="ed-sec ed-sec--featured cr-featured">
          <div className="cr-gutter">
            <h2 className="ed-head">featured work<span className="ed-star" aria-hidden="true">*</span></h2>
            <p className="ed-note">
              * The receipts: cuts that travelled, rosters that qualified, drops that performed. Numbers come from the
              record; the full index filters by lane.
            </p>
          </div>
          <ol className="cr-work">
            {WORK_CARDS.map((card, index) => {
              const row = rowOf(card.slug);
              if (!row) return null;
              return (
                <li key={card.slug} className={`cr-work-card cr-work-card--${card.size}`}>
                  <Reveal delay={index * 60}>
                    <a href={`/work/${row.slug}/`} className="cr-work-link">
                      <figure className="cr-work-media">
                        <img
                          src={card.src}
                          width={card.width}
                          height={card.height}
                          alt={card.alt}
                          loading={index === 0 ? "eager" : "lazy"}
                        />
                      </figure>
                      <span className="cr-work-meta">
                        <span>
                          <span className="cr-work-name" style={{ viewTransitionName: `case-${row.slug}` }}>{row.name}</span>
                          <span className="cr-work-client">{row.client}</span>
                        </span>
                        <span className="cr-work-go" aria-hidden="true">
                          <ShyIcon name="arrow-ne" size="1.05rem" />
                        </span>
                      </span>
                    </a>
                  </Reveal>
                </li>
              );
            })}
          </ol>
          <ol className="wx-rows cr-gutter">
            {FEATURED.map((row, index) => (
              <Reveal as="li" key={row.slug} delay={index * 45}>
                <a className="wx-row" href={`/work/${row.slug}/`}>
                  <span className="wx-row-n" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="wx-name" style={{ viewTransitionName: `case-${row.slug}` }}>{row.name}</span>
                    <span className="wx-client">{row.client}</span>
                  </span>
                  <span className="wx-tags">{row.tags.join(" · ")}</span>
                  <span className="wx-go">Case Study</span>
                </a>
              </Reveal>
            ))}
          </ol>
          <nav className="cr-viewall cr-gutter" aria-label="View all work">
            <Button as="a" href="/work/" tone="quiet">view all work</Button>
            {FILTERS.map((filter) => (
              <a key={filter.key} className="cr-lane-chip" href={`/work/?lane=${encodeURIComponent(filter.key)}`}>
                {filter.label}
              </a>
            ))}
          </nav>
        </section>

        {/* ---- what i do* ---- */}
        <section id="what" className="ed-sec">
          <h2 className="ed-head">what i do<span className="ed-star" aria-hidden="true">*</span></h2>
          <p className="ed-note">
            * Three lanes, one pipeline: the edit, the roster and the feed share the same discipline — plan the work,
            ship the work, measure the work.
          </p>
          <div className="cr-matrix">
            {CAPABILITIES.map((group, groupIndex) => (
              <Reveal key={group.n} className="cr-cap" delay={groupIndex * 70}>
                <p className="cr-cap-n" aria-hidden="true">({group.n})</p>
                <h3 className="cr-cap-name">{group.name}</h3>
                <p className="cr-cap-lead">{group.lead}</p>
                <ul className="cr-cap-items">
                  {group.items.map(([index, label]) => (
                    <li key={index}><span className="cr-cap-i">({index})</span> {label}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---- reels and shorts ---- */}
        <section id="reels" className="ed-sec">
          <h2 className="ed-head">reels &amp; shorts<span className="ed-star" aria-hidden="true">*</span></h2>
          <p className="ed-note">
            * Vertical first. Each card plays in place; the view counts are the numbers as last read, never a stored
            total typed as fact.
          </p>
          <CreatorReels featured={FEATURED_REELS} rail={youTubeRail} hasToken={hasToken} />
        </section>

        {/* ---- clients* ---- */}
        <section id="clients" className="ed-sec ed-sec--dark">
          <h2 className="ed-head">clients<span className="ed-star" aria-hidden="true">*</span></h2>
          <p className="ed-note">* Teams, brands and people who trusted the process.</p>
          <ul className="cr-marks">
            {MARKS.map((mark, index) => (
              <Reveal as="li" key={mark.name} delay={Math.min(index, 8) * 30}>
                <img
                  src={mark.src}
                  alt={mark.name}
                  width={mark.width}
                  height={mark.height}
                  loading="lazy"
                  className={mark.ink === "light" ? "ink-light" : "ink-dark"}
                />
              </Reveal>
            ))}
          </ul>
          <ul className="cr-marks cr-wordmarks" aria-label="Names with no mark supplied">
            {WORDMARKS.map((name, index) => (
              <Reveal as="li" key={name} className="cr-wordmark" delay={Math.min(index, 8) * 30}>
                <span>{name}</span>
              </Reveal>
            ))}
          </ul>
          <p className="cr-marks-note">
            Names set in type are places where no mark is available. They are not logos.
          </p>
          <ul className="cr-clients">
            {CLIENTS.map((name, index) => (
              <Reveal as="li" key={name} delay={Math.min(index, 8) * 30}>{name}</Reveal>
            ))}
          </ul>
        </section>

        {/* ---- got a project in mind? ---- */}
        <Reveal as="section" id="contact" className="ed-sec cr-close">
          <p className="cr-close-lead">got a project in mind?</p>
          <p className="cr-close-line">
            <a className="cr-big-mail" href={`mailto:${profile.email}`}>let&rsquo;s talk</a>
          </p>
          <div className="cr-quick">
            {QUICK_ASKS.map(([label, subject]) => (
              <a
                key={label}
                className="cr-lane-chip"
                href={`mailto:${profile.email}?subject=${encodeURIComponent(subject)}`}
              >
                {label}
              </a>
            ))}
            <CreatorBooking
              services={[
                "Short-form reels & shorts",
                "Long-form or recap cut",
                "Creator talent management",
                "Brand integration or collab",
                "Live & event production",
              ]}
              email={profile.email}
            />
          </div>
          <div className="cr-socials">
            {SOCIALS.map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a>
            ))}
          </div>
        </Reveal>
      </main>

      <footer className="cr-foot">
        <p className="cr-credit">
          Brand marks are drawn by their owners. Amazon, DoorDash and McDonald&rsquo;s come from
          simple-icons, released under CC0. The Avante Esports mark was supplied by the client.
          Each file&rsquo;s source and licence is in the credits.
        </p>
        <p className="cr-foot-mark">shy<span aria-hidden="true">*</span> <span className="cr-sig" aria-hidden="true">/26</span></p>
        <p className="cr-foot-links">
          <Link href="/work/">work</Link>
          <Link href="/about/">about</Link>
          <Link href="/reader-mode/">the reader</Link>
          <Link href="/room/">the room</Link>
          <Link href="/os/">desktop OS</Link>
          <Link href="/links/">links</Link>
        </p>
        <p className="cr-mono">video editing · talent management · creator presence — shycodelix OS</p>
      </footer>
    </div>
  );
}
