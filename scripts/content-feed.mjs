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

const { profile, lookingFor, capabilities, achievements, experience, avante } = await import("../app/data.js");
const { clips } = await import("../app/videos.js");
const { caseStudies, caseStudyOrder } = await import("../app/work/case-studies.js");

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
  canonical: "https://shy-jble.freemilk.app",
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
      disciplines: study?.disciplines || [],
      url: `https://shy-jble.freemilk.app/work/${slug}`,
    };
  }),
  archive: {
    count: clips.length,
    // Newest first, the order the archive is kept in. The Drive id is the whole
    // record: nothing is downloaded or mirrored.
    clips: clips.map(({ id, title, month }) => ({ id, title, month })),
  },
};

mkdirSync("public", { recursive: true });
writeFileSync("public/content.json", `${JSON.stringify(feed, null, 2)}\n`);

console.log(
  `content feed: public/content.json (${feed.work.length} case studies, ${feed.archive.count} clips, stamp ${feed.contentStamp})`
);
