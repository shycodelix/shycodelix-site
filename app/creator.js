import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Link from "next/link";
import { Button } from "../components/ShyUI";
import CreatorStatement from "../components/CreatorStatement";
import YxzStatement from "../components/YxzStatement";
import CreatorReels from "../components/CreatorReels";
import TrackPointer from "../components/TrackPointer";
import { MARKS, WORDMARKS } from "./brandWall";
import CreatorBooking from "../components/CreatorBooking";
import Reveal from "../components/Reveal";
import { archive, profile } from "./data";
import { FILTERS, rowOf } from "./work/rows";
import { instagramFeatured, youTubeRail } from "../data/reels";
import "./creator.css";

/* ---------------------------------------------------------------------------
   The portfolio home, on the yanxinzhang.com blueprint measured at 1440
   (refs/yxz-measured-1440.json, with the target still beside it). The
   measurements are the design, so they are not re-derived here: the head is
   166/166 at −6.64px and weight 600, the intro block is 105/40/180, the
   featured block is 130/0/80, and the media band bleeds 37.6px past the
   container on each side.

   The page reads in four beats: the name and two lanes at head size, the band,
   the statement with the who plate beside it, then the work — three cards at
   three different sizes, then the index rows. Everything else (what i do,
   reels, clients, the close, the foot) is the record, unchanged.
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

/* The head, broken by hand. Three lines, no wrapping: a line is a design
   decision, and a row that wrapped into a wall of glue is the fault this
   replaces. The mark rides the wordmark as its own span, half a step behind. */
const HERO_ROWS = [
  [{ text: "shycodelix", mark: "*" }],
  ["video", "editor,"],
  ["talent", "manager"],
];

/* The statement, set at 36/54 under the band. Words are separate spans
   (YxzStatement), so nothing here can glue to its neighbour; the last word
   takes the alternate cut, EB Garamond italic, as the reference does. */
const STATEMENT_WORDS = [
  "i", "cut", "short", "and", "long", "form", "that", "keeps", "people", "watching,",
  "run", "creator", "rosters", "end", "to", "end,",
  "and", "host", "and", "multistream", "my", "own", { text: "feed.", alt: true },
];

/* The three featured cards. Three widths on one bottom line: the unequal sizes
   are the composition, not a grid that failed to even out. `size` picks the
   measured box in creator.css — 327.7 × 306.6, 199.5 × 275.4, 213.7 × 209. */
const CARDS = [
  {
    slug: "abaddon",
    size: "a",
    name: "Abaddon Esports",
    client: "Ops and socials on one desk",
    src: "/photos/abaddon-team.jpg",
    width: 1600,
    height: 1066,
    alt: "Abaddon Esports roster and staff in purple and white jackets on a green screen",
    focus: "center 32%",
  },
  {
    slug: "pubg-mobile",
    size: "b",
    name: "PUBG Mobile Esports",
    client: "Short-form for the global feed",
    src: "/work/pubg/pmgc-qualifier.webp",
    width: 500,
    height: 888,
    alt: "PUBG Mobile Global Championship campaign frame with a player against the PMGC artwork",
    focus: "center 22%",
  },
  {
    slug: "red-bull-wings-cup",
    size: "c",
    name: "Red Bull Wings Cup",
    client: "A campus qualifier, built to run",
    src: "/work/red-bull-wings-cup/IMG_2541.webp",
    width: 1600,
    height: 900,
    alt: "University of Cebu students and event staff gathered at the Red Bull Wings Cup qualifier",
    focus: "center 45%",
  },
];

/* The rows that follow the cards: the rest of the index, so the work is a list
   as well as three pictures, and nothing is told twice. */
const INDEX_ROWS = ["shycodelix-site", "avante", "ti11", "acadarena"]
  .map((slug) => rowOf(slug))
  .filter(Boolean);

// The numbered capability matrix, (01) to (03) with sub-indexes, in Andy's own
// words — the sub-item names are not paraphrased.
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

// The twenty-one names on the wall, in the order the brief lists them.
const CLIENTS = [
  "Avante Esports", "Drippy Lab", "Glitch Agency", "AXA Philippines",
  "DoorDash", "Whatnot", "Amazon", "BOOM Esports", "Tencent Games",
  "PUBG Mobile Esports", "VNG Corporation", "AcadArena", "Abaddon Esports",
  "Lionne Esports", "Polaris Esports", "UNITY Productions", "Alorica",
  "IntouchCX", "McDonald's", "Nooga Taxi", "Gazoop",
];

// The marks and the names come from app/brandWall.js, which the brand strip
// reads too: one list, so the wall and the strip cannot disagree.

const SOCIALS = [
  ["Instagram", "https://www.instagram.com/shycodelix/"],
  ["TikTok", "https://www.tiktok.com/@.shycodelix"],
  ["YouTube", "https://www.youtube.com/@shycodelix"],
  ["Twitch", "https://twitch.tv/shycodelix"],
  ["Kick", "https://kick.com/shycodelix"],
  ["Facebook", "https://www.facebook.com/shycodelix/"],
];

// The closing block asks for three kinds of work, in the three lanes.
const QUICK_ASKS = [
  ["video editing", "Project — video editing"],
  ["creator talent management", "Project — creator talent management"],
  ["brand / creator collabs", "Collab — brand or creator"],
];

/* The synced reels: data/reels.generated.json, written by
   scripts/fetch-reels.mjs (Graph API sync or --add pins) and merged under the
   hand-pinned slots in data/reels.js at build time. Absent file, empty array.
   The path is built at read time from the working directory — a static
   `new URL(..., import.meta.url)` would make webpack demand the file even when
   the sync has not run yet. */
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
  const who = archive.me.find((photo) => photo.src === "/photos/main.jpg");
  const hasToken = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN);

  return (
    <div className="page cr">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TrackPointer />

      <main id="content" data-skip-target tabIndex={-1}>

        {/* ---- the head, then the band ---- */}
        <section className="cr-hero" id="top">
          <CreatorStatement
            className="cr-hero-rows"
            rows={HERO_ROWS}
            label="Cebu, Philippines · open to work"
          />
          <figure className="cr-hero-media">
            {/* Served at the size the file holds: one img, declared at 1600×1066,
                cropped by the band rather than resampled to it. */}
            <img
              src="/photos/abaddon-team.jpg"
              width={1600}
              height={1066}
              alt="Abaddon Esports roster and staff in purple and white jackets, on a green screen before the 2022 season"
            />
          </figure>
        </section>

        {/* ---- the statement, and the who plate beside it ---- */}
        <section className="ed-sec ed-sec--intro">
          <div className="cr-intro">
            <div className="cr-say">
              <YxzStatement words={STATEMENT_WORDS} />
              <a className="play-pill" href="#reels">play the reel</a>
            </div>
            <figure className="cr-who">
              <img src={who.src} width={928} height={1600} alt={who.alt} />
              <figcaption>
                <b>Adam B. Aseniero</b>
                <span>video editor · Cebu, Philippines</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ---- featured work* ---- */}
        <section id="work" className="ed-sec ed-sec--featured">
          <div className="cr-pad">
            <h2 className="ed-head" data-track>
              featured work<span className="ed-star" aria-hidden="true">*</span>
            </h2>
            <p className="ed-note">
              * The receipts: cuts that travelled, rosters that qualified, drops that performed. Numbers come from the
              record; the full index filters by lane.
            </p>

            {/* Three cards, three widths, one bottom line. */}
            <ol className="cr-cards">
              {CARDS.map((card, index) => (
                <Reveal
                  as="li"
                  key={card.slug}
                  className={`cr-card cr-card--${card.size}`}
                  data-card={card.size}
                  delay={index * 70}
                >
                  <a className="cr-card-link" href={`/work/${card.slug}/`}>
                    <span className="cr-card-media">
                      <img
                        src={card.src}
                        width={card.width}
                        height={card.height}
                        alt={card.alt}
                        loading="lazy"
                        style={{ objectPosition: card.focus }}
                      />
                    </span>
                    <span className="cr-card-foot">
                      <b style={{ viewTransitionName: `case-${card.slug}` }}>{card.name}</b>
                      <span>{card.client}</span>
                    </span>
                  </a>
                </Reveal>
              ))}
            </ol>

            <nav className="cr-viewall" aria-label="View all work">
              <Button as="a" href="/work/" tone="quiet">view all work</Button>
              {FILTERS.map((filter) => (
                <a key={filter.key} className="cr-lane-chip" href={`/work/?lane=${encodeURIComponent(filter.key)}`}>
                  {filter.label}
                </a>
              ))}
            </nav>

            {/* The rest of the index, one row per case: the work is a list as
                well as three pictures, and no case is told twice. */}
            <ol className="wx-rows">
              {INDEX_ROWS.map((row, index) => (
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
          </div>
        </section>

        {/* ---- what i do* ---- */}
        <section id="what" className="ed-sec">
          <h2 className="ed-head" data-track>what i do<span className="ed-star" aria-hidden="true">*</span></h2>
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
          <h2 className="ed-head" data-track>reels &amp; shorts<span className="ed-star" aria-hidden="true">*</span></h2>
          <p className="ed-note">
            * Vertical first. Each card plays in place; the view counts are the numbers as last read, never a stored
            total typed as fact.
          </p>
          <CreatorReels featured={FEATURED_REELS} rail={youTubeRail} hasToken={hasToken} />
        </section>

        {/* ---- clients* ---- */}
        <section id="clients" className="ed-sec">
          <h2 className="ed-head" data-track>clients<span className="ed-star" aria-hidden="true">*</span></h2>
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
          {/* The names sit in their own row: a mark and a name are different
              things, and mixing them put a mark at the end of a row of chips. */}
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
