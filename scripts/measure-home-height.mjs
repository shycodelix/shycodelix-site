#!/usr/bin/env node
/**
 * measure-home-height — record the home page height at 390x844 and 1440x900
 * side by side, with the ledger, ledger head, featured head and section boxes.
 *
 * Run against a served export:
 *   npm run build:export && node scripts/serve-static.mjs out &
 *   node scripts/measure-home-height.mjs
 * Writes qa/refs/home-heights.json and prints the side-by-side table.
 * The deterministic check is node --test scripts/test-home-height.mjs.
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { execSync } from "node:child_process";

const ROOT = resolve(import.meta.dirname, "..");
const BASE = (process.env.BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const record = {
  measuredAt: new Date().toISOString(),
  base: BASE,
  siteCommit: execSync("git rev-parse HEAD", { cwd: ROOT, encoding: "utf8" }).trim(),
  command: "npm run build:export && node scripts/serve-static.mjs out & node scripts/measure-home-height.mjs",
  views: {},
  history: {
    pass17: {
      pageHeight: 6447,
      ledgerHeadHeight: 11,
      ledgerHeight: 291,
      ledgerY: 677.64,
      currentLedgerHeadHeight: 26.5,
      conclusion: "stale or partial export before all home CSS applied: the 11px ledger head contradicts the CSS box 15.5 + 10 + 1 = 26.5px; it is not a height-code regression.",
    },
    r405: {
      commit: "5f88f7e18b9226635b634b0085cb79e715ef473e",
      beforeCredits: 21,
      afterCredits: 26,
      deltaPx: 124,
      beforePageHeight390: 8779,
      afterPageHeight390: 8903,
      beforeClientsHeight: 1564.7,
      afterClientsHeight: 1688.7,
      cause: "R-405 added five creator credits and changed .ho-clients-wall to height:auto; at 390 the wall is two columns of 62px rows: ceil(21/2)=11 rows to ceil(26/2)=13 rows, +2*62=124px.",
    },
  },
};
try {
  for (const [key, width, height, mobile] of [["390", 390, 844, true], ["1440", 1440, 900, false]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    await page.waitForTimeout(1100);
    record.views[key] = await page.evaluate(() => {
      const r = (n) => Math.round(n * 100) / 100;
      const box = (el) => {
        const b = el.getBoundingClientRect();
        return { x: r(b.left), y: r(b.top + scrollY), w: r(b.width), h: r(b.height), bottom: r(b.bottom + scrollY) };
      };
      const q = (s) => document.querySelector(s);
      const head = q(".ho-ledger-head");
      const hc = head ? getComputedStyle(head) : null;
      return {
        viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
        pageHeight: document.documentElement.scrollHeight,
        bodyHeight: document.body.scrollHeight,
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        sections: [...document.querySelectorAll(".ho-hero,.ho-intro,.ho-play-sec,.ho-featured,.ho-what,.ho-clients,.ho-close,.ho-foot")].map((el) => ({
          name: el.className.split(" ").find((c) => c.startsWith("ho-")),
          ...box(el),
          bg: getComputedStyle(el).backgroundColor,
        })),
        ledger: q(".ho-ledger") ? box(q(".ho-ledger")) : null,
        ledgerHead: head ? box(head) : null,
        ledgerHeadStyle: hc ? {
          display: hc.display,
          fontSize: r(parseFloat(hc.fontSize)),
          lineHeight: r(parseFloat(hc.lineHeight)),
          paddingBottom: r(parseFloat(hc.paddingBottom)),
          borderBottom: r(parseFloat(hc.borderBottomWidth)),
        } : null,
        featuredHead: q(".ho-featured-head") ? box(q(".ho-featured-head")) : null,
      };
    });
    await ctx.close();
  }
  mkdirSync(resolve(ROOT, "qa/refs"), { recursive: true });
  writeFileSync(resolve(ROOT, "qa/refs/home-heights.json"), `${JSON.stringify(record, null, 2)}\n`);
  const phone = record.views["390"], desktop = record.views["1440"];
  console.log("| metric | 390x844 | 1440x900 |");
  console.log("| --- | --- | --- |");
  console.log(`| page height | ${phone.pageHeight} | ${desktop.pageHeight} |`);
  console.log(`| document overflow | ${phone.docOverflow} | ${desktop.docOverflow} |`);
  const fmt = (b) => `x${b.x} y${b.y} ${b.w}x${b.h}`;
  console.log(`| ledger | ${fmt(phone.ledger)} | ${fmt(desktop.ledger)} |`);
  console.log(`| ledger head | ${fmt(phone.ledgerHead)} | ${fmt(desktop.ledgerHead)} |`);
  console.log(`| featured head | ${fmt(phone.featuredHead)} | ${fmt(desktop.featuredHead)} |`);
  console.log("wrote qa/refs/home-heights.json");
} finally {
  await browser.close();
}
