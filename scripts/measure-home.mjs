#!/usr/bin/env node
/**
 * measure-home — read the home's numbers back out of a render and diff them
 * against the reference.
 *
 * The home was built to the numbers in `refs/yxz-measured-1440.json`, read off
 * yanxinzhang.com at 1440×900. A measurement nobody re-reads is a claim, so
 * this opens the exported site at the two sizes that matter (1440×900 and the
 * phone, 390×844), reads the computed style and the boxes out of the live DOM,
 * writes `refs/shy-measured.json`, prints a property/reference/ours/delta table
 * and exits non-zero if any delta is past the tolerance (1px, or 1 for a unit
 * of type).
 *
 * It also takes the two full-page screenshots the pass is judged on, at the
 * device's own pixel ratio (deviceScaleFactor 2, no downscaling), into `qa/`.
 * The page is walked once before measuring so every reveal has played: a
 * section measured mid-entrance is a number from an animation, not a layout.
 *
 *   node scripts/serve-static.mjs out &
 *   node scripts/measure-home.mjs            # BASE=http://127.0.0.1:3001
 *
 * `--no-shots` skips the screenshots; `--json` prints the measurement alone.
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const BASE = (process.env.BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const REFERENCE = JSON.parse(readFileSync(resolve(ROOT, "refs/yxz-measured-1440.json"), "utf8"));
const REF = REFERENCE.values;
const TOLERANCE = REFERENCE.tolerance?.px ?? 1;

const SHOTS = !process.argv.includes("--no-shots");
const ONLY_JSON = process.argv.includes("--json");

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

/* Everything this script reads is named here, so a renamed class is a loud
   failure at the top of the log rather than a silent 0 in a table. */
const SELECTOR = {
  nav: ".cb-tl",
  hero: ".cr-hero",
  head: ".cr-hero .stmt-rows",
  headRows: ".cr-hero .stmt-rows > .stmt-row",
  band: ".cr-hero-media",
  label: ".cr-hero .stmt-label",
  intro: ".ed-sec--intro",
  statement: ".ed-stmt",
  statementWord: ".ed-stmt .ed-stmt-word",
  who: ".cr-who",
  whoImage: ".cr-who img",
  pill: ".play-pill",
  featured: "#work",
  featuredHead: "#work .ed-head",
  cardA: '[data-card="a"]',
  cardB: '[data-card="b"]',
  cardC: '[data-card="c"]',
  /* The reference's 13px is its small-copy size, so that is what is read: the
     line under a card's name, not the document's own default, which belongs to
     the token sheet rather than to this page's composition. */
  copy: ".cr-card-foot span",
};

const round = (value) => Math.round(value * 10) / 10;

/** A box and the computed type of one element, or null when it is missing. */
async function read(page, selector, key) {
  const found = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const px = (value) => parseFloat(value) || 0;
    return {
      box: { x: box.x, y: box.y + window.scrollY, w: box.width, h: box.height, left: box.left },
      fontSize: px(cs.fontSize),
      lineHeight: cs.lineHeight === "normal" ? 0 : px(cs.lineHeight),
      letterSpacing: cs.letterSpacing === "normal" ? 0 : px(cs.letterSpacing),
      fontWeight: Number(cs.fontWeight),
      paddingTop: px(cs.paddingTop),
      paddingRight: px(cs.paddingRight),
      paddingBottom: px(cs.paddingBottom),
      paddingLeft: px(cs.paddingLeft),
      marginRight: px(cs.marginRight),
      borderRadius: px(cs.borderTopLeftRadius),
      background: cs.backgroundColor,
      fontFamily: cs.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
      text: (el.textContent || "").trim().slice(0, 40),
    };
  }, selector);
  if (!found) throw new Error(`measure-home: ${key} — ${selector} is not on the page`);
  return found;
}

async function walk(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let top = 0; top < height; top += 600) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
    await page.waitForTimeout(45);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1100);
}

/* A full-page screenshot is one painting of a tall document, and the page's
   reveals are scroll-linked: every section below the fold is at opacity 0 the
   moment the camera opens, and two of the four-corner labels are `position:
   fixed`, so they would be drawn once at the top of the shot, over the band.
   Both are properties of the camera, not of the page, so the camera is what is
   adjusted: every reveal is settled to its resting state, and the labels are
   pinned to the document for the exposure. The measurement is taken before any
   of this, so no number comes from a state a visitor never sees. */
async function settleForShot(page) {
  await page.evaluate(() => {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
    /* `position: fixed` draws once at the top of a full-page exposure, and
       `position: absolute` with `bottom: 0` is no better — its containing block
       is the viewport-sized initial block, so the label would land at the fold
       either way. The two bottom corners are therefore pinned to the bottom of
       the document, which is where they belong in a single tall painting. */
    const height = document.documentElement.scrollHeight;
    for (const el of document.querySelectorAll(".cb")) {
      el.dataset.shotPosition = el.style.position;
      el.style.position = "absolute";
      if (el.classList.contains("cb-bl") || el.classList.contains("cb-br")) {
        el.style.top = `${Math.max(0, height - 76)}px`;
        el.style.bottom = "auto";
      }
    }
  });
  await page.waitForTimeout(750);
}

async function restoreAfterShot(page) {
  await page.evaluate(() => {
    document.querySelectorAll(".cb").forEach((el) => {
      el.style.position = el.dataset.shotPosition || "";
      delete el.dataset.shotPosition;
    });
  });
}

/** The table for one viewport: the reference's own keys, read back. */
async function measureDesktop(page) {
  const nav = await read(page, SELECTOR.nav, "nav");
  const head = await read(page, SELECTOR.head, "head");
  const band = await read(page, SELECTOR.band, "band");
  const intro = await read(page, SELECTOR.intro, "intro");
  const statement = await read(page, SELECTOR.statement, "statement");
  const word = await read(page, SELECTOR.statementWord, "statementWord");
  const who = await read(page, SELECTOR.who, "who");
  const whoImage = await read(page, SELECTOR.whoImage, "whoImage");
  const pill = await read(page, SELECTOR.pill, "pill");
  const featured = await read(page, SELECTOR.featured, "featured");
  const cardA = await read(page, SELECTOR.cardA, "cardA");
  const cardB = await read(page, SELECTOR.cardB, "cardB");
  const cardC = await read(page, SELECTOR.cardC, "cardC");
  const copy = await read(page, SELECTOR.copy, "copy");
  const body = await read(page, "body", "body");
  const alt = await page.evaluate(() => {
    const el = document.querySelector(".ed-stmt .ed-stmt-alt");
    if (!el) return null;
    return getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim();
  });

  const lines = await page.evaluate(
    (sel) => document.querySelectorAll(sel).length,
    SELECTOR.headRows,
  );

  /* The band bleeds past the container: the container's left edge is the head's
     left edge (both sit on the gutter), so the difference is the bleed. */
  const bleed = round(head.box.left - band.box.left);

  /* Fold: with the featured section's own top at the top of the viewport, the
     section label and the first card row must both be fully above 900px. This
     is the fault the pass was opened for, so it is measured, not eyeballed. */
  const fold = await page.evaluate(
    ({ featuredSel, headSel, cardSel, viewport }) => {
      const section = document.querySelector(featuredSel);
      const label = document.querySelector(headSel);
      const card = document.querySelector(cardSel);
      if (!section || !label || !card) return null;
      const top = section.getBoundingClientRect().top + window.scrollY;
      const labelBottom = label.getBoundingClientRect().bottom + window.scrollY - top;
      const cardBottom = card.getBoundingClientRect().bottom + window.scrollY - top;
      return {
        labelBottom: Math.round(labelBottom),
        cardBottom: Math.round(cardBottom),
        viewport,
        fits: labelBottom <= viewport && cardBottom <= viewport,
      };
    },
    { featuredSel: SELECTOR.featured, headSel: SELECTOR.featuredHead, cardSel: SELECTOR.cardA, viewport: DESKTOP.height },
  );

  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);

  const values = {
    "body.fontFamily": body.fontFamily,
    "alt.fontFamily": alt,
    "body.fontSize": round(copy.fontSize),

    "nav.height": round(nav.box.h),
    "nav.paddingY": round(nav.paddingTop),
    "nav.paddingX": round(nav.paddingLeft),
    "nav.label.size": round(nav.fontSize),
    "nav.label.weight": nav.fontWeight,

    "hero.h1.fontSize": round(head.fontSize),
    "hero.h1.lineHeight": round(head.lineHeight),
    "hero.h1.letterSpacing": round(head.letterSpacing),
    "hero.h1.fontWeight": head.fontWeight,
    "hero.h1.lines": lines,
    "hero.media.bleed": bleed,

    "statement.fontSize": round(statement.fontSize),
    "statement.lineHeight": round(statement.lineHeight),
    "statement.wordGap": round(word.marginRight),

    "intro.paddingTop": round(intro.paddingTop),
    "intro.paddingX": round(intro.paddingLeft),
    "intro.paddingBottom": round(intro.paddingBottom),

    "featured.paddingTop": round(featured.paddingTop),
    "featured.paddingX": round(featured.paddingLeft),
    "featured.paddingBottom": round(featured.paddingBottom),

    "card.a.width": round(cardA.box.w),
    "card.a.height": round(cardA.box.h),
    "card.b.width": round(cardB.box.w),
    "card.b.height": round(cardB.box.h),
    "card.c.width": round(cardC.box.w),
    "card.c.height": round(cardC.box.h),

    "pill.width": round(pill.box.w),
    "pill.height": round(pill.box.h),
    "pill.radius": round(pill.borderRadius),

    accent: rgbToHex(pill.background),
    accentInk: rgbToHex(await page.evaluate(() => getComputedStyle(document.querySelector(".play-pill")).color)),
    ink: rgbToHex(await page.evaluate(() => getComputedStyle(document.querySelector(".cr-hero .stmt-rows")).color)),
    paper: rgbToHex(await page.evaluate(() => getComputedStyle(document.querySelector(".page.cr")).backgroundColor)),
  };

  return {
    values,
    extra: {
      pageHeight,
      whoPlate: { width: round(whoImage.box.w), height: round(whoImage.box.h) },
      whoCaption: { width: round(who.box.w), height: round(who.box.h) },
      band: { width: round(band.box.w), height: round(band.box.h) },
      heroBottom: round((await read(page, SELECTOR.hero, "hero")).box.h),
      fold,
      headLines: await page.evaluate((sel) =>
        Array.from(document.querySelectorAll(sel)).map((row) => ({
          text: row.textContent.trim(),
          width: Math.round(row.getBoundingClientRect().width),
          scrollWidth: row.scrollWidth,
          clipped: row.scrollWidth > Math.ceil(row.getBoundingClientRect().width) + 1,
        })), SELECTOR.headRows),
    },
  };
}

function rgbToHex(value) {
  const match = String(value).match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (!match) return value;
  return `#${[1, 2, 3]
    .map((i) => Math.round(Number(match[i])).toString(16).padStart(2, "0"))
    .join("")}`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: DESKTOP, deviceScaleFactor: 2 });
const consoleErrors = [];
page.on("pageerror", (error) => consoleErrors.push(error.message));

const measured = {
  measuredAt: new Date().toISOString(),
  base: BASE,
  reference: REFERENCE.reference,
  viewport: DESKTOP,
  devicePixelRatio: 2,
  values: {},
};

try {
  await page.goto(`${BASE}/`, { waitUntil: "load", timeout: 60000 });
  await walk(page);

  const desktop = await measureDesktop(page);
  measured.values = desktop.values;
  measured.extra = desktop.extra;

  if (SHOTS) {
    mkdirSync(resolve(ROOT, "qa"), { recursive: true });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(400);
    await settleForShot(page);
    await page.screenshot({ path: resolve(ROOT, "qa/home-1440.png"), fullPage: true });
    await restoreAfterShot(page);
    process.stdout.write(`  shot qa/home-1440.png at 1440×900, DPR 2, full page\n`);
  }

  /* The phone: no reference numbers of its own, but the same shapes are read
     so a change that breaks the smaller composition shows up in the file — and
     the head's three hand-set lines are measured as text, because a line that
     runs past the column hides behind `overflow: clip` and a box width alone
     would call it a pass. */
  const phone = await browser.newPage({ viewport: PHONE, deviceScaleFactor: 2 });
  phone.on("pageerror", (error) => consoleErrors.push(error.message));
  await phone.goto(`${BASE}/`, { waitUntil: "load", timeout: 60000 });
  await walk(phone);
  const phoneHead = await phone.evaluate((sel) => {
    return Array.from(document.querySelectorAll(sel)).map((row) => {
      const range = document.createRange();
      range.selectNodeContents(row);
      return {
        text: row.textContent.trim(),
        width: Math.round(row.getBoundingClientRect().width),
        textWidth: Math.round(range.getBoundingClientRect().width),
      };
    });
  }, SELECTOR.headRows);
  const phoneValues = {
    "body.fontSize": round((await read(phone, SELECTOR.copy, "copy")).fontSize),
    "hero.h1.fontSize": round((await read(phone, SELECTOR.head, "head")).fontSize),
    "statement.fontSize": round((await read(phone, SELECTOR.statement, "statement")).fontSize),
    "intro.paddingTop": round((await read(phone, SELECTOR.intro, "intro")).paddingTop),
    "featured.paddingTop": round((await read(phone, SELECTOR.featured, "featured")).paddingTop),
    "pill.width": round((await read(phone, SELECTOR.pill, "pill")).box.w),
    "who.width": round((await read(phone, SELECTOR.whoImage, "whoImage")).box.w),
    pageHeight: await phone.evaluate(() => document.documentElement.scrollHeight),
    overflow: await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    headLines: phoneHead,
    headClipped: phoneHead.some((line) => line.textWidth > line.width + 1),
  };
  measured.phone = { viewport: PHONE, values: phoneValues };

  if (SHOTS) {
    await phone.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await settleForShot(phone);
    await phone.screenshot({ path: resolve(ROOT, "qa/home-390.png"), fullPage: true });
    process.stdout.write(`  shot qa/home-390.png at 390×844, DPR 2, full page\n`);
  }
  await phone.close();
} finally {
  await browser.close();
}

mkdirSync(resolve(ROOT, "refs"), { recursive: true });
writeFileSync(resolve(ROOT, "refs/shy-measured.json"), `${JSON.stringify(measured, null, 2)}\n`);

if (ONLY_JSON) {
  process.stdout.write(`${JSON.stringify(measured.values, null, 2)}\n`);
} else {
  const rows = [];
  let failed = 0;
  /* `page.height` is the reference's own length, not a property of this page:
     it is reported below with its delta and never decided by a tolerance, so
     the table is about the measurements the design is made of. */
  const GATED = Object.keys(REF).filter((key) => key !== "page.height");
  for (const key of GATED) {
    const target = REF[key];
    const ours = measured.values[key];
    if (ours === undefined) {
      rows.push({ key, target, ours: "(not measured)", delta: "-", ok: false });
      failed += 1;
      continue;
    }
    if (typeof target === "number") {
      const delta = round(ours - target);
      const ok = Math.abs(delta) <= TOLERANCE;
      if (!ok) failed += 1;
      rows.push({ key, target, ours, delta, ok });
    } else {
      const ok = String(ours).toLowerCase() === String(target).toLowerCase();
      if (!ok) failed += 1;
      rows.push({ key, target, ours, delta: ok ? "—" : "≠", ok });
    }
  }

  const width = Math.max(...rows.map((row) => row.key.length));
  const cell = (value, n) => String(value).padStart(n);
  console.log("\nproperty".padEnd(width + 2) + cell("reference", 12) + cell("ours", 10) + cell("delta", 9) + "  ");
  console.log("-".repeat(width + 33));
  for (const row of rows) {
    const delta = typeof row.delta === "number" ? (row.delta > 0 ? `+${row.delta}` : `${row.delta}`) : row.delta;
    console.log(
      `${row.ok ? "  " : "✗ "}${row.key.padEnd(width)}  ${cell(row.target, 10)}  ${cell(row.ours, 8)}  ${cell(delta, 7)}`,
    );
  }
  console.log("-".repeat(width + 33));

  const extra = measured.extra;
  console.log(`\nreported, not gated (the reference's own figure is a property of its page, not of this one):`);
  console.log(`  page height   reference ${REF["page.height"]}  ours ${extra.pageHeight}  (${extra.pageHeight - REF["page.height"]}px)`);
  console.log(`  who plate     ${extra.whoPlate.width} × ${extra.whoPlate.height} with ${extra.whoCaption.width} × ${extra.whoCaption.height} of plate + caption`);
  console.log(`  band          ${extra.band.width} × ${extra.band.height} (container 1340 + 2 × 37.6)`);
  console.log(`  hero block    ${extra.heroBottom}px tall`);
  if (extra.fold) {
    console.log(
      `  fold at ${extra.fold.viewport}: featured label ends ${extra.fold.labelBottom}px, first card row ends ${extra.fold.cardBottom}px ` +
        `— ${extra.fold.fits ? "both above the fold" : "CUT BY THE FOLD"}`,
    );
    if (extra.fold.fits === false) failed += 1;
  }
  const clipped = (extra.headLines || []).filter((line) => line.clipped);
  console.log(
    `  head lines    ${(extra.headLines || []).map((line) => `${line.width}px "${line.text}"`).join(", ") || "(none)"}` +
      `${clipped.length ? " — OVERFLOW" : ""}`,
  );
  if (clipped.length) failed += 1;

  console.log(`\nphone 390×844: ${JSON.stringify({ ...measured.phone.values, headLines: undefined })}`);
  if (measured.phone.values.overflow > 1) {
    console.log(`  ✗ the phone scrolls sideways by ${measured.phone.values.overflow}px`);
    failed += 1;
  }
  if (measured.phone.values.headClipped) {
    const over = measured.phone.values.headLines.filter((line) => line.textWidth > line.width + 1);
    console.log(
      `  ✗ the head runs past the phone column: ${over
        .map((line) => `"${line.text}" ${line.textWidth}px in ${line.width}px`)
        .join("; ")}`,
    );
    failed += 1;
  } else {
    console.log(
      `  head lines fit: ${measured.phone.values.headLines
        .map((line) => `"${line.text}" ${line.textWidth}px of ${line.width}px`)
        .join(", ")}`,
    );
  }
  console.log(`\nwrote refs/shy-measured.json`);
  if (consoleErrors.length) console.log(`console errors: ${consoleErrors.join(" | ")}`);
  console.log(failed ? `\n${failed} value(s) out of tolerance — not done.` : `\nevery delta inside ${TOLERANCE}px.`);
  process.exit(failed ? 1 : 0);
}
