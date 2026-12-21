/* R-165 lounge capture and timing: walk from the entry to the same lounge
   pose as capture-kanda-lounge.mjs and save screenshots plus a rAF sample.
   Usage: node scripts/capture-r165-lounge.mjs <origin> <outputPrefix> [dpr]
   DPR defaults to 2 for native captures; pass 1 for the R-154-style timing. */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const origin = (process.argv[2] || "http://127.0.0.1:3019").replace(/\/$/, "");
const prefix = process.argv[3] || "qa/r165/r165-lounge";
const dpr = Number(process.argv[4] || 2);
await mkdir(dirname(prefix), { recursive: true });

const browser = await chromium.launch({ headless: true });
const rows = [];
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: dpr });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${origin}/penthouse/`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.locator('[data-engine="avante-room-step"][data-ready="ready"]').waitFor({ timeout: 60000 });
    await page.waitForFunction(() => {
      const canvas = document.querySelector('[data-engine="avante-room-step"] canvas');
      const state = canvas?.dataset.loungeFloor;
      return state === "ready" || state === "fallback" || state === undefined;
    }, null, { timeout: 30000 });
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
    const attrs = await page.locator('[data-engine="avante-room-step"]').evaluate((el) => {
      const canvas = el.querySelector("canvas");
      return {
        engine: el.dataset.engine,
        zone: el.dataset.zone,
        ready: el.dataset.ready,
        avatar: el.dataset.avatar,
        steps: el.dataset.steps,
        shading: canvas?.dataset.floorShading || "",
        loungeFloor: canvas?.dataset.loungeFloor ?? "procedural",
        canvasBacking: `${canvas?.width}x${canvas?.height}`,
        canvasClient: `${canvas?.clientWidth}x${canvas?.clientHeight}`,
      };
    });
    await page.screenshot({ path: `${prefix}-${width}.png` });
    const sample = await page.evaluate(() => new Promise((resolve) => {
      const canvas = document.querySelector('[data-engine="avante-room-step"] canvas');
      const times = [];
      let t0 = 0;
      const tick = (now) => {
        if (!t0) t0 = now;
        times.push(now);
        if (now - t0 < 4000) requestAnimationFrame(tick);
        else {
          const deltas = [];
          for (let i = 1; i < times.length; i += 1) deltas.push(times[i] - times[i - 1]);
          deltas.sort((a, b) => a - b);
          const seconds = (times[times.length - 1] - times[0]) / 1000;
          const avgMs = deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length);
          resolve({
            frames: deltas.length,
            seconds: Number(seconds.toFixed(2)),
            fps: Number((deltas.length / seconds).toFixed(1)),
            avgMs: Number(avgMs.toFixed(2)),
            p95Ms: Number((deltas[Math.floor(deltas.length * 0.95)] || 0).toFixed(2)),
            calls: Number(canvas?.dataset.calls || 0),
            triangles: Number(canvas?.dataset.triangles || 0),
            backing: `${canvas?.width}x${canvas?.height}`,
            dpr: window.devicePixelRatio,
          });
        }
      };
      requestAnimationFrame(tick);
    }));
    const row = { width, dpr, ...attrs, timing: sample, errors };
    rows.push(row);
    console.log(JSON.stringify(row));
    await page.close();
  }
} finally {
  await browser.close();
}
