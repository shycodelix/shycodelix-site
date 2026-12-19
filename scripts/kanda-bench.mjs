/* Kanda Afterlight fps check: desktop 1440 and phone 390.
   Usage: node scripts/kanda-bench.mjs <origin> [label] [screenshotDir]
   Runs the live/local `/penthouse/` build in Chromium and reports mean fps
   from requestAnimationFrame callbacks over 4 seconds at each width. */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const origin = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/$/, "");
const label = process.argv[3] || "kanda";
const shots = process.argv[4] || "";
if (shots) await mkdir(shots, { recursive: true });

const browser = await chromium.launch({ headless: true });
const rows = [];
try {
  for (const width of [390, 1440]) {
    const mobile = width === 390;
    const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const response = await page.goto(new URL("/penthouse/", origin).href, { waitUntil: "domcontentloaded", timeout: 60000 });
    if (!response?.ok()) throw new Error(`${width}: /penthouse/ HTTP ${response?.status()}`);
    const scene = page.locator('[data-engine="avante-room-step"][data-ready="ready"]');
    await scene.waitFor({ timeout: 60000 });
    await page.waitForFunction(() => Number(document.querySelector('[data-engine="avante-room-step"] canvas')?.dataset.calls || 0) > 0, null, { timeout: 30000 });
    await page.waitForTimeout(2500);
    if (shots) await page.screenshot({ path: join(shots, `${label}-entry-${width}.png`) });
    const sample = await page.evaluate(() => new Promise((resolve) => {
      const canvas = document.querySelector('[data-engine="avante-room-step"] canvas');
      const times = [];
      let start = 0;
      const tick = (now) => {
        if (!start) start = now;
        times.push(now);
        if (now - start < 4000) requestAnimationFrame(tick);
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
            shading: canvas?.dataset.floorShading || "",
            steps: document.querySelector('[data-engine="avante-room-step"]')?.getAttribute("data-steps") || "",
            dpr: window.devicePixelRatio,
          });
        }
      };
      requestAnimationFrame(tick);
    }));
    rows.push({ width, ...sample, errors });
    console.log(`${label} ${width}: ${sample.fps} fps (${sample.frames} frames/${sample.seconds}s, avg ${sample.avgMs} ms, p95 ${sample.p95Ms} ms, calls ${sample.calls}, tris ${sample.triangles}, shading ${sample.shading}, dpr ${sample.dpr}${errors.length ? `, errors ${errors.length}` : ""})`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ origin, label, rows }));
