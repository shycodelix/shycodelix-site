import MotionField from "../../components/MotionField";
import WorkIndex from "./WorkIndex";
import RouteEnter from "../../components/RouteEnter";
import { WORK_ROWS } from "./rows";
import { FEED_TYPES } from "../../lib/feed";
import { SITE_URL } from "../../lib/site/canonical";
import "./case-study.css";

const description =
  "Selected work across video edits, talent management, creator drops and live events: PUBG Mobile Esports, AcadArena, Abaddon, BOOM, Lionne, Polaris, Avante, Drippy Lab, Glitch Agency, AXA, the Streamer Room and Desktop OS build, clipfarm, and the personal Reels and Shorts.";

// The index is a collection, not a story: an ItemList says what it holds, in the
// order the page shows it, rather than an Article that pretends to be one.
const list = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Selected work",
  description,
  url: `${SITE_URL}/work`,
  numberOfItems: WORK_ROWS.length,
  itemListElement: WORK_ROWS.map((row, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: row.name,
    url: `${SITE_URL}/work/${row.slug}`,
  })),
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Work", item: `${SITE_URL}/work` },
  ],
};

export const metadata = {
  title: "Work",
  description,
  alternates: { canonical: "/work", types: FEED_TYPES },
  openGraph: {
    title: "Work — selected work",
    description,
    url: "/work",
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
    images: [{ url: "/og/work.png", width: 1200, height: 630, alt: "Selected work — the index, in reading order" }],
  },
  twitter: { card: "summary_large_image", title: "Work — selected work", description, images: ["/og/work.png"] },
};

export default function Page() {
  return (
    <RouteEnter>
    <div id="content" data-skip-target tabIndex={-1} className="ab-wrap">
        <MotionField scene="work" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([list, breadcrumb]) }} />
      <div className="ab-in">
        <h1 className="ed-head" data-ambient="14">
          <span aria-hidden="true">*</span> selected works
        </h1>
        <p className="ed-note">
          * Every row is a project from the record, with the client under it and the lanes it belongs to.
          Filter by lane, or read the whole list.
        </p>
        <WorkIndex />
      </div>
    </div>
    </RouteEnter>
  );
}
