import MotionField from "../../components/MotionField";
import Link from "next/link";
import CaseVideo from "../../components/CaseVideo";
import ChapterRailSync from "../../components/ChapterRailSync";
import GhostParallax from "../../components/GhostParallax";
import Reveal from "../../components/Reveal";
import { caseStudies, caseStudyOrder } from "./case-studies";
import { rowOf } from "./rows";
import { SITE_URL } from "../../lib/site/canonical";
import { HOME_EMAIL } from "../../lib/home-data";
import "./case-study.css";

/* ---------------------------------------------------------------------------
   CaseStudy — the `/work/<slug>` layout, absorbed from the reference: the
   project title in display type and repeated as a ghost behind it, the small
   code chip `(PM01)`, a `Client` line, one paragraph in plain voice, the tag
   chips, the media, a `next` link to the next project, and the `SHY* /26`
   stamp. A study with no photograph draws a typographic plate rather than
   borrowing another organisation's frame.
   --------------------------------------------------------------------------- */
export default function CaseStudy({ slug }) {
  const cs = caseStudies[slug];
  if (!cs) return null;
  const row = rowOf(slug);
  const code = row?.code || slug.slice(0, 2).toUpperCase() + "01";
  const client = row?.client || (cs.meta.find(([label]) => label === "Client") || [])[1] || "";
  const leadWidth = cs.lead?.width || 1600;
  const leadHeight = cs.lead?.height || Math.round(leadWidth / (cs.lead?.ar || 1.6));

  // The next project in reading order, wrapping: the foot of a case is where a
  // reader who finished one decides whether to read another.
  const at = caseStudyOrder.indexOf(slug);
  const nextSlug = at >= 0 ? caseStudyOrder[(at + 1) % caseStudyOrder.length] : null;
  const next = nextSlug ? caseStudies[nextSlug] : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: cs.title,
    description: cs.standfirst,
    url: `${SITE_URL}/work/${cs.slug}`,
    author: { "@type": "Person", name: "shycodelix", url: `${SITE_URL}/` },
    about: cs.tags || [],
    datePublished: (cs.meta.find(([label]) => label === "Year") || [])[1] || "2026",
    dateModified: process.env.CONTENT_STAMP || new Date().toISOString(),
    publisher: { "@type": "Organization", name: "shycodelix", url: `${SITE_URL}/` },
  };

  // The trail the page draws, said to a crawler too: home → work → story.
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Work", item: `${SITE_URL}/work` },
      { "@type": "ListItem", position: 3, name: cs.title, item: `${SITE_URL}/work/${cs.slug}` },
    ],
  };

  return (
    <div id="content" data-skip-target tabIndex={-1} className="ab-wrap st">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, breadcrumb]) }} />
      <div className="ab-in">
        <p className="st-code">
          <span className="st-code-chip" aria-hidden="true">({code})</span>
          <span className="st-client">Client / {client}</span>
        </p>

        <header className="st-head">
        <MotionField scene="case" />
          <GhostParallax className="st-ghost">{cs.title}</GhostParallax>
          <h1 className="st-title" style={{ viewTransitionName: `case-${cs.slug}` }}>{cs.title}</h1>
          <p className="st-lead">{cs.standfirst}</p>
          <ul className="st-tags" aria-label="Disciplines">
            {(cs.tags || cs.disciplines || []).map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
          <p className="st-pill-row">
            <a className="st-pill" href="#st-body">
              <span className="st-pill-in">
                <span className="st-pill-main">read case study</span>
                <span className="st-pill-alt" aria-hidden="true">yes, there&rsquo;s more</span>
              </span>
            </a>
          </p>
        </header>

        {cs.lead?.video ? (
          <CaseVideo
            src={cs.lead.video}
            poster={cs.lead.src}
            posterWidth={leadWidth}
            posterHeight={leadHeight}
            alt={cs.lead.alt}
          />
        ) : cs.lead ? (
          <figure className={`st-media${cs.lead.ar < 1 ? " st-media-portrait" : ""}`} data-ambient="20" style={{ "--ar": cs.lead.ar }}>
            <img
              src={cs.lead.src}
              srcSet={cs.lead.srcSet}
              sizes="(max-width: 48rem) 100vw, 88vw"
              alt={cs.lead.alt}
              width={leadWidth}
              height={leadHeight}
              style={{ objectPosition: cs.lead.objectPosition || cs.lead.focus || "50% 30%" }}
              decoding="async"
            />
          </figure>
        ) : (
          <figure className="st-plate" aria-label={`${cs.title} — no archive frame on record`}>
            <span className="st-plate-code" aria-hidden="true">{code}</span>
            <figcaption>No archive frame for this project is on record. The page does not borrow one.</figcaption>
          </figure>
        )}

        <dl className="st-meta" aria-label="Project record">
          {cs.meta.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <nav className="st-chapters" aria-label="Case study sections">
          <p className="st-chapters-kicker">In this case</p>
          <ol>
            {cs.sections.map((section) => (
              <li key={section.n}>
                <a href={`#st-sec-${section.n}`}>
                  <span className="st-chapters-n">({section.n})</span>
                  <span className="st-chapters-label">{section.h}</span>
                </a>
              </li>
            ))}
          </ol>
          <ChapterRailSync sections={cs.sections.map((section) => section.n)} />
        </nav>

        <div className="st-body" id="st-body">
          {cs.sections.map((section) => (
            <Reveal as="section" key={section.n} id={`st-sec-${section.n}`} className="st-sec" tabIndex={-1}>
              <p className="st-num" aria-hidden="true">({section.n})</p>
              <div className="st-sec-in">
                <h2>{section.h}</h2>
                {section.p.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </Reveal>
          ))}
        </div>

        {cs.gallery?.length > 0 && (
          <section className="st-gallery st-gallery-collage" aria-labelledby="st-gallery-title">
            <h2 id="st-gallery-title" className="ed-head">frames<span className="ed-star" aria-hidden="true">*</span></h2>
            <p className="ed-note">* From the project archive. Brand marks identify the work and do not imply endorsement.</p>
            <div className="st-grid st-collage">
              {cs.gallery.map((photo, index) => (
                <Reveal as="figure" key={photo.src} delay={Math.min(index, 4) * 70} data-ambient="16">
                  <span className="st-collage-n" aria-hidden="true">({String(index + 1).padStart(2, "0")})</span>
                  <img
                    src={photo.src}
                    srcSet={photo.srcSet}
                    sizes="(max-width: 56rem) 100vw, 50vw"
                    alt={photo.alt}
                    width={photo.width || 1600}
                    height={photo.height || Math.round((photo.width || 1600) / photo.ar)}
                    style={{ aspectRatio: photo.ar, objectFit: "cover", objectPosition: photo.focus || "50% 30%" }}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{photo.caption}</figcaption>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {next && next.slug !== slug && (
          <Link className="st-next" href={`/work/${next.slug}/`}>
            <span className="st-next-key">next / <b>{next.title}</b></span>
            <em>{next.kicker}</em>
          </Link>
        )}

        <p className="ed-note" style={{ marginTop: "2rem" }}>
          <a data-cta="primary" href={`mailto:${HOME_EMAIL}?subject=Let%27s%20work%20together`}>start a project — {HOME_EMAIL}</a>
        </p>

        <footer className="cs-foot">
          {cs.verify && (
            <a className="cs-verify" href={cs.verify.href} target="_blank" rel="noreferrer">
              {cs.verify.label} <span aria-hidden="true">↗</span>
            </a>
          )}
          <div className="cs-foot-links">
            <Link href="/work">All work</Link>
            <a href="#content">Back to top ↑</a>
            <Link href="/">Reader mode</Link>
            <Link href="/os/desktop">Desktop</Link>
            <Link href="/links">Links</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
