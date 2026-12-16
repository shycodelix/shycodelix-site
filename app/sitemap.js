import { caseStudyOrder } from "./work/case-studies";
import { SITE_URL } from "../lib/site/canonical";

// The address the site is published from, read from the one canonical module.
const host = SITE_URL;

export const dynamic = "force-static";

export default function sitemap() {
  // The newest content edit, not the moment of the build: `CONTENT_STAMP` is the
  // same value the reader prints under its footer, computed in next.config.mjs
  // from the content modules' mtimes. Fall back safely if it is unset or invalid.
  const stamp = new Date(process.env.CONTENT_STAMP || "");
  const now = Number.isNaN(stamp.getTime()) ? new Date() : stamp;
  const routes = [
    { path: "/", changeFrequency: "monthly", priority: 1 },
    { path: "/work", changeFrequency: "monthly", priority: 0.8 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/play", changeFrequency: "yearly", priority: 0.7 },
    { path: "/os/desktop", changeFrequency: "yearly", priority: 0.6 },
    { path: "/room", changeFrequency: "yearly", priority: 0.6 },
    { path: "/links", changeFrequency: "monthly", priority: 0.7 },
    { path: "/changelog", changeFrequency: "weekly", priority: 0.5 },
    // No /os entry: the world has no door but AVANTE_OPEN_WORLD.EXE on the
    // desktop, so a direct world URL lands on the desktop with it closed.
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
