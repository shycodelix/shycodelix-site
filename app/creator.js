import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Link from "next/link";
import ShyIcon from "../components/ShyIcon";
import { Button } from "../components/ShyUI";
import CreatorReels from "../components/CreatorReels";
import CreatorBooking from "../components/CreatorBooking";
import CreatorLab from "../components/CreatorLab";
import { archive, photos, profile } from "./data";
import { caseStudies } from "./work/case-studies";
import { instagramFeatured, youTubeRail } from "../data/reels";
import "./creator.css";

/* ---------------------------------------------------------------------------
   The portfolio home, rebuilt on the yanxinzhang.com blueprint: a monogram
   top bar, a hero statement with the tri-lane bio, `featured work*` with a
   footnote and playable previews, a numbered `what i do*` matrix, `clients*`,
   a `got a project in mind?` close, and a monogram + /26 stamp in the footer.
   The Desktop OS and the open world stay reachable from the bar and the lab
   links; the reader keeps its own address at /reader-mode.
   --------------------------------------------------------------------------- */

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "shycodelix",
  jobTitle: "Video editor, creator talent manager and content creator",
  description: "Short and long form that holds, creator rosters run end to end, and a live presence across five platforms. Founder of Avante Esports. Cebu, Philippines.",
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

// Featured rows, straight from the case-study record. The slugs are the ones
// the /work index serves, so "view all work" is the same list, unfiltered.
const FEATURED_SLUGS = ["pubg-mobile", "lilith", "ti11", "vcl-ph", "avante"];
const featured = FEATURED_SLUGS.map((slug) => caseStudies[slug]).filter(Boolean);

// The numbered capability matrix, (01) to (03) with sub-indexes.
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

// The client roster: every brand, team and organisation, monochrome and
// typographic — a logo for eight of twenty-one would read as eight clients.
const CLIENTS = [
  "Avante Esports", "Drippy Lab", "Glitch Agency", "AXA Philippines",
  "BOOM Esports", "Tencent Games", "PUBG Mobile Esports", "VNG Corporation",
  "AcadArena", "Abaddon Esports", "Lionne Esports", "Polaris Esports",
  "UNITY Productions", "DoorDash", "Whatnot", "Amazon",
  "Alorica", "IntouchCX", "McDonald's", "Nooga Taxi", "Gazoop",
];

// The résumé in full: a role only where the record states one (the four
// titles Andy has used), the organisation alone where it does not. No
// invented titles, no invented dates.
const EXPERIENCE = [
  ["Avante Esports", "Content Creator"],
  ["Drippy Lab", "Team Manager"],
  ["Glitch Agency", "Talent Lead"],
  ["AXA Philippines", "Unit Head"],
  ["PUBG Mobile Esports · VNG Corporation · Tencent Games", "event & broadcast edits"],
  ["BOOM Esports · Abaddon Esports · Lionne Esports · Polaris Esports", "roster & talent operations"],
  ["Alorica", "DoorDash"],
  ["IntouchCX", "Whatnot"],
  ["AcadArena", ""],
  ["UNITY Productions", ""],
  ["Nooga Taxi", ""],
  ["Amazon UK", ""],
  ["McDonald's PH", ""],
  ["Gazoop", ""],
  ["Bertulfo-Piasidad Law Firm", ""],
];

// The three lanes the site is balanced across, as the about section states them.
const LANES = [
  {
    name: "Video editor",
    body: "Short-form and long-form edits, hook pacing, captions/SFX/motion and multi-platform cuts — including PUBG Mobile Esports through VNG and Tencent, and creator reels and shorts.",
    orgs: ["PUBG Mobile Esports", "VNG Corporation", "Tencent Games", "lilith", "Avante edits archive"],
  },
  {
    name: "Talent manager",
    body: "Roster operations, creator sourcing and onboarding, campaign and sponsorship alignment, and team leadership across four organisations.",
    orgs: ["Avante Esports", "Drippy Lab", "Glitch Agency", "BOOM Esports", "Abaddon Esports", "Lionne Esports"],
  },
  {
    name: "Content creator",
    body: "On-camera hosting, commentary and multistreaming, with a feed that travels across six platforms.",
    orgs: ["Instagram", "TikTok", "YouTube", "Twitch", "Kick", "Facebook"],
  },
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
  ["Video editing", "Project — video editing"],
  ["Talent management", "Project — talent management"],
  ["Creator collabs", "Collab — creator"],
];

/* The synced reels: data/reels.generated.json, written by
   scripts/fetch-reels.mjs (Graph API sync or --add pins) and merged under the
   hand-pinned slots in data/reels.js at build time. Absent file, empty array.
   The path is built at read time from the working directory — a static
   `new URL(..., import.meta.url)` would make webpack demand the file even
   when the sync has not run yet. */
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

const FEATURED_REELS = [...instagramFeatured, ...syncedReels().filter((reel) => !instagramFeatured.some((pin) => pin.id === reel.id))].slice(0, 4);

// Verified portrait frames only, at the resolution the repo holds them.
const PORTRAITS = archive.me.filter((photo) => photo.src !== "/photos/main.jpg");
const EVENT_FRAMES = [
  ...archive.team.filter((photo) => ["/photos/archive/team-abaddon-01.webp", "/photos/archive/team-boom-01.webp"].includes(photo.src)),
  ...photos.filter((photo) => ["/photos/lionne.jpg", "/photos/abaddon-team.jpg", "/photos/boom-team.jpg"].includes(photo.src)),
];

export default function Creator() {
  const hero = archive.me.find((photo) => photo.src === "/photos/main.jpg");
  return (
    <div className="page cr">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="cr-bar">
        <a className="cr-mark" href="#top" aria-label="sc* — top of the page">
          sc<span aria-hidden="true">*</span>
        </a>
        <nav className="cr-nav" aria-label="Sections">
          <a href="#work">work</a>
          <a href="/work/?discipline=Editing">edits</a>
          <a href="/work/?discipline=Operations">talent</a>
          <a href="#about">about</a>
          {/* The lab pull-up: the Desktop OS opens in place, no navigation. */}
          <CreatorLab label="lab" variant="link" />
        </nav>
        <a className="cr-bar-cta" href="#contact">got a project?</a>
      </header>

      <main id="content" data-skip-target tabIndex={-1}>

        {/* ---- the statement ---- */}
        <section className="cr-hero" id="top">
          <div className="cr-hero-copy">
            <p className="cr-eyebrow">shycodelix — Adam B. Aseniero · Cebu, Philippines</p>
            <h1 className="cr-display">turning raw footage, rosters and live shows into work that holds<span aria-hidden="true" className="cr-sig">*</span></h1>
            <p className="cr-hero-sub">
              I cut short and long form that keeps people watching, run creator rosters end to end, and host and
              multistream my own feed. One person, three lanes, one standard: the work ships and it holds.
            </p>
            <div className="cr-hero-foot">
              <span className="cr-lane-chip">video editing</span>
              <span className="cr-lane-chip">talent management</span>
              <span className="cr-lane-chip">creator presence</span>
              <span className="cr-hero-cta">
                <Button as="a" href="#contact" tone="primary">Work with me <ShyIcon name="arrow-ne" size="0.9em" /></Button>
              </span>
            </div>
          </div>
          <figure className="cr-hero-portrait">
            {/* Served as the archive holds it: one img, no declared dimensions,
                so no pixel is upscaled beyond its file. */}
            <img src={hero.src} alt={hero.alt} />
            <figcaption className="cr-mono">shycodelix · {profile.base} · open to work</figcaption>
          </figure>
        </section>

        {/* ---- featured work* ---- */}
        <section id="work" className="cr-sec">
          <h2 className="cr-title">featured work<span className="cr-sig" aria-hidden="true">*</span></h2>
          <p className="cr-note">
            <span className="cr-sig" aria-hidden="true">* </span>
            The receipts: cuts that travelled, rosters that qualified, drops that performed. Numbers come from the
            record; the reels and shorts play right here.
          </p>

          <h3 className="cr-sub">creator drops — top reels &amp; shorts</h3>
          <CreatorReels featured={FEATURED_REELS} rail={youTubeRail} />

          <h3 className="cr-sub">case studies</h3>
          <ol className="cr-rows">
            {featured.map((study, index) => (
              <li key={study.slug}>
                <Link className="cr-row" href={`/work/${study.slug}`}>
                  <span className="cr-row-n" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span className="cr-row-main">
                    <b>{study.title}</b>
                    <span className="cr-row-kicker">{study.kicker}</span>
                  </span>
                  <span className="cr-row-tags">{study.disciplines.join(" · ")}</span>
                  <span className="cr-row-go" aria-hidden="true"><ShyIcon name="arrow-ne" size="1em" /></span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="cr-viewall">
            <Button as="a" href="/work/" tone="quiet">view all work <ShyIcon name="arrow-ne" size="0.9em" /></Button>
            <Button as="a" href="/resume.pdf" tone="quiet"><ShyIcon name="file" size="0.9em" /> Résumé (PDF)</Button>
            <span className="cr-mono">the /work index filters by Editing, Operations, Production, Brand &amp; social and Creator work</span>
          </div>
        </section>

        {/* ---- what i do* ---- */}
        <section id="what" className="cr-sec">
          <h2 className="cr-title">what i do<span className="cr-sig" aria-hidden="true">*</span></h2>
          <p className="cr-note">
            <span className="cr-sig" aria-hidden="true">* </span>
            Three lanes, one pipeline: the edit, the roster and the feed share the same discipline — plan the work,
            ship the work, measure the work.
          </p>
          <div className="cr-matrix">
            {CAPABILITIES.map((group) => (
              <div key={group.n} className="cr-cap">
                <p className="cr-cap-n" aria-hidden="true">({group.n} )</p>
                <h3 className="cr-cap-name">{group.name}</h3>
                <p className="cr-cap-lead">{group.lead}</p>
                <ul className="cr-cap-items">
                  {group.items.map(([index, label]) => (
                    <li key={index}><span className="cr-cap-i">({index})</span> {label}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* ---- clients* ---- */}
        <section id="clients" className="cr-sec">
          <h2 className="cr-title">clients<span className="cr-sig" aria-hidden="true">*</span></h2>
          <p className="cr-note">
            <span className="cr-sig" aria-hidden="true">* </span>
            Teams, brands and organisations that trusted the process — as editor, as manager, or on camera.
          </p>
          <ul className="cr-clients">
            {CLIENTS.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>

        {/* ---- about: the tri-lane statement + the faces ---- */}
        <section id="about" className="cr-sec">
          <h2 className="cr-title">about<span className="cr-sig" aria-hidden="true">*</span></h2>
          <p className="cr-note">
            <span className="cr-sig" aria-hidden="true">* </span>
            Portraits render at the resolution the archive holds — nothing upscaled, nothing stretched.
          </p>
          <div className="cr-about">
            <div className="cr-about-copy">
              {LANES.map((lane) => (
                <div key={lane.name} className="cr-lane">
                  <h3>{lane.name}</h3>
                  <p>{lane.body}</p>
                  <p className="cr-mono">{lane.orgs.join(" · ")}</p>
                </div>
              ))}
            </div>
            <div className="cr-about-shots">
              {[...PORTRAITS, ...EVENT_FRAMES].map((photo) => (
                <figure key={photo.src} className="cr-frame" style={{ aspectRatio: photo.ar }}>
                  <img src={photo.src} alt={photo.alt} loading="lazy" />
                  <figcaption><b>{photo.label}</b><span>{photo.note}</span></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* ---- experience* ---- */}
        <section id="cv" className="cr-sec">
          <h2 className="cr-title">experience<span className="cr-sig" aria-hidden="true">*</span></h2>
          <p className="cr-note">
            <span className="cr-sig" aria-hidden="true">* </span>
            The résumé in full — role where the record states one, the organisation where it does not. The PDF
            carries the same lines.
          </p>
          <ul className="cr-cv">
            {EXPERIENCE.map(([org, note]) => (
              <li key={org}>
                <b>{org}</b>
                {note ? <span>{note}</span> : null}
              </li>
            ))}
          </ul>
        </section>

        {/* ---- got a project in mind? ---- */}
        <section id="contact" className="cr-sec cr-close">
          <p className="cr-close-lead">got a project in mind?</p>
          <p className="cr-close-line">let’s talk — <a className="cr-big-mail" href={`mailto:${profile.email}`}>{profile.email}</a></p>
          <div className="cr-quick">
            {QUICK_ASKS.map(([label, subject]) => (
              <Button
                key={label}
                as="a"
                href={`mailto:${profile.email}?subject=${encodeURIComponent(subject)}`}
                tone="quiet"
              >
                {label}
              </Button>
            ))}
            <CreatorBooking
              services={["Short-form reels & shorts", "Long-form or recap cut", "Creator talent management", "Brand integration or collab", "Live & event production"]}
              email={profile.email}
            />
          </div>
          <div className="cr-socials">
            {SOCIALS.map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a>
            ))}
          </div>
        </section>
      </main>

      <footer className="cr-foot">
        <p className="cr-foot-mark">sc<span aria-hidden="true">*</span> <span className="cr-sig" aria-hidden="true">/26</span></p>
        <p className="cr-foot-links">
          <Link href="/work">work</Link>
          <Link href="/reader-mode">the reader</Link>
          <Link href="/os">desktop OS</Link>
          <Link href="/links">links</Link>
          <a href={profile.source} target="_blank" rel="noreferrer">konect</a>
        </p>
        <p className="cr-mono">video editing · talent management · creator presence — shycodelix OS</p>
      </footer>
    </div>
  );
}
