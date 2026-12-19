/**
 * Check the content boundary before a build ships it.
 *
 * Every string on this site comes from three hand-written modules — app/data.js,
 * app/videos.js and app/work/case-studies.js — and a static export has no
 * runtime schema to catch a bad one. So the check is here, at the edge the data
 * enters the build: a typo in a photo path, a study missing its OG card, a
 * duplicate Drive id or a section the reader no longer renders fails this, and
 * the numbers a page states stay tied to the record they came from.
 *
 * It reads the modules directly, so it needs no build and no dependencies.
 *
 * Usage:  node scripts/check-content.mjs   (from the repository root)
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
// Resolves the bundler's extensionless imports; shared with scripts/content-feed.mjs.
import "./import-shim.mjs";

const { profile, achievements, photos, experience, avante } = await import("../app/data.js");
const { clips } = await import("../app/videos.js");
const { caseStudies, caseStudyOrder } = await import("../app/work/case-studies.js");
const { instagramFeatured, youTubeRail } = await import("../data/reels.js");
const reels = [...instagramFeatured, ...youTubeRail];
const { READER_SECTIONS } = await import("../components/readerTabs.js");

const root = process.cwd();
const publicFile = (path) => resolve(root, "public", path.replace(/^\/+/, ""));

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isList = (value) => Array.isArray(value) && value.length > 0;

function walk(value, at, visit) {
  if (Array.isArray(value)) {
    value.forEach((entry, i) => walk(entry, `${at}[${i}]`, visit));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) walk(entry, `${at}.${key}`, visit);
    return;
  }
  visit(value, at);
}

/* ---- The person: every outbound link is a real destination, not a label. ---- */
const GROUPS = new Set(["stream", "social", "verified", "support", "other"]);
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email || "")) fail("profile.email", "is not an address");
profile.links?.forEach((link, i) => {
  const at = `profile.links[${i}]`;
  if (!isText(link.label)) fail(at, "has no label");
  if (!GROUPS.has(link.group)) fail(at, `group "${link.group}" is not one of ${[...GROUPS].join(", ")}`);
  if (!/^https:\/\/[^\s]+$/.test(link.href || "")) fail(at, `href "${link.href}" is not an https URL`);
});

/* ---- The record: a result without a date, a role or a source is a claim. ---- */
if (!isList(achievements)) fail("achievements", "is empty");
achievements.forEach((item, i) => {
  const at = `achievements[${i}]`;
  for (const key of ["place", "event", "role", "team", "date"]) {
    if (!isText(item[key])) fail(at, `is missing ${key}`);
  }
  if (!/^https:\/\/[^\s]+$/.test(item.href || "")) fail(at, `href "${item.href}" is not an https URL`);
});
if (!isList(experience)) fail("experience", "is empty");
experience.forEach((job, i) => {
  for (const key of ["org", "role", "period", "type", "desc"]) {
    if (!isText(job[key])) fail(`experience[${i}]`, `is missing ${key}`);
  }
});
if (!isList(avante?.facts)) fail("avante.facts", "is empty");

/* ---- Photographs carry alt text: a picture without one is a hole. ---- */
if (!isList(photos)) fail("photos", "is empty");
photos.forEach((photo, i) => {
  if (!isText(photo.src)) fail(`photos[${i}]`, "has no src");
  if (!isText(photo.alt)) fail(`photos[${i}]`, "has no alt text");
});

/* ---- The archive: ids are unique and shaped like the Drive ids they are. ---- */
const ids = new Set();
if (!isList(clips)) fail("clips", "is empty");
clips.forEach((clip, i) => {
  const at = `clips[${i}]`;
  if (!isText(clip.title) || !isText(clip.month)) fail(at, "needs a title and a month");
  if (!/^[A-Za-z0-9_-]{20,}$/.test(clip.id || "")) fail(at, `id "${clip.id}" is not a Drive file id`);
  if (ids.has(clip.id)) fail(at, `id ${clip.id} is used twice`);
  ids.add(clip.id);
});

/* ---- The reels: platform, id shape, and a title the card can set. ---- */
reels.forEach((reel, i) => {
  const at = `reels[${i}]`;
  if (!["instagram", "youtube"].includes(reel.platform)) fail(at, `platform "${reel.platform}" is not instagram or youtube`);
  if (!isText(reel.title)) fail(at, "has no title");
  const okId = reel.platform === "youtube"
    ? /^[A-Za-z0-9_-]{11}$/.test(reel.id || "")
    : /^[A-Za-z0-9._-]{3,}$/.test(reel.id || "");
  if (!okId) fail(at, `id "${reel.id}" does not match a ${reel.platform} id`);
});


/* ---- The case studies: order, slug and a share card for every one. ---- */
const keys = Object.keys(caseStudies);
if (caseStudyOrder.length !== keys.length) {
  fail("caseStudyOrder", `lists ${caseStudyOrder.length} studies but ${keys.length} exist`);
}
for (const slug of caseStudyOrder) {
  if (!caseStudies[slug]) fail("caseStudyOrder", `"${slug}" has no case study`);
}
for (const [slug, study] of Object.entries(caseStudies)) {
  const at = `caseStudies.${slug}`;
  walk(study, at, (leaf, path) => {
    if (typeof leaf === "string" && /\(fill:\s*numbers\)/i.test(leaf)) {
      fail(path, "contains a public draft metric placeholder");
    }
  });
  if (study.slug !== slug) fail(at, `slug "${study.slug}" does not match its key`);
  if (!isList(study.disciplines)) fail(at, "has no disciplines");
  if (!isText(study.title) || !isText(study.standfirst)) fail(at, "needs a title and a standfirst");
  if (!isList(study.sections)) fail(at, "has no sections");
  study.sections?.forEach((section, i) => {
    if (!isText(section.h) || !isList(section.p)) fail(`${at}.sections[${i}]`, "needs a heading and copy");
  });
  if (!existsSync(publicFile(`/og/${slug}.png`))) {
    fail(at, `has no committed share card at public/og/${slug}.png (run the Share cards workflow)`);
  }
}

/* ---- Every asset path the content names is a file the export will ship. ---- */
const ASSET = /^\/[^\s]+\.(?:avif|webp|png|jpe?g|gif|svg|pdf|mp4|webm|woff2?|ttf)$/i;
const seen = new Set();
let assets = 0;
for (const [label, value] of [
  ["data", { profile, achievements, photos, experience, avante }],
  ["videos", { clips }],
  ["reels", { reels }],
  ["case-studies", { caseStudies }],
]) {
  walk(value, label, (leaf, at) => {
    if (typeof leaf !== "string" || !ASSET.test(leaf) || seen.has(leaf)) return;
    seen.add(leaf);
    assets += 1;
    if (!existsSync(publicFile(leaf))) fail(at, `"${leaf}" is not in public/`);
  });
}

/* ---- The personas the feed promises are the ones the window ships. ----
   `public/content.json` is generated from `lib/llm/bots.js` at prebuild, so it
   is compared against the module rather than trusted: a file written by an
   older build would otherwise let the archive advertise a bot the chat window
   has renamed or dropped. */
const { BOTS } = await import("../lib/llm/bots.js");
const handles = BOTS.map((bot) => bot.handle);
if (new Set(handles).size !== handles.length) fail("assistants", "two personas share a handle");
for (const bot of BOTS) {
  if (!isText(bot.id) || !isText(bot.scope)) fail(`assistants.${bot.id || "?"}`, "a persona needs an id and a scope");
}
const feedFile = publicFile("content.json");
if (existsSync(feedFile)) {
  try {
    const feed = JSON.parse(readFileSync(feedFile, "utf8"));
    const listed = (feed.assistants || []).map((assistant) => assistant.id).join(",");
    if (listed !== BOTS.map((bot) => bot.id).join(",")) {
      fail("content.json", "its assistants are stale — the next build rewrites it from lib/llm/bots.js");
    }
  } catch {
    fail("content.json", "is not readable JSON");
  }
}

/* ---- The reader renders every section its numbering promises. ---- */
const reader = readFileSync(resolve(root, "components/ReaderView.js"), "utf8");
for (const id of Object.keys(READER_SECTIONS)) {
  if (!reader.includes(`id="${id}"`)) fail("readerTabs", `section "${id}" has no element in components/ReaderView.js`);
}

if (problems.length) {
  console.error(`${problems.length} content problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `content ok: ${keys.length} case studies, ${clips.length} clips, ${reels.length} reels, ${photos.length} photos, ` +
  `${achievements.length} results, ${assets} asset paths and ${Object.keys(READER_SECTIONS).length} sections checked`
);
