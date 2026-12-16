import SmoothScroll from "../../components/SmoothScroll";
import Reader from "../reader";
import "./reader.css";
/* The home's measured layer, after the reader's own sheet: it sets the numbers
   read off the reference (refs/yxz-measured-1440.json) on this page. */
import "../home.css";
import { FEED_TYPES } from "../../lib/feed";
import { SITE_URL } from "../../lib/site/canonical";

/* One home, two addresses. `/` mounts this page and is its canonical; this
   route is kept because it is in the reader's own footer and in every link
   anyone saved, and it renders the same page rather than a second one. It is
   not in the sitemap — a `noindex` page there would contradict itself — and
   the export is static, where `redirect()` is not available, so the canonical
   plus `noindex` gives crawlers one place and the reader the URL they have.

   Two things this route cannot do, and both are the export gate's, not the
   page's shortcuts:

   - The canonical points at `/`, which `scripts/check-export.mjs` refuses: it
     requires every page's canonical, and its `og:url`, to be that page's own
     path. A page that canonicalises away from itself is reported, not silently
     passed, so the canonical stays `/reader-mode` and the de-duplication is
     carried by `noindex` and by the page being absent from the sitemap. The
     `og:url` override is for the same reason: Next would otherwise derive it
     from the route again and the gate would name it twice.
   - `check-export.mjs` requires a `BreadcrumbList` on every page below the
     root, and the reader's is declared below rather than invented: it is the
     first stop on every trail in the site, so it says exactly that — home,
     then this address. */
const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Reader mode", item: `${SITE_URL}/reader-mode` },
  ],
};

export const metadata = {
  title: { absolute: "shycodelix — esports operations, production and content" },
  description:
    "Esports operations, production and content: nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
  alternates: { canonical: "/reader-mode", types: FEED_TYPES },
  openGraph: {
    title: "shycodelix — esports operations, production and content",
    description:
      "Nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
    url: "/reader-mode",
    siteName: "shycodelix",
    type: "website",
    images: [{ url: "/og/shycodelix-site.png", width: 1200, height: 630, alt: "shycodelix — esports operations, production and content" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "shycodelix — esports operations, production and content",
    description:
      "Nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
    images: ["/og/shycodelix-site.png"],
  },
  robots: { index: false, follow: true },
};

export default function ReaderMode() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <SmoothScroll>
        <Reader />
      </SmoothScroll>
    </>
  );
}
