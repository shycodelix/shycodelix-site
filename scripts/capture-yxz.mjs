#!/usr/bin/env node
/* Capture the same routes at 390 and 1440 for the before/after record. */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
const ROOT = resolve(import.meta.dirname, "..");
const BASE = (process.argv[2] || "http://127.0.0.1:3001").replace(/\/$/, "");
const OUT = resolve(ROOT, process.argv[3] || "qa-reports/yxz-pass/after");
const ROUTES = [["home", "/"], ["about", "/about/"], ["work", "/work/"], ["work-avante", "/work/avante/"], ["play", process.argv[4] || "/play/"]];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const [width, height] of [[390, 844], [1440, 900]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  for (const [name, route] of ROUTES) {
    const page = await ctx.newPage();
    const res = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 45000 }).catch(() => null);
    await page.waitForTimeout(900);
    const finalUrl = page.url().replace(BASE, "");
    await page.screenshot({ path: resolve(OUT, `${name}-${width}.png`), fullPage: true }).catch(() => {});
    console.log(`${width} ${name} ${res?.status() || 0} ${route} -> ${finalUrl}`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
