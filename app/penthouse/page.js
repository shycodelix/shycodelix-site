import { SKYHOUSE_TITLE, WORLD_TITLE } from "../../lib/penthouse/identity";
import { Suspense } from "react";
import { StandalonePenthouse } from "../../components/penthouse/Penthouse";
import { SITE_URL } from "../../lib/site/canonical";
import styles from "./penthouse.module.css";

const title = `${WORLD_TITLE} · ${SKYHOUSE_TITLE}`;
const description = "Explore an original interactive penthouse with its own Room 07 studio, powered by Avante Engine.";
const path = "/penthouse";
const image = "/og/os.png";

export const metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title,
    description,
    url: path,
    siteName: "shycodelix",
    type: "website",
    locale: "en_PH",
    images: [{ url: image, width: 2400, height: 1260, alt: "shycodelix OS" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Reader mode", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: SKYHOUSE_TITLE, item: `${SITE_URL}${path}` },
      ],
    },
    {
      "@type": "Place",
      name: SKYHOUSE_TITLE,
      description,
      url: `${SITE_URL}${path}`,
    },
  ],
};

export default function PenthousePage() {
  return (
    <main id="content" data-skip-target tabIndex={-1} className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Suspense fallback={<p>Loading {SKYHOUSE_TITLE}…</p>}><StandalonePenthouse /></Suspense>
    </main>
  );
}
