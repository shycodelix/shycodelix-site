/* Walk from the entry to the lounge and save the planter view at 1440 and 390.
   Usage: node scripts/capture-kanda-lounge.mjs <origin> <outputPrefix> */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const origin = (process.argv[2] || "http://127.0.0.1:3019").replace(/\/$/, "");
const prefix = process.argv[3] || "qa/kanda-lounge-planter";
await mkdir(dirname(prefix), { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${origin}/penthouse/`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.locator('[data-engine="avante-room-step"][data-ready="ready"]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(2000);
    await page.locator("canvas").click({ position: { x: 30, y: 30 } }).catch(() => {});
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    const start = Date.now();
    while (Date.now() - start < 30000) {
      const zone = await page.locator('[data-engine="avante-room-step"]').evaluate((el) => el.dataset.zone);
      if (zone === "lounge") break;
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(1700);
    await page.keyboard.up("w");
    await page.keyboard.up("Shift");
    await page.waitForTimeout(900);
    const attrs = await page.locator('[data-engine="avante-room-step"]').evaluate((el) => ({
      engine: el.dataset.engine,
      zone: el.dataset.zone,
      ready: el.dataset.ready,
      avatar: el.dataset.avatar,
      steps: el.dataset.steps,
    }));
    await page.screenshot({ path: `${prefix}-${width}.png` });
    console.log(width, JSON.stringify(attrs), "errors", errors.length);
    await page.close();
  }
} finally {
  await browser.close();
}
