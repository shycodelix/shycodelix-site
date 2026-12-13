import SmoothScroll from "../../components/SmoothScroll";
import Reader from "../reader";
import "./reader.css";
import { FEED_TYPES } from "../../lib/feed";

// The long-form reader keeps its own address now that the creator home leads
// the site. Every content gate still reads app/reader.js where it lives.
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
    type: "profile",
    images: [{ url: "/og/shycodelix-site.png", width: 1200, height: 630, alt: "shycodelix — esports operations, production and content" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "shycodelix — esports operations, production and content",
    description:
      "Nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
    images: ["/og/shycodelix-site.png"],
  },
};

// One stop from the home, in the same trail shape as every other page.
const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "shycodelix", item: "https://shy-jble.freemilk.app/" },
    { "@type": "ListItem", position: 2, name: "The reader", item: "https://shy-jble.freemilk.app/reader-mode" },
  ],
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
