import Image from "next/image";
import Link from "next/link";
import CopyButton from "../components/CopyButton";
import Nav from "../components/Nav";
import Numeral from "../components/Numeral";
import FramesStrip from "../components/FramesStrip";
import Reveal from "../components/Reveal";
import PixelImg from "../components/PixelImg";
import ReaderHero from "../components/ReaderHero";
import ReaderTheme from "../components/ReaderTheme";
import CaseStudyList from "./work/CaseStudyList";
import ReaderTicker from "../components/ReaderTicker";
import ReaderInterlude from "../components/ReaderInterlude";
import ScrollWords from "../components/ScrollWords";
import ReaderAmbient from "../components/ReaderAmbient";
import ReaderField from "../components/ReaderField";
import ReaderDisciplines from "../components/ReaderDisciplines";
import ReaderMotionConfig from "../components/ReaderMotionConfig";
import ReaderKinetic from "../components/ReaderKinetic";
import ReaderAnnouncer from "../components/ReaderAnnouncer";
import LabMonitor from "../components/LabMonitor";
import PrintDate from "../components/PrintDate";
import ReaderSfx from "../components/ReaderSfx";
import ReaderMagnetic from "../components/ReaderMagnetic";
import HeaderLoop from "../components/HeaderLoop";
import ReaderMorph from "../components/ReaderMorph";
import ReaderVelocityLayer from "../components/ReaderVelocityLayer";
import ReaderLiveLoop from "../components/ReaderLiveLoop";
import ReaderScrollChoreo from "../components/ReaderScrollChoreo";
import ReaderSectionScrub from "../components/ReaderSectionScrub";
import ReaderHeroMotion from "../components/ReaderHeroMotion";
import ReaderMotionTitle from "../components/ReaderMotionTitle";
import ReaderLabField from "../components/ReaderLabField";
import ReaderStatement from "../components/ReaderStatement";
import ReaderFooterMark from "../components/ReaderFooterMark";
import Freshness from "../components/Freshness";
import { READER_TABS, sectionIndex, sectionLabel } from "../components/readerTabs";
import Wordmark from "../components/Wordmark";
import "./v2-reader.css";
import "./ReaderRail.css";
import "./work/case-study.css";
import "./ReaderAmbient.css";
import "./ReaderField.css";
import "./ReaderMorph.css";
import "./ReaderChoreo.css";
import "./ReaderMotion.css";
import "./ReaderReference.css";
import "./ReaderTokens.css";
import "./ReaderPolish.css";
import "./ReaderKinetic.css";
import "./ReaderRuler.css";
import "./ReaderSprites.css";
import "./LabMonitor.css";
import { profile, lookingFor, capabilities, roles, achievements, experience, photos, avante, avanteMail, sensitivity, sensitivityNote, gear, valorant } from "./data";
import { clips } from "./videos";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "shycodelix",
  jobTitle: "Esports operations, production and content",
  description: "Video editing, team management, events production, social media and marketing. Founder of Avante Esports. Philippines.",
  url: "https://shy-jble.freemilk.app/",
  email: "mailto:shycodelix@gmail.com",
  address: { "@type": "PostalAddress", addressLocality: "Cebu City", addressCountry: "PH" },
  worksFor: { "@type": "Organization", name: "Avante Esports" },
  sameAs: [
    "https://www.vlr.gg/player/35519/shycodelix",
    "https://liquipedia.net/dota2/BOOM_Esports",
    "https://konect.gg/shycodelix",
    "https://twitch.tv/shycodelix",
    "https://www.youtube.com/@shycodelix",
    "https://www.tiktok.com/@.shycodelix",
  ],
};

function Rows({ rows }) {
  return (
    <dl className="rd-rows">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

/* The one line every numbered heading opens with: its number and its own label,
   both from READER_SECTIONS. No section types either one by hand. */
function SectionLabel({ id }) {
  return (
    <p className="rd-sec-eyebrow">
      <Numeral>{sectionIndex(id)}</Numeral>
      <span aria-hidden="true">/</span>
      <span>{sectionLabel(id)}</span>
    </p>
  );
}

function Job({ j }) {
  return (
    <li className="rd-job">
      <p className="rd-mono">{j.period} · {j.place}</p>
      <h3>{j.role}</h3>
      <p className="rd-job-org">{j.org} · {j.type}</p>
      <p className="rd-job-desc">{j.desc}</p>
    </li>
  );
}

export default function Profile() {
  const games = [...roles.map((g) => g.game), "Dota 2"];
  const verified = profile.links.filter((l) => l.group === "verified");
  const stream = profile.links.filter((l) => l.group === "stream");
  const social = profile.links.filter((l) => l.group === "social");
  // The archive is newest first, so the first clip is the last thing uploaded.
  const latest = clips[0];

  return (
    <div className="page rd" data-rd-tab="work">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Nav />
      <ReaderField />
      <ReaderMotionConfig />
      <PrintDate />
      <ReaderKinetic />
      <ReaderSfx />
      <ReaderAnnouncer />
      <h1 className="sr-only">shycodelix — operations, production, content</h1>

      {/* The rail is hidden on paper, so the printed CV states its index here
          instead of losing it: the same three destinations the rail carries,
          from the same list. Hidden on screen. */}
      <nav className="rd-print-index" aria-label="Sections">
        <span className="rd-mono">Sections</span>
        {READER_TABS.map((item) => (
          <a key={item.id} href={`#${item.id}`}>
            <b>{item.index}</b> {item.label}
          </a>
        ))}
        {/* A printed sheet has no URL bar, so the sheet says where it came from. */}
        <span className="rd-print-here">shy-jble.freemilk.app</span>
      </nav>

      {/* The corner dock overlays the opening viewport without consuming space;
          this landmark therefore starts at the hero and remains the skip target. */}
      <main id="content" data-skip-target tabIndex={-1}>

      <ReaderVelocityLayer className="rd-hero rd-hero-sequence" target=".rd-rider-container">
        <div className="rd-hero-sticky">
          <div className="rd-rider-container" aria-hidden="true">
            <ReaderAmbient />
          </div>

          <div className="rd-hero-collage" aria-hidden="true">
            <figure className="rd-hero-plate"><img src="/photos/archive/me-studio-01.webp" alt="" /></figure>
            <figure className="rd-hero-plate"><img src="/photos/archive/team-boom-01.webp" alt="" /></figure>
            <figure className="rd-hero-plate"><img src="/photos/lionne.jpg" alt="" /></figure>
            <figure className="rd-hero-plate"><img src="/photos/archive/team-abaddon-02.webp" alt="" /></figure>
            <figure className="rd-hero-plate"><img src="/photos/abaddon-solo.jpg" alt="" /></figure>
          </div>

          <div className="rd-hero-bar">
            <span className="rd-status"><i aria-hidden="true" />{profile.status}</span>
            <Wordmark className="rd-mono rd-mark" />
          </div>

          <div className="rd-hero-copy">
            <ReaderHero
              headline="operations,<br />production,<br />content<span style='color: #ff4a00'>*</span>"
              subtitle="I run esports teams and tournaments, produce the broadcast around them, and have spent
                       nine years leading customer-facing teams in the corporate world. Currently founding
                       Avante Esports."
              byline="Usually replies within a day · Philippine time"
            />

            <div className="rd-hero-ident">
              <div className="rd-hero-actions">
                <ReaderMagnetic>
                  <a className="rd-cta" href={`mailto:${profile.email}?subject=Let%27s%20work%20together`}>
                    Email me <span aria-hidden="true">↗</span>
                  </a>
                </ReaderMagnetic>
                <ReaderMagnetic pull={10}>
                  <a className="rd-link" href="/resume.pdf" target="_blank" rel="noreferrer">Résumé (PDF)</a>
                </ReaderMagnetic>
                <ReaderMagnetic pull={10}>
                  <Link className="rd-link" href="/os/?mode=room">Open world</Link>
                </ReaderMagnetic>
              </div>
              <div className="rd-hero-note">
                <figure className="rd-portrait">
                  <Image
                    src="/photos/studio.jpg"
                    alt="shycodelix, studio portrait in a black jacket"
                    width={900}
                    height={1160}
                    priority
                    sizes="8rem"
                  />
                </figure>
                <p className="rd-mono rd-portrait-cap">Cebu, PH</p>
              </div>
            </div>
          </div>
          <div className="rd-hero-rule" aria-hidden="true" />
        </div>
        <ReaderHeroMotion />
      </ReaderVelocityLayer>

      {/* A short statement leads into the work, not a list of credentials. */}
      <ReaderStatement />
      <ReaderTheme />

      <section id="work" className="rd-sec rd-work">
        <SectionLabel id="work" />
        <h2 className="sr-only">Featured work</h2>
        <ReaderMotionTitle text="featured work" />
        <div className="rd-col">
          <CaseStudyList className="cs-index rd-case-index" />
          <Link className="rd-viewall" href="/work">view all work</Link>
          <div className="rd-work-results">
            <h3>Recent results</h3>
            <ol className="rd-ach">
              {achievements.map((a, i) => (
                <Reveal as="li" key={a.event} delay={i * 60}>
                  <span className="rd-ach-place">{a.place}</span>
                  <div className="rd-ach-body">
                    <a href={a.href} target="_blank" rel="noreferrer">{a.event} <span aria-hidden="true">↗</span></a>
                    <p className="rd-mono">{a.role} · {a.team} · {a.date}</p>
                    <p className="rd-ach-note">{a.note}</p>
                    {a.tags && (
                      <ul className="rd-ach-tags">
                        {a.tags.map((t) => <li key={t}>{t}</li>)}
                      </ul>
                    )}
                    {a.slug && (
                      <Link className="rd-ach-case" href={`/work/${a.slug}`} prefetch={false}>Case study</Link>
                    )}
                  </div>
                  <span className="rd-ach-arrow" aria-hidden="true">↗</span>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <ReaderSectionScrub target="work" />

      <ReaderScrollChoreo className="rd-capability-band">
        <section id="skills" className="rd-sec rd-capabilities">
          <SectionLabel id="skills" />
          <h2>What<br />I do</h2>
          <p className="rd-cap-intro">{profile.bio} {lookingFor.note}</p>
          <div className="rd-cap-layout">
            <figure className="rd-cap-plate">
              <img src="/photos/abaddon-solo.jpg" alt="shycodelix in an Abaddon Esports jacket" loading="lazy" />
              <figcaption>shy*</figcaption>
            </figure>
            <ReaderDisciplines items={capabilities} />
          </div>
        </section>
      </ReaderScrollChoreo>
      <ReaderSectionScrub target="skills" />

      <div className="rd-client-wall">
        <ReaderTicker />
        <section id="career" className="rd-frames">
          <div className="rd-frames-head">
            <SectionLabel id="career" />
            <h2 className="sr-only">Teams and people</h2>
            <p className="rd-mono">Lionne → BOOM → Abaddon → Avante · teams and people behind the work</p>
          </div>
          <ReaderMotionTitle text="teams and people" />
          <FramesStrip>
            {photos.map((p) => (
              <figure key={p.src} className="rd-shot" style={{ "--ar": p.ar }}>
                <PixelImg src={p.src} alt={p.alt} ar={p.ar} fill plain />
                <figcaption><b>{p.team}</b><span>{p.note}</span></figcaption>
              </figure>
            ))}
          </FramesStrip>
        </section>
        <ReaderSectionScrub target="career" />
      </div>

      <ReaderInterlude
        src="/kit/scene-starting.webp"
        alt="Pixels-3 stream overlay on a starting scene"
        caption="Doors open before the players do."
        sticker={{
          src: "/kit/cam-loop.gif",
          alt: "The PNGTuber model blinking and talking",
          w: 232,
          h: 265,
        }}
      />

      <section id="verified" className="rd-sec">
        <SectionLabel id="verified" />
        <h2>Verified<br />record</h2>
        <div className="rd-col">
          <div className="rd-verified-loop">
            <HeaderLoop src="/kit/on-air.gif" alt="On air" width={96} height={34} className="rd-loop-inline" />
          </div>
          <p className="rd-note">
            Third-party records for the same person. Not self-reported: BOOM Esports assistant manager
            (Aug 2022 – Jan 2023) and Abaddon Abyss manager (Dec 2022 – Mar 2023).
          </p>
          <ul className="rd-verified">
            {verified.map((v) => (
              <li key={v.href}>
                <a href={v.href} target="_blank" rel="noreferrer">
                  <b>{v.label}</b>
                  <span>{v.note}</span>
                  <i aria-hidden="true">↗</i>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ReaderSectionScrub target="verified" />

      <section id="experience" className="rd-sec">
        <SectionLabel id="experience" />
        <h2>Experience</h2>
        <div className="rd-col">
          <ul className="rd-jobs">{experience.slice(0, 5).map((j) => <Job key={j.org + j.period} j={j} />)}</ul>
          <details className="rd-more">
            <summary>Earlier roles ({experience.length - 5})</summary>
            <ul className="rd-jobs">{experience.slice(5).map((j) => <Job key={j.org + j.period} j={j} />)}</ul>
          </details>
        </div>
      </section>
      {/* About reads after the record it explains: the work group runs 01.1 to
          01.4, so the 02 destination has to come after it. It used to sit
          between career and verified, where the page jumped from 02 back to 01. */}
      <section id="about" className="rd-sec">
        <SectionLabel id="about" />
        <h2>About</h2>
        <div className="rd-col">
          <dl className="rd-facts">
            <div><dt>Looking for</dt><dd>{lookingFor.role}</dd></div>
            <div><dt>Type</dt><dd>{lookingFor.type}</dd></div>
            <div><dt>Based in</dt><dd>{lookingFor.place}</dd></div>
            <div><dt>Availability</dt><dd>{lookingFor.start}</dd></div>
          </dl>
          <ul className="rd-roles">
            {lookingFor.roles.map((r) => (
              <li key={r.k}><b>{r.k}</b><span>{r.v}</span></li>
            ))}
          </ul>
          <p className="rd-note">{lookingFor.note}</p>
        </div>
      </section>

      <ReaderInterlude
        src="/photos/archive/team-boom-01.webp"
        alt="The BOOM Esports Dota 2 squad together"
        caption="BOOM Esports · The International 2022 · Singapore."
        sticker={{ src: "/kit/on-air.gif", alt: "On air", w: 96, h: 34, badge: true }}
      />

      <ReaderInterlude
        className="rd-inter-dark"
        src="/kit/scene-brb.webp"
        alt="Pixels-3 stream overlay on a be-right-back scene"
        caption="Avante Esports — built out of a Discord server and a bad idea."
        sticker={{ src: "/kit/on-air.gif", alt: "On air", w: 96, h: 34, badge: true }}
      />

      {/* The dock's Avante chip jumps here; without the id it scrolled nowhere. */}
      <ReaderVelocityLayer id="avante" className="rd-avante" skewX={0} driftY={4}>
        <div className="rd-avante-in">
          <SectionLabel id="avante" />
          <ReaderMorph className="rd-morph-wrap" />
          <img className="rd-av-logo" src="/avante/logo-white.svg" alt="Avante Esports" />
          <ScrollWords className="rd-av-tag" text={avante.tagline} />
          <p className="rd-av-copy"><b>{profile.name}</b>, {avante.role}. {avante.about}</p>
          <dl className="rd-av-facts">
            {avante.facts.slice(0, 4).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="rd-av-motto">{avante.motto}</p>
          <p className="rd-av-credit">{avante.credit.note}</p>
          <div className="rd-av-links">
            <a href={avanteMail}>Work with Avante</a>
            <Link href="/work/avante">Case study</Link>
            {avante.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label === "Discord" ? "Discord" : l.label}</a>)}
          </div>
        </div>
      </ReaderVelocityLayer>

      <section id="setup" className="rd-sec">
        <SectionLabel id="setup" />
        <h2>Setup</h2>
        <div className="rd-col">
          <div className="rd-setup">
            {Object.entries(gear).map(([t, rows]) => <div key={t}><h3>{t}</h3><Rows rows={rows} /></div>)}
            <div>
              <h3>Sensitivity</h3>
              <Rows rows={sensitivity} />
              <p className="rd-note">{sensitivityNote.text} <a href={sensitivityNote.href} target="_blank" rel="noreferrer">{sensitivityNote.label}</a>.</p>
            </div>
            <div><h3>Valorant mouse</h3><Rows rows={valorant.mouse} /></div>
          </div>
          <details className="rd-more">
            <summary>More Valorant settings</summary>
            <div className="rd-setup">
              <div>
                <h3>Crosshair</h3>
                <Rows rows={valorant.crosshair} />
                <code className="rd-code">{valorant.crosshairCode}</code>
                <CopyButton text={valorant.crosshairCode} />
              </div>
              <div><h3>Keybinds</h3><Rows rows={valorant.keybinds} /></div>
              <div><h3>Minimap</h3><Rows rows={valorant.map} /></div>
            </div>
          </details>
          <p className="rd-note">Plays: {games.join(" · ")}</p>
        </div>
      </section>
      <ReaderInterlude
        className="rd-inter-dark"
        src="/kit/scene-ending.webp"
        alt="Pixels-3 stream overlay on an ending scene"
        caption="That's the show. Here's the desk behind it."
        sticker={{
          src: "/kit/cam-loop.gif",
          alt: "The PNGTuber model blinking and talking",
          w: 232,
          h: 265,
        }}
      />

      <section id="lab" className="rd-sec rd-lab">
        <SectionLabel id="lab" />
        <h2 className="sr-only">Lab</h2>
        <ReaderMotionTitle text="lab" />
        <div className="rd-col">
          {/* The lab's own field: pixels driven by the 03 record in
              components/readerMotion.js, not a second copy of the hero's canvas. */}
          <ReaderLabField section="lab" className="rd-motion-strip" />
          <p className="rd-lab-copy">
            A hands-on side of the portfolio: stream scenes, a talking model, live chat and an aim trainer in a working creator room. The monitor opens its own Windows XP-style desktop.
          </p>
          {latest && (
            <p className="rd-note">
              Latest from the archive:{" "}
              <a href={`https://drive.google.com/file/d/${latest.id}/view`} target="_blank" rel="noreferrer">
                {latest.title}
              </a>{" "}
              · {latest.month}.
            </p>
          )}
          {/* The room's monitor, live, without the room. The room keeps its own
              route: it is a full-viewport surface with its own scroll model and
              keyboard contract, so inlining it here would put a second one
              inside the reader. */}
          <LabMonitor />
          <div className="rd-launch">
            <span className="rd-mono">First-person · 320×200 · keyboard or two thumbs</span>
            <Link className="rd-launch-go" href="/os/?mode=room" prefetch={false}>
              Launch Avante Open World <span>[WASD + E]</span>
            </Link>
            <span className="rd-launch-note">
              A penthouse studio that opens onto a coastal boulevard and a neon block. The monitor boots the desktop; Esc pauses.
            </span>
          </div>
          <div className="rd-lab-links">
            <Link href="/os/?mode=room" prefetch={false}>
              <b>Avante Open World</b>
              <span>Walk the district: WASD to move, the mouse to look, E to use what is in front of you, P to pause.</span>
            </Link>
            <Link href="/os/desktop" prefetch={false}>
              <b>Windows XP desktop</b>
              <span>Open the nested desktop directly.</span>
            </Link>
          </div>
          <a className="rd-kit" href="/os">
            <img src="/kit/scene-starting.webp" alt="Starting scene from the Pixels-3 stream overlay pack" width={1200} height={675} loading="lazy" />
            <span className="rd-kit-body">
              <em className="rd-mono">Stream kit</em>
              <b>Pixels-3 overlay pack, plus a PNGTuber model</b>
              <span>Five OBS scenes, a chat box, transitions, a Stream Deck profile and a model I can talk through — all running on the monitor in the creator room.</span>
            </span>
          </a>
        </div>
      </section>

      <section id="contact" className="rd-contact">
        <SectionLabel id="contact" />
        <p className="rd-contact-lead">got a project in mind?</p>
        <p className="rd-contact-line">let’s talk <a className="rd-big-mail" href={`mailto:${profile.email}`}>{profile.email}</a></p>
        <div className="rd-contact-links">
          {[...stream, ...social].map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
          ))}
          <a href="https://www.streamelements.com/shycodelix/tip" target="_blank" rel="noreferrer">Tip jar</a>
        </div>
      </section>

      <footer className="rd-foot">
        <p>Gamer tag: {profile.tag} · reader mode of shycodelix OS</p>
        <p><Link href="/links">Links</Link> · <Link href="/os/?mode=room">Open world</Link> · <a href={profile.source} target="_blank" rel="noreferrer">Konect</a></p>
        {/* Provenance, not decoration: the stamp is the newest content file's
            mtime, so this says when the record last changed rather than when
            the page was built. */}
        <Freshness />
        {/* Decorative: the name is already the document heading. */}
        <ReaderFooterMark />
      </footer>
      </main>
    </div>
  );
}
