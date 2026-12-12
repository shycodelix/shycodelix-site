import Link from "next/link";
import CaseStudyList from "./CaseStudyList";
import Freshness from "../../components/Freshness";
import { FEED_TYPES } from "../../lib/feed";
import { caseStudies, caseStudyOrder } from "./case-studies";
import "./case-study.css";

const description =
  "Selected case studies across live events, esports operations and creator campaigns: Red Bull Wings Cup, PUBG Mobile Esports, lilith, BOOM Esports, shycodelix-site and Avante.";

// The index is a collection, not a story: an ItemList says what it holds, in the
// order the page shows it, rather than an Article that pretends to be one.
const list = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Selected work",
  description,
  url: "https://shy-jble.freemilk.app/work",
  numberOfItems: caseStudyOrder.length,
  itemListElement: caseStudyOrder.map((slug, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: caseStudies[slug]?.title || slug,
    url: `https://shy-jble.freemilk.app/work/${slug}`,
  })),
};
// The index is one stop from the reader, and says so the way every study does.
const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Reader mode", item: "https://shy-jble.freemilk.app/" },
    { "@type": "ListItem", position: 2, name: "Work", item: "https://shy-jble.freemilk.app/work" },
  ],
};

export const metadata = {
  title: "Work",
  description,
  alternates: { canonical: "/work", types: FEED_TYPES },
  openGraph: {
    title: "Work — case studies",
    description,
    url: "/work",
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
    images: [{ url: "/og/work.png", width: 1200, height: 630, alt: "Selected work — seven case studies in reading order" }],
  },
  twitter: { card: "summary_large_image", title: "Work — case studies", description, images: ["/og/work.png"] },
};

export default function Page() {
  return (
    <div id="content" data-skip-target tabIndex={-1} className="cs">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([list, breadcrumb]) }} />
      <div className="cs-wrap">
        <nav className="cs-top" aria-label="Work">
          <Link className="cs-back" href="/">
            <span aria-hidden="true">←</span> Reader mode
          </Link>
          <span className="cs-mono">Work · {caseStudyOrder.length} case studies</span>
        </nav>

        <header className="cs-head">
          <h1 className="cs-title">Selected work</h1>
          <p className="cs-stand">
            Event operations, global short-form campaigns and creator edits, alongside the team and
            production work behind them.
          </p>
          {/* The same build stamp the studies carry, on the index that lists
              them: a reader deciding whether the record is current should not
              have to open a story to find out. */}
          <Freshness className="cs-fresh" />
        </header>

        <CaseStudyList />

        <footer className="cs-foot">
          <Link className="cs-verify" href="/">
            Back to the reader <span aria-hidden="true">↗</span>
          </Link>
          <div className="cs-foot-links">
            <Link href="/">Reader mode</Link>
            <Link href="/os/desktop">Desktop</Link>
            <Link href="/links">Links</Link>
            <a href="/feed.xml">RSS feed</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
