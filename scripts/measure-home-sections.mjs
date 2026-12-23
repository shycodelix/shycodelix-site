#!/usr/bin/env node
/**
 * measure-home-sections — read the editorial home back out of a real render and
 * prove the reveal contract at 1440×900 and 390×844.
 *
 * Targets (2026-12-23, 1440×900, after the R-275 ledger): page 7771;
 * featured work white y1997.5 h2072; what i do orange rgb(255,98,0)
 * y4069.5 h1217; clients black y5286.5 h1491;
 * section headings 129px Outfit; at least 34 images and 6 videos; and every
 * `.reveal` section at opacity 1 on load, after jumping to each section, after
 * a real wheel scroll, after reload at a scroll position and after back
 * navigation. No stylesheet is injected to force opacity — the final value is
 * the page's own.
 *
 *   npm run build:export && node scripts/serve-static.mjs out &
 *   node scripts/measure-home-sections.mjs          # BASE=http://127.0.0.1:3001
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { HOME_WORKS } from "../lib/home-data.js";

const ROOT = resolve(import.meta.dirname, "..");
const BASE = (process.env.BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const TOL = 1;
const round = (v) => Math.round(v * 100) / 100;
const REVEAL = ["ho-intro", "ho-play-sec", "ho-featured", "ho-what", "ho-clients", "ho-close", "ho-foot"];

const TARGETS = {
  "ho-hero": { y: 0, h: 900 },
  "ho-intro": { y: 1078.5, h: 620 },
  "ho-play-sec": { y: 1698.5, h: 299 },
  "ho-featured": { y: 1997.5, h: 2072, bg: "rgb(255, 255, 255)" },
  "ho-what": { y: 4069.5, h: 1217, bg: "rgb(255, 98, 0)" },
  "ho-clients": { y: 5286.5, h: 1491, bg: "rgb(0, 0, 0)" },
  "ho-close": { y: 6777.5, h: 420 },
  "ho-foot": { y: 7197.5, h: 573, bg: "rgb(0, 0, 0)" },
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const measured = { measuredAt: new Date().toISOString(), base: BASE, views: {} };
const failures = [];
const fail = (msg) => { failures.push(msg); console.log(`  ✗ ${msg}`); };
const check = (cond, msg) => { if (!cond) fail(msg); return cond; };

async function revealState(page) {
  return page.evaluate((names) => names.map((name) => {
    const el = document.querySelector(`.${name}`);
    if (!el) return { name, missing: true };
    return {
      name,
      opacity: Number(getComputedStyle(el).opacity),
      inClass: el.classList.contains("in"),
      y: Math.round(el.getBoundingClientRect().top + scrollY),
      h: Math.round(el.getBoundingClientRect().height),
    };
  }), REVEAL);
}

function assertAllOne(state, label) {
  const bad = state.filter((s) => s.missing || Math.abs(s.opacity - 1) > 0.001 || !s.inClass);
  check(bad.length === 0, `${label}: reveal sections not at opacity 1: ${bad.map((s) => `${s.name}=${s.missing ? "missing" : s.opacity}${s.inClass ? "" : " (no .in)"}`).join(", ")}`);
  return Object.fromEntries(state.map((s) => [s.name, s.opacity]));
}

async function settle(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.waitForTimeout(1100);
}

async function readView(width, height, mobile, shots) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__longTasks = [];
    try { new window.PerformanceObserver((list) => { for (const e of list.getEntries()) window.__longTasks.push(Math.round(e.duration)); }).observe({ entryTypes: ["longtask"] }); } catch {}
  });
  const started = Date.now();
  await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 60000 });
  await settle(page);
  const loadMs = Date.now() - started;

  const view = {
    width, height,
    loadMs,
    layout: await page.evaluate((vw) => {
      const stmt = document.querySelector(".ho-stmt");
      const rect = stmt.getBoundingClientRect();
      return {
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        statementOverflow: stmt.scrollWidth - stmt.clientWidth,
        statementRight: Math.round(rect.right),
        statementHeight: Math.round(rect.height),
        fits: rect.right <= vw + 0.5 && stmt.scrollWidth <= stmt.clientWidth + 1,
      };
    }, width),
    opacities: { afterLoad: assertAllOne(await revealState(page), `${width} after load`) },
    jumps: {},
    wheel: {},
    reload: {},
    back: {},
  };

  console.log(`  layout ${width}: docOverflow ${view.layout.docOverflow}px, statement ${view.layout.statementRight <= width ? "fits" : `overflows right=${view.layout.statementRight}`} (h ${view.layout.statementHeight})`);
  check(view.layout.docOverflow <= 0, `${width}: document horizontal overflow ${view.layout.docOverflow}px`);
  check(view.layout.fits, `${width}: statement overflows its viewport (${view.layout.statementOverflow}px scroll, right ${view.layout.statementRight})`);

  if (width === 1440) {
    const geom = await page.evaluate(() => {
      const r = (n) => Math.round(n * 100) / 100;
      const box = (el) => { const b = el.getBoundingClientRect(); return { y: r(b.top + scrollY), h: r(b.height), x: r(b.left), w: r(b.width) }; };
      const read = (el) => {
        const c = getComputedStyle(el);
        return { fontSize: r(parseFloat(c.fontSize)), lineHeight: r(parseFloat(c.lineHeight)), letterSpacing: r(parseFloat(c.letterSpacing)), fontWeight: Number(c.fontWeight), fontFamily: c.fontFamily.split(",")[0].replace(/["']/g, "").trim() };
      };
      const sections = [...document.querySelectorAll(".ho-hero,.ho-intro,.ho-play-sec,.ho-featured,.ho-what,.ho-clients,.ho-close,.ho-foot")].map((el) => ({
        name: el.className.split(" ").find((c) => c.startsWith("ho-")),
        ...box(el),
        bg: getComputedStyle(el).backgroundColor,
      }));
      const heads = [...document.querySelectorAll(".ho-head")].map((el) => ({ text: el.textContent.trim(), ...read(el), ...box(el) }));
      return {
        pageHeight: document.documentElement.scrollHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dpr: devicePixelRatio,
        sections,
        heads,
        h1Count: document.querySelectorAll("h1").length,
        images: document.images.length,
        videos: document.querySelectorAll("video").length,
        videoSources: [...document.querySelectorAll("video")].map((v) => v.currentSrc || v.querySelector("source")?.src || ""),
        corners: ["tl", "tr", "bl", "br"].map((corner) => {
          const el = document.querySelector(`.cb-${corner}`);
          const href = (el?.getAttribute("href") || "").replace(/\/$/, "") || "/";
          return { corner, word: el?.textContent.trim(), href };
        }),
        statement: { ...read(document.querySelector(".ho-stmt")), ...box(document.querySelector(".ho-stmt")) },
        workRows: document.querySelectorAll(".ho-work").length,
        workSkilLines: [...document.querySelectorAll(".ho-work")].every((row) => row.querySelectorAll(".ho-work-skills > span").length === 3),
        workTitleLines: [...document.querySelectorAll(".ho-work")].every((row) => row.querySelectorAll(".ho-work-title > span").length === 2),
      };
    });
    view.geometry = geom;

    console.log("\n== geometry at 1440×900 ==");
    console.log("section        y        target   delta   h        target   delta   bg");
    for (const s of geom.sections) {
      const t = TARGETS[s.name];
      const dy = round(s.y - t.y), dh = round(s.h - t.h);
      check(Math.abs(dy) <= TOL && Math.abs(dh) <= TOL, `${s.name} box y=${s.y} h=${s.h}, target y=${t.y} h=${t.h}`);
      if (t.bg) check(s.bg === t.bg, `${s.name} background ${s.bg}, target ${t.bg}`);
      console.log(`${s.name.padEnd(13)}${String(s.y).padStart(8)}${String(t.y).padStart(9)}${String(dy).padStart(8)}${String(s.h).padStart(9)}${String(t.h).padStart(9)}${String(dh).padStart(8)}   ${s.bg}`);
    }
    check(geom.pageHeight === 7771, `page height ${geom.pageHeight}, target 7771`);
    check(geom.overflow <= 0, `horizontal overflow at 1440 is ${geom.overflow}px`);
    check(geom.h1Count === 1, `h1 count ${geom.h1Count}`);
    check(geom.images >= 34, `images ${geom.images}, target at least 34`);
    check(geom.videos >= 6, `videos ${geom.videos}, target at least 6`);
    check(geom.workRows === HOME_WORKS.length, `work rows ${geom.workRows}, target ${HOME_WORKS.length}`);
    check(geom.workSkilLines, "every work row has three skill lines");
    check(geom.workTitleLines, "every work row has a two-line title");
    for (const h of geom.heads) {
      check(h.fontSize === 129, `heading "${h.text}" font-size ${h.fontSize}, target 129`);
      check(h.fontFamily === "Outfit", `heading "${h.text}" font-family ${h.fontFamily}, target Outfit`);
      check(h.fontWeight === 600, `heading "${h.text}" font-weight ${h.fontWeight}, target 600`);
      console.log(`  heading "${h.text}" ${h.fontSize}px ${h.fontFamily} ${h.fontWeight} at y ${h.y}`);
    }
    const cornerMap = geom.corners.map((c) => `${c.corner}:${c.word}->${c.href}`).join(" ");
    check(geom.corners[0].word === "shy*" && geom.corners[0].href === "/", "top-left is shy* -> /");
    check(geom.corners[1].word === "work" && geom.corners[1].href === "/work", "top-right is work -> /work");
    check(geom.corners[2].word === "about" && geom.corners[2].href === "/about", "bottom-left is about -> /about");
    check(geom.corners[3].word === "play" && /^\/play\/?\?app=lab$/.test(geom.corners[3].href), "bottom-right is play -> /play?app=lab");
    console.log(`  page height ${geom.pageHeight}; images ${geom.images}; videos ${geom.videos}; corners ${cornerMap}`);
  }

  if (shots) {
    mkdirSync(resolve(ROOT, "qa"), { recursive: true });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(700);
    await page.screenshot({ path: resolve(ROOT, `qa/home-${width}.png`), fullPage: true });
  }

  // Jump to each reveal section, wait, print final opacity and keep a shot.
  for (const name of REVEAL) {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 24);
    }, `.${name}`);
    await page.waitForTimeout(800);
    const state = await revealState(page);
    view.jumps[name] = assertAllOne(state, `${width} jump ${name}`);
    if (shots) await page.screenshot({ path: resolve(ROOT, `qa/reveal-${width}-${name}.png`) });
  }
  if (shots) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    await page.screenshot({ path: resolve(ROOT, `qa/home-${width}-fold.png`) });
  }

  // Real wheel scroll.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  const wheelStart = Date.now();
  await page.mouse.wheel(0, 6200);
  const wheelMs = Date.now() - wheelStart;
  await page.waitForTimeout(900);
  view.wheel = {
    ms: wheelMs,
    scrollY: await page.evaluate(() => Math.round(scrollY)),
    opacities: assertAllOne(await revealState(page), `${width} wheel to 6200`),
  };
  console.log(`\n== reveal at ${width}×${height} ==`);
  console.log(`  after load:   ${JSON.stringify(view.opacities.afterLoad)}`);
  console.log(`  after wheel:  ${JSON.stringify(view.wheel.opacities)} (scrollY ${view.wheel.scrollY}, wheel ${wheelMs}ms)`);

  // Reload at a scroll position.
  await page.evaluate(() => window.scrollTo(0, 6200));
  await page.waitForTimeout(200);
  await page.reload({ waitUntil: "networkidle", timeout: 60000 });
  await settle(page);
  view.reload = {
    scrollY: await page.evaluate(() => Math.round(scrollY)),
    opacities: assertAllOne(await revealState(page), `${width} reload`),
  };
  console.log(`  reload:       ${JSON.stringify(view.reload.opacities)} (scrollY ${view.reload.scrollY})`);

  // Back navigation: leave home via the work link, come back.
  await page.goto(`${BASE}/work/`, { waitUntil: "networkidle", timeout: 60000 }).catch(async () => {
    await page.goto(`${BASE}/work`, { waitUntil: "networkidle", timeout: 60000 });
  });
  await page.goBack({ waitUntil: "networkidle", timeout: 60000 });
  await settle(page);
  view.back = {
    url: page.url(),
    scrollY: await page.evaluate(() => Math.round(scrollY)),
    opacities: assertAllOne(await revealState(page), `${width} back navigation`),
  };
  console.log(`  back:         ${JSON.stringify(view.back.opacities)} (scrollY ${view.back.scrollY})`);

  view.longTasksMs = await page.evaluate(() => window.__longTasks || []);
  view.scriptKb = await page.evaluate(() => Math.round(performance.getEntriesByType("resource").filter((r) => r.initiatorType === "script").reduce((sum, r) => sum + r.transferSize, 0) / 1024));
  console.log(`  scripts ${view.scriptKb} KiB; long tasks ${JSON.stringify(view.longTasksMs)}; load ${loadMs}ms`);

  // R-405: the fourth desktop row (thirteen at 390) must not overlap
  // the media strip, and the official mark must actually decode.
  const archer = page.locator('.ho-clients-wall img[alt="ArcherPerezz logo"]');
  await archer.scrollIntoViewIfNeeded();
  await archer.evaluate((img) => img.decode());
  view.credits = await page.evaluate(() => {
    const wall = document.querySelector(".ho-clients-wall");
    const slots = [...wall.children].map((el) => ({
      name: el.textContent.trim(),
      bottom: el.getBoundingClientRect().bottom,
    }));
    const mark = wall.querySelector('img[alt="ArcherPerezz logo"]');
    return {
      names: slots.map((s) => s.name),
      lastBottom: Math.max(...slots.map((s) => s.bottom)),
      wallBottom: wall.getBoundingClientRect().bottom,
      mediaTop: document.querySelector(".ho-clients-media").getBoundingClientRect().top,
      archerImage: [mark.naturalWidth, mark.naturalHeight],
    };
  });
  for (const name of ["FIFINE", "ArcherPerezz", "Zendee", "Seyrah", "Abcidef"]) {
    check(view.credits.names.filter((n) => n === name).length === 1, `${width}: ${name} is in the wall exactly once`);
    check(await page.locator(".ho-brands-group").first().locator(".ho-brands-name").filter({ hasText: name }).count() === 1, `${width}: ${name} is in the first ticker loop`);
  }
  check(view.credits.names.length === 26 && new Set(view.credits.names).size === 26, `${width}: 26 distinct credits`);
  check(view.credits.lastBottom <= view.credits.wallBottom + 1 && view.credits.lastBottom <= view.credits.mediaTop, `${width}: wall rows stay above media`);
  check(view.credits.archerImage.join("x") === "1600x492", `${width}: ArcherPerezz's official mark decoded`);
  await page.goto(`${BASE}/work/glitch-agency/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.getByRole("heading", { name: "SEA creators and brand partnerships" }).waitFor();
  const caseText = await page.locator(".st-body").innerText();
  check(caseText.includes("My SEA creator portfolio at Glitch Agency includes ArcherPerezz, Zendee, Seyrah and Abcidef."), `${width}: all four creator credits in actual case`);
  check(caseText.includes("I closed a content marketing campaign deal with FIFINE for Seyrah."), `${width}: closed FIFINE deal in actual case`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${width}: case horizontal fit`);
  console.log(`  Glitch credits ${width}: ${view.credits.names.length} distinct wall slots, ArcherPerezz ${view.credits.archerImage.join("x")}, rows contained and case credits present`);

  await ctx.close();
  return view;
}

try {
  measured.views.desktop = await readView(1440, 900, false, true);
  measured.views.phone = await readView(390, 844, true, true);
  mkdirSync(resolve(ROOT, "refs"), { recursive: true });
  writeFileSync(resolve(ROOT, "refs/shy-measured.json"), `${JSON.stringify(measured, null, 2)}\n`);
  console.log(`\nwrote refs/shy-measured.json, qa/home-1440.png, qa/home-390.png and qa/reveal-{1440,390}-*.png`);
  if (failures.length) {
    console.log(`\n${failures.length} failure(s):`);
    for (const f of failures) console.log(`  - ${f}`);
    process.exitCode = 1;
  } else {
    console.log("\nall boxes, colours, counts, labels and reveal opacities pass.");
  }
} finally {
  await browser.close();
}
