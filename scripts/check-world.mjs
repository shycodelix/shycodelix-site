#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:world — the guard that opens the desk, presses AVANTE_OPEN_WORLD.EXE and
   checks the world inside that window.

   A green build that serves a route the browser cannot boot is worse than a red
   one, so this drives the *production export* in real Chromium and fails on:

     - the error boundary text "This page stopped responding"
     - no <canvas> within 60 s
     - `window.__avante` still undefined once the canvas is up
     - any resource response in the 400s (a vendored asset that 404s is a broken
       asset, not a warning)
     - any uncaught page exception

   It serves `out/` itself, so no dev server or network dependency is involved.

   Usage: node scripts/check-world.mjs [--url <origin>] [--timeout 60000]
   --------------------------------------------------------------------------- */

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, normalize, extname } from "node:path";
import { chromium } from "playwright";

const ARGS = process.argv.slice(2);
const urlArg = ARGS.indexOf("--url");
const GIVEN_ORIGIN = urlArg >= 0 ? ARGS[urlArg + 1] : null;
const timeoutArg = ARGS.indexOf("--timeout");
const TIMEOUT = timeoutArg >= 0 ? Number(ARGS[timeoutArg + 1]) : 60_000;
const ROOT = process.cwd();
const OUT = join(ROOT, "out");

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

/** Serve the static export the way the deployed host does. */
async function serveExport() {
  await stat(OUT);
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      let path = decodeURIComponent(url.pathname);
      if (path.endsWith("/")) path += "index.html";
      let file = normalize(join(OUT, path));
      if (!file.startsWith(OUT)) {
        response.writeHead(403).end("forbidden");
        return;
      }
      try {
        const info = await stat(file);
        if (info.isDirectory()) file = join(file, "index.html");
      } catch {
        if (!extname(file)) file += ".html";
      }
      const body = await readFile(file);
      response.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      response.end(body);
    } catch {
      response.writeHead(404, { "content-type": "text/plain" }).end("not found");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, origin: `http://127.0.0.1:${port}` };
}

const problems = [];
const report = (line) => problems.push(line);

const served = GIVEN_ORIGIN ? null : await serveExport();
const origin = GIVEN_ORIGIN || served.origin;

let browser = null;
try {
  browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
} catch (error) {
  console.error(`check:world cannot launch Chromium: ${error.message}`);
  console.error("Install it with: npx playwright install chromium");
  await served?.server.close();
  process.exit(2);
}

const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();

const exceptions = [];
page.on("pageerror", (error) => exceptions.push(error.message));
const failures = new Map();
page.on("response", (response) => {
  const status = response.status();
  if (status >= 400 && status < 500) failures.set(response.url(), status);
});
const consoleErrors = [];
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

const target = `${origin}/os/desktop/?debug=1`;
let canvasUp = false;
try {
  // The desk, then the one door: AVANTE_OPEN_WORLD.EXE.
  const { openWorld } = await import("./lib/open-world.mjs");
  await openWorld(page, { origin, search: "debug=1", timeout: TIMEOUT });
  canvasUp = true;
} catch {
  report(`no world canvas behind ${target} within ${TIMEOUT} ms`);
}

const body = await page.evaluate(() => document.body?.innerText?.slice(0, 2000) || "").catch(() => "");
if (/This page stopped responding/i.test(body)) {
  report('the error boundary rendered: "This page stopped responding"');
}

let avante = null;
if (canvasUp) {
  // The world exposes `window.__avante` once the sim and renderer are wired.
  try {
    await page.waitForFunction(() => typeof window.__avante === "function", null, { timeout: 30_000 });
  } catch {
    report("window.__avante is still undefined 30 s after the canvas appeared");
  }
  avante = await page.evaluate(() => (typeof window.__avante === "function" ? window.__avante() : null)).catch(() => null);
  if (!avante) report("window.__avante() returned nothing");
}

for (const [url, status] of failures) report(`${status} ${url}`);
for (const message of exceptions) report(`uncaught: ${message}`);
for (const message of consoleErrors.filter((line) => !/Failed to load resource/i.test(line))) {
  report(`console: ${message}`);
}

// The spawn sightline, as a scene-space assertion: the camera must start in clear
// room, and the low-left quadrant must not be a wall of geometry. Rays come from
// the page's own probe(), so this fails on the world that ships, not on a fixture.
const spawn = avante?.atmosphere?.spawn;
if (!spawn) {
  report("spawn probe missing from atmosphere.spawn (the gate cannot see the sightline)");
} else {
  if (typeof spawn.nearest !== "number") {
    report("spawn probe found no hits at all — the scene graph is empty under the camera");
  } else if (spawn.nearest < 2.0) {
    report(
      `spawn view is obstructed: nearest hit ${spawn.nearest} m (${spawn.nearestName || "unnamed"}) at centre-ish pixels, need >= 2.0 m`,
    );
  }
  // Measured on this scene: the desk wall gave a spread of 0.04 m across the centre
  // grid; the street-facing spawn gives 0.89 m of depth across buildings 6–7 m out.
  // 0.5 m separates "one flat surface in your face" from "a scene with depth".
  if (typeof spawn.centreSpread === "number" && spawn.centreSpread < 0.5) {
    report(
      `spawn centre grid is a flat surface: all hits within ${spawn.centreSpread} m of each other, need >= 0.5 m of depth variety`,
    );
  }
  // A walker on the spawn is the same fault as a wall: a body 0.5 m from an eye
  // -height camera is a skin-coloured sheet across the frame. Measured, not
  // assumed, because the crowd is rebuilt from the workspace roster.
  if (typeof spawn.nearestWalker === "number" && spawn.nearestWalker < 1.5) {
    report(
      `a walker stands on the spawn: nearest drawn walker ${spawn.nearestWalker} m (need >= 1.5 m)`,
    );
  }
  if (spawn.lowLeftCoverage > 0.15) {
    report(
      `spawn low-left quadrant is blocked: ${Math.round(spawn.lowLeftCoverage * 100)}% of its rays hit within 2 m (max 15%)`,
    );
  }
}

const summary = avante?.atmosphere
  ? `canvas ok · crowd ${avante.atmosphere.crowd?.[0]?.count ?? 0}${avante.atmosphere.crowd?.[0]?.rigged ? " rigged" : ""} · town ${
      avante.atmosphere.town ? `${avante.atmosphere.town.slots} slots / ${avante.atmosphere.town.draws} draws` : "none"
    } · spawn ${avante.atmosphere.spawn ? `${avante.atmosphere.spawn.nearest}m/${avante.atmosphere.spawn.nearestName || "?"} lowleft ${Math.round((avante.atmosphere.spawn.lowLeftCoverage || 0) * 100)}%` : "unprobed"}`
  : "canvas up, world stats unavailable";

await context.close();
await browser.close();
await served?.server.close();

if (problems.length) {
  console.error(`check:world FAILED against ${target}`);
  for (const line of [...new Set(problems)]) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(`check:world ok: ${target} · ${summary}`);
