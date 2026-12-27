/* R-184 room and lounge fps harness.
   Same method as scripts/kanda-bench.mjs: headless Chromium software WebGL,
   dpr 1, 390x844 and 1440x900, 4 s requestAnimationFrame sample after 2.5 s.
   Usage: node scripts/room-perf-bench.mjs <origin> [label] [shotDir] [--json file]
   Measures the Streamer Room studio pose (/penthouse/?room=studio) and the
   Kanda lounge page (/penthouse/) separately. */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const args = process.argv.slice(2);
const jsonAt = args.indexOf("--json");
const jsonFile = jsonAt > -1 ? args.splice(jsonAt, 2)[1] : "";
const origin = (args[0] || "http://127.0.0.1:3019").replace(/\/$/, "");
const label = args[1] || "run";
const shots = args[2] || "";
if (shots) await mkdir(shots, { recursive: true });

const POSES = [
  { id: "room", path: "/penthouse/?room=studio", zone: "studio" },
  { id: "lounge", path: "/penthouse/", zone: "entry" },
];

const browser = await chromium.launch({ headless: true });
const rows = [];
try {
  for (const pose of POSES) {
    for (const width of [390, 1440]) {
      const mobile = width === 390;
      const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      const response = await page.goto(new URL(pose.path, origin).href, { waitUntil: "domcontentloaded", timeout: 60000 });
      if (!response?.ok()) throw new Error(`${pose.id} ${width}: HTTP ${response?.status()}`);
      await page.locator('[data-engine="avante-room-step"][data-ready="ready"]').waitFor({ timeout: 60000 });
      await page.waitForFunction(() => Number(document.querySelector('[data-engine="avante-room-step"] canvas')?.dataset.calls || 0) > 0, null, { timeout: 30000 });
      await page.waitForTimeout(2500);
      if (shots) await page.screenshot({ path: join(shots, `${label}-${pose.id}-${width}.png`) });
      const sample = await page.evaluate(() => new Promise((resolve) => {
        const root = document.querySelector('[data-engine="avante-room-step"]');
        const canvas = root.querySelector("canvas");
        const times = [];
        let start = 0;
        const tick = (now) => {
          if (!start) start = now;
          times.push(now);
          if (now - start < 4000) requestAnimationFrame(tick);
          else {
            const deltas = [];
            for (let i = 1; i < times.length; i += 1) deltas.push(times[i] - times[i - 1]);
            const sorted = [...deltas].sort((a, b) => a - b);
            const seconds = (times[times.length - 1] - times[0]) / 1000;
            const avgMs = deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length);
            const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
            const ext = gl?.getExtension("WEBGL_debug_renderer_info");
            resolve({
              zone: root.dataset.zone,
              frames: deltas.length,
              seconds: Number(seconds.toFixed(2)),
              fps: Number((deltas.length / seconds).toFixed(2)),
              frameMs: Number(avgMs.toFixed(2)),
              p95Ms: Number((sorted[Math.floor(sorted.length * 0.95)] || 0).toFixed(2)),
              calls: Number(canvas.dataset.calls || 0),
              triangles: Number(canvas.dataset.triangles || 0),
              lights: Number(canvas.dataset.lights || 0),
              floorShading: canvas.dataset.floorShading || "",
              dpr: window.devicePixelRatio,
              buffer: [canvas.width, canvas.height],
              renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "",
            });
          }
        };
        requestAnimationFrame(tick);
      }));
      rows.push({ pose: pose.id, width, ...sample, errors });
      console.log(`${label} ${pose.id} ${width}: ${sample.fps} fps (${sample.frames} frames/${sample.seconds}s, frame ${sample.frameMs} ms, p95 ${sample.p95Ms} ms, calls ${sample.calls}, tris ${sample.triangles}, lights ${sample.lights}, dpr ${sample.dpr}, buffer ${sample.buffer.join("x")}, zone ${sample.zone}${errors.length ? `, errors ${errors.length}` : ""})`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
if (jsonFile) await writeFile(jsonFile, JSON.stringify({ at: new Date().toISOString(), origin, label, rows }, null, 2));
console.log(JSON.stringify({ origin, label, rows }));
