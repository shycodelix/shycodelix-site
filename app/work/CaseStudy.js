import Link from "next/link";
import ClipGallery from "./ClipGallery";
import { caseStudies, caseStudyOrder } from "./case-studies";
import "./case-study.css";

export default function CaseStudy({ slug }) {
  const cs = caseStudies[slug];
  if (!cs) return null;
  const leadWidth = cs.lead.width || 1600;
  const leadHeight = cs.lead.height || Math.round(leadWidth / cs.lead.ar);
  // The next story in reading order, wrapping: the foot of a case study is
  // where a reader who finished one decides whether to read another.
  const at = caseStudyOrder.indexOf(slug);
  const nextSlug = at >= 0 ? caseStudyOrder[(at + 1) % caseStudyOrder.length] : null;
  const next = nextSlug ? caseStudies[nextSlug] : null;
  // One Article per case study, from the record the page already carries: a
  // share card describes the page, and this is the one description a crawler
  // reads without rendering it.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: cs.title,
    description: cs.standfirst,
    url: `https://shy-jble.freemilk.app/work/${cs.slug}`,
    image: `https://shy-jble.freemilk.app${cs.lead.src}`,
    author: { "@type": "Person", name: "shycodelix", url: "https://shy-jble.freemilk.app/" },
    about: cs.tags || [],
    datePublished: (cs.meta.find(([label]) => label === "Year") || [])[1] || "2026",
    // When the copy last changed, not when this page was built: the stamp is
    // read from the content files by `next.config.mjs` at build time.
    dateModified: process.env.CONTENT_STAMP || new Date().toISOString(),
    publisher: { "@type": "Organization", name: "shycodelix", url: "https://shy-jble.freemilk.app/" },
    sameAs: ["https://github.com/shycodelix/shycodelix-site"],
  };
  // The trail the page draws, said to a crawler too: reader → work → story.
  // A study opened from a shared link is two clicks from the reader, and this
  // is the shape that says so rather than leaving a crawler with one page.
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Reader mode", item: "https://shy-jble.freemilk.app/" },
      { "@type": "ListItem", position: 2, name: "Work", item: "https://shy-jble.freemilk.app/work" },
      { "@type": "ListItem", position: 3, name: cs.title, item: `https://shy-jble.freemilk.app/work/${cs.slug}` },
    ],
  };

  return (
    <div id="content" data-skip-target tabIndex={-1} className="cs">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="cs-wrap">
        <nav className="cs-top" aria-label="Breadcrumb">
          <div className="cs-trail">
            <Link className="cs-back" href="/">
              <span aria-hidden="true">←</span> Reader mode
            </Link>
            {/* The index was the one surface a story could not reach: opened
                from a shared link, it had no way back to the other six. */}
            <Link className="cs-back" href="/work">Work</Link>
          </div>
          <span className="cs-mono">Case study · {cs.slug.toUpperCase()}</span>
        </nav>

        <header className="cs-head">
          <h1 className="cs-title">{cs.title}</h1>
          <p className="cs-stand">{cs.standfirst}</p>
          {cs.tags?.length > 0 && (
            <ul className="cs-tag-list" aria-label="Project disciplines">
              {cs.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          )}
          <dl className="cs-meta">
            {cs.meta.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </header>

        <figure className={`cs-lead${cs.lead.ar < 1 ? " cs-lead-portrait" : ""}`} style={{ "--ar": cs.lead.ar }}>
          <img
            src={cs.lead.src}
            srcSet={cs.lead.srcSet}
            sizes="(max-width: 48rem) 100vw, 88vw"
            alt={cs.lead.alt}
            width={leadWidth}
            height={leadHeight}
            decoding="async"
          />
        </figure>

        <div className="cs-body">
          {cs.sections.map((s) => (
            <section key={s.n} className="cs-sec">
              <p className="cs-num cs-mono">{s.n}</p>
              <div className="cs-sec-in">
                <h2>{s.h}</h2>
                {s.p.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {cs.gallery?.length > 0 && (
          <section className="cs-gallery" aria-labelledby="cs-gallery-title">
            <div className="cs-gallery-head">
              <div>
                <p className="cs-mono">Selected frames</p>
                <h2 id="cs-gallery-title">Inside the project archive.</h2>
              </div>
              <p className="cs-gallery-note">Selected visuals from the project archive. Brand marks identify the work and do not imply endorsement.</p>
            </div>
            <div className="cs-photo-grid">
              {cs.gallery.map((photo) => (
                <figure key={photo.src}>
                  <img
                    src={photo.src}
                    srcSet={photo.srcSet}
                    sizes="(max-width: 48rem) 100vw, 50vw"
                    alt={photo.alt}
                    width={photo.width || 1600}
                    height={photo.height || Math.round((photo.width || 1600) / photo.ar)}
                    style={{ aspectRatio: photo.ar, objectFit: photo.ar < 1 ? "contain" : "cover" }}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{photo.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {cs.assets?.length > 0 && (
          <section className="cs-assets" aria-label="Source material">
            <p className="cs-mono">Source material</p>
            <ul>
              {cs.assets.map((asset) => (
                <li key={asset.href}>
                  <a href={asset.href} target="_blank" rel="noreferrer">{asset.label} <span aria-hidden="true">↗</span></a>
                  {asset.note && <p>{asset.note}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <ClipGallery clips={cs.clips || []} label={`${cs.title} clips`} />

        {next && next.slug !== slug && (
          <Link className="cs-next" href={`/work/${next.slug}`}>
            <span className="cs-mono">Next story</span>
            <b>{next.title}</b>
            <em>{next.kicker}</em>
          </Link>
        )}

        <footer className="cs-foot">
          <a className="cs-verify" href={cs.verify.href} target="_blank" rel="noreferrer">
            {cs.verify.label} <span aria-hidden="true">↗</span>
          </a>
          <div className="cs-foot-links">
            <Link href="/">Reader mode</Link>
            <Link href="/os">Creator room</Link>
            <Link href="/links">Links</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
