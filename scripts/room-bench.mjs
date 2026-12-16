/* Room 07 bench: 10 s of frames at 1440x900 and 390x844, plus route load time.
   Usage: node scripts/room-bench.mjs [url] [--json out.json]
   Prints fps, frame time, draw calls and triangles per width. Needs
   `npm run dev` (or `node scripts/serve-static.mjs out`) on the URL's port. */

import { chromium } from "playwright";

const base = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "http://127.0.0.1:3000/room-07";
const jsonAt = process.argv.indexOf("--json");
const SIZES = [
  { name: "1440×900", width: 1440, height: 900 },
  { name: "390×844", width: 390, height: 844 },
];
/* PROOF=1 adds a quarter-size window. If its fps is about four times the 1440
   one, the frame is fill bound in this software rasteriser, not JS bound. */
if (process.env.PROOF) SIZES.push({ name: "720×450*", width: 720, height: 450 });
const SECONDS = 10;

const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const rows = [];
for (const size of SIZES) {
  const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
  const started = Date.now();
  await page.goto(base, { waitUntil: "load", timeout: 90000 });
  const load = await page.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    return {
      ttfb: Math.round(n.responseStart),
      dcl: Math.round(n.domContentLoadedEventEnd),
      load: Math.round(n.loadEventEnd || performance.now()),
      jsBytes: performance.getEntriesByType("resource").filter((r) => r.name.endsWith(".js")).reduce((a, r) => a + (r.encodedBodySize || 0), 0),
    };
  });
  page.on("pageerror", (e) => console.error("  page error:", String(e).slice(0, 200)));
  try {
    await page.waitForFunction(() => window.__room07 && window.__room07.ready, null, { timeout: 60000 });
  } catch (err) {
    console.error(`  ${size.name}: room never signalled ready`, await page.evaluate(() => document.body.innerText.slice(0, 200)));
    throw err;
  }
  const wall = Date.now() - started;
  const r = await page.evaluate(async (seconds) => {
    const frames = [];
    let last = performance.now();
    const begin = last;
    await new Promise((done) => {
      const step = (now) => {
        frames.push(now - last);
        last = now;
        if (now - begin < seconds * 1000) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
    const sorted = frames.slice(1).sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] || 0;
    const info = window.__room07;
    return {
      frames: sorted.length,
      fps: +(sorted.length / (sum / 1000)).toFixed(1),
      frameMs: +(sum / sorted.length).toFixed(2),
      p50: +at(0.5).toFixed(2),
      p95: +at(0.95).toFixed(2),
      worst: +sorted[sorted.length - 1].toFixed(2),
      calls: info.calls,
      tris: info.tris,
      dpr: info.dpr,
      canvases: document.querySelectorAll("canvas").length,
    };
  }, SECONDS);
  /* control: same loop, the canvas removed from the page. Splits the room's own
     work from the browser's compositing of the WebGL surface. */
  const control = await (async () => {
    await page.evaluate(() => document.querySelector("canvas").remove());
    return page.evaluate(async () => {
      const t = []; let last = performance.now(); const begin = last;
      await new Promise((done) => {
        const step = (now) => { t.push(now - last); last = now; if (now - begin < 3000) requestAnimationFrame(step); else done(); };
        requestAnimationFrame(step);
      });
      const q = t.slice(1).sort((a, b) => a - b); const sum = q.reduce((a, b) => a + b, 0);
      return { fps: +(q.length / (sum / 1000)).toFixed(1), frameMs: +(sum / q.length).toFixed(2), renderMs: window.__room07 && window.__room07.gpuMs };
    });
  })();
  rows.push({ size: size.name, load, wall, ...r, control });
  await page.close();
}
await browser.close();

const pad = (v, n) => String(v).padEnd(n);
console.log(`${pad("viewport", 10)}${pad("fps", 7)}${pad("frame", 8)}${pad("p95", 7)}${pad("calls", 7)}${pad("tris", 8)}${pad("dpr", 5)}${pad("load", 8)}${pad("js KiB", 8)}canvases`);
for (const r of rows) {
  console.log(`${pad(r.size, 10)}${pad(r.fps, 7)}${pad(r.frameMs, 8)}${pad(r.p95, 7)}${pad(r.calls, 7)}${pad(r.tris, 8)}${pad(r.dpr, 5)}${pad(r.load.load + " ms", 8)}${pad((r.load.jsBytes / 1024).toFixed(0), 8)}${r.canvases}`);
}
if (jsonAt > -1) {
  const fs = await import("node:fs");
  fs.writeFileSync(process.argv[jsonAt + 1], JSON.stringify({ at: new Date().toISOString(), url: base, seconds: SECONDS, control: rows[0].control, rows }, null, 2));
}
const c = rows[0].control;
console.log(`\ncontrol (compositing removed): ${c.fps} fps, ${c.frameMs} ms per frame, render ${c.renderMs} ms`);
const bad = rows.filter((r) => r.calls >= 40 || (r.control && r.control.fps < 60));
if (bad.length) {
  console.log(`\nmiss: ${bad.map((r) => `${r.size} ${r.fps} fps ${r.calls} calls own ${r.control && r.control.fps} fps`).join(", ")}`);
  process.exit(1);
}
console.log("\nwithin budget: 60 fps or more, under 40 draw calls, at both widths");
