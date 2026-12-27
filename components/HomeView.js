import BrandTicker from "./BrandTicker";
import MotionField from "./MotionField";
import HomeSectionFolio from "./HomeSectionFolio";
import HomeChapterLedger from "./HomeChapterLedger";
import Link from "next/link";
import Reveal from "./Reveal";
import { photoByName } from "../app/photo-set.js";
import HomeTone from "./HomeTone";
import { socialLinks } from "../data/resume";
import { SITE_URL } from "../lib/site/canonical";
import { editorialSections, indexRows } from "../lib/editorial-index.js";
import {
  HOME_CLIENTS,
  HOME_EMAIL,
  HOME_PILLARS,
  HOME_STATEMENT,
  HOME_VIDEO,
  HOME_WORKS,
  MARKS,
  WALL_ORDER,
  WORDMARKS,
} from "../lib/home-data";

const mail = `mailto:${HOME_EMAIL}?subject=Let%27s%20work%20together`;
const focusFor = (src) => photoByName[String(src).split("/").pop()]?.focus || "50% 30%";
const FOCUS = {
  "/photos/abaddon-solo.jpg": "50% 22%",
  "/photos/studio.jpg": "50% 18%",
  "/photos/lionne.jpg": "50% 20%",
  "/photos/boom-solo.jpg": "50% 20%",
  "/photos/boom-team.jpg": "50% 32%",
  "/photos/abaddon-team.jpg": "50% 32%",
  "/photos/archive/team-abaddon-01.webp": "50% 30%",
  "/photos/archive/team-abaddon-02.webp": "50% 30%",
  "/photos/archive/me-studio-01.webp": "50% 18%",
  "/photos/archive/team-boom-02.webp": "50% 30%",
  "/work/pubg/pmgc-qualifier.webp": "50% 30%",
  "/work/lilith/running-gun.webp": "50% 25%",
  "/og/avante.png": "50% 45%",
  "/work/reels-shorts/first-frame.webp": "50% 35%",
};
const focusOf = (src) => FOCUS[src] || focusFor(src);
const rowSrc = (src) => (src.startsWith("/og/") ? `${src}?v=2` : src);
const HOME_SECTIONS = editorialSections();
const FEATURED_WORKS = indexRows(HOME_WORKS);

/* Real photos and real project images only. Decorative collage tiles carry an
   empty alt and live behind aria-hidden; content images name the work/person. */
const HERO_STRIP = [
  { kind: "img", src: "/photos/lionne.jpg", alt: "" },
  { kind: "video", poster: "/photos/boom-team.jpg" },
  { kind: "img", src: "/photos/boom-solo.jpg", alt: "" },
  { kind: "img", src: "/photos/archive/team-abaddon-01.webp", alt: "" },
  { kind: "video", poster: "/work/pubg/pmgc-qualifier.webp" },
  { kind: "img", src: "/photos/archive/me-studio-01.webp", alt: "" },
];

const DO_CHIPS = [
  [
    { kind: "img", src: "/work/pubg/pmgc-qualifier.webp", alt: "PUBG Mobile Esports qualifier" },
    { kind: "video", poster: "/work/reels-shorts/first-frame.webp" },
    { kind: "img", src: "/photos/studio.jpg", alt: "Studio portrait in a black jacket" },
  ],
  [
    { kind: "img", src: "/photos/boom-team.jpg", alt: "BOOM Esports roster and staff" },
    { kind: "video", poster: "/og/avante.png" },
    { kind: "img", src: "/photos/abaddon-team.jpg", alt: "Abaddon Esports team in purple jackets" },
  ],
  [
    { kind: "img", src: "/photos/lionne.jpg", alt: "Lionne Esports jersey portrait" },
    { kind: "video", poster: "/photos/archive/team-boom-02.webp" },
    { kind: "img", src: "/work/lilith/running-gun.webp", alt: "lilith creator edit frame" },
  ],
];

const CLIENT_MEDIA = [
  { kind: "img", src: "/photos/archive/team-abaddon-02.webp", alt: "" },
  { kind: "video", poster: "/photos/boom-team.jpg" },
  { kind: "img", src: "/photos/studio.jpg", alt: "" },
];

function Reel({ poster, className = "" }) {
  return (
    <span className={`ho-reel-wrap ${className}`.trim()} aria-hidden="true">
      <img className="ho-reel-poster" src={poster} alt="" loading="lazy" style={{ objectPosition: focusOf(poster) }} />
      <video className="ho-reel" autoPlay muted loop playsInline preload="metadata" poster={poster} aria-hidden="true">
        <source src={HOME_VIDEO.webm} type="video/webm" />
        <source src={HOME_VIDEO.mp4} type="video/mp4" />
      </video>
    </span>
  );
}

function Tile({ item, className = "" }) {
  if (item.kind === "video") {
    return (
      <span className={`ho-tile ho-tile--video ${className}`.trim()} aria-hidden="true">
        <Reel poster={item.poster} />
      </span>
    );
  }
  return (
    <span className={`ho-tile ${className}`.trim()}>
      <img src={item.src} alt={item.alt || ""} loading="lazy" style={{ objectPosition: focusOf(item.src) }} />
    </span>
  );
}

/* The statement keeps every word of HOME_STATEMENT in order. The alternate cut
   (EB Garamond italic), the orange pill word and three inline media tiles are
   inserted at fixed word positions, never replacing a word. */
const STATEMENT_WORDS = HOME_STATEMENT.split(/\s+/);
const ALT_WORDS = new Set([
  "Esports",
  "Avante",
  "Nine",
  "Amazon,",
  "IntouchCX",
  "Alorica.",
  "BOOM",
  "International",
  "Abaddon",
  "AcadArena.",
  "PUBG",
  "Tencent",
  "Streamer",
  "Room,",
  "Desktop",
  "clipfarm.",
]);
const PILL_INDEX = 3; // the word "content"
const INLINE_MEDIA = {
  4: { kind: "img", src: "/photos/boom-team.jpg", alt: "" },
  16: { kind: "video", poster: "/photos/studio.jpg" },
  39: { kind: "img", src: "/work/pubg/pmgc-qualifier.webp", alt: "" },
};

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path d="M6 18 18 6M9 6h9v9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function HomeView() {
  return (
    <div className="page cr ho-page">
      <HomeTone />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "Person",
              name: "shycodelix",
              jobTitle: "Esports operations, production and content",
              description:
                "Video editing, team management, events production, social media and marketing. Founder of Avante Esports. Philippines.",
              url: `${SITE_URL}/`,
              email: `mailto:${HOME_EMAIL}`,
              address: {
                "@type": "PostalAddress",
                addressLocality: "Cebu City",
                addressCountry: "PH",
              },
              worksFor: { "@type": "Organization", name: "Avante Esports" },
              sameAs: socialLinks.map(([, href]) => href),
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              ],
            },
          ]),
        }}
      />
      <main id="content" data-skip-target tabIndex={-1}>
        <section className="ho-hero" aria-label="Introduction">
          <MotionField scene="home" />
          <div className="ho-hero-pieces" aria-hidden="true">
            <span className="ho-piece ho-piece-a"><img src="/photos/abaddon-solo.jpg" alt="" style={{ objectPosition: focusOf("/photos/abaddon-solo.jpg") }} /></span>
            <span className="ho-piece ho-piece-b"><Reel poster="/photos/boom-solo.jpg" /></span>
            <span className="ho-piece ho-piece-c"><img src="/photos/studio.jpg" alt="" style={{ objectPosition: focusOf("/photos/studio.jpg") }} /></span>
            <span className="ho-piece ho-piece-d"><Reel poster="/work/pubg/pmgc-qualifier.webp" /></span>
          </div>
          <h1 className="ho-kinetic" aria-label="the chaos of making esports real">
            <span className="ho-k-row ho-k-row-1">
              <span className="ho-k-word">the chaos</span>
              <span className="ho-k-chip"><img src="/photos/boom-team.jpg" alt="" style={{ objectPosition: focusOf("/photos/boom-team.jpg") }} /></span>
            </span>
            <span className="ho-k-row ho-k-row-2">
              <span className="ho-k-small">of</span>
              <em className="ho-k-alt">making</em>
              <span className="ho-k-chip ho-k-chip--reel"><Reel poster="/photos/studio.jpg" /></span>
            </span>
            <span className="ho-k-row ho-k-row-3">
              <span className="ho-k-word ho-k-big">esports</span>
              <span className="ho-k-chip"><img src="/work/lilith/running-gun.webp" alt="" style={{ objectPosition: focusOf("/work/lilith/running-gun.webp") }} /></span>
            </span>
            <span className="ho-k-row ho-k-row-4">
              <span className="ho-k-word">real</span>
              <span className="ho-k-star" aria-hidden="true">*</span>
              <span className="ho-k-chip ho-k-chip--reel"><Reel poster="/photos/lionne.jpg" /></span>
            </span>
          </h1>
          <div className="ho-strip" aria-hidden="true">
            {HERO_STRIP.map((item, i) => (
              <Tile key={i} item={item} className={`ho-strip-tile ho-strip-tile-${i}`} />
            ))}
          </div>
          <nav className="ho-editorial-index" aria-label="Editorial index">
            <span className="ho-editorial-index-k">index</span>
            <ol>
              {HOME_SECTIONS.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>
                    <span aria-hidden="true">{section.marker}</span> {section.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </section>

        <HomeChapterLedger />

        <Reveal as="section" className="ho-intro ed-sec--intro" id="intro" aria-label="Statement">
          <p className="ed-stmt ho-stmt">
            {STATEMENT_WORDS.map((word, i) => {
              const media = INLINE_MEDIA[i];
              const pill = i === PILL_INDEX;
              const alt = ALT_WORDS.has(word) && !pill;
              return (
                <span className="ho-stmt-unit" key={`${word}-${i}`}>
                  {pill ? (
                    <span className="ho-stmt-pill">{word}</span>
                  ) : (
                    <span className={`ed-stmt-word${alt ? " ed-stmt-alt" : ""}`}>{word}</span>
                  )}
                  {media && (
                    <span className="ho-stmt-media" aria-hidden="true">
                      {media.kind === "video" ? <Reel poster={media.poster} /> : <img src={media.src} alt="" loading="lazy" style={{ objectPosition: focusOf(media.src) }} />}
                    </span>
                  )}
                </span>
              );
            })}
          </p>
          <a className="ho-pill" href={mail} data-cta="primary">
            let&rsquo;s talk
          </a>
        </Reveal>

        <Reveal as="section" className="ho-play-sec" id="play" aria-label="Reels and Shorts">
          <div className="ho-play-tiles" aria-hidden="true">
            <Tile item={{ kind: "img", src: "/photos/boom-solo.jpg", alt: "" }} className="ho-play-tile ho-play-tile-a" />
            <Tile item={{ kind: "video", poster: "/work/reels-shorts/first-frame.webp" }} className="ho-play-tile ho-play-tile-b" />
            <Tile item={{ kind: "img", src: "/work/lilith/running-gun.webp", alt: "" }} className="ho-play-tile ho-play-tile-c" />
          </div>
          <Link className="ho-play" href="/work/reels-shorts" aria-label="Play — Reels and Shorts">
            play<span aria-hidden="true">*</span>
          </Link>
          <div className="ho-play-copy">
            <span className="ho-play-kicker">reels and shorts</span>
            <span className="ho-play-year">2024–present · @shycodelix</span>
          </div>
        </Reveal>

        <Reveal as="section" className="ho-featured ed-sec--featured" id="work" aria-label="Featured work">
          <h2 className="ed-head ho-head ho-featured-head">
            featured work<span className="ed-star" aria-hidden="true">*</span>
          </h2>
          <div className="ho-works" style={{ "--work-count": FEATURED_WORKS.length }}>
            {FEATURED_WORKS.map((work, i) => (
              <Link className="ho-work" href={`/work/${work.slug}`} key={work.slug}>
                <span className="ho-work-media" data-art={work.mediaFit}>
                  <img
                    src={rowSrc(work.media)}
                    srcSet={work.mediaSrcSet}
                    sizes={work.mediaSrcSet ? "(max-width: 720px) 92vw, 420px" : undefined}
                    alt={`${work.name} — ${work.client}`}
                    loading={i < 2 ? "eager" : "lazy"}
                    decoding="async"
                    style={{ objectPosition: work.media.startsWith("/og/") ? "50% 50%" : (work.mediaFocus || focusOf(work.media)) }}
                  />
                  <span className="ho-work-tag">{work.position} · {work.pill}</span>
                </span>
                <span className="ho-work-copy">
                  <span className="ho-work-title">
                    <span>{work.line1}</span>
                    <span>{work.line2}</span>
                  </span>
                  <span className="ho-work-client">{work.client}</span>
                </span>
                <span className="ho-work-skills">
                  {work.skills.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </span>
                <span className="ho-work-arrow" aria-hidden="true"><Arrow /></span>
              </Link>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" className="ho-what" id="skills" aria-label="What I do" data-cb-invert="true">
          <MotionField scene="orange" />
          <h2 className="ed-head ho-head">
            what i do<span className="ed-star" aria-hidden="true">*</span>
          </h2>
          <div className="ho-do-rows">
            {HOME_PILLARS.map((pillar, i) => (
              <article className="ho-do" key={pillar.n}>
                <span className="ho-do-n" aria-hidden="true">({pillar.n})</span>
                <div className="ho-do-main">
                  <h3>{pillar.label}</h3>
                  <p className="ho-do-body">{pillar.body}</p>
                  <p className="ho-do-list">
                    {pillar.items.map(([n, label]) => (
                      <span key={n}>({n}) {label}</span>
                    ))}
                  </p>
                </div>
                <div className="ho-do-chips">
                  {DO_CHIPS[i].map((chip, j) => (
                    <Tile key={j} item={chip} className={`ho-do-chip ho-do-chip-${j}`} />
                  ))}
                </div>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" className="ho-clients" id="clients" aria-label="Clients" data-cb-invert="true">
          <MotionField scene="black" />
          <h2 className="ed-head ho-head">
            clients<span className="ed-star" aria-hidden="true">*</span>
          </h2>
          <p className="ho-clients-line">* Teams, brands, organisers and creators on the record.</p>
          <BrandTicker brands={HOME_CLIENTS} />
          <div className="ho-clients-wall" aria-label="Client and creator credits">
            {WALL_ORDER.map((name) => {
              const mark = MARKS.find((entry) => entry.name === name);
              if (mark) {
                return (
                  <figure className="ho-mark" key={name} data-ink={mark.ink}>
                    <img src={mark.src} alt={`${mark.name} logo`} loading="lazy" width={mark.width} height={mark.height} />
                    <figcaption>{mark.name}</figcaption>
                  </figure>
                );
              }
              if (!WORDMARKS.includes(name)) return null;
              return <span className="ho-wordmark" key={name}>{name}</span>;
            })}
          </div>
          <div className="ho-clients-media" aria-hidden="true">
            {CLIENT_MEDIA.map((item, i) => (
              <figure key={i}>
                {item.kind === "video" ? <Reel poster={item.poster} /> : <img src={item.src} alt="" loading="lazy" style={{ objectPosition: focusOf(item.src) }} />}
              </figure>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" className="ho-close cr-close" id="contact" aria-label="Contact">
          <p className="cr-close-lead">got a project in mind?</p>
          <div className="ho-close-row">
            <p className="cr-close-line">let&rsquo;s talk</p>
            <a className="ho-close-mail" href={mail}>{HOME_EMAIL}</a>
          </div>
        </Reveal>

        <Reveal as="footer" className="ho-foot" aria-label="Footer" data-cb-invert="true">
          <div className="ho-foot-main">
            <div className="ho-foot-links">
              <a href={mail}>{HOME_EMAIL}</a>
              {socialLinks.slice(0, 4).map(([label, href]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a>
              ))}
              <Link href="/work">work</Link>
              <Link href="/about">about</Link>
              <Link href="/play">play</Link>
            </div>
          </div>
          <div className="st-stamp ho-stamp" aria-label="shy star, twenty twenty-six">
            <span className="st-stamp-line">SHY<span className="st-stamp-star" aria-hidden="true">*</span></span>
            <span className="st-stamp-line">/26</span>
          </div>
        </Reveal>
      </main>
      <HomeSectionFolio />
    </div>
  );
}
