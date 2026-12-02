import CreatorRoom from "../../components/CreatorRoom";
import "../creator-room.css";

export const metadata = {
  title: "Creator room",
  description:
    "shycodelix's creator room: a desk, a live monitor running the Pixels-3 stream package with the PNGTuber model, a chat rail and a playable aim trainer.",
  alternates: { canonical: "/os" },
  openGraph: {
    title: "Creator room — the lab",
    description:
      "The desk, the live monitor running the Pixels-3 stream package, the chat rail and the aim trainer.",
    url: "/os",
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
    images: [{ url: "/og/shycodelix-site.png", width: 1200, height: 630, alt: "The creator room — a shycodelix case study" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Creator room — the lab",
    description: "The desk, the live monitor, the chat rail and the aim trainer.",
    images: ["/og/shycodelix-site.png"],
  },
};

// The room is one stop past the reader, and this says so to a crawler: the same
// trail the rail draws, in the same order.
const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Reader mode", item: "https://shy-jble.freemilk.app/" },
    { "@type": "ListItem", position: 2, name: "Creator room", item: "https://shy-jble.freemilk.app/os" },
  ],
};

export default function Lab() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <CreatorRoom />
    </>
  );
}
