import MotionField from "../../components/MotionField";
import CreatorStatement from "../../components/CreatorStatement";
import Reveal from "../../components/Reveal";
import RouteEnter from "../../components/RouteEnter";
import { archive } from "../data";
import { emptySlots, pillars, profileLine, socialLinks, timeline } from "../../data/resume";
import { FEED_TYPES } from "../../lib/feed";
import { SITE_URL } from "../../lib/site/canonical";

const description =
  "Adam B. Aseniero, also Andrew Raphael — video editor, creator talent manager and content creator in Mandaue City and Cebu City, Philippines. The dated record, three lanes and the portraits.";

export const metadata = {
  title: "About",
  description,
  alternates: { canonical: "/about", types: FEED_TYPES },
  openGraph: {
    title: "About — Adam B. Aseniero",
    description,
    url: "/about",
    siteName: "shycodelix",
    type: "profile",
    locale: "en_PH",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "shycodelix OS" }],
  },
  twitter: { card: "summary_large_image", title: "About — Adam B. Aseniero", description, images: ["/opengraph-image.png"] },
};

// The portraits the archive verifies are him, at the resolution the repo holds
// them: one img each, no declared size, so no pixel is upscaled past its file.
const PORTRAITS = archive.me.filter((photo) => photo.src !== "/photos/main.jpg");

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Adam B. Aseniero",
    alternateName: ["Andrew Raphael", "shycodelix"],
    jobTitle: "Video editor, creator talent manager, content creator",
    email: `mailto:${profileLine.email}`,
    url: `${SITE_URL}/about`,
    address: { "@type": "PostalAddress", addressLocality: "Cebu City", addressRegion: "Cebu", addressCountry: "PH" },
    worksFor: { "@type": "Organization", name: "Avante Esports" },
    sameAs: socialLinks.map(([, href]) => href),
  };

  // The trail the page draws, said to a crawler too: home → about.
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "About", item: `${SITE_URL}/about` },
    ],
  };

  return (
    <RouteEnter>
    <div id="content" data-skip-target tabIndex={-1} className="ab-wrap">
        <MotionField scene="about" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, breadcrumb]) }} />
      <div className="ab-in">
        <CreatorStatement
          rows={[["Hi,"], ["I'm"], ["Adam."]]}
          note="Video editor, creator talent manager and content creator. I cut short and long form that keeps people watching, run rosters end to end, and host and multistream my own feed."
        />

        <ul className="ab-profile">
          {profileLine.names.map((name) => <li key={name}>{name}</li>)}
          {profileLine.places.map((place) => <li key={place}>{place}</li>)}
          <li><a href={`mailto:${profileLine.email}`}>{profileLine.email}</a></li>
          {socialLinks.map(([label, href]) => (
            <li key={label}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>
          ))}
        </ul>
        <p className="ab-also">also at <a href="mailto:shycodelix@gmail.com">shycodelix@gmail.com</a></p>

        <section className="ed-sec ab-glance" id="glance" aria-labelledby="ab-glance-h">
          <h2 className="ed-head" id="ab-glance-h">at a glance<span className="ed-star" aria-hidden="true">*</span></h2>
          <dl className="ab-index">
            <Reveal className="ab-index-row"><dt>base</dt><dd>Mandaue City and Cebu City, Philippines</dd></Reveal>
            <Reveal className="ab-index-row" delay={60}><dt>work</dt><dd>Video editing, creator talent management, hosting and multistreaming</dd></Reveal>
            <Reveal className="ab-index-row" delay={120}><dt>team</dt><dd>Avante Esports, with roster and content work end to end</dd></Reveal>
          </dl>
          <p className="ed-note">* Three lines, no badge wall, nothing linked out.</p>
        </section>

        <section className="ed-sec" id="lanes">
          <h2 className="ed-head">three lanes<span className="ed-star" aria-hidden="true">*</span></h2>
          <p className="ed-note">* One person, three lanes, one standard: the work ships and it holds.</p>
          <div className="ab-pillars">
            {pillars.map((pillar, index) => (
              <Reveal className="ab-pillar" key={pillar.n} delay={index * 70}>
                <p className="ab-pillar-n" aria-hidden="true">({pillar.n})</p>
                <h3>{pillar.label}</h3>
                <p>{pillar.body}</p>
              </Reveal>
            ))}
          </div>
          <ul className="ab-slots" aria-hidden="true">
            {emptySlots.map((slot) => <li key={slot}>({slot})</li>)}
          </ul>
        </section>

        <section className="ed-sec" id="record">
          <h2 className="ed-head">the record<span className="ed-star" aria-hidden="true">*</span></h2>
          <p className="ed-note">* Titles and dates as they were given. Two roles carry no date because the record holds none.</p>
          <ol className="ab-dates">
            {timeline.map(([org, role, period], index) => (
              <Reveal as="li" className="ab-date" key={`${org}-${role}`} delay={Math.min(index, 6) * 40}>
                <span className="ab-when">{period || "—"}</span>
                <span className="ab-what">
                  <b>{role}</b>
                  <span>{org}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </section>

        <section className="ed-sec" id="portraits">
          <h2 className="ed-head">portraits<span className="ed-star" aria-hidden="true">*</span></h2>
          <p className="ed-note">* Served at the resolution the archive holds — nothing upscaled, nothing stretched.</p>
          <div className="ab-shots" data-ambient="18">
            {PORTRAITS.map((photo, index) => (
              <Reveal as="figure" key={photo.src} delay={index * 60} style={{ margin: 0 }}>
                <img
                  src={photo.src}
                  srcSet={photo.srcSet}
                  sizes={photo.srcSet ? "(max-width: 48rem) 100vw, 30vw" : undefined}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading="lazy"
                  style={{ objectPosition: photo.focus || "50% 25%" }}
                />
                <figcaption className="ab-when">{photo.label} · {photo.note}</figcaption>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="ab-close" data-ambient="10">
          <p>got a project in mind?</p>
          <a href={`mailto:${profileLine.email}`} data-cta="primary">let&rsquo;s talk — {profileLine.email}</a>
        </section>

        <footer className="ab-foot" aria-label="About sections">
          <p className="ab-foot-mark" aria-hidden="true">Adam<span className="ed-star">*</span></p>
          <nav className="ab-foot-nav" aria-label="On this page">
            <a href="#glance">glance</a>
            <a href="#lanes">lanes</a>
            <a href="#record">record</a>
            <a href="#portraits">portraits</a>
          </nav>
          <p className="ab-foot-note">Adam B. Aseniero · Cebu City, Philippines · <a href={`mailto:${profileLine.email}`}>{profileLine.email}</a></p>
        </footer>
      </div>
    </div>
    </RouteEnter>
  );
}
