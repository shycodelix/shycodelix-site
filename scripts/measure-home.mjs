/* measure-home.mjs — the home's numbers against the reference.
   Writes refs/shy-measured.json and prints `property | reference | ours | delta`.
   Playwright is a dev dependency; run it with the dev server on :3000
   (`npm run dev`) or point BASE at a served export. */
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:3000";
const ref = JSON.parse(readFileSync("refs/yxz-measured-1440.json", "utf8"));

const browser = await chromium.launch();
const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await desk.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(2500);

const ours = await page.evaluate(() => {
  const g = (el, p) => (el ? getComputedStyle(el)[p] : null);
  const q = (s) => document.querySelector(s);
  const box = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y + window.scrollY, w: b.width, h: b.height };
  };
  const h1 = q(".cr-hero-type .stmt-rows");
  const cb = q(".cb-tl");
  const intro = q(".cr-intro");
  const hero = q(".cr-hero");
  const bleed = q(".cr-bleed");
  const pill = q(".cr-pill");
  const container = hero.clientWidth - parseFloat(getComputedStyle(hero).paddingLeft) - parseFloat(getComputedStyle(hero).paddingRight);
  const f = q(".cr-featured");
  const fs = getComputedStyle(f);
  return {
    pageHeight: document.documentElement.scrollHeight,
    bodyFont: g(document.body, "fontFamily"),
    h1: { size: parseFloat(g(h1, "fontSize")), line: parseFloat(g(h1, "lineHeight")), tracking: parseFloat(g(h1, "letterSpacing")), weight: Number(g(h1, "fontWeight")) },
    statement: { size: parseFloat(g(q(".ed-stmt"), "fontSize")), line: parseFloat(g(q(".ed-stmt"), "lineHeight")) },
    accent: g(q(".ed-star"), "color"),
    nav: { height: parseFloat(g(cb, "height")), padBlock: parseFloat(g(cb, "paddingTop")), padInline: parseFloat(g(cb, "paddingLeft")), labels: document.querySelectorAll(".cb").length },
    introPadding: [parseFloat(getComputedStyle(intro).paddingTop), parseFloat(getComputedStyle(intro).paddingRight), parseFloat(getComputedStyle(intro).paddingBottom)],
    featuredPadding: [parseFloat(fs.paddingTop), parseFloat(fs.paddingRight), parseFloat(fs.paddingBottom)],
    bleed: { width: box(bleed).w, container, each: (box(bleed).w - container) / 2 },
    cards: [
      { name: "featured", ...box(q(".card--featured")) },
      { name: "portrait", ...box(q(".card--portrait")) },
      { name: "square", ...box(q(".card--square")) },
    ],
    pill: { w: box(pill).w, h: box(pill).h, radius: parseFloat(g(pill, "borderTopLeftRadius")) },
    fold: (() => {
      const fy = box(q(".cr-featured")).y;
      const head = box(q(".cr-featured .ed-head"));
      const card = box(q(".cr-work-card .cr-work-media"));
      return { headTop: head.y - fy, cardTop: card.y - fy, cardBottom: card.y + card.h - fy };
    })(),
  };
});

// The two text rows are compared on the part that carries the design: the
// first family in the stack, and the accent as one hex value.
const firstFamily = (stack) => String(stack).split(",")[0].replace(/["']/g, "").trim();
const hex = (color) => {
  const m = String(color).match(/rgba?\((\d+), ?(\d+), ?(\d+)/);
  return m ? "#" + [1, 2, 3].map((i) => Number(m[i]).toString(16).padStart(2, "0")).join("") : String(color).toLowerCase();
};

const rows = [
  ["pageHeight", ref.pageHeightPx, ours.pageHeight],
  ["font.body", firstFamily(ref.bodyFont), firstFamily(ours.bodyFont)],
  ["h1.size", ref.h1.fontSizePx, ours.h1.size],
  ["h1.line", ref.h1.lineHeightPx, ours.h1.line],
  ["h1.tracking", ref.h1.letterSpacingPx, ours.h1.tracking],
  ["h1.weight", ref.h1.fontWeight, ours.h1.weight],
  ["statement.size", ref.statement.fontSizePx, ours.statement.size],
  ["statement.line", ref.statement.lineHeightPx, ours.statement.line],
  ["accent", ref.accent.toLowerCase(), hex(ours.accent)],
  ["nav.height", ref.nav.heightPx, ours.nav.height],
  ["nav.padBlock", ref.nav.paddingBlockPx, ours.nav.padBlock],
  ["nav.padInline", ref.nav.paddingInlinePx, ours.nav.padInline],
  ["nav.labels", ref.nav.labels, ours.nav.labels],
  ["intro.padTop", ref.introPaddingPx[0], ours.introPadding[0]],
  ["intro.padRight", ref.introPaddingPx[1], ours.introPadding[1]],
  ["intro.padBottom", ref.introPaddingPx[2], ours.introPadding[2]],
  ["featured.padTop", ref.featuredPaddingPx[0], ours.featuredPadding[0]],
  ["featured.padRight", ref.featuredPaddingPx[1], ours.featuredPadding[1]],
  ["featured.padBottom", ref.featuredPaddingPx[2], ours.featuredPadding[2]],
  ["heroMedia.bleedEach", ref.heroMediaBleedPx, +ours.bleed.each.toFixed(1)],
  ["card.featured.w", ref.cards[0].widthPx, +ours.cards[0].w.toFixed(1)],
  ["card.featured.h", ref.cards[0].heightPx, +ours.cards[0].h.toFixed(1)],
  ["card.portrait.w", ref.cards[1].widthPx, +ours.cards[1].w.toFixed(1)],
  ["card.portrait.h", ref.cards[1].heightPx, +ours.cards[1].h.toFixed(1)],
  ["card.square.w", ref.cards[2].widthPx, +ours.cards[2].w.toFixed(1)],
  ["card.square.h", ref.cards[2].heightPx, +ours.cards[2].h.toFixed(1)],
  ["pill.w", ref.accentPill.widthPx, +ours.pill.w.toFixed(1)],
  ["pill.h", ref.accentPill.heightPx, +ours.pill.h.toFixed(1)],
  ["pill.radius", ref.accentPill.radiusPx, ours.pill.radius],
];

const table = rows.map(([k, r, o]) => {
  const delta = typeof r === "number" && typeof o === "number" ? +(o - r).toFixed(2) : r === o ? 0 : "n/a";
  return { property: k, reference: r, ours: o, delta };
});

mkdirSync("qa", { recursive: true });
writeFileSync("refs/shy-measured.json", JSON.stringify({ viewport: "1440x900", source: BASE + "/", measuredAt: new Date().toISOString(), table, fold: ours.fold, heroMedia: ours.bleed }, null, 2));

for (const row of table) {
  const d = typeof row.delta === "number" ? (row.delta > 0 ? "+" + row.delta : String(row.delta)) : row.delta;
  console.log(`${String(row.property).padEnd(22)} | ${String(row.reference).padEnd(34)} | ${String(row.ours).padEnd(34)} | ${d}`);
}

await page.screenshot({ path: "qa/home-1440-full.png", fullPage: true });
await page.screenshot({ path: "qa/home-1440-fold.png" });
const fy = await page.evaluate(() => document.querySelector(".cr-featured").getBoundingClientRect().top + window.scrollY);
await page.evaluate((y) => window.scrollTo(0, y), fy);
await page.waitForTimeout(700);
await page.screenshot({ path: "qa/home-1440-featured.png" });

const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
const mp = await mob.newPage();
await mp.goto(BASE + "/", { waitUntil: "networkidle" });
await mp.waitForTimeout(2000);
const mm = await mp.evaluate(() => ({ pageHeight: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth, h1: getComputedStyle(document.querySelector(".cr-hero-type .stmt-rows")).fontSize }));
writeFileSync("refs/shy-measured-mobile.json", JSON.stringify({ viewport: "390x844", ...mm }, null, 2));
await mp.screenshot({ path: "qa/home-390-full.png", fullPage: true });
await mp.screenshot({ path: "qa/home-390-fold.png" });

console.log(JSON.stringify({ fold: ours.fold, mobile: mm }, null, 2));
await browser.close();
