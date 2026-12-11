import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Link from "next/link";
import ShyIcon from "../components/ShyIcon";
import { Button } from "../components/ShyUI";
import CreatorReels from "../components/CreatorReels";
import CreatorBrands from "../components/CreatorBrands";
import CreatorBooking from "../components/CreatorBooking";
import { archive, photos, profile, avante } from "./data";
import { instagramFeatured, youTubeRail } from "../data/reels";
import "./creator.css";

/* ---------------------------------------------------------------------------
   The creator home. Structure follows archerperezz.net: a full-bleed portrait
   hero with role pills and CTAs, then numbered sections — the reach, the
   portraits, the reels, services and brands, and a booking drawer — with the
   Desktop OS and the open world always one click away.
   --------------------------------------------------------------------------- */

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "shycodelix",
  jobTitle: "Content creator, esports operations and production",
  description: "Short-form content that travels, esports rosters and tournaments run end to end, and the shows around them. Founder of Avante Esports. Philippines.",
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

// The role pills the hero states, exactly as briefed.
const ROLE_PILLS = [
  "Content Creator @ Avante Esports",
  "Team Manager @ Drippy Lab",
  "Talent Lead @ Glitch Agency",
  "Unit Head @ AXA Philippines",
];

// One creator, every platform. Instagram leads; the rest follow in a grid.
const PLATFORMS = [
  { label: "Instagram", handle: "@shycodelix", href: "https://www.instagram.com/shycodelix/", note: "Reels and drops — the primary feed", lead: true },
  { label: "TikTok", handle: "@.shycodelix", href: "https://www.tiktok.com/@.shycodelix", note: "Shorts, first and fastest" },
  { label: "YouTube", handle: "@shycodelix", href: "https://www.youtube.com/@shycodelix", note: "Shorts and the long cuts" },
  { label: "Twitch", handle: "shycodelix", href: "https://twitch.tv/shycodelix", note: "Live most evenings" },
  { label: "Kick", handle: "shycodelix", href: "https://kick.com/shycodelix", note: "Multistream partner" },
  { label: "Facebook", handle: "shycodelix", href: "https://www.facebook.com/shycodelix/", note: "The page that reaches home" },
];

const SERVICES = [
  {
    name: "Short-Form Reels & Viral Content Production",
    body: "Short-form at volume for PUBG Mobile Esports through VNG and Tencent, plus the Avante edits archive: hooks, captions and per-platform cuts, delivered as a pipeline, not a pile of drafts.",
  },
  {
    name: "Multistream Live Integrations",
    body: "One show, every surface — Twitch, Kick, TikTok and YouTube live, with overlays, lower thirds and the Pixels-3 scene pack already built and battle-tested.",
  },
  {
    name: "Esports Roster & Tournament Management",
    body: "Rosters, contracts, logistics and rulebooks. A Dota 2 squad through The International 2022, brackets and marshalling for community cups, and a 20-person service floor's worth of management discipline behind it.",
  },
  {
    name: "Event Coverage & Operations",
    body: "Floor plans, stage calls, content capture and same-day cuts for conventions and community events — CONQuest, Campus ACES, ARCHcon and the rest of the calendar.",
  },
  {
    name: "Talent Acquisition & Brand Partnerships",
    body: "Casters, hosts and creators matched to a brief; brand deals scoped, papered and delivered through one point of contact. Fixed scope, fixed rate card.",
  },
];

const BRANDS = [
  { name: "Avante Esports", group: "esports" },
  { name: "BOOM Esports", group: "esports" },
  { name: "Abaddon Esports", group: "esports" },
  { name: "Lionne Esports", group: "esports" },
  { name: "Polaris Esports", group: "esports" },
  { name: "AcadArena", group: "esports" },
  { name: "Tencent Games", group: "esports" },
  { name: "PUBG Mobile Esports", group: "esports" },
  { name: "VNG Corporation", group: "esports" },
  { name: "Glitch Agency", group: "production" },
  { name: "Drippy Lab", group: "production" },
  { name: "UNITY Productions", group: "production" },
  { name: "AXA Philippines", group: "corporate" },
  { name: "Alorica", group: "corporate" },
  { name: "IntouchCX", group: "corporate" },
  { name: "Amazon", group: "corporate" },
  { name: "DoorDash", group: "corporate" },
  { name: "Whatnot", group: "corporate" },
  { name: "McDonald's", group: "corporate" },
  { name: "Nooga Taxi", group: "corporate" },
  { name: "Gazoop", group: "corporate" },
];

// Portrait frames: only the photographs already verified in the archive, at the
// resolution the repo holds them. The Drive pull lands in public/media/ and
// points here; the data module carries the alt text for each.
const PORTRAITS = archive.me.filter((photo) => photo.src !== "/photos/main.jpg");
const EVENT_FRAMES = [
  ...archive.team.filter((photo) => ["/photos/archive/team-abaddon-01.webp", "/photos/archive/team-boom-01.webp"].includes(photo.src)),
  ...photos.filter((photo) => ["/photos/lionne.jpg", "/photos/abaddon-team.jpg", "/photos/boom-team.jpg"].includes(photo.src)),
];

/* The synced reels: data/reels.generated.json, written by
   scripts/fetch-reels.mjs (Graph API sync or --add pins) and merged under the
   hand-pinned slots in data/reels.js at build time. Absent file, empty array.
   The path is built at read time from the working directory — a static
   `new URL(..., import.meta.url)` would make webpack demand the file even
   when the sync has not run yet (the Vercel build proved that). */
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

function SectionHead({ index, label, title }) {
  return (
    <header className="cr-sec-head">
      <p className="cr-eyebrow"><span aria-hidden="true">{index} / </span>{label}</p>
      <h2>{title}</h2>
    </header>
  );
}

export default function Creator() {
  const hero = archive.me.find((photo) => photo.src === "/photos/main.jpg");
  return (
    <div className="page cr">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="cr-top">
        <a className="cr-mark" href="#content" aria-label="shy* — top of the page">
          shy<span aria-hidden="true">*</span>
        </a>
        <nav className="cr-top-nav" aria-label="Sections">
          <a href="#reach">Reach</a>
          <a href="#portraits">Portraits</a>
          <a href="#reels">Reels</a>
          <a href="#services">Services</a>
          <a href="#book">Book</a>
        </nav>
        <Button as={Link} href="/os" tone="primary" size="sm">
          <ShyIcon name="terminal" size="0.95em" /> Desktop OS
        </Button>
      </header>

      <main id="content" data-skip-target tabIndex={-1}>

        {/* ---- Hero: the face, the roles, the doors ---- */}
        <section className="cr-hero">
          <figure className="cr-hero-portrait">
            <img src={hero.src} alt={hero.alt} />
            <figcaption className="cr-mono">shycodelix · Cebu, PH · open to work</figcaption>
          </figure>
          <div className="cr-hero-copy">
            <p className="cr-eyebrow">shycodelix / creator &amp; ops lead</p>
            <h1 className="cr-display">the face,<br />the feed,<br />the ops<span aria-hidden="true" className="cr-sig">*</span></h1>
            <p className="cr-hero-sub">
              I make short-form that travels, run esports rosters and tournaments end to end, and produce the shows
              around them. Nine years of customer-facing leadership behind every deliverable.
            </p>
            <ul className="cr-pills" aria-label="Roles">
              {ROLE_PILLS.map((role) => (
                <li key={role}>{role}</li>
              ))}
            </ul>
            <div className="cr-cta">
              <Button as="a" href="#reels" tone="primary">
                <ShyIcon name="play" size="0.95em" /> Watch top reels
              </Button>
              <Button as="a" href={`mailto:${profile.email}?subject=Let%27s%20work%20together`} tone="quiet">
                <ShyIcon name="mail" size="0.95em" /> Work with me
              </Button>
              <Button as={Link} href="/os" tone="quiet">
                <ShyIcon name="cube" size="0.95em" /> Launch desktop OS
              </Button>
            </div>
          </div>
        </section>

        {/* ---- 01 / The reach ---- */}
        <section id="reach" className="cr-sec">
          <SectionHead index="01" label="The audience" title="The reach" />
          <p className="cr-sec-lead">
            One creator, every platform. The audience behind the work — follower totals combine platform accounts, not
            unique people.
          </p>
          <div className="cr-platforms">
            {PLATFORMS.map((platform) => (
              <a
                key={platform.label}
                className={platform.lead ? "cr-plat cr-plat-lead press" : "cr-plat press"}
                href={platform.href}
                target="_blank"
                rel="noreferrer"
              >
                <span className="cr-plat-name">{platform.label}</span>
                <span className="cr-plat-handle">{platform.handle}</span>
                <span className="cr-plat-note">{platform.note}</span>
                <span className="cr-plat-go" aria-hidden="true"><ShyIcon name="arrow-ne" size="1em" /></span>
              </a>
            ))}
          </div>
        </section>

        {/* ---- 02 / Beyond the screen ---- */}
        <section id="portraits" className="cr-sec">
          <SectionHead index="02" label="Beyond the screen" title="Portraits" />
          <div className="cr-split">
            <div className="cr-split-copy">
              <p>
                The person behind the tag: studio frames, team shots and the rooms the work happens in. Portraits render
                at the resolution the archive holds — nothing upscaled, nothing stretched.
              </p>
              <p className="cr-mono">frames verified in the repo archive · alt text on every photograph</p>
            </div>
            <div className="cr-portrait-grid">
              {PORTRAITS.map((photo) => (
                <figure key={photo.src} className="cr-frame" style={{ aspectRatio: photo.ar }}>
                  <img src={photo.src} alt={photo.alt} loading="lazy" />
                  <figcaption><b>{photo.label}</b><span>{photo.note}</span></figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div className="cr-event-strip">
            {EVENT_FRAMES.map((photo) => (
              <figure key={photo.src} className="cr-frame" style={{ aspectRatio: photo.ar }}>
                <img src={photo.src} alt={photo.alt} loading="lazy" />
                <figcaption><b>{photo.label}</b><span>{photo.note}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* ---- 03 / Selected content ---- */}
        <section id="reels" className="cr-sec">
          <SectionHead index="03" label="Selected content" title="Top Instagram Reels &amp; viral drops" />
          <CreatorReels featured={FEATURED_REELS} rail={youTubeRail} />
        </section>

        {/* ---- 04 / Services & brands ---- */}
        <section id="services" className="cr-sec">
          <SectionHead index="04" label="Work with shycodelix" title="Services &amp; brands" />
          <ul className="cr-services">
            {SERVICES.map((service) => (
              <li key={service.name}>
                <details className="cr-service">
                  <summary>
                    <span>{service.name}</span>
                    <span className="cr-service-mark" aria-hidden="true"><ShyIcon name="caret" size="1em" /></span>
                  </summary>
                  <p>{service.body}</p>
                </details>
              </li>
            ))}
          </ul>
          <h3 className="cr-wall-title">Brand partners — {BRANDS.length}, and counting</h3>
          <CreatorBrands brands={BRANDS} />
        </section>

        {/* ---- 05 / Your next project ---- */}
        <section id="book" className="cr-sec cr-book">
          <SectionHead index="05" label="Your next project" title="Your brief, your rate card" />
          <p className="cr-sec-lead">
            Tell me what you want to create and the budget you are working with. Rate cards are shared personally by
            reply — pick the channel that reaches you fastest.
          </p>
          <div className="cr-channels">
            <a href="https://www.instagram.com/shycodelix/" target="_blank" rel="noreferrer">
              <b>Instagram DM</b><span>@shycodelix</span>
            </a>
            <a href="https://t.me/shycodelix" target="_blank" rel="noreferrer">
              <b>Telegram</b><span>@shycodelix</span>
            </a>
            <a href={`mailto:${profile.email}`}>
              <b>Email</b><span>{profile.email}</span>
            </a>
          </div>
          <div className="cr-book-cta">
            <CreatorBooking services={SERVICES.map((service) => service.name)} email={profile.email} />
          </div>
        </section>

        {/* ---- The doors: the sandbox the site is famous for ---- */}
        <section className="cr-sec cr-doors">
          <div className="cr-door-grid">
            <Link className="cr-door press" href="/os/?mode=room" prefetch={false}>
              <b>Avante Open World</b>
              <span>A first-person district: WASD to move, the mouse to look, E to use what is in front of you.</span>
              <em className="cr-mono">launch [WASD + E]</em>
            </Link>
            <Link className="cr-door press" href="/os/desktop" prefetch={false}>
              <b>Liquid Glass Desktop OS</b>
              <span>Terminal.app with Ava inside, the tools, the games — the whole nested desktop.</span>
              <em className="cr-mono">open the desk</em>
            </Link>
            <Link className="cr-door press" href="/work" prefetch={false}>
              <b>Selected work</b>
              <span>Case studies: TI11, VCL PH, Red Bull Wings Cup and the Avante reboot.</span>
              <em className="cr-mono">the record</em>
            </Link>
          </div>
        </section>

        <footer className="cr-foot">
          <p className="cr-mono">shycodelix · {avante.base} · reader mode of shycodelix OS</p>
          <p className="cr-foot-links">
            <Link href="/reader-mode">The reader</Link>
            <Link href="/links">Links</Link>
            <Link href="/os">Desktop OS</Link>
            <a href={avanteMailHref()}>Work with Avante</a>
          </p>
        </footer>
      </main>
    </div>
  );
}

/* Avante's pre-filled enquiry address, from the data module's own fields. */
function avanteMailHref() {
  return `mailto:${avante.cta.email}?cc=${avante.cta.cc}&subject=${encodeURIComponent(avante.cta.subject)}`;
}
