/**
 * The site's machine-readable index, as the browser reads it.
 *
 * `scripts/content-feed.mjs` writes `public/content.json` during `prebuild`, and
 * `public/feed.xml` and `public/feed.json` beside it. The command palette mounts
 * on every route, so it cannot import `app/work/case-studies.js` to learn the
 * seven story titles: that module is 500-plus lines of copy and would land in
 * every route's JavaScript budget. It reads the generated snapshot instead, when
 * it is opened, and this is the guard between that file and the list it draws.
 *
 * Everything here is pure, so a truncated or reshaped payload becomes an empty
 * index rather than a thrown render, and the behaviour has a test (`npm test`).
 */

export const FEED_PATH = "/content.json";

// Feed discovery for the surfaces a reader subscribes from. Next merges page
// metadata shallowly, so a page that declares its own canonical has to name
// these itself; the type strings are the ones a feed reader looks for.
export const FEED_TYPES = {
  "application/rss+xml": "/feed.xml",
  "application/feed+json": "/feed.json",
};

// A slug is the one field this file trusts for a URL, so it is checked rather
// than pasted into a path: `javascript:` never becomes a link.
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const STORY_LIMIT = 5;
const FEED_LIMIT = 60;
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const isText = (value) => typeof value === "string" && value.trim().length > 0;

/**
 * The generated index, or null when it is not the shape this module promises.
 * Entries that are malformed are dropped one at a time: one bad record should
 * cost the palette that story, not the whole index.
 */
export function readFeed(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.work)) return null;
  const stories = [];
  for (const entry of payload.work.slice(0, FEED_LIMIT)) {
    if (!entry || typeof entry !== "object") continue;
    if (!isText(entry.slug) || !SLUG.test(entry.slug.trim())) continue;
    const slug = entry.slug.trim();
    stories.push({
      slug,
      title: isText(entry.title) ? entry.title.trim() : slug,
      disciplines: Array.isArray(entry.disciplines)
        ? entry.disciplines.filter(isText).map((name) => name.trim()).slice(0, 3)
        : [],
      href: `/work/${slug}`,
    });
  }
  if (!stories.length) return null;
  const stamp = Number.isFinite(Date.parse(String(payload.contentStamp || ""))) ? payload.contentStamp : "";
  return { stories, stamp };
}

/**
 * The stories a query matches, capped: a palette is a short list of answers, not
 * the work index. An empty query matches nothing, because the resting palette is
 * a command list and seven titles before a keystroke is not.
 */
export function storyRows(feed, query, limit = STORY_LIMIT) {
  if (!feed?.stories?.length) return [];
  const words = String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const matches = feed.stories.filter((story) => {
    const record = `${story.title} ${story.disciplines.join(" ")}`.toLowerCase();
    return words.every((word) => record.includes(word));
  });
  return matches.slice(0, Math.max(1, limit));
}

/** How old the snapshot is, in the phrase the reader already uses for the record. */
export function agesAgo(iso, now = Date.now()) {
  const then = Date.parse(String(iso || ""));
  if (!Number.isFinite(then)) return "";
  const delta = Math.max(0, now - then);
  if (delta < MINUTE) return "just now";
  const minutes = Math.round(delta / MINUTE);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(delta / DAY);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.round(months / 12)}y ago`;
}
