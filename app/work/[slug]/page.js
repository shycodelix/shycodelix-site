import CaseStudy from "../CaseStudy";
import RouteEnter from "../../../components/RouteEnter";
import { caseStudies, caseStudyOrder } from "../case-studies";
import { rowOf } from "../rows";
import { FEED_TYPES } from "../../../lib/feed";

/* One route for every study rather than a folder each: the layout is the same
   on all of them, and a folder per slug was fifteen copies of the same eight
   lines of metadata waiting to drift apart. The export still writes
   `out/work/<slug>/index.html` for every slug in the order the index lists. */

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudyOrder.filter((slug) => caseStudies[slug]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  // Next 16 hands `params` in as a promise: reading it synchronously gave an
  // undefined slug, so every case page fell back to the layout's metadata and
  // shipped without its own canonical or share card.
  const { slug } = await params;
  const cs = caseStudies[slug];
  const row = rowOf(slug);
  if (!cs) return { title: "Work" };
  const description = cs.standfirst;
  const path = `/work/${cs.slug}`;
  return {
    title: cs.title,
    description,
    alternates: { canonical: path, types: FEED_TYPES },
    openGraph: {
      title: `${cs.title} — case study`,
      description,
      url: path,
      siteName: "shycodelix",
      type: "article",
      locale: "en_PH",
      images: [{ url: `/og/${cs.slug}.png`, width: 1200, height: 630, alt: `${cs.title} — ${row?.client || "case study"}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${cs.title} — case study`,
      description,
      images: [`/og/${cs.slug}.png`],
    },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  return (
    <RouteEnter>
      <CaseStudy slug={slug} />
    </RouteEnter>
  );
}
