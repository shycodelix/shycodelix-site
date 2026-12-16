#!/usr/bin/env node
/* The home page's JavaScript, as a browser measures it.

   Not the HTML: a `<script noModule>` tag is a fallback no modern browser asks
   for, so summing every tag in the markup over-reports by the whole polyfill
   chunk. This loads the page, reads `performance.getEntriesByType("resource")`,
   keeps the scripts, and sums `transferSize` — the bytes that crossed the wire.

   Usage:
     node scripts/measure-home-js.mjs                  (live site)
     BASE=http://127.0.0.1:3001 node scripts/measure-home-js.mjs
   Prints one line per width and exits 0 whenever it measured. */
import { chromium } from "playwright";

const base = (process.env.BASE || "https://shycodelix.vercel.app").replace(/\/$/, "");
const budget = 209.1;
const widths = [[1440, 900], [390, 844]];

const browser = await chromium.launch();
for (const [w, h] of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  const out = await page.evaluate(() => {
    const scripts = performance.getEntriesByType("resource").filter((e) => e.initiatorType === "script" || /\.js(\?|$)/.test(e.name));
    const rows = scripts.map((e) => ({ file: e.name.split("/").pop(), kib: e.transferSize / 1024 }));
    return { total: rows.reduce((n, r) => n + r.kib, 0), count: rows.length, rows };
  });
  const total = Math.round(out.total * 10) / 10;
  console.log(`${w}px: ${total} KiB transfer over ${out.count} scripts (budget ${budget}) — ${total <= budget ? "inside" : "OVER"}`);
  console.log(out.rows.sort((a, b) => b.kib - a.kib).map((r) => `  ${r.kib.toFixed(1)} ${r.file}`).join("\n"));
  await page.close();
}
await browser.close();
