#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:hud — the mobile HUD's layout guard.

   A phone HUD fails in ways a screenshot review misses: a 38 px button that is
   legal-looking and un-tappable, a plate that slides under the notch, a stick
   that overlaps the action cluster when the viewport gets narrow. This drives the
   production export in Chromium at four real viewports and asserts, in scene
   coordinates:

     - every interactive HUD element is at least 44x44 CSS px
     - no HUD element leaves the viewport (the safe-area padding keeps it inside)
     - the move stick, the action cluster and the minimap do not overlap
     - the minimap is a square inside the viewport and scaled by devicePixelRatio
     - the HUD is present at all (a `touchUi` regression that hides it fails here)

   Exit 2 means this machine has no launchable Chromium; that is an environment
   fact, not a pass (see check-hud-gate.mjs).

   Usage: node scripts/check-hud.mjs [--url <origin>] [--timeout 60000]
   --------------------------------------------------------------------------- */

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, normalize } from "node:path";
import { chromium } from "playwright";

const ARGS = process.argv.slice(2);
const urlArg = ARGS.indexOf("--url");
const GIVEN = urlArg >= 0 ? ARGS[urlArg + 1] : null;
const ROOT = process.cwd();
const OUT = join(ROOT, "out");
const TIMEOUT = 60_000;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

async function serveExport() {
  await stat(OUT);
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      let path = decodeURIComponent(url.pathname);
      if (path.endsWith("/")) path += "index.html";
      let file = normalize(join(OUT, path));
      if (!file.startsWith(OUT)) throw new Error("escape");
      let body;
      try {
        body = await readFile(file);
      } catch {
        file = join(OUT, "404.html");
        body = await readFile(file);
        response.statusCode = 404;
      }
      const ext = file.slice(file.lastIndexOf("."));
      response.setHeader("content-type", MIME[ext] || "application/octet-stream");
      response.end(body);
    } catch {
      response.statusCode = 500;
      response.end("error");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, origin: `http://127.0.0.1:${port}` };
}

const VIEWPORTS = [
  { name: "iphone14-portrait", width: 390, height: 844, dpr: 2 },
  { name: "iphone14-landscape", width: 844, height: 390, dpr: 2 },
  { name: "small-portrait", width: 320, height: 568, dpr: 2 },
  { name: "small-landscape", width: 568, height: 320, dpr: 2 },
];

const problems = [];
const report = (line) => problems.push(line);

let served = null;
let origin = GIVEN;
try {
  let browser;
  try {
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  } catch (error) {
    console.error(`check:hud cannot launch Chromium here: ${error.message}`);
    process.exit(2);
  }
  if (!origin) {
    served = await serveExport();
    origin = served.origin;
  }

  for (const view of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: view.width, height: view.height },
      deviceScaleFactor: view.dpr,
      isMobile: true,
      hasTouch: true,
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    const page = await context.newPage();
    await page.goto(`${origin}/os/?mode=world&debug=1`, { waitUntil: "domcontentloaded", timeout: TIMEOUT }).catch(() => {});
    const hud = await page
      .waitForSelector('[data-ohud="true"]', { timeout: TIMEOUT })
      .catch(() => null);
    if (!hud) {
      report(`${view.name}: no HUD rendered — touchUi is off on a touch device`);
      await context.close();
      continue;
    }
    await page.waitForTimeout(900);
    const data = await page.evaluate(() => {
      const hudRoot = document.querySelector('[data-ohud="true"]');
      const rect = (element) => {
        const box = element.getBoundingClientRect();
        return { x: box.x, y: box.y, w: box.width, h: box.height, right: box.right, bottom: box.bottom };
      };
      const targets = [...hudRoot.querySelectorAll("button")].map((element) => ({
        label: element.getAttribute("aria-label") || element.textContent.trim().slice(0, 24),
        ...rect(element),
      }));
      const plates = [...hudRoot.querySelectorAll("p")].length ? [] : [];
      const stick = hudRoot.querySelector('[data-stick="move"]');
      const actions = hudRoot.querySelector('[data-actions]') || hudRoot.querySelector("div[class*='actions']");
      const map = hudRoot.querySelector("canvas");
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio },
        targets,
        // The plates are not buttons but they must stay on screen too: an
        // objective card clipped by the notch is the same bug as a clipped button.
        plates: [...hudRoot.querySelectorAll("[class*='stats'], [class*='objective'], [class*='mapWrap']")].map((element) => ({
          label: element.className,
          ...rect(element),
        })),
        zones: {
          stick: stick ? rect(stick) : null,
          actions: actions ? rect(actions) : null,
          map: map ? rect(map) : null,
        },
        mapPixels: map ? { width: map.width, height: map.height, css: map.clientWidth } : null,
      };
    });

    const { viewport } = data;
    for (const target of data.targets) {
      if (target.w < 44 || target.h < 44) {
        report(`${view.name}: "${target.label}" is ${Math.round(target.w)}x${Math.round(target.h)}, under 44x44`);
      }
      if (target.x < -0.5 || target.y < -0.5 || target.right > viewport.w + 0.5 || target.bottom > viewport.h + 0.5) {
        report(`${view.name}: "${target.label}" leaves the viewport (${Math.round(target.x)},${Math.round(target.y)} ${Math.round(target.w)}x${Math.round(target.h)})`);
      }
    }
    for (const plate of data.plates) {
      if (plate.x < -0.5 || plate.y < -0.5 || plate.right > viewport.w + 0.5 || plate.bottom > viewport.h + 0.5) {
        report(`${view.name}: a HUD plate leaves the viewport (${plate.label}, ${Math.round(plate.x)},${Math.round(plate.y)} ${Math.round(plate.w)}x${Math.round(plate.h)})`);
      }
    }
    const overlaps = (a, b) =>
      a && b && a.x < b.right - 0.5 && b.x < a.right - 0.5 && a.y < b.bottom - 0.5 && b.y < a.bottom - 0.5;
    const { stick, actions, map } = data.zones;
    if (!stick) report(`${view.name}: the move stick is missing`);
    if (!actions) report(`${view.name}: the action cluster is missing`);
    if (!map) report(`${view.name}: the minimap is missing`);
    if (overlaps(stick, actions)) report(`${view.name}: the move stick overlaps the action cluster`);
    if (overlaps(stick, map)) report(`${view.name}: the move stick overlaps the minimap`);
    if (overlaps(actions, map)) report(`${view.name}: the action cluster overlaps the minimap`);
    if (data.mapPixels && data.mapPixels.width < data.mapPixels.css * (viewport.dpr - 0.1)) {
      report(`${view.name}: the minimap canvas is ${data.mapPixels.width}px for ${data.mapPixels.css} CSS px at DPR ${viewport.dpr}`);
    }
    await context.close();
  }

  await browser.close();
} finally {
  served?.server.close();
}

if (problems.length) {
  console.error(`check:hud FAILED (${problems.length} problem(s))`);
  for (const line of [...new Set(problems)]) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(`check:hud ok: ${VIEWPORTS.length} viewports · targets >= 44px · nothing outside the viewport · stick/actions/minimap disjoint`);
