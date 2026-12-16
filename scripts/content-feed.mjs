/**
 * The site's content, as one machine-readable file.
 *
 * Every string on this site lives in hand-written modules that the bundler reads.
 * Anything else that wants the record — a revalidation job, a monitor, a script
 * that checks a link — would otherwise have to parse a `.js` module or scrape
 * the HTML. This writes the same facts to `public/content.json`, which the export
 * ships beside the pages and the deployed Worker answers at `/content.json`.
 *
 * It is generated, never committed: `npm run build` writes it in `prebuild`, and
 * the file is in `.gitignore`, so the one source of truth stays `app/data.js`,
 * `app/videos.js` and `app/work/case-studies.js`.
 *
 * Usage:  node scripts/content-feed.mjs   (npm runs this before `next build`)
 */
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import "./import-shim.mjs";
import { SITE_URL } from "../lib/site/canonical.js";

const { profile, lookingFor, capabilities, achievements, experience, avante } = await import("../app/data.js");
const { clips } = await import("../app/videos.js");
const { caseStudies, caseStudyOrder } = await import("../app/work/case-studies.js");
const { BOTS } = await import("../lib/llm/bots.js");

// The same files, and the same rule, as `contentStamp()` in next.config.mjs: the
// newest content edit, not the moment of the build.
function contentStamp() {
  const files = ["app/data.js", "app/videos.js", "app/reader.js", "app/work/case-studies.js"];
  let newest = 0;
  for (const file of files) {
    try {
      newest = Math.max(newest, statSync(file).mtimeMs);
    } catch {}
  }
  return new Date(newest || Date.now()).toISOString();
}

const feed = {
  site: "shycodelix",
  canonical: SITE_URL,
  contentStamp: contentStamp(),
  person: {
    name: profile.name,
    tag: profile.tag,
    email: profile.email,
    status: profile.status,
    country: profile.country,
    bio: profile.bio,
    source: profile.source,
  },
  lookingFor,
  capabilities,
  achievements: achievements.map(({ place, event, role, team, date, note }) => ({ place, event, role, team, date, note })),
  experience,
  avante: {
    tagline: avante.tagline,
    role: avante.role,
    motto: avante.motto,
    facts: avante.facts,
    links: avante.links,
  },
  work: caseStudyOrder.map((slug) => {
    const study = caseStudies[slug];
    return {
      slug,
      title: study?.title || slug,
      summary: study?.standfirst || "",
      disciplines: study?.disciplines || [],
      url: `${SITE_URL}/work/${slug}`,
    };
  }),
  // The chat window's personas, as data. The archive and the window are written
  // from one list, so neither can claim a bot the other has not got, and the
  // scope each one is locked to travels with it.
  assistants: BOTS.map(({ id, name, handle, tag, scope }) => ({ id, name, handle, tag, scope, free: true })),
  archive: {
    count: clips.length,
    // Newest first, the order the archive is kept in. The Drive id is the whole
    // record: nothing is downloaded or mirrored.
    clips: clips.map(({ id, title, month }) => ({ id, title, month })),
  },
};

mkdirSync("public", { recursive: true });
writeFileSync("public/content.json", `${JSON.stringify(feed, null, 2)}\n`);

/* ---- The same record as a feed ---------------------------------------------
   Two formats, one order: RSS 2.0 for the readers that still ask for it, and
   JSON Feed for the ones that would rather have the object. Both are written
   here rather than kept by hand, so a new case study is one line in
   `caseStudyOrder` and appears in all three files. Both are gitignored: the
   build writes them, and the repository carries the records, not the copies.
   ---------------------------------------------------------------------------- */
const CANONICAL = feed.canonical;
const DESCRIPTION =
  "Case studies in event operations, esports production and creator campaigns, in reading order.";
const escapeXml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
const rfc822 = (iso) => new Date(Date.parse(iso) || Date.now()).toUTCString();

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>shycodelix — selected work</title>
    <link>${CANONICAL}/work</link>
    <description>${escapeXml(DESCRIPTION)}</description>
    <language>en-ph</language>
${feed.assistants.map((assistant) => `    <category>${escapeXml(assistant.handle)}</category>`).join("\n")}
    <lastBuildDate>${rfc822(feed.contentStamp)}</lastBuildDate>
    <atom:link href="${CANONICAL}/feed.xml" rel="self" type="application/rss+xml" />
${feed.work
  .map(
    (study) => `    <item>
      <title>${escapeXml(study.title)}</title>
      <link>${escapeXml(study.url)}</link>
      <guid isPermaLink="true">${escapeXml(study.url)}</guid>
      <pubDate>${rfc822(feed.contentStamp)}</pubDate>
      <description>${escapeXml(study.summary)}</description>${study.disciplines
        .map((name) => `\n      <category>${escapeXml(name)}</category>`)
        .join("")}
    </item>`
  )
  .join("\n")}
  </channel>
</rss>
`;

const jsonFeed = {
  version: "https://jsonfeed.org/version/1.1",
  title: "shycodelix — selected work",
  home_page_url: `${CANONICAL}/work`,
  feed_url: `${CANONICAL}/feed.json`,
  description: DESCRIPTION,
  language: "en-PH",
  // The personas are the one part of the site that talks back, so the feed
  // names them: JSON Feed's own `authors` block for a reader that follows the
  // spec, and an extension key for one that wants the id and the scope each of
  // them is locked to. Both are written from `BOTS`, so neither can list a
  // persona the chat window has not got.
  authors: feed.assistants.map((assistant) => ({ name: assistant.handle, url: CANONICAL + "/os/desktop/?win=freemilk" })),
  assistants: feed.assistants.map(({ id, handle, scope }) => ({ id, handle, scope })),
  items: feed.work.map((study) => ({
    id: study.url,
    url: study.url,
    title: study.title,
    summary: study.summary,
    date_modified: feed.contentStamp,
    tags: study.disciplines,
  })),
};

writeFileSync("public/feed.xml", rss);
writeFileSync("public/feed.json", `${JSON.stringify(jsonFeed, null, 2)}\n`);

console.log(
  `content feed: public/content.json, public/feed.xml and public/feed.json ` +
  `(${feed.work.length} case studies, ${feed.archive.count} clips, stamp ${feed.contentStamp})`
);
