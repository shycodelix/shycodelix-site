import { caseStudyOrder } from "./work/case-studies";

// The address the site is published from. It is repeated in app/layout.js, the
// share card's taskbar text and the README; this is the one that a crawler reads.
const host = "https://shy-jble.freemilk.app";

export const dynamic = "force-static";

export default function sitemap() {
  const now = new Date(process.env.CONTENT_STAMP || Date.now());
  const routes = [
    { path: "/", changeFrequency: "monthly", priority: 1 },
    { path: "/work", changeFrequency: "monthly", priority: 0.8 },
    { path: "/os", changeFrequency: "yearly", priority: 0.6 },
    { path: "/os/desktop", changeFrequency: "yearly", priority: 0.6 },
    { path: "/links", changeFrequency: "monthly", priority: 0.7 },
  ].map(({ path, changeFrequency, priority }) => ({
    url: `${host}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));

  // The case studies are the pages worth crawling: they are in reading order,
  // so a new one is one line in `caseStudyOrder` rather than one line here.
  const studies = caseStudyOrder.map((slug) => ({
    url: `${host}/work/${slug}`,
    lastModified: now,
    changeFrequency: "yearly",
    priority: 0.6,
  }));

  return [...routes, ...studies];
}
