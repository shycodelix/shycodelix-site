/* One picture of the world, taken where WebGL can actually draw.

   The sandbox a pass runs in has no GPU and its Chromium refuses to make a
   WebGL context that survives a screenshot, so every visual claim has been
   "Andy's capture, not this pass's". This script runs on a GitHub runner
   instead, where Chromium can fall back to SwiftShader — a software
   rasteriser — and the picture is real.

     xvfb-run -a node scripts/capture-world.mjs

   Inputs, all from the environment so a workflow input can drive them:

     CAPTURE_W / CAPTURE_H   viewport in CSS pixels        (default 1440 x 900)
     CAPTURE_DPR             device pixel ratio            (default 2)
     CAPTURE_NAME            file name without extension   (default world-1440)
     CAPTURE_ROUTE           route to open                 (default /os/desktop/)
     CAPTURE_APP             press the desktop icon first  (default 1)
     CAPTURE_SETTLE          ms to wait before the shutter (default 12000)
     CAPTURE_SCROLL          page mode only: scroll to a selector mid-wait (default "")
     CAPTURE_REDUCED         page mode only: 1 emulates reduced motion (default 0)

   Page mode is the editorial twin of the world shot: `CAPTURE_APP=0` on a route
   that is not the desk. It scrolls to the named selector while the settle
   runs, so a scroll reveal has fired by the shutter, and records the reveal
   counts in the log line — the picture alone cannot say whether the observer
   fired, or whether the sheet settled it under reduced motion.

   It serves `out/` itself, so no dev server is started and the tree under test
   is the export that ships.
*/
import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const W = Number(process.env.CAPTURE_W || 1440);
const H = Number(process.env.CAPTURE_H || 900);
const DPR = Number(process.env.CAPTURE_DPR || 2);
const NAME = process.env.CAPTURE_NAME || `world-${W}`;
const ROUTE = process.env.CAPTURE_ROUTE || "/os/desktop/";
const OPEN_APP = process.env.CAPTURE_APP !== "0";
const PAGE_MODE = !OPEN_APP;
const ROUTE_CLEAN = ROUTE.split("#")[0].replace(/\/+$/, "") || "/";
const IS_ROOM = ROUTE_CLEAN === "/room";
const IS_PHONE = NAME.includes("phone");
// R-012: editorial and room shots are the whole page, not one viewport.
const FULL_PAGE = PAGE_MODE;
// SwiftShader's fullPage capture repeats content past 8192 device px; tall
// pages are captured in clipped tiles at DPR 2 and stitched, with no downscale.
const TILE_LIMIT = Number(process.env.CAPTURE_TILE_LIMIT || 8000);
const TILE_CSS = Number(process.env.CAPTURE_TILE_CSS || Math.floor(7000 / DPR));
// A tip cannot be hovered by a script that never moves a pointer, but it can be
// focused: the HUD opens a tip on focus, so naming one here puts it in the frame.
const TIP = process.env.CAPTURE_TIP || "";
const SETTLE = Number(process.env.CAPTURE_SETTLE || (PAGE_MODE ? 5000 : 12000));
const SCROLL_TO = process.env.CAPTURE_SCROLL || "";
const REDUCED = process.env.CAPTURE_REDUCED === "1";
const OUT = "out";
const DIR = "captures";
const PORT = Number(process.env.CAPTURE_PORT || 3400);

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".hdr": "image/vnd.radiance",
  ".mp4": "video/mp4", ".txt": "text/plain", ".xml": "application/xml", ".pdf": "application/pdf",
};

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(String(req.url || "/").split("?")[0]));
  for (const candidate of [join(OUT, path), join(OUT, path, "index.html")]) {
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

// SwiftShader is the point of this job: a runner has no GPU, so the software
// rasteriser is the only thing that can draw the scene at all.
const browser = await chromium.launch({
  headless: true,
  args: [
    "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist", "--enable-webgl", "--disable-dev-shm-usage", "--no-sandbox",
  ],
});
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: DPR,
  reducedMotion: REDUCED ? "reduce" : "no-preference",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(String(error).slice(0, 240)));
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text().slice(0, 240)); });

/** R-012: the facts that sit next to every shot in `<name>.json`. */
async function stats() {
  return page.evaluate(() => {
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const visible = (el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0.02 && r.width > 0 && r.height > 0;
    };
    const corners = [...document.querySelectorAll("[data-corner]")].map((el) => ({
      id: el.getAttribute("data-corner"),
      text: (el.textContent || "").trim(),
      label: el.getAttribute("aria-label"),
      visible: visible(el),
      box: rect(el),
    }));
    const canvases = [...document.querySelectorAll("canvas")].map((c) => ({
      box: rect(c),
      width: c.width,
      height: c.height,
      cssBox: `${Math.round(c.getBoundingClientRect().width)}x${Math.round(c.getBoundingClientRect().height)}`,
    }));
    // A blank 2D canvas is the failure a screenshot cannot name by itself.
    let canvas2d = null;
    const c2 = [...document.querySelectorAll("canvas")].find((c) => c.getContext("2d"));
    if (c2) {
      const ctx = c2.getContext("2d");
      const sw = Math.max(1, c2.width), sh = Math.max(1, c2.height);
      let nonBlank = 0, total = 0;
      const colours = new Set();
      for (let gy = 0; gy < 16; gy += 1) {
        for (let gx = 0; gx < 16; gx += 1) {
          const x = Math.min(sw - 1, Math.floor((gx + 0.5) * sw / 16));
          const y = Math.min(sh - 1, Math.floor((gy + 0.5) * sh / 16));
          const d = ctx.getImageData(x, y, 1, 1).data;
          total += 1;
          if (d[3] > 0 && (d[0] + d[1] + d[2]) > 0) nonBlank += 1;
          colours.add(`${d[0]},${d[1]},${d[2]},${d[3]}`);
        }
      }
      canvas2d = { sampled: total, nonBlank, colours: colours.size, nonBlankRatio: +(nonBlank / total).toFixed(3) };
    }
    const world = document.querySelector('[data-sandbox="world"]');
    const phone = document.querySelector('[data-sandbox="phone"]');
    const sb = window.__sandbox;
    const st = sb?.state || null;
    const worldState = st ? { node: st.node, mission: st.mission?.status ?? null, money: st.money ?? null, timeMinutes: st.timeMinutes ?? null, weather: st.weather ?? null, phoneOpen: st.phone?.open ?? null, phoneApp: st.phone?.app ?? null } : null;
    const room = window.__room07 || null;
    const headings = [...document.querySelectorAll("h1")].map((h) => (h.textContent || "").trim().replace(/\s+/g, " "));
    return {
      url: location.href,
      title: document.title,
      viewport: { width: innerWidth, height: innerHeight },
      dpr: devicePixelRatio,
      document: { scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight },
      headings,
      corners,
      canvases,
      canvas2d,
      world: world ? { node: world.getAttribute("data-node"), mission: world.getAttribute("data-mission"), money: world.getAttribute("data-money") } : null,
      phone: phone ? { open: true, app: phone.querySelector("[aria-pressed='true']")?.textContent?.trim() || null } : { open: false },
      sandboxReady: window.__sandboxReady === true,
      sandboxState: worldState,
      sandboxPerf: window.__sandboxPerf || sb?.perf || null,
      room07: room ? { ready: room.ready ?? null, dpr: room.dpr ?? null, draws: room.draws ?? null, tris: room.tris ?? null } : null,
      fonts: document.fonts?.status || null,
    };
  });
}

const facts = { viewport: `${W}x${H}`, dpr: DPR, route: ROUTE, name: NAME, fullPage: FULL_PAGE };
try {
  await page.goto(`http://127.0.0.1:${PORT}${ROUTE}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  if (ROUTE_CLEAN === "/os") {
    // `/os` is a client redirect to the desktop; wait for it so the shot is the page.
    await page.waitForURL((url) => url.pathname.startsWith("/os/desktop"), { timeout: 15000 }).catch(() => {});
  }
  if (IS_ROOM && PAGE_MODE) {
    // R-012: `/room/` opens Room 07 first. Walk through the exit door, then wait
    // for the Kanda Street world graph to be live before the shutter.
    const exit = page.locator('button[data-control="exit"]').first();
    await exit.waitFor({ state: "visible", timeout: 120000 });
    await exit.click();
    await page.waitForFunction(() => window.__sandboxReady === true && document.querySelector('[data-sandbox="world"]'), null, { timeout: 120000 });
    await page.waitForFunction(() => window.__sandbox?.state?.node === "kanda-street", null, { timeout: 30000 }).catch(() => {});
    facts.worldEntered = true;
    if (IS_PHONE) {
      const phoneButton = page.locator('button[data-action="phone"]').first();
      await phoneButton.waitFor({ state: "visible", timeout: 120000 });
      await phoneButton.click();
      await page.waitForSelector('[data-sandbox="phone"]', { state: "visible", timeout: 30000 });
      facts.phoneOverlay = true;
    }
  }
  if (OPEN_APP) {
    // The wallpaper icon is hidden below 640 px on purpose — the Dock carries
    // the app there — so the door is whichever of the two is actually visible.
    const icon = page.locator(".desk-icon");
    if (await icon.isVisible().catch(() => false)) {
      await icon.click();
    } else {
      // The app is ROOM 07.EXE: the old label named the world this room replaced.
      const dock = page.locator('.desk-dock-item[aria-label="Open ROOM 07.EXE"]');
      await dock.waitFor({ state: "visible", timeout: 60000 });
      await dock.click();
    }
  }
  // A page without a canvas is a page with nothing to draw, not a failure: the
  // roster wall has no canvas and the wait used to burn two minutes on it.
  const canvas = await page.waitForSelector("canvas", { timeout: PAGE_MODE ? 5000 : 120000 }).catch(() => null);
  facts.canvas = canvas ? await canvas.boundingBox() : null;
  // A WebGL context is proof the rasteriser is drawing, not a blank sheet: the
  // screenshot of a dead context is a white page that looks like a bug.
  facts.webgl = await page.evaluate(() => {
    const c = document.querySelector("canvas");
    const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
    if (!gl) return c && c.getContext("2d") ? "2d canvas (no webgl needed)" : "no context";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "context without a renderer name";
  });
  await page.waitForTimeout(SETTLE);
  if (SCROLL_TO) {
    // A scroll reveal reads its stagger from `--d`; hold the frame long enough
    // for it to land, then say how many reveals fired and how many settled.
    await page.locator(SCROLL_TO).first().scrollIntoViewIfNeeded({ timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
    facts.reveals = await page.evaluate(() => ({
      total: document.querySelectorAll(".reveal").length,
      in: document.querySelectorAll(".reveal.in").length,
    }));
  }
  // A route may name a section (`/#clients`). The hash is applied after the page
  // has drawn, because a client-rendered section can arrive after the load event.
  const hash = ROUTE.includes("#") ? ROUTE.slice(ROUTE.indexOf("#")) : "";
  if (hash.length > 1) {
    // `scrollIntoViewIfNeeded` ignores `scroll-margin-top`, so the picture would
    // not show what a real deep link shows. A deep link lands the target at the
    // top of the viewport, minus the section's own scroll offset: scroll that
    // way, then report where the heading actually sat.
    await page.evaluate((sel) => {
      document.querySelector(sel)?.scrollIntoView({ block: "start", behavior: "instant" });
    }, hash).catch(() => {});
    await page.waitForTimeout(400);
    facts.scrolledTo = hash;
    facts.hashTop = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const head = el.querySelector("h2, h1, .ed-head") || el;
      const bar = document.querySelector(".rd-rail, .cb-top");
      return {
        section: Math.round(el.getBoundingClientRect().top),
        heading: Math.round(head.getBoundingClientRect().top),
        barBottom: bar ? Math.round(bar.getBoundingClientRect().bottom) : 0,
      };
    }, hash).catch(() => null);
  }
  // One pass over the frame a reader gets: the page's own width, every target
  // smaller than a thumb, and every element a fixed bar sits on. The bars are
  // skipped as subjects, because a bar is always over itself.
  facts.layout = await page.evaluate(() => {
    const bars = [...document.querySelectorAll(".cb-top, .cb-bottom, .rd-rail")].map((el) => ({
      which: el.className.split(" ").find((c) => /^cb-/.test(c)) || el.className.split(" ")[0],
      box: el.getBoundingClientRect().toJSON(),
    }));
    const small = [];
    const under = [];
    const seen = new Set();
    for (const el of document.querySelectorAll("a[href], button, [role=button], input, select, textarea, summary")) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.05) continue;
      if (el.closest(".cb")) continue;
      const label = (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 30);
      const key = label + "|" + Math.round(r.x) + "|" + Math.round(r.y);
      if (seen.has(key)) continue;
      seen.add(key);
      if (r.width < 44 || r.height < 44) small.push(Math.round(r.width) + "x" + Math.round(r.height) + ' "' + label + '"');
      for (const bar of bars) {
        if (r.top < bar.box.bottom && r.bottom > bar.box.top && r.left < bar.box.right && r.right > bar.box.left) {
          under.push('"' + label + '" under ' + bar.which);
        }
      }
    }
    return {
      overflowX: document.documentElement.scrollWidth - innerWidth,
      bars: bars.map((b) => b.which + " " + Math.round(b.box.height) + "px"),
      smallCount: small.length,
      small: small.slice(0, 40),
      under: under.slice(0, 20),
    };
  }).catch((e) => String(e).slice(0, 200));
  if (TIP) {
    // The desk row names its buttons with data-tip; the phone layout has no row
    // and names its chips with aria-label. Whichever is on screen opens the tip.
    const desktop = page.locator(`.rw-actions button[data-tip="${TIP}"]`).first();
    const button = (await desktop.isVisible().catch(() => false))
      ? desktop
      : page.locator(`button[aria-label="${TIP}"]`).first();
    await button.focus({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1200);
    facts.tip = await page.evaluate(() => {
      const el = document.querySelector(".rw-tip");
      if (!el) return null;
      const box = el.getBoundingClientRect();
      const css = getComputedStyle(el);
      // The style dump: a tip that exists and does not paint is a stack question,
      // and these six values answer it without another guess.
      return {
        text: el.textContent, x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height),
        style: { zIndex: css.zIndex, visibility: css.visibility, opacity: css.opacity, position: css.position, display: css.display, color: css.color, background: css.backgroundColor },
        parent: el.parentElement?.tagName + "." + (el.parentElement?.className || ""),
        // The frame the tip is placed in, so a missing tip can be read as a
        // coordinate question instead of a paint question.
        win: (() => { const b = document.querySelector(".desk-win")?.getBoundingClientRect(); return b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null; })(),
      };
    });
  }
  await mkdir(DIR, { recursive: true });
  // The shutter is 300 s because a software-rasterised 2880x1800 frame took
  // longer than two minutes to encode once. The clip is the app window when the
  // desk has one: the rest of the desk is the same in every capture, and a
  // smaller rectangle is a cheaper one to encode.
  // stats() is read at the shutter, before tiling scrolls or hides fixed chrome.
  const pageStats = await stats();
  const win = await page.locator(".desk-win").first().boundingBox().catch(() => null);
  const shot = !FULL_PAGE && win && win.width > 0
    ? { clip: { x: Math.round(win.x), y: Math.round(win.y), width: Math.round(win.width), height: Math.round(win.height) } }
    : {};
  facts.clip = shot.clip || (FULL_PAGE ? "full page" : "whole page");
  const outPng = join(DIR, `${NAME}.png`);
  const pageBox = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
  if (FULL_PAGE && pageBox.height * DPR > TILE_LIMIT) {
    // The single fullPage shutter repeats the top of the page past 8192 device
    // pixels on SwiftShader. Scroll one viewport at a time and stitch the
    // viewport shots 1:1 at DPR 2: native pixels, no downscale.
    const sharp = (await import("sharp")).default;
    const pieces = [];
    let top = 0;
    let outW = Math.round(pageBox.width * DPR);
    const maxY = Math.max(0, pageBox.height - H);
    let hidFixed = false;
    for (let y = 0; y < pageBox.height; y += H) {
      const h = Math.min(H, pageBox.height - y);
      const scrollY = Math.min(y, maxY);
      await page.evaluate((sy) => window.scrollTo(0, sy), scrollY);
      await page.waitForTimeout(300);
      if (!hidFixed && y > 0) {
        // Fixed labels belong once at the top of the full page, not in every tile.
        await page.addStyleTag({ content: ".cb-set,.progress,.cur-dot,.cur-ring{visibility:hidden !important}" });
        hidFixed = true;
        await page.waitForTimeout(80);
      }
      await page.evaluate(() => Promise.all([...document.images].map((img) => (img.complete ? 0 : new Promise((r) => { img.onload = img.onerror = r; })))));
      const buf = await page.screenshot({ timeout: 300000 });
      const meta = await sharp(buf).metadata();
      if (!pieces.length) outW = meta.width;
      const cropTop = Math.round((y - scrollY) * DPR);
      const cropH = Math.min(Math.round(h * DPR), meta.height - cropTop);
      let tile = buf;
      if (cropTop !== 0 || cropH !== meta.height) {
        tile = await sharp(buf).extract({ left: 0, top: cropTop, width: meta.width, height: cropH }).png().toBuffer();
      }
      pieces.push({ input: tile, left: 0, top });
      top += cropH;
    }
    await sharp({ create: { width: outW, height: top, channels: 3, background: "#ffffff" } })
      .composite(pieces)
      .png()
      .toFile(outPng);
    await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
    facts.tiles = pieces.length;
    facts.tileMode = `${pieces.length} scrolled viewport tiles at DPR ${DPR}, stitched to ${outW}x${top}`;
  } else {
    await page.screenshot({ path: outPng, timeout: 300000, fullPage: FULL_PAGE, ...shot });
  }
  const { statSync } = await import("node:fs");
  facts.file = outPng;
  facts.bytes = statSync(outPng).size;
  // R-012: stats() is written next to the PNG, not only logged.
  facts.stats = pageStats;
  await writeFile(join(DIR, `${NAME}.json`), `${JSON.stringify(facts, null, 2)}\n`);
  facts.ok = facts.bytes > 20000;
} catch (error) {
  facts.ok = false;
  facts.failure = String(error).slice(0, 400);
}
facts.errors = errors.slice(0, 8);
console.log(`capture-stats ${JSON.stringify(facts)}`);
console.log(`capture ${facts.ok ? "ok" : "FAILED"}: ${JSON.stringify(facts, null, 1)}`);
await browser.close();
server.close();
process.exit(facts.ok ? 0 : 1);
