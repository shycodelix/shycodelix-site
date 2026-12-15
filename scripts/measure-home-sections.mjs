#!/usr/bin/env node
/**
 * measure-home-sections — read the editorial home's boxes back out of a render.
 *
 * The home at `/` follows refs/yxz-measured-1440.json: hero 45/810, intro
 * 900/717, play 1617/771.8, featured 2388.8/2724.4, what-i-do heading y 5233.1,
 * clients heading y 6566.7, page height 10434. It also reads the four display
 * headings (166 / 166 / −6.64 / 600) and the 36/54 statement, and writes the
 * two DPR-2 screenshots `qa/home-1440.png` and `qa/home-390.png`.
 *
 *   npm run build:export && node scripts/serve-static.mjs out &
 *   node scripts/measure-home-sections.mjs        # BASE=http://127.0.0.1:3001
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const BASE = (process.env.BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const REF = JSON.parse(readFileSync(resolve(ROOT, "refs/yxz-measured-1440.json"), "utf8")).values;
const TOL = 1;
const round = (v) => Math.round(v * 100) / 100;

const TARGETS = {
  "ho-hero": { y: 45, h: 810 },
  "ho-intro": { y: 900, h: 717 },
  "ho-play-sec": { y: 1617, h: 771.8 },
  "ho-featured": { y: 2388.8, h: 2724.4 },
  "ho-what": { y: 5113.2, h: 1453.5 },
  "ho-clients": { y: 6566.7, h: 1260 },
  "ho-close": { y: 7826.7, h: 1340 },
  "ho-foot": { y: 9166.7, h: 1203.3 },
};

const browser = await chromium.launch();
const measured = { measuredAt: new Date().toISOString(), base: BASE, views: {} };
let bad = 0;

async function readView(width, height, mobile, shots) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: mobile });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = ".reveal{opacity:1!important;transform:none!important}";
    document.head.appendChild(style);
  });
  const full = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < full; y += 600) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.waitForTimeout(35);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);
  const data = await page.evaluate(() => {
    const r = (n) => Math.round(n * 100) / 100;
    const box = (el) => {
      const b = el.getBoundingClientRect();
      return { y: r(b.top + scrollY), h: r(b.height), x: r(b.left), w: r(b.width) };
    };
    const read = (el) => {
      const c = getComputedStyle(el);
      return {
        fontSize: r(parseFloat(c.fontSize)),
        lineHeight: r(parseFloat(c.lineHeight)),
        letterSpacing: r(parseFloat(c.letterSpacing)),
        fontWeight: Number(c.fontWeight),
        fontFamily: c.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
      };
    };
    return {
      pageHeight: document.documentElement.scrollHeight,
      dpr: devicePixelRatio,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      sections: [...document.querySelectorAll(".ho-hero,.ho-intro,.ho-play-sec,.ho-featured,.ho-what,.ho-clients,.ho-close,.ho-foot")].map((el) => ({
        name: el.className.split(" ").find((c) => c.startsWith("ho-")),
        ...box(el),
      })),
      heads: [...document.querySelectorAll(".ho-hero-title,.ho-head")].map((el) => ({
        text: el.textContent.trim(),
        ...read(el),
        ...box(el),
      })),
      statement: { ...read(document.querySelector(".ho-stmt")), ...box(document.querySelector(".ho-stmt")) },
      pill: { ...box(document.querySelector(".ho-pill")), radius: parseFloat(getComputedStyle(document.querySelector(".ho-pill")).borderTopLeftRadius) },
      play: { ...box(document.querySelector(".ho-play")), radius: parseFloat(getComputedStyle(document.querySelector(".ho-play")).borderTopLeftRadius) },
      card: { ...box(document.querySelector(".ho-card")), gap: getComputedStyle(document.querySelector(".ho-cards")).gap },
      h1Count: document.querySelectorAll("h1").length,
    };
  });
  if (shots) await page.screenshot({ path: resolve(ROOT, `qa/home-${width}.png`), fullPage: true });
  await ctx.close();
  return data;
}

try {
  const desk = await readView(1440, 900, false, true);
  const phone = await readView(390, 844, true, true);
  measured.views = { desktop: desk, phone };

  mkdirSync(resolve(ROOT, "refs"), { recursive: true });
  writeFileSync(resolve(ROOT, "refs/shy-measured.json"), `${JSON.stringify(measured, null, 2)}\n`);

  console.log("section           y       target    delta   h        target    delta");
  console.log("-".repeat(70));
  for (const s of desk.sections) {
    const t = TARGETS[s.name];
    const dy = round(s.y - t.y);
    const dh = round(s.h - t.h);
    const ok = Math.abs(dy) <= TOL && Math.abs(dh) <= TOL;
    if (!ok) bad += 1;
    console.log(`${ok ? "  " : "✗ "}${s.name.padEnd(12)}${s.y.toFixed(2).padStart(8)}${t.y.toFixed(2).padStart(9)}${dy.toFixed(2).padStart(8)}${s.h.toFixed(2).padStart(9)}${t.h.toFixed(2).padStart(10)}${dh.toFixed(2).padStart(8)}`);
  }
  console.log("-".repeat(70));
  console.log(`page height 1440: ${desk.pageHeight} (reference ${REF["page.height"]}, gap ${round(desk.pageHeight - REF["page.height"])})`);
  console.log(`page height 390:  ${phone.pageHeight}`);
  console.log(`horizontal overflow: 1440 ${desk.overflow}px, 390 ${phone.overflow}px`);
  console.log(`h1 count: ${desk.h1Count}`);
  for (const h of desk.heads) {
    const head = h.text.includes("operations") ? REF["hero.h1"] : null;
    if (head) {
      const vals = {
        "fontSize": [h.fontSize, head.fontSize],
        "lineHeight": [h.lineHeight, head.lineHeight],
        "letterSpacing": [h.letterSpacing, head.letterSpacing],
        "fontWeight": [h.fontWeight, head.fontWeight],
      };
      for (const [k, [ours, target]] of Object.entries(vals)) {
        const delta = round(ours - target);
        const ok = Math.abs(delta) <= 0.01;
        if (!ok) bad += 1;
        console.log(`${ok ? "  " : "✗ "}head ${k.padEnd(14)} ours ${String(ours).padStart(8)} ref ${String(target).padStart(8)} delta ${String(delta).padStart(6)}`);
      }
    }
    const okHead = h.fontSize === 166 && h.lineHeight === 166 && Math.abs(h.letterSpacing + 6.64) <= 0.01 && h.fontWeight === 600;
    if (!okHead) bad += 1;
    console.log(`${okHead ? "  " : "✗ "}heading ${h.text.padEnd(28)} ${h.fontSize}/${h.lineHeight}/${h.letterSpacing}/${h.fontWeight} at (${h.x}, ${h.y})`);
  }
  console.log(`statement ${desk.statement.fontSize}/${desk.statement.lineHeight} at y ${desk.statement.y}; pill ${desk.pill.w}x${desk.pill.h} r${desk.pill.radius} at y ${desk.pill.y}`);
  console.log(`play ${desk.play.w}x${desk.play.h} r${desk.play.radius} at (${desk.play.x}, ${desk.play.y})`);
  console.log(`card ${desk.card.w}x${desk.card.h}, gap ${desk.card.gap}`);
  console.log(`wrote refs/shy-measured.json, qa/home-1440.png and qa/home-390.png`);
  console.log(bad ? `\n${bad} value(s) out of tolerance.` : `\nevery measured delta inside ${TOL}px.`);
  process.exitCode = bad ? 1 : 0;
} finally {
  await browser.close();
}
