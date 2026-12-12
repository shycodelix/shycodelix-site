/* ---------------------------------------------------------------------------
   Filmstrips: proof that motion is in the stills.

   The settled capture (capture-world.mjs) proves the end state. This proves
   the journey: for each section it shoots three frames — start (just
   entered, motion at its `from`), mid (about a third through its 380-700ms
   entrance), settled — at 390 and 1440, DPR 2, native size, then measures
   fps with a frame counter while scrolling the home page and the work
   index end to end, and records one full home-page scroll as video.

   It runs on a GitHub runner (scripts/capture-filmstrips.mjs is driven by
   .github/workflows/capture.yml's `motion` job, or standalone):

     node scripts/capture-filmstrips.mjs

   Inputs (env):
     FILM_BASE   base URL of the served export (default http://127.0.0.1:3400)
     FILM_OUT    output directory (default captures/filmstrips)

   Sections are located by the site's own hooks: hero `#top`, statement
   `.rd-statement`, work rows `.wx-row`, one case page `/work/avante/`,
   pillars `.cr-cap`, clients `.cr-marks`, footer `.cr-foot`, reader strip
   `.rd-strip` (on `/`). A section a route does not render is reported as
   missing, never invented.
   --------------------------------------------------------------------------- */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, normalize } from "node:path";

const BASE = process.env.FILM_BASE || "http://127.0.0.1:3400";
const OUT = process.env.FILM_OUT || join("captures", "filmstrips");
const OWN_SERVER = !process.env.FILM_BASE;
const PORT = 3400;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".hdr": "image/vnd.radiance",
  ".mp4": "video/mp4", ".txt": "text/plain", ".xml": "application/xml", ".pdf": "application/pdf",
};

let server = null;
if (OWN_SERVER) {
  server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(String(req.url || "/").split("?")[0]));
    for (const candidate of [join("out", path), join("out", path, "index.html")]) {
      try {
        const body = await readFile(candidate);
        res.writeHead(200, { "content-type": TYPES[extname(candidate)] || "application/octet-stream" });
        res.end(body);
        return;
      } catch {}
    }
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not in the export");
  });
  await new Promise((resolve) => server.listen(PORT, "127.0.0.1", resolve));
}

const SECTIONS = [
  { id: "hero", route: "/", selector: "#top" },
  { id: "statement", route: "/", selector: ".rd-statement" },
  { id: "work-rows", route: "/", selector: ".wx-row" },
  { id: "case", route: "/work/avante/", selector: ".st-head" },
  { id: "pillars", route: "/", selector: ".cr-cap" },
  { id: "clients", route: "/", selector: ".cr-marks" },
  { id: "footer", route: "/", selector: ".cr-foot" },
  { id: "reader-strip", route: "/", selector: ".rd-strip" },
];
const WIDTHS = [390, 1440];
const HEIGHTS = { 390: 844, 1440: 900 };
const report = { sections: [], fps: {}, video: null, errors: [] };

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-dev-shm-usage", "--no-sandbox"],
});
await mkdir(OUT, { recursive: true });

async function filmstrip(page, section, width) {
  const height = HEIGHTS[width];
  await page.setViewportSize({ width, height });
  await page.goto(`${BASE}${section.route}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(600);
  const target = page.locator(section.selector).first();
  if (!(await target.count().catch(() => 0))) return { ...section, width, missing: true };
  // Start: scrolled just into view, before the entrance can run.
  await target.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const files = {};
  for (const frame of ["start", "mid", "settled"]) {
    const name = `${section.id}-${width}-${frame}.png`;
    if (frame === "mid") await page.waitForTimeout(180);
    if (frame === "settled") await page.waitForTimeout(900);
    await page.screenshot({ path: join(OUT, name), timeout: 300000 });
    files[frame] = name;
  }
  return { id: section.id, route: section.route, width, files };
}

for (const width of WIDTHS) {
  const context = await browser.newContext({
    viewport: { width, height: HEIGHTS[width] },
    deviceScaleFactor: 2,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => report.errors.push(String(e).slice(0, 200)));
  for (const section of SECTIONS) {
    try {
      report.sections.push(await filmstrip(page, section, width));
      console.log(`filmstrip ok: ${section.id} @ ${width}`);
    } catch (error) {
      report.sections.push({ ...section, width, failure: String(error).slice(0, 300) });
      console.log(`filmstrip FAILED: ${section.id} @ ${width}: ${String(error).slice(0, 160)}`);
    }
  }
  await context.close();
}

// Fps: a frame counter on the shared rAF clock while scrolling each page end
// to end — the same scroll the choreography scrubs against.
async function measureFps(route, width) {
  const context = await browser.newContext({
    viewport: { width, height: HEIGHTS[width] },
    deviceScaleFactor: 2,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1500);
  const fps = await page.evaluate(async () => {
    const height = document.documentElement.scrollHeight - innerHeight;
    let frames = 0;
    let last = performance.now();
    const counter = (now) => { frames += 1; last = now; requestAnimationFrame(counter); };
    requestAnimationFrame(counter);
    const start = performance.now();
    // Native scroll in small steps: the page's own listeners (Lenis, the
    // shared scrollTick) see a real scroll, not a synthetic jump.
    for (let y = 0; y <= height; y += 240) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, height);
    await new Promise((r) => setTimeout(r, 900));
    const seconds = (last - start) / 1000;
    return { frames, seconds: Math.round(seconds * 100) / 100, fps: Math.round((frames / seconds) * 10) / 10 };
  });
  await context.close();
  return fps;
}
for (const [label, route] of [["home", "/"], ["work-index", "/work/"]]) {
  try {
    report.fps[label] = await measureFps(route, 1440);
    console.log(`fps ${label}: ${JSON.stringify(report.fps[label])}`);
  } catch (error) {
    report.fps[label] = { failure: String(error).slice(0, 300) };
    console.log(`fps FAILED ${label}: ${String(error).slice(0, 160)}`);
  }
}

// One recording of the home page scrolled end to end.
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
    recordVideo: { dir: OUT, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(1500);
  const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; y <= height; y += 320) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(1200);
  const video = page.video();
  await context.close();
  if (video) report.video = await video.path();
  console.log(`video: ${report.video}`);
} catch (error) {
  report.video = { failure: String(error).slice(0, 300) };
  console.log(`video FAILED: ${String(error).slice(0, 160)}`);
}

await writeFile(join(OUT, "filmstrips-report.json"), JSON.stringify(report, null, 1));
console.log(`filmstrips written to ${OUT}: ${report.sections.length} sections, fps ${JSON.stringify(report.fps)}`);
await browser.close();
if (server) server.close();
