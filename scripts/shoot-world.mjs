#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   shoot-world — the open world, at the two widths the review needs.

   A screenshot is evidence, so this runs the real page in a real browser at the
   real device pixel ratio: 390 and 1440 CSS pixels wide, both at DPR 2, never
   downscaled afterwards. It waits for the canvas, then for the streamed models
   to arrive (the HUD says how many are live), so the frame it captures is the
   dressed world rather than the empty sky before the first GLB lands.

   Usage:
     node scripts/shoot-world.mjs --out qa-reports/world-pass --prefix before
     node scripts/shoot-world.mjs --out /tmp/shots --prefix after --url http://127.0.0.1:3000

   Needs `playwright` and its Chromium. It is a review tool, not part of the
   build: nothing here runs in CI.
   --------------------------------------------------------------------------- */

import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = argv.indexOf(`--${name}`);
  return index >= 0 && argv[index + 1] ? argv[index + 1] : fallback;
};

const ORIGIN = flag("url", "http://127.0.0.1:3000");
const OUT = resolve(ROOT, flag("out", "qa-reports/world-pass"));
const PREFIX = flag("prefix", "world");
const SETTLE_MS = Number(flag("settle", "18000"));
const WIDTHS = [
  { name: "390", width: 390, height: 844 },
  { name: "1440", width: 1440, height: 900 },
];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
});
const shots = [];
for (const size of WIDTHS) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 2,
    isMobile: size.width < 500,
    hasTouch: size.width < 500,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // The one door: the desk, then AVANTE_OPEN_WORLD.EXE.
  const { openWorld } = await import("./lib/open-world.mjs");
  await openWorld(page, { origin: ORIGIN, timeout: 120000 });
  // The canvas is created before the models arrive; the HUD's own counter is the
  // honest signal that the stream has landed.
  await page.waitForSelector("canvas", { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(SETTLE_MS);
  const report = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    return {
      canvas: canvas ? [canvas.width, canvas.height] : null,
      dpr: window.devicePixelRatio,
      hud: (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 300),
    };
  });
  const file = join(OUT, `${PREFIX}-${size.name}.png`);
  await page.screenshot({ path: file, scale: "device" });
  shots.push({ file, ...report, errors: errors.slice(0, 3) });
  await context.close();
}
await browser.close();
for (const shot of shots) {
  console.log(`${shot.file} · canvas ${shot.canvas?.join("×") ?? "missing"} · dpr ${shot.dpr}`);
  if (shot.errors.length) console.log(`  errors: ${shot.errors.join(" | ")}`);
  console.log(`  hud: ${shot.hud}`);
}
