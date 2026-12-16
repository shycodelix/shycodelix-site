#!/usr/bin/env node
/**
 * measure-home — read the home's numbers back out of a render and diff them
 * against the reference.
 *
 * The home is built to the numbers in `refs/yxz-measured-1440.json`, read off
 * yanxinzhang.com at 1440×900. A measurement nobody re-reads is a claim, so
 * this opens the exported site at the two sizes that matter (1440×900 and the
 * phone, 390×844), reads the computed style and the boxes out of the live DOM,
 * writes `refs/shy-measured.json`, prints a property/reference/ours/delta table
 * and exits non-zero if any delta is past the tolerance (1px, or 1 for a unit
 * of type).
 *
 * It also takes the two full-page screenshots the pass is judged on, at the
 * device's own pixel ratio (deviceScaleFactor 2, no downscaling), into `qa/`.
 *
 * On `main` (2026-12-13) `/` also mounted a captured copy of the live page and
 * this script measured that: the 166px head and the 36/54 statement were
 * *masked*, because they did not fit the capture's 660px column
 * (`qa/measured.md` keeps that table as the record of the capture era). `/` is
 * the reader component now, so nothing is masked: every value the reference
 * carries is gated, and the ones this page does not carry — the four-corner
 * nav, the media bleed, the 105/40/180 intro block, the reference's own paper
 * and ink — are reported as not carried, never as passed.
 *
 *   node scripts/serve-static.mjs out &
 *   node scripts/measure-home.mjs            # BASE=http://127.0.0.1:3001/reader-mode
 *
 * `/` is the editorial home now, measured by scripts/measure-home-sections.mjs
 * (the Home parity job). This script still reads the reader view's type against
 * the 2026-12-12 reference and expects a page that mounts `.rv-title`.
 *
 * `--no-shots` skips the screenshots.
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

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const round = (value) => Math.round(value * 10) / 10;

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

/* A full-page screenshot is one painting of a tall document: `position:
   fixed` chrome is drawn once at the top, and `position: absolute; bottom: 0`
   resolves against the viewport-sized initial containing block, so the bottom
   chrome would land at the fold. Both are properties of the camera, not of
   the page, so the camera is what is adjusted. The measurement is taken
   before any of this, so no number comes from a state a visitor never sees. */
async function settleForShot(page) {
  await page.evaluate(() => {
    const height = document.documentElement.scrollHeight;
    for (const el of document.querySelectorAll(".cb, .rd-desktop-door")) {
      el.dataset.shotPosition = el.style.position;
      el.style.position = "absolute";
      if (el.classList.contains("cb-bl") || el.classList.contains("cb-br")) {
        el.style.top = `${Math.max(0, height - 76)}px`;
        el.style.bottom = "auto";
      }
    }
    const door = document.querySelector(".rd-desktop-door");
    if (door) door.style.top = `${Math.max(0, height - 120)}px`;
  });
  await page.waitForTimeout(750);
}

async function restoreAfterShot(page) {
  await page.evaluate(() => {
    document.querySelectorAll(".cb, .rd-desktop-door").forEach((el) => {
      el.style.position = el.dataset.shotPosition || "";
      delete el.dataset.shotPosition;
    });
  });
}

/**
 * One reading of the home as shipped: the reader component (`components/
 * ReaderView.js`), one `.rv-title` whose three spans are hand-broken. The head
 * is read off the first span, which inherits size, weight and tracking from
 * `.rv-title`; the lines are counted, not assumed.
 */
async function measureReader(page) {
  return page.evaluate(() => {
    const px = (v) => parseFloat(v) || 0;
    const hexOf = (value) => {
      const m = String(value).match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
      if (!m) return value;
      return `#${[1, 2, 3].map((i) => Math.round(Number(m[i])).toString(16).padStart(2, "0")).join("")}`;
    };
    const spans = Array.from(document.querySelectorAll(".rv-title > span"));
    const head = spans[0] || null;
    const lead = document.querySelector(".rv-lead");
    const mail = document.querySelector(".rv-mail");
    const work = document.querySelector("#work");
    const root = document.querySelector(".page.rd");
    const read = (el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        fontSize: px(cs.fontSize),
        lineHeight: cs.lineHeight === "normal" ? 0 : px(cs.lineHeight),
        letterSpacing: cs.letterSpacing === "normal" ? 0 : px(cs.letterSpacing),
        fontWeight: Number(cs.fontWeight),
        color: hexOf(cs.color),
        background: hexOf(cs.backgroundColor),
        borderRadius: px(cs.borderTopLeftRadius),
        width: Math.round(rect.width * 10) / 10,
        height: Math.round(rect.height * 10) / 10,
        /* The size the layout gives the box, as opposed to the box a transform
           paints: the hero's motion writes transforms on the frames, and a
           bounding box around a transformed frame is not the card. These
           elements carry no transform in this reader, so the two agree — both
           are printed so that agreement is a measurement, not a hope. */
        layoutWidth: Math.round(px(cs.width) * 10) / 10,
        layoutHeight: Math.round(px(cs.height) * 10) / 10,
      };
    };
    const pad = (el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) };
    };
    return {
      head: read(head),
      lines: spans.length,
      statement: read(lead),
      mail: read(mail),
      work: pad(work),
      paper: root ? hexOf(getComputedStyle(root).backgroundColor) : null,
      accent: root ? getComputedStyle(root).getPropertyValue("--accent").trim() : null,
      height: document.documentElement.scrollHeight,
    };
  });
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

  const mounted = await page.evaluate(() => ({
    reader: Boolean(document.querySelector(".rv-title")),
    capture: Boolean(document.querySelector("#live-home")),
  }));

  if (!mounted.reader) {
    throw new Error(
      mounted.capture || (await page.evaluate(() => Boolean(document.querySelector(".ho-page"))))
        ? "measure-home: / is the editorial home now. Run scripts/measure-home-sections.mjs (the Home parity job), or point BASE at /reader-mode."
        : `measure-home: no .rv-title on ${BASE}/ and no editorial home either.`,
    );
  }

  const reader = await measureReader(page);

  const values = {
    "body.fontFamily": await page.evaluate(() =>
      getComputedStyle(document.body).fontFamily.split(",")[0].replace(/["']/g, "").trim()),
    "hero.h1.fontSize": round(reader.head.fontSize),
    "hero.h1.lineHeight": round(reader.head.lineHeight),
    "hero.h1.letterSpacing": round(reader.head.letterSpacing),
    "hero.h1.fontWeight": reader.head.fontWeight,
    "hero.h1.lines": reader.lines,
    "statement.fontSize": round(reader.statement.fontSize),
    "statement.lineHeight": round(reader.statement.lineHeight),
    /* The accent is read where it is painted: this reader's mail link carries
       it as its text colour over a transparent ground, so its background is
       `#000000` (the computed value of "transparent") and reading that named
       black as the accent. The token and the link's colour are both printed
       in `extra`, and the link's colour is the gated one. */
    accent: reader.mail.color,
  };

  measured.values = values;
  measured.extra = {
    pageHeight: reader.height,
    accentToken: reader.accent,
    mail: { ...reader.mail },
    workPadding: reader.work,
    ink: reader.head.color,
    paper: reader.paper,
    /* Reported, never silently passed. The reference's own field is white on
       #0b0b0b; this home keeps the reader's dark field, so its ink and paper
       are its own. Its nav is the site's corner labels rather than the
       reference's bar, it carries no media band or photo plates, and its
       intro is the section's own inset rather than a 105/40/180 block. */
    notCarried: [
      "nav.height", "nav.paddingX", "nav.paddingY", "nav.label.size", "nav.label.weight",
      "hero.media.bleed",
      "intro.paddingTop", "intro.paddingX", "intro.paddingBottom",
      "featured.paddingTop", "featured.paddingX", "featured.paddingBottom",
      "body.fontSize", "alt.fontFamily",
      "card.a.width", "card.a.height", "card.b.width", "card.b.height",
      "card.c.width", "card.c.height",
      "pill.width", "pill.height", "pill.radius",
      "statement.wordGap", "accentInk", "ink", "paper",
    ],
  };

  if (SHOTS) {
    mkdirSync(resolve(ROOT, "qa"), { recursive: true });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(400);
    await settleForShot(page);
    await page.screenshot({ path: resolve(ROOT, "qa/home-1440.png"), fullPage: true });
    await restoreAfterShot(page);
    process.stdout.write("  shot qa/home-1440.png at 1440×900, DPR 2, full page\n");
  }

  const phoneR = await browser.newPage({ viewport: PHONE, deviceScaleFactor: 2 });
  await phoneR.goto(`${BASE}/`, { waitUntil: "load", timeout: 60000 });
  await walk(phoneR);
  measured.phone = {
    viewport: PHONE,
    values: await phoneR.evaluate(() => {
      const head = document.querySelector(".rv-title > span");
      const cs = head ? getComputedStyle(head) : null;
      const lead = document.querySelector(".rv-lead");
      /* The head's three lines are `white-space: nowrap` and the block clips,
         so a line that outgrows the column is cut rather than wrapped and a
         box measurement alone would call it a pass. Scroll width against the
         client width is the line's own report. */
      const lines = Array.from(document.querySelectorAll(".rv-title > span")).map((el) => ({
        text: el.textContent.trim(),
        width: Math.round(el.clientWidth),
        textWidth: Math.round(el.scrollWidth),
      }));
      return {
        "hero.h1.fontSize": cs ? parseFloat(cs.fontSize) : null,
        "statement.fontSize": lead ? parseFloat(getComputedStyle(lead).fontSize) : null,
        headLines: lines,
        headClipped: lines.some((l) => l.textWidth > l.width + 1),
        pageHeight: document.documentElement.scrollHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    }),
  };
  if (SHOTS) {
    await settleForShot(phoneR);
    await phoneR.screenshot({ path: resolve(ROOT, "qa/home-390.png"), fullPage: true });
    process.stdout.write("  shot qa/home-390.png at 390×844, DPR 2, full page\n");
  }
  await phoneR.close();

  mkdirSync(resolve(ROOT, "refs"), { recursive: true });
  writeFileSync(resolve(ROOT, "refs/shy-measured.json"), `${JSON.stringify(measured, null, 2)}\n`);

  let bad = 0;
  const keys = Object.keys(values);
  const width = Math.max(...keys.map((k) => k.length));
  console.log("\nproperty".padEnd(width + 2) + "reference".padStart(12) + "ours".padStart(10) + "delta".padStart(10));
  console.log("-".repeat(width + 34));
  for (const key of keys) {
    const target = REF[key];
    const ours = values[key];
    const numeric = typeof target === "number" && typeof ours === "number";
    /* A colour is compared as a colour: `#FE3C01` and `rgb(254, 60, 1)` are
       the same value, and a table that failed on the spelling would be a
       table about formatting. */
    const text = !numeric && target !== undefined && ours !== undefined
      ? String(ours).toLowerCase() === String(target).toLowerCase()
      : true;
    const delta = numeric ? round(ours - target) : text ? "—" : "≠";
    const ok = numeric ? Math.abs(delta) <= TOLERANCE : text;
    if (!ok) bad += 1;
    console.log(`${ok ? "  " : "✗ "}${key.padEnd(width)}  ${String(target ?? "—").padStart(10)}  ${String(ours).padStart(8)}  ${String(delta).padStart(8)}`);
  }
  console.log("-".repeat(width + 34));
  console.log(`\nreported, not gated — this home does not carry them:`);
  console.log(`  ${measured.extra.notCarried.join(", ")}`);
  console.log(`\naccent token   ${reader.accent}   paper ${reader.paper}   ink ${reader.head.color}`);
  console.log(`mail link      ${reader.mail.background} with ${reader.mail.color} on it`);
  console.log(`page height    ${reader.height}`);
  console.log(`\nphone 390×844: ${JSON.stringify({ ...measured.phone.values, headLines: undefined })}`);
  if (measured.phone.values.overflow > 1) {
    console.log(`  ✗ the phone scrolls sideways by ${measured.phone.values.overflow}px`);
    bad += 1;
  }
  if (measured.phone.values.headClipped) {
    const over = measured.phone.values.headLines.filter((l) => l.textWidth > l.width + 1);
    console.log(`  ✗ the head runs past the phone column: ${over.map((l) => `"${l.text}" ${l.textWidth}px in ${l.width}px`).join("; ")}`);
    bad += 1;
  } else {
    console.log(`  head lines fit: ${measured.phone.values.headLines.map((l) => `"${l.text}" ${l.textWidth}px of ${l.width}px`).join(", ")}`);
  }
  console.log(`\nwrote refs/shy-measured.json`);
  console.log(bad ? `\n${bad} value(s) out of tolerance — not done.` : `\nevery gated delta inside ${TOLERANCE}px.`);
  process.exit(bad ? 1 : 0);
} finally {
  await browser.close();
}
