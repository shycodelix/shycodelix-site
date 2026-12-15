import { readFileSync } from "node:fs";

const caseStudyOrder = ["red-bull-wings-cup", "pubg-mobile", "lilith", "ti11", "shycodelix-site", "vcl-ph", "avante"];

const input = process.argv[2];
if (!input) {
  console.error("Usage: npm run check:seo:live -- https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site");
  process.exit(2);
}

const base = new URL(input);
if (base.protocol !== "https:" || base.pathname !== "/" || base.search || base.hash) {
  console.error("Pass the site's HTTPS origin only, without a path or query.");
  process.exit(2);
}

const routes = [
  ["/", ["Person"]],
  ["/links", ["BreadcrumbList"]],
  ["/work", ["ItemList", "BreadcrumbList"]],
  ["/os", ["BreadcrumbList"]],
  ["/os/desktop", ["WebApplication", "BreadcrumbList"]],
  ["/room", ["BreadcrumbList"]],
  ...caseStudyOrder.map((slug) => [`/work/${slug}`, ["Article", "BreadcrumbList"]]),
];
const failures = [];
const imageChecks = new Map();
const timeoutMs = 12000;
const pageBytes = 2 * 1024 * 1024;
const sitemapBytes = 1024 * 1024;
const imageBytes = 5 * 1024 * 1024;

function fail(where, message) {
  failures.push(`${where}: ${message}`);
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] || "";
}

function tagsFor(html, name, value) {
  return [...html.matchAll(/<(?:meta|link)\b[^>]*>/gi)]
    .map(([tag]) => tag)
    .filter((tag) => attribute(tag, name) === value);
}

function normalizePath(path) {
  const clean = `/${path.split("/").filter(Boolean).join("/")}`;
  return clean || "/";
}

function collectTypes(value, types) {
  if (Array.isArray(value)) {
    value.forEach((entry) => collectTypes(entry, types));
  } else if (value && typeof value === "object") {
    const type = value["@type"];
    if (typeof type === "string") types.add(type);
    else if (Array.isArray(type)) type.forEach((entry) => types.add(entry));
    if (value["@graph"]) collectTypes(value["@graph"], types);
  }
}

async function get(url, where) {
  try {
    return await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
  } catch (error) {
    fail(where, `request failed (${error?.name || "Error"})`);
    return null;
  }
}

async function readBytes(response, maxBytes) {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    if (response.body) await response.body.cancel().catch(() => {});
    return { error: `response exceeds ${maxBytes} byte limit` };
  }
  if (!response.body) return { error: "response body missing" };

  try {
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return { error: `response exceeds ${maxBytes} byte limit` };
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { bytes };
  } catch (error) {
    return { error: `response body failed (${error?.name || "Error"})` };
  }
}

async function readText(response, where, maxBytes = pageBytes) {
  const result = await readBytes(response, maxBytes);
  if (result.error) {
    fail(where, result.error);
    return null;
  }
  return new TextDecoder().decode(result.bytes);
}

async function checkShareImage(value, where) {
  let url;
  try { url = new URL(value, base); } catch {
    fail(where, "invalid share-image URL");
    return;
  }
  if (url.protocol !== "https:") {
    fail(where, "share image must use HTTPS");
    return;
  }
  if (!imageChecks.has(url.href)) {
    imageChecks.set(url.href, (async () => {
      const response = await get(url, `share image ${url.pathname}`);
      if (!response) return "request failed";
      if (!response.ok) return `HTTP ${response.status}`;
      if (!(response.headers.get("content-type") || "").toLowerCase().includes("image/png")) return "not served as PNG";
      const result = await readBytes(response, imageBytes);
      if (result.error) return result.error;
      const { bytes } = result;
      const signature = [137, 80, 78, 71, 13, 10, 26, 10];
      if (bytes.length < 24 || signature.some((byte, i) => bytes[i] !== byte)) return "invalid PNG data";
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const width = view.getUint32(16);
      const height = view.getUint32(20);
      return width === 1200 && height === 630 ? "" : `dimensions ${width}×${height}, expected 1200×630`;
    })());
  }
  const issue = await imageChecks.get(url.href);
  if (issue) fail(where, `${url.pathname}: ${issue}`);
}

async function checkPage(path, expectedTypes) {
  const where = path;
  const response = await get(new URL(path, base), where);
  if (!response) return;
  if (!response.ok) {
    fail(where, `page returned HTTP ${response.status}`);
    return;
  }
  if (!(response.headers.get("content-type") || "").includes("text/html")) fail(where, "page is not served as HTML");
  const html = await readText(response, where);
  if (html === null) return;
  const expectedPath = normalizePath(path);

  const canonical = tagsFor(html, "rel", "canonical");
  if (canonical.length !== 1) fail(where, "expected one canonical link");
  else {
    try {
      const url = new URL(attribute(canonical[0], "href"), base);
      if (url.origin !== base.origin || normalizePath(url.pathname) !== expectedPath || url.search || url.hash) {
        fail(where, `canonical does not resolve to ${new URL(path, base).href}`);
      }
    } catch { fail(where, "invalid canonical URL"); }
  }

  for (const [name, value] of [
    ["property", "og:title"], ["property", "og:description"], ["property", "og:url"], ["property", "og:image"],
    ["name", "twitter:card"], ["name", "twitter:title"], ["name", "twitter:description"], ["name", "twitter:image"],
  ]) {
    const matches = tagsFor(html, name, value);
    if (matches.length !== 1 || !attribute(matches[0] || "", "content").trim()) {
      fail(where, `expected one non-empty ${value}`);
      continue;
    }
    if (value === "og:url") {
      try {
        const url = new URL(attribute(matches[0], "content"), base);
        if (url.origin !== base.origin || normalizePath(url.pathname) !== expectedPath) fail(where, "Open Graph URL does not match the page");
      } catch { fail(where, "invalid Open Graph URL"); }
    }
    if (value === "og:image" || value === "twitter:image") {
      await checkShareImage(attribute(matches[0], "content"), `${where} ${value}`);
    }
  }

  const foundTypes = new Set();
  let malformed = false;
  for (const [, block] of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { collectTypes(JSON.parse(block), foundTypes); } catch { malformed = true; }
  }
  if (malformed) fail(where, "malformed JSON-LD");
  for (const type of expectedTypes) if (!foundTypes.has(type)) fail(where, `missing ${type} structured data`);
  console.log(`  checked ${path}`);
}

console.log(`Checking live SEO routes at ${base.origin}`);
for (const [path, types] of routes) await checkPage(path, types);

const robots = await get(new URL("/robots.txt", base), "robots.txt");
if (robots) {
  if (!robots.ok) fail("robots.txt", `HTTP ${robots.status}`);
  if (!(robots.headers.get("content-type") || "").includes("text/plain")) fail("robots.txt", "not served as text/plain");
}

const sitemapResponse = await get(new URL("/sitemap.xml", base), "sitemap.xml");
if (sitemapResponse) {
  if (!sitemapResponse.ok) fail("sitemap.xml", `HTTP ${sitemapResponse.status}`);
  if (!(sitemapResponse.headers.get("content-type") || "").includes("xml")) fail("sitemap.xml", "not served as XML");
  const xml = await readText(sitemapResponse, "sitemap.xml", sitemapBytes);
  if (xml !== null) {
    const urls = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, value]) => value.trim()));
    for (const [path] of routes) {
      if (!urls.has(new URL(path, base).href)) fail("sitemap.xml", `missing ${new URL(path, base).href}`);
    }
  }
}

// The engine is part of the deployment — the workbench answers from it — so the
// live host has to serve the module this repository committed: same length, the
// WebAssembly magic, and the content type the browser compiles.
let engineBytes = 0;
try {
  engineBytes = Number(JSON.parse(readFileSync(new URL("../public/wasm/build.json", import.meta.url), "utf8")).bytes) || 0;
} catch {}

const engineWhere = "/wasm/shy_wasm_tools_bg.wasm";
const engineResponse = await get(new URL(engineWhere, base), engineWhere);
if (engineResponse) {
  if (!engineResponse.ok) fail(engineWhere, `HTTP ${engineResponse.status}`);
  else {
    if (!(engineResponse.headers.get("content-type") || "").includes("application/wasm")) {
      fail(engineWhere, "not served as application/wasm");
    }
    const engineResult = await readBytes(engineResponse, 10 * 1024 * 1024);
    if (engineResult.error) fail(engineWhere, engineResult.error);
    else {
      const engine = engineResult.bytes;
      const magic = [0x00, 0x61, 0x73, 0x6d];
      if (engine.length < 8 || magic.some((byte, i) => engine[i] !== byte)) fail(engineWhere, "not a WebAssembly binary");
      if (engineBytes > 0 && engine.length !== engineBytes) {
        fail(engineWhere, `${engine.length} bytes deployed against ${engineBytes} committed`);
      }
    }
  }
}

if (failures.length) {
  console.error(`\n${failures.length} live SEO issue(s):`);
  failures.forEach((issue) => console.error(`  ${issue}`));
  process.exit(1);
}
console.log(`\nLive SEO check passed: ${routes.length} routes, metadata, structured data, share cards, robots.txt and sitemap.xml.`);
