import Penthouse from "../../components/penthouse/Penthouse";
import { SITE_URL } from "../../lib/site/canonical";
import styles from "./penthouse.module.css";

const description = "Explore an original interactive penthouse with its own Room 07 studio, powered by Avante Engine.";

export const metadata = {
  title: "Kanda Skyhouse · Avante Open World",
  description,
  alternates: { canonical: "/penthouse" },
  openGraph: {
    title: "Kanda Skyhouse · Avante Open World",
    description,
    url: "/penthouse",
    siteName: "shycodelix",
    type: "website",
    locale: "en_PH",
    images: [{ url: "/og/os.png", width: 1200, height: 630, alt: "Kanda Skyhouse — Avante Open World penthouse" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kanda Skyhouse · Avante Open World",
    description,
    images: ["/og/os.png"],
  },
};

// The penthouse is one stop past the reader: the trail the rail draws, in order.
const breadcrumb = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Reader mode", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Kanda Skyhouse", item: `${SITE_URL}/penthouse` },
      ],
    },
    {
      "@type": "Place",
      name: "Kanda Skyhouse — Avante Open World",
      description,
      url: `${SITE_URL}/penthouse`,
    },
  ],
};

export default function PenthousePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <main id="content" data-skip-target tabIndex={-1} className={styles.page}><Penthouse /></main>
    </>
  );
}
