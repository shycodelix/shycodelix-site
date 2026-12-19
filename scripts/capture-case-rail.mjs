/* Capture the case-study chapter rail (and the collage gallery) at 1440 and 390.
   Usage: node scripts/capture-case-rail.mjs <origin> [slug] [outputPrefix] */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const origin = (process.argv[2] || "http://127.0.0.1:3019").replace(/\/$/, "");
const slug = process.argv[3] || "shycodelix-site";
const prefix = process.argv[4] || "qa/case-chapter-rail";
await mkdir(dirname(prefix), { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const res = await page.goto(`${origin}/work/${slug}/`, { waitUntil: "networkidle", timeout: 60000 });
    if (!res?.ok()) throw new Error(`${width}: HTTP ${res?.status()}`);
    const rail = page.locator(".st-chapters");
    await rail.waitFor({ timeout: 30000 });
    await rail.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    const attrs = await page.locator(".st-chapters").evaluate((el) => ({
      links: el.querySelectorAll("a").length,
      active: el.querySelectorAll('a[data-active="true"]').length,
      label: el.querySelector(".st-chapters-kicker")?.textContent?.trim() || "",
    }));
    await page.screenshot({ path: `${prefix}-${width}.png` });
    const collage = page.locator(".st-collage");
    let collageCount = 0;
    if (await collage.count()) {
      await collage.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(900);
      collageCount = await collage.locator("figure").count();
      await page.screenshot({ path: `${prefix.replace(/rail$/, "collage")}-${width}.png` });
    }
    console.log(width, JSON.stringify({ ...attrs, collageCount }), "errors", errors.length);
    await page.close();
  }
} finally {
  await browser.close();
}
