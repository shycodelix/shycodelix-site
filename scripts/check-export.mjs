/**
 * Check the static export is whole before it becomes a mirror.
 *
 * A static deploy fails in three ways this can see. The HTML arrives from one
 * build and the chunk it asks for is from another, so the page shows Next's
 * "Application error" screen. An internal link points at a route the export no
 * longer has — a removed page leaves a dead link, and `next build` never says
 * so. And a page ends up with two `<h1>`s, which is the landmark a screen
 * reader navigates by, made ambiguous.
 *
 * So: every HTML file in `out` is read, every chunk and stylesheet it asks for
 * is looked up on disk, every internal `href` is resolved to the file that
 * should serve it, and the headings are counted. Exits non-zero on any of the
 * three, so it can gate a push.
 *
 * Usage:  node scripts/check-export.mjs [out]   (default: ./out)
 */
import { readFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, resolve, sep } from "node:path";
import { SITE_URL } from "../lib/site/canonical.js";

const ROOT = resolve(process.argv[2] || "out");
const REF = /["(](\/_next\/static\/[^"')]+\.(?:js|css|woff2?|ttf))["')\s]/g;
const LINK = /href="(\/[^"#?]*)(?:[#?][^"]*)?"/g;
const HEADING = /<h1[\s>]/g;
// A picture is a file like a chunk: an `<img>` that asks for a path the export
// has not got is a hole in the page, and only the export can see it.
const IMAGE = /<img\b[^>]*\ssrc="([^"]+)"/g;
const SRCSET = /<img\b[^>]*\ssrcset="([^"]+)"/g;
const META_OR_LINK = /<(?:meta|link)\b[^>]*>/gi;
const CANONICAL_HOST = SITE_URL;

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] || "";
}

function tagsFor(html, name, value) {
  return [...html.matchAll(META_OR_LINK)].map(([tag]) => tag).filter((tag) => attribute(tag, name) === value);
}

// A route is served as a file: `/` is index.html, `/work/avante/` is a folder
// with its own index, and a plain file such as `/resume.pdf` is itself.
function targetsOf(href) {
  const clean = href.split("#")[0].split("?")[0];
  if (clean === "/" || !clean) return [join(ROOT, "index.html")];
  const path = clean.replace(/^\//, "").replace(/\/+$/, "");
  return [join(ROOT, path, "index.html"), join(ROOT, `${path}.html`), join(ROOT, path)];
}

function pagePath(file) {
  if (file === "index.html") return "/";
  const path = file.replace(/\/index\.html$/, "").replace(/\.html$/, "");
  return `/${path}`.replace(/\/{2,}/g, "/");
}

function normalizedPath(path) {
  const clean = `/${path.split("/").filter(Boolean).join("/")}`;
  return clean || "/";
}

function requiredStructuredTypes(route) {
  if (route === "/") return ["Person"];
  if (route === "/links" || route === "/os" || route === "/penthouse") return ["BreadcrumbList"];
  if (route === "/work") return ["ItemList", "BreadcrumbList"];
  if (route === "/os/desktop") return ["WebApplication", "BreadcrumbList"];
  if (route.startsWith("/work/")) return ["Article", "BreadcrumbList"];
  return [];
}

function collectStructuredTypes(value, types) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectStructuredTypes(item, types));
  } else if (value && typeof value === "object") {
    const type = value["@type"];
    if (typeof type === "string") types.add(type);
    else if (Array.isArray(type)) type.forEach((item) => types.add(item));
    if (value["@graph"]) collectStructuredTypes(value["@graph"], types);
  }
}

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

async function cssFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await cssFiles(full)));
    else if (entry.name.endsWith(".css")) out.push(full);
  }
  return out;
}

const shareCardCache = new Map();
async function shareCardIssue(pathname) {
  if (!pathname.toLowerCase().endsWith(".png")) return "";
  if (!shareCardCache.has(pathname)) {
    const file = join(ROOT, pathname.replace(/^\//, ""));
    const result = (async () => {
      const bytes = await readFile(file).catch(() => null);
      if (!bytes) return "";
      const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
      if (bytes.length < 24 || !bytes.subarray(0, 8).equals(png)) return "not a PNG";
      const width = bytes.readUInt32BE(16);
      const height = bytes.readUInt32BE(20);
      // Cards are cut at 2× the 1200×630 share box so a 2× display gets native
      // pixels. Both sizes are valid; anything else is not a share card.
      const ok = (width === 2400 && height === 1260) || (width === 1200 && height === 630);
      return ok ? "" : `${width}×${height}, expected 2400×1260 (or 1200×630)`;
    })();
    shareCardCache.set(pathname, result);
  }
  return shareCardCache.get(pathname);
}

const info = await stat(ROOT).catch(() => null);
if (!info?.isDirectory()) {
  console.error(`No export at ${ROOT}. Run "npm run build" first.`);
  process.exit(1);
}

const pages = await htmlFiles(ROOT);
if (!pages.length) {
  console.error(`No HTML in ${ROOT}. Did the export run?`);
  process.exit(1);
}

const missingChunks = new Map();
const deadLinks = new Map();
const doubleHeadings = new Map();
const missingStructured = new Map();
const missingImages = new Map();
const badShareImages = new Map();
const badMetadata = new Map();
const missingSkip = new Map();

for (const page of pages) {
  const html = await readFile(page, "utf8");
  const at = page.slice(ROOT.length + 1);

  for (const [, ref] of html.matchAll(REF)) {
    if (existsSync(join(ROOT, ref))) continue;
    if (!missingChunks.has(at)) missingChunks.set(at, []);
    missingChunks.get(at).push(ref);
  }

  for (const [, href] of html.matchAll(LINK)) {
    if (targetsOf(href).some((file) => existsSync(file))) continue;
    if (!deadLinks.has(at)) deadLinks.set(at, []);
    deadLinks.get(at).push(href);
  }

  const headings = [...html.matchAll(HEADING)].length;
  if (headings > 1) doubleHeadings.set(at, headings);

  const metadataIssues = [];
  const titles = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
  if (titles.length !== 1 || !titles[0][1].trim()) metadataIssues.push("one non-empty title");
  const descriptions = tagsFor(html, "name", "description");
  if (descriptions.length !== 1 || !attribute(descriptions[0] || "", "content").trim()) {
    metadataIssues.push("one non-empty meta description");
  }
  const route = normalizedPath(pagePath(at));
  // `trailingSlash: true` may write this as a folder index or a .html file;
  // neither not-found variant carries a canonical.
  // `_not-found` is the name Next 16 exports the same page under; it is the
  // framework's copy of `404.html`, not a second page with its own metadata.
  const isNotFound = /^\/_?(?:404|not-found)\/?$/i.test(route)
    || /(?:^|\/)_?(?:404|not-found)(?:\/index)?\.html$/i.test(at);
  const isRedirect = route === "/lab" || route === "/room";
  if (route === "/room" && !html.includes("NEXT_REDIRECT;replace;/penthouse/?room=studio;")) {
    throw new Error("The old room link must take players into the s&box studio");
  }
  if (!isNotFound && !isRedirect) {
    const canonicals = tagsFor(html, "rel", "canonical");
    const expected = normalizedPath(pagePath(at));
    if (canonicals.length !== 1) metadataIssues.push("one canonical link");
    else {
      try {
        const canonical = new URL(attribute(canonicals[0], "href"));
        if (canonical.protocol !== "https:" || canonical.host !== new URL(CANONICAL_HOST).host) {
          metadataIssues.push(`canonical on ${CANONICAL_HOST}`);
        } else if (normalizedPath(canonical.pathname) !== expected || canonical.search || canonical.hash) {
          metadataIssues.push(`canonical path ${expected}`);
        }
      } catch {
        metadataIssues.push("an absolute HTTPS canonical link");
      }
    }
    for (const [name, value] of [
      ["property", "og:title"], ["property", "og:description"], ["property", "og:url"], ["property", "og:image"],
      ["name", "twitter:card"], ["name", "twitter:title"], ["name", "twitter:description"], ["name", "twitter:image"],
    ]) {
      const matches = tagsFor(html, name, value);
      if (matches.length !== 1 || !attribute(matches[0] || "", "content").trim()) metadataIssues.push(`one non-empty ${value}`);
      if (value === "og:url" && matches.length === 1) {
        try {
          const shared = new URL(attribute(matches[0], "content"));
          if (shared.protocol !== "https:" || shared.host !== new URL(CANONICAL_HOST).host || normalizedPath(shared.pathname) !== expected) {
            metadataIssues.push(`Open Graph URL path ${expected}`);
          }
        } catch {
          metadataIssues.push("an absolute HTTPS Open Graph URL");
        }
      }
      if (["og:image", "twitter:image"].includes(value) && matches.length === 1) {
        try {
          const image = new URL(attribute(matches[0], "content"), CANONICAL_HOST);
          if (image.protocol !== "https:") metadataIssues.push(`HTTPS ${value}`);
          else if (image.host === new URL(CANONICAL_HOST).host) {
            const file = join(ROOT, image.pathname.replace(/^\//, ""));
            if (!existsSync(file)) {
              if (!missingImages.has(at)) missingImages.set(at, []);
              missingImages.get(at).push(`${value}: ${image.pathname}`);
            } else {
              const issue = await shareCardIssue(image.pathname);
              if (issue) {
                if (!badShareImages.has(at)) badShareImages.set(at, []);
                badShareImages.get(at).push(`${value}: ${image.pathname} (${issue})`);
              }
            }
          }
        } catch {
          metadataIssues.push(`valid ${value} URL`);
        }
      }
    }
  }
  if (metadataIssues.length) badMetadata.set(at, metadataIssues);

  // A picture the export asks for and does not have is a hole in the page; a
  // srcset is checked one candidate at a time, because the browser picks one.
  for (const match of html.matchAll(IMAGE)) {
    const src = match[1];
    if (!src.startsWith("/")) continue;
    if (existsSync(join(ROOT, src.split(/[?#]/)[0].replace(/^\//, "")))) continue;
    if (!missingImages.has(at)) missingImages.set(at, []);
    missingImages.get(at).push(src);
  }
  for (const match of html.matchAll(SRCSET)) {
    for (const candidate of match[1].split(",")) {
      const url = candidate.trim().split(/\s+/)[0];
      if (!url || !url.startsWith("/")) continue;
      if (existsSync(join(ROOT, url.replace(/^\//, "")))) continue;
      if (!missingImages.has(at)) missingImages.set(at, []);
      missingImages.get(at).push(url);
    }
  }

  const expectedTypes = requiredStructuredTypes(route);
  const structuredIssues = [];
  if (expectedTypes.length) {
    const foundTypes = new Set();
    let malformed = false;
    for (const [, block] of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
      try { collectStructuredTypes(JSON.parse(block), foundTypes); } catch { malformed = true; }
    }
    const missing = expectedTypes.filter((type) => !foundTypes.has(type));
    if (malformed) structuredIssues.push("valid JSON-LD");
    structuredIssues.push(...missing);
  }

  // Every page below the root is a stop on a trail; the structured data check
  // above additionally enforces the route-specific types where they are known.
  const deep = !isNotFound && !isRedirect && at !== "index.html" && !at.includes("/opengraph-image");
  if (deep && !html.includes("BreadcrumbList")) structuredIssues.push("BreadcrumbList");
  if (structuredIssues.length) missingStructured.set(at, [...new Set(structuredIssues)].join(", "));

  // The skip link points at `#content`; every real page needs a target for the
  // first keyboard stop to land somewhere useful.
  if (!isNotFound && !isRedirect && (!/data-skip-target/.test(html) || !/id="content"/.test(html))) {
    missingSkip.set(at, !/id="content"/.test(html) ? "id=\"content\"" : "data-skip-target");
  }

}

// robots.txt and sitemap.xml are routes like any other now: an export that lost
// them tells a crawler nothing, and nothing else in a build notices.
for (const route of ["robots.txt", "sitemap.xml"]) {
  if (existsSync(join(ROOT, route))) continue;
  if (!deadLinks.has(route)) deadLinks.set(route, []);
  deadLinks.get(route).push(`/${route}`);
}

// A sitemap entry that resolves to nothing is worse than no sitemap: a crawler
// is told the page exists and handed a 404. Every <loc> is resolved to the file
// that should serve it, on the same rule as every internal link.
const sitemapFile = join(ROOT, "sitemap.xml");
if (existsSync(sitemapFile)) {
  const xml = await readFile(sitemapFile, "utf8");
  for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = loc.replace(/^https?:\/\/[^/]+/, "") || "/";
    if (targetsOf(path).some((file) => existsSync(file))) continue;
    if (!deadLinks.has("sitemap.xml")) deadLinks.set("sitemap.xml", []);
    deadLinks.get("sitemap.xml").push(loc);
  }
}

// The feeds are written beside the pages by `scripts/content-feed.mjs` in
// `prebuild`. A build that skipped the step still serves every page, so nothing
// but this notices that the subscribe link now points at a 404. Both formats are
// read, because they are generated from one record and must not drift apart.
const badFeeds = [];
{
  const xml = await readFile(join(ROOT, "feed.xml"), "utf8").catch(() => "");
  const json = await readFile(join(ROOT, "feed.json"), "utf8").catch(() => "");
  if (!xml) badFeeds.push("feed.xml is missing — the build's prebuild step writes it");
  if (!json) badFeeds.push("feed.json is missing — the build's prebuild step writes it");
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, body]) => body);
  if (xml && !/^<\?xml version="1\.0" encoding="UTF-8"\?>/.test(xml.trim())) {
    badFeeds.push("feed.xml does not open with an XML declaration");
  }
  if (xml && !/<rss\b[^>]*version="2\.0"/.test(xml)) badFeeds.push("feed.xml is not RSS 2.0");
  if (xml && !items.length) badFeeds.push("feed.xml carries no stories");
  let listed = 0;
  if (json) {
    try {
      const parsed = JSON.parse(json);
      listed = Array.isArray(parsed?.items) ? parsed.items.length : 0;
      if (!/jsonfeed\.org\/version\/1\.1/.test(parsed?.version || "")) {
        badFeeds.push("feed.json is not JSON Feed 1.1");
      }
    } catch {
      badFeeds.push("feed.json is not valid JSON");
    }
  }
  if (json && listed !== items.length) {
    badFeeds.push(`feed.json lists ${listed} stories and feed.xml lists ${items.length}`);
  }
  for (const body of items) {
    const link = body.match(/<link>([^<]+)<\/link>/)?.[1] || "";
    if (!link) {
      badFeeds.push("an item in feed.xml has no link");
      continue;
    }
    const path = link.replace(/^https?:\/\/[^/]+/, "") || "/";
    if (!targetsOf(path).some((file) => existsSync(file))) {
      badFeeds.push(`feed.xml links ${link}, which the export has not got`);
    }
  }
}

// The workbench's engine is a worker and the two modules it imports, plus the
// optional WebAssembly module the WASM workflow commits. A missing worker costs
// speed and says so in the badge; a worker that imports a file the export has
// not got is a dead button, and nothing else in a build notices.
const toolEngine = [];
{
  const workerFile = join(ROOT, "tools/tools.worker.js");
  if (!existsSync(workerFile)) {
    toolEngine.push("tools/tools.worker.js is missing — TOOLS/ would fall back to the main thread");
  } else {
    const source = await readFile(workerFile, "utf8");
    if (!/self\.onmessage/.test(source)) toolEngine.push("tools/tools.worker.js has no message handler");
    for (const [, ref] of source.matchAll(/from "\.\/([^"]+)"/g)) {
      if (!existsSync(join(ROOT, "tools", ref))) {
        toolEngine.push(`tools/tools.worker.js imports tools/${ref}, which is not in the export`);
      }
    }
    const glue = source.match(/import\("\.\.\/wasm\/([^"]+)"\)/);
    if (glue) {
      const module = join(ROOT, "wasm", glue[1].replace(/\.js$/, "_bg.wasm"));
      const loader = join(ROOT, "wasm", glue[1]);
      if (existsSync(loader) !== existsSync(module)) {
        toolEngine.push("the wasm glue and its .wasm must ship together, or neither");
      } else if (existsSync(module)) {
        const head = await readFile(module);
        const magic = Buffer.from([0x00, 0x61, 0x73, 0x6d]);
        if (head.length < 8 || !head.subarray(0, 4).equals(magic)) {
          toolEngine.push("the committed wasm module is not a WebAssembly binary");
        }
      }
    }
  }
}

// A page's first-load JavaScript is what its own HTML asks the browser to fetch
// before it can paint: every chunk it names, once. That is the number the
// build's report prints, summed from the export instead of trusted from a log
// nobody keeps. It is measured compressed, because that is what the browser
// downloads and what the build report counts; summing the raw files compared
// two different units and flagged every page the moment that was noticed.
// The budget is the reader's measured 196 kB with room to grow; the ceiling is
// what no page should ever reach by accident.
/* A `noModule` script is a nomodule fallback: a modern browser never fetches it,
   so it is not part of the JavaScript a visitor downloads. Counting it made the
   home route read 215.2 KiB when a real load measured 181.7 KiB. */
const SCRIPT = /<script\b(?![^>]*\bnoModule\b)[^>]*\bsrc="(\/_next\/static\/[^"]+\.js)"/g;
const STYLE = /<link\b[^>]*\bhref="(\/_next\/static\/[^\"]+\.css)"/g;
// Route budgets keep the reader tight while allowing the interactive desktop
// room. Unlisted routes use the default and are still measured.
const BUDGETS = {
  "index.html": 280,
  "work/index.html": 360,
  "links/index.html": 300,
  "os/index.html": 420,
  "os/desktop/index.html": 460,
};
const DEFAULT_BUDGET = 360;
const CEILING = 700;
// The glass shell's stylesheet is one file and the desk pays for it on every
// visit, so it gets a number: 24 KiB gzip, measured with the same gzip the
// JavaScript budgets use.
const GLASS_CSS_BUDGET = 24;
const weights = [];
// Every chunk any page links, so the ones nobody links can be named as what
// they are: the windows the app fetches when a visitor opens something.
const linked = new Set();
for (const page of pages) {
  const html = await readFile(page, "utf8");
  const seen = new Set();
  const styles = new Set([...html.matchAll(STYLE)].map(([, ref]) => ref));
  let total = 0;
  const chunks = [];
  for (const [, ref] of html.matchAll(SCRIPT)) {
    if (seen.has(ref)) continue;
    seen.add(ref);
    const file = join(ROOT, ref);
    if (!existsSync(file)) continue;
    const size = gzipSync(await readFile(file)).byteLength;
    total += size;
    chunks.push({ name: ref.slice(ref.lastIndexOf("/") + 1), size });
  }
  // The three heaviest chunks, named: a route that goes over its budget should
  // say which file went over it, not only how much the route weighs. A chat
  // window that grows by a prompt file is one line here and an argument about
  // the number nowhere.
  for (const [, ref] of html.matchAll(SCRIPT)) linked.add(ref);
  chunks.sort((a, b) => b.size - a.size);
  weights.push({
    page: page.slice(ROOT.length + 1),
    jsCount: seen.size,
    cssCount: styles.size,
    total,
    chunks: chunks.slice(0, 3),
  });
}
const budgetOf = (page) => Math.min(BUDGETS[page] || DEFAULT_BUDGET, CEILING);
weights.sort((a, b) => b.total - a.total);
const heaviest = weights[0];
const overBudget = weights
  .filter((entry) => entry.total > budgetOf(entry.page) * 1024)
  .map((entry) => ({ ...entry, budget: budgetOf(entry.page) }));
// A route that is really one chunk with a framework attached is a route whose
// code split failed, not a route that is lean. Judged only above a floor: a
// 90 KiB page that is half polyfills is a small page, not a regression, and a
// share of a total nobody minds paying is not a finding.
const SHARE_LIMIT = 0.4;
const SHARE_FLOOR = 180 * 1024;
const carried = weights
  .filter((entry) => entry.total >= SHARE_FLOOR && entry.chunks.length > 1 && entry.chunks[0].size / entry.total > SHARE_LIMIT)
  .map((entry) => ({ ...entry, share: entry.chunks[0].size / entry.total }));
console.log("Asset report (unique route files; JavaScript estimate uses gzip):");
for (const entry of [...weights].sort((a, b) => a.page.localeCompare(b.page))) {
  console.log(`  ${entry.page}: ${entry.jsCount} JS, ${entry.cssCount} CSS; ${Math.round(entry.total / 1024)} KiB JS gzip`);
}
// The heaviest route's own largest files, so a budget regression names a chunk.
console.log(`  ${heaviest.page} is carried by:`);
for (const chunk of heaviest.chunks) {
  console.log(`    ${String(Math.round(chunk.size / 1024)).padStart(4)} KiB  ${chunk.name}`);
}

// First-load weight is not what a visitor pays: every dynamic window is a chunk
// nothing on the first screen links. Those are counted and named separately, so
// "271 KiB" is read as the desk's first paint and not as the whole desk.
const chunkDir = join(ROOT, "_next/static/chunks");
const deferred = { count: 0, bytes: 0 };
if (existsSync(chunkDir)) {
  const files = (await readdir(chunkDir, { recursive: true })).filter((file) => file.endsWith(".js"));
  for (const file of files) {
    const ref = `/_next/static/chunks/${file.split(sep).join("/")}`;
    if (linked.has(ref)) continue;
    deferred.count += 1;
    deferred.bytes += gzipSync(await readFile(join(chunkDir, file))).byteLength;
  }
}
console.log(
  `  + ${deferred.count} lazy chunk${deferred.count === 1 ? "" : "s"} (${Math.round(deferred.bytes / 1024)} KiB gzip) no page links: the windows, folders and games the app fetches on demand`
);
// The warmed list in `components/windowPreload.js` names six windows and a
// claim that they are the heaviest. This is the measurement behind that claim:
// the six largest chunks nobody links, by name and size, so the list can be
// re-chosen from numbers instead of memory.
const lazyFiles = (await readdir(chunkDir)).filter((file) => file.endsWith(".js"));
const lazySized = await Promise.all(
  lazyFiles.map(async (file) => ({
    file,
    kb: gzipSync(await readFile(join(chunkDir, file))).byteLength / 1024,
  }))
);
lazySized.sort((a, b) => b.kb - a.kb);
console.log(
  `  the six heaviest lazy chunks: ${lazySized.slice(0, 6).map((entry) => `${entry.file} ${entry.kb.toFixed(1)} KiB`).join(", ")}`
);

// More contrast on request is a promise the sheets make, and a `@media
// (prefers-contrast: more)` block that a rebuild dropped is invisible until a
// visitor asks for it. The sheets are the built ones, so this is the one check
// that reads the CSS rather than a page.
const declared = async () => {
  const sheets = await cssFiles(ROOT);
  if (!sheets.length) return true;
  let all = "";
  for (const file of sheets) all += await readFile(file, "utf8");
  return /prefers-contrast\s*:\s*more/.test(all);
};
const moreContrast = await declared();


// The reader's beat is a mask, never a transform. GSAP owns transform on the
// scrubbed headings and the oversized marquee titles, and a CSS animation
// outranks an inline style for as long as its fill mode holds. Three keyframes
// share elements with that scrub; none of them may name transform (or
// translate/rotate/scale). This is the check for the glitch nobody can see in a
// diff: it reads the built sheets, not the source.
//
// What it guards, stated the other way round: a keyframe these sheets define
// must not be the one the scrub depends on. The reader that shipped with the
// component stack is gone — `components/ReaderView.js` scrubs one title by
// hand and defines no beat — so the names are checked when the sheets carry
// them, and their absence is not a failure: requiring them would have kept the
// dead sheets, and the dead sheets, alive.
const SCRUBBED = ["rdKinetic", "rdSectionWipe", "rdBrandIn"];
function keyframeBody(css, name) {
  const at = css.indexOf(`@keyframes ${name}`);
  if (at < 0) return null;
  const open = css.indexOf("{", at);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === "{") depth += 1;
    else if (css[i] === "}") {
      depth -= 1;
      if (!depth) return css.slice(open + 1, i);
    }
  }
  return css.slice(open + 1);
}
const ownership = [];
{
  let all = "";
  for (const file of await cssFiles(ROOT)) all += await readFile(file, "utf8");
  for (const name of SCRUBBED) {
    const body = keyframeBody(all, name);
    if (body !== null && /(^|[\s;{])(?:transform|translate|rotate|scale)\s*:/.test(body)) {
      ownership.push(`@keyframes ${name} writes a transform, which the scrub owns`);
    }
  }
}

// No link or reference to the layout source sneaks into the shipped build.
const leakedSource = [];
{
  const files = [
    ...(await htmlFiles(ROOT)),
    ...(await cssFiles(ROOT)),
    ...(existsSync(chunkDir) ? (await readdir(chunkDir)).filter((f) => f.endsWith(".js")).map((f) => join(chunkDir, f)) : []),
  ];
  for (const file of files) {
    if ((await readFile(file, "utf8")).includes("yanxinzhang.com")) leakedSource.push(file.slice(ROOT.length + 1));
  }
}

if (!missingChunks.size && !deadLinks.size && !doubleHeadings.size && !missingStructured.size && !missingImages.size && !badShareImages.size && !badMetadata.size && !missingSkip.size && !overBudget.length && !carried.length && !ownership.length && !badFeeds.length && !toolEngine.length && !leakedSource.length && moreContrast) {
  // ---- The shell's own facts, which no other check can see -------------------
  //
  // Three things the desktop claims that only the build output can prove: the
  // desk ships on the glass shell, the glass stylesheet it links is the one that
  // carries the shell's rules, and the renderer (three.js) stayed inside the
  // room's lazy chunk instead of riding along on /os's first load.
  const deskHtml = await readFile(join(ROOT, "os/desktop/index.html"), "utf8");
  if (!deskHtml.includes('data-shell="glass"')) {
    console.error("check:export — /os/desktop does not boot on the glass shell (no data-shell=\"glass\" in the markup).");
    process.exit(1);
  }

  const deskStyles = [...new Set([...deskHtml.matchAll(STYLE)].map(([, ref]) => ref))]
    .map((ref) => join(ROOT, ref))
    .filter((file) => existsSync(file));
  let glassCss = null;
  for (const file of deskStyles) {
    if ((await readFile(file, "utf8")).includes("[data-shell=glass]")) {
      glassCss = file;
      break;
    }
  }
  if (!glassCss) {
    console.error("check:export — none of the stylesheets /os/desktop links carries the glass shell's rules.");
    process.exit(1);
  }
  const glassKb = gzipSync(await readFile(glassCss)).byteLength / 1024;
  if (glassKb > GLASS_CSS_BUDGET) {
    console.error(`check:export — the glass stylesheet is ${glassKb.toFixed(1)} KiB gzip, over its ${GLASS_CSS_BUDGET} KiB budget.`);
    process.exit(1);
  }

  const osHtml = await readFile(join(ROOT, "os/index.html"), "utf8");
  for (const [, ref] of osHtml.matchAll(SCRIPT)) {
    const file = join(ROOT, ref);
    if (!existsSync(file)) continue;
    if (/THREE\.WebGLRenderer|WebGLRenderer:"|three\.module/.test(await readFile(file, "utf8"))) {
      console.error(`check:export — three.js is in ${ref}, which /os loads eagerly; it belongs in the room's dynamic chunk.`);
      process.exit(1);
    }
  }

  console.log(`${pages.length} pages: chunks, links, pictures, metadata, structured data, sitemap entries, both feeds and the tool engine resolve; headings, contrast and per-route gzip JavaScript budgets hold (heaviest: ${heaviest.page} at ${Math.round(heaviest.total / 1024)} KiB of ${budgetOf(heaviest.page)} KiB).`);
  console.log(`  the desk ships on the glass shell; its stylesheet is ${glassKb.toFixed(1)} KiB gzip of ${GLASS_CSS_BUDGET} KiB, and three.js stays out of /os's eager chunks`);
  process.exit(0);
}

if (missingChunks.size) {
  console.error("The export is not self-consistent — these pages ask for files that are not in it:");
  for (const [page, refs] of missingChunks) {
    console.error(`  ${page}`);
    refs.forEach((ref) => console.error(`    missing ${ref}`));
  }
}

if (badMetadata.size) {
  console.error("These exported pages have missing, duplicate or invalid metadata:");
  for (const [page, issues] of badMetadata) console.error(`  ${page}: ${issues.join(", ")}`);
}

if (deadLinks.size) {
  console.error("The export has dead internal links — these hrefs resolve to nothing:");
  for (const [page, refs] of deadLinks) {
    console.error(`  ${page}`);
    refs.forEach((href) => console.error(`    dead ${href}`));
  }
}

if (doubleHeadings.size) {
  console.error("These pages have more than one <h1>, so the landmark is ambiguous:");
  for (const [page, count] of doubleHeadings) console.error(`  ${page}: ${count}`);
}

if (missingStructured.size) {
  console.error("These routes have malformed or missing required structured data:");
  for (const [page, what] of missingStructured) console.error(`  ${page}: ${what}`);
}

if (missingImages.size) {
  console.error("These pages ask for a picture that is not in the export:");
  for (const [page, refs] of missingImages) {
    console.error(`  ${page}`);
    refs.forEach((ref) => console.error(`    missing ${ref}`));
  }
}

if (badShareImages.size) {
  console.error("These local share cards are not 2400×1260 PNGs:");
  for (const [page, refs] of badShareImages) {
    console.error(`  ${page}`);
    refs.forEach((ref) => console.error(`    ${ref}`));
  }
}

if (toolEngine.length) {
  console.error("The workbench's compute engine is not shippable:");
  for (const problem of toolEngine) console.error(`  ${problem}`);
}

if (badFeeds.length) {
  console.error("The generated feeds are missing, unreadable or disagree with the pages:");
  for (const problem of badFeeds) console.error(`  ${problem}`);
}

if (!moreContrast) {
  console.error("No stylesheet in the export answers prefers-contrast: more, so a visitor who asked for it gets nothing.");
}

if (missingSkip.size) {
  console.error("These pages have no skip target, so the first tab stop goes nowhere:");
  for (const [page, what] of missingSkip) console.error(`  ${page}: missing ${what}`);
}

if (ownership.length) {
  console.error("The reader's beat keyframes must leave transform to the scroll:");
  for (const problem of ownership) console.error(`  ${problem}`);
}

if (carried.length) {
  console.error("These pages are carried by one chunk, which is what a failed split looks like:");
  for (const entry of carried) {
    console.error(`  ${entry.page}: ${Math.round(entry.share * 100)}% of ${Math.round(entry.total / 1024)} KiB is ${entry.chunks[0].name}`);
  }
}

if (leakedSource.length) {
  console.error("These built files still carry a reference to yanxinzhang.com:");
  for (const file of leakedSource) console.error(`  ${file}`);
}

if (overBudget.length) {
  console.error("These pages ship more first-load JavaScript than their own budget allows:");
  for (const entry of overBudget) {
    console.error(`  ${entry.page}: ${Math.round(entry.total / 1024)} kB, budget ${entry.budget} kB`);
  }
  console.error(`  the heaviest page is ${heaviest.page} at ${Math.round(heaviest.total / 1024)} kB of ${budgetOf(heaviest.page)} kB`);
}

process.exit(1);
