import Link from "next/link";
import Reveal from "./Reveal";
import { socialLinks } from "../data/resume";
import {
  HOME_CLIENTS,
  HOME_EMAIL,
  HOME_PILLARS,
  HOME_STATEMENT,
  HOME_WORKS,
} from "../lib/home-data";

const mail = `mailto:${HOME_EMAIL}?subject=Let%27s%20work%20together`;

export default function HomeView() {
  return (
    <div className="page cr ho-page">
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
              url: "https://shy-jble.freemilk.app/",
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
                { "@type": "ListItem", position: 1, name: "Home", item: "https://shy-jble.freemilk.app/" },
              ],
            },
          ]),
        }}
      />
      <main id="content" data-skip-target tabIndex={-1}>
        <section className="ho-hero" aria-label="Introduction">
          <h1 className="ho-hero-title" aria-label="operations, production, content">
            <span>operations,</span>
            <span>production,</span>
            <span>
              content<i aria-hidden="true">*</i>
            </span>
          </h1>
          <div className="ho-hero-media" aria-hidden="true">
            <img src="/photos/boom-team.jpg" alt="" />
            <img src="/photos/abaddon-team.jpg" alt="" />
            <img src="/photos/studio.jpg" alt="" />
          </div>
        </section>

        <Reveal as="section" className="ho-intro ed-sec--intro" id="intro" aria-label="Statement">
          <p className="ed-stmt ho-stmt">
            {HOME_STATEMENT.split(/\s+/).map((word, i) => (
              <span className="ed-stmt-word" key={`${word}-${i}`}>
                {word}
              </span>
            ))}
          </p>
          <a className="ho-pill" href={mail}>
            let&rsquo;s talk
          </a>
        </Reveal>

        <Reveal as="section" className="ho-play-sec" id="play" aria-label="Reels and Shorts">
          <Link className="ho-play" href="/work/reels-shorts" aria-label="Play — Reels and Shorts">
            play
          </Link>
        </Reveal>

        <Reveal as="section" className="ho-featured ed-sec--featured" id="work" aria-label="Featured work">
          <h2 className="ed-head ho-head ho-featured-head">
            featured work<span className="ed-star" aria-hidden="true">*</span>
          </h2>
          <div className="ho-cards">
            {HOME_WORKS.map((work, i) => (
              <Link className="ho-card" href={`/work/${work.slug}`} key={work.slug}>
                <img className="ho-card-img" src={work.og} alt={`${work.name} — ${work.client}`} loading={i > 3 ? "lazy" : "eager"} />
                <span className="ho-card-copy">
                  <b>{work.name}</b>
                  <em>{work.client}</em>
                </span>
              </Link>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" className="ho-what" id="skills" aria-label="What I do">
          <h2 className="ed-head ho-head">
            what i do<span className="ed-star" aria-hidden="true">*</span>
          </h2>
          <div className="ho-pillars">
            {HOME_PILLARS.map((pillar) => (
              <article className="ho-pillar" key={pillar.n}>
                <p className="ho-pillar-n" aria-hidden="true">({pillar.n})</p>
                <h3>{pillar.label}</h3>
                <p className="ho-pillar-body">{pillar.body}</p>
                <ul className="ho-pillar-list">
                  {pillar.items.map(([n, label]) => (
                    <li key={n}>
                      <span>({n})</span>
                      {label}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" className="ho-clients" id="clients" aria-label="Clients">
          <h2 className="ed-head ho-head">
            clients<span className="ed-star" aria-hidden="true">*</span>
          </h2>
          <p className="ho-clients-line">* Teams, brands and organisers on the record.</p>
          <ul className="ho-clients-list">
            {HOME_CLIENTS.map((client) => (
              <li key={client}>{client}</li>
            ))}
          </ul>
        </Reveal>

        <Reveal as="section" className="ho-close cr-close" id="contact" aria-label="Contact">
          <p className="cr-close-lead">got a project in mind?</p>
          <p className="cr-close-line">let&rsquo;s talk</p>
          <a className="ho-close-mail" href={mail}>{HOME_EMAIL}</a>
        </Reveal>

        <Reveal as="footer" className="ho-foot" aria-label="Footer">
          <div className="ho-foot-links">
            <a href={mail}>{HOME_EMAIL}</a>
            {socialLinks.slice(0, 4).map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a>
            ))}
            <Link href="/work">work</Link>
            <Link href="/about">about</Link>
            <Link href="/os/desktop">lab</Link>
          </div>
          <div className="st-stamp ho-stamp" aria-label="shy star, twenty twenty-six">
            <span className="st-stamp-line">SHY<span className="st-stamp-star" aria-hidden="true">*</span></span>
            <span className="st-stamp-line">/26</span>
          </div>
        </Reveal>
      </main>
    </div>
  );
}
