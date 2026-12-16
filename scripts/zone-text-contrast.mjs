/**
 * Text contrast over the composited canvas field.
 *
 * The CSS sweep measures text against CSS backgrounds, which cannot see the
 * animated canvas behind everything. Screenshotting the page to sample it is
 * worse than it sounds: headings painted with background-clip, photos in the
 * interludes, and elements scrolled half out of frame all poison the sample.
 *
 * So this composites analytically. It reads the canvas on a grid, blends each
 * cell over the page colour at the layer's real opacity, and scores text that
 * has no panel of its own between it and the field (text inside a card or an
 * interlude is already measured by the CSS sweep). One exception: text sitting
 * directly on a reading band is scored against the band's own paint composited
 * over the cell, because the sheet paints those bands 90% paper and the last
 * 10% of the field is exactly what the CSS sweep cannot see.
 *
 * Two frames per zone, worst kept: the field drifts, and the worst frame is the
 * one a reader can land on.
 *
 * Usage: bun scripts/zone-text-contrast.mjs [--width=1440] [--frames=2]
 */
import { chromium } from "playwright";
import { COLOUR_INIT } from "./lib/page-colour.mjs";

const argv = process.argv.slice(2);
const arg = (n, d) => {
  const hit = argv.find((a) => a.startsWith(`--${n}=`));
  return hit ? hit.split("=").slice(1).join("=") : d;
};
const WIDTH = Number(arg("width", 1440));
const HEIGHT = WIDTH < 600 ? 844 : 900;
const FRAMES = Number(arg("frames", 2));
const THEME = arg("theme", "dark");
const THEME_LABEL = THEME[0].toUpperCase() + THEME.slice(1) + " reading surface";
const ZONES = ["summary", "work", "verified", "experience", "skills", "career", "setup", "contact"];
import { existsSync } from "node:fs";
// A local Chrome when this machine has one, otherwise the browser Playwright
// installed — the hard-coded path only ever worked on one Windows machine.
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const executablePath = existsSync(CHROME) ? CHROME : undefined;

const lin = (k) => {
  k /= 255;
  return k <= 0.03928 ? k / 12.92 : Math.pow((k + 0.055) / 1.055, 2.4);
};
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => {
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
};

// A pair without its two colours is a number nobody can check by hand.
const hex = (rgb) =>
  Array.isArray(rgb) && rgb.length >= 3
    ? `#${rgb.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`
    : "?";

const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
// The one colour readback, installed before the document's own scripts: the band
// composite below is the third caller of it, not a third copy.
await page.addInitScript({ content: COLOUR_INIT });
await page.goto("http://127.0.0.1:3001/reader-mode/", { waitUntil: "load", timeout: 45000 });
await page.waitForTimeout(1800);
// Below 48rem the chip row folds behind the HUD's "Aa" toggle, so the chip has
// no box for the pointer: the click is dispatched inside the page, where a
// hidden button still receives it.
await page.evaluate((aria) => {
  document.querySelector(`.rd-theme-chip[aria-label="${aria}"]`)?.click();
}, THEME_LABEL);
await page.waitForTimeout(700);

// The sweep names the theme it asked for. The page's own `data-rd-theme` and
// the paper it resolved are what the grid is composited over, and a pair at
// 1.03:1 cannot say which of the three went wrong on its own.
const surface = await page.evaluate(() => {
  const root = document.querySelector("[data-rd-theme]");
  const sheet = document.querySelector(".page.rd");
  const read = (name) => (sheet ? getComputedStyle(sheet).getPropertyValue(name).trim() : "");
  return {
    theme: root ? root.getAttribute("data-rd-theme") : "unset",
    paper: read("--rd-paper"),
    ink: read("--rd-ink"),
  };
});
console.log(
  `field: ${THEME} ${WIDTH}px, data-rd-theme=${surface.theme} --rd-paper=${surface.paper || "unset"} --rd-ink=${surface.ink || "unset"}`,
);

/** Canvas as a coarse grid of [r,g,b,a], plus the page colour and layer opacity. */
const readField = () =>
  page.evaluate(() => {
    const canvas = document.querySelector(".rd-field canvas, .rd-atmos canvas");
    const layer = document.querySelector(".rd-field, .rd-atmos");
    if (!canvas) return null;
    const GW = 64;
    const GH = 40;
    const t = document.createElement("canvas");
    t.width = GW;
    t.height = GH;
    const x = t.getContext("2d");
    x.drawImage(canvas, 0, 0, GW, GH);
    const d = x.getImageData(0, 0, GW, GH).data;
    const grid = [];
    for (let i = 0; i < d.length; i += 4) grid.push([d[i], d[i + 1], d[i + 2], d[i + 3] / 255]);
    const nums = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const bg = nums(getComputedStyle(document.querySelector(".page.rd")).backgroundColor);
    return { grid, GW, GH, pageBg: bg.slice(0, 3), op: Number(getComputedStyle(layer).opacity) };
  });

/** Text boxes whose backdrop really is the field: no opaque panel in between. */
const collect = () =>
  page.evaluate(() => {
    const root = document.querySelector(".page.rd main");
    // The reading bands, and the shared colour readback for every paint the
    // walk meets: `scripts/lib/page-colour.mjs` installs `window.__rdColour`
    // before this document runs, so this is the same parser the audit's
    // collector and hover probe use rather than a third copy of it.
    // The readback is also what decides what counts as painted, and this is
    // the part a digit-grab gets backwards: an OPAQUE colour computes as
    // `rgb(r, g, b)` — three numbers, no alpha — and reading "no fourth
    // number" as "clear" walked straight past the solid orange band and the
    // CTA's own pill, then measured their copy against the raw field cell at
    // 1.3:1. The alpha comes out of the pixels, where an opaque paint is 1.
    // The hero's own sticky band is in that list too: it was the one painted
    // ancestor the composite skipped, so the copy sitting directly on it — the
    // intro, the links, the status label — was measured against the bare veil.
    // On light it is 90% of #101010, on dark 78% of the reader's surface.
    const BANDS = ".rd-sec, .rd-statement, .rd-capabilities, .rd-contact, .rd-foot, .rd-hero-sticky";
    const parse = (c) => {
      if (typeof window.__rdColour !== "function") {
        throw new Error("the colour readback was not installed — addInitScript did not run");
      }
      return window.__rdColour(c);
    };
    const out = [];
    for (const el of root.querySelectorAll("h1, h2, h3, h4, p, li, dt, dd, a, b, strong, em, code, span, summary")) {
      const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
      if (!own) continue;
      if (el.closest("[aria-hidden='true'], [hidden], details:not([open])")) continue;
      const fig = el.closest("figure");
      if (fig && fig.querySelector("img, canvas, video")) continue;
      // The stream-kit card paints its fill from a pseudo-element, so the
      // ancestor walk cannot see it; the CSS sweep measures that card instead.
      if (el.closest(".rd-kit")) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      // gradient/clip headings paint glyphs outside `color`; the CSS sweep owns them
      if ((cs.webkitBackgroundClip || cs.backgroundClip) === "text" || cs.webkitTextFillColor !== cs.color) continue;
      // Any painted background between this element and main means the field is
      // not the whole of its backdrop — with one exception, the bands: the sheet
      // paints them 90% paper, so a tenth of the field still lifts whatever sits
      // directly on them, and the CSS sweep cannot see that lift. Text whose
      // nearest painted ancestor is a band stays in the sweep, carrying the
      // band's paint for the composite; anything painted inside a band (a card,
      // a chip with a fill of its own) is still the CSS sweep's to measure.
      let clear = true;
      let band = null;
      for (let n = el; n && n !== root.parentElement; n = n.parentElement) {
        const st = getComputedStyle(n);
        const c = parse(st.backgroundColor);
        // A colour the normaliser could not read paints nothing this sweep can
        // score, and a fully transparent one is the same: neither is a backdrop.
        if (st.backgroundImage === "none" && !(c.length >= 4 && c[3] > 0.04)) continue;
        if (n.matches(BANDS) && c.length >= 4) {
          band = c;
          break;
        }
        // cards paint their fill with a gradient as often as a colour
        clear = false;
        break;
      }
      if (!clear) continue;
      let op = 1;
      for (let n = el; n; n = n.parentElement) op *= +getComputedStyle(n).opacity;
      if (op < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const fg = parse(cs.color).slice(0, 3);
      if (fg.length < 3) continue;
      out.push({
        sel: el.tagName.toLowerCase() + (el.className ? "." + String(el.className).trim().split(/\s+/)[0] : ""),
        text: own.replace(/\s+/g, " ").slice(0, 24),
        fg,
        op: +op.toFixed(3),
        band,
        size: parseFloat(cs.fontSize),
        weight: +cs.fontWeight,
        x: r.left / innerWidth,
        y: r.top / innerHeight,
        w: r.width / innerWidth,
        h: r.height / innerHeight,
      });
    }
    return out;
  });

const fail = [];
for (const zone of ZONES) {
  await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ block: "center" }), zone);
  await page.waitForTimeout(1600);
  const items = await collect();
  if (!items.length) {
    console.log(`${zone.padEnd(11)} (no copy in view)`);
    continue;
  }
  let worst = null;
  for (let f = 0; f < FRAMES; f++) {
    const field = await readField();
    if (!field) break;
    for (const it of items) {
      const need = it.size >= 24 || (it.size >= 18.66 && it.weight >= 700) ? 3 : 4.5;
      let min = Infinity;
      let minBg = null;
      const gx0 = Math.max(0, Math.floor(it.x * field.GW));
      const gx1 = Math.min(field.GW - 1, Math.ceil((it.x + it.w) * field.GW));
      const gy0 = Math.max(0, Math.floor(it.y * field.GH));
      const gy1 = Math.min(field.GH - 1, Math.ceil((it.y + it.h) * field.GH));
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const [r, g, b, a] = field.grid[gy * field.GW + gx];
          // canvas cell over the page colour at the layer's opacity
          const mix = (c, bg) => field.op * (a * c + (1 - a) * bg) + (1 - field.op) * bg;
          const cell = [mix(r, field.pageBg[0]), mix(g, field.pageBg[1]), mix(b, field.pageBg[2])];
          // A band's paper rides over that cell at its own alpha, so copy
          // directly on it reads against the composite, not the bare field.
          const bg = it.band
            ? [
                it.band[3] * it.band[0] + (1 - it.band[3]) * cell[0],
                it.band[3] * it.band[1] + (1 - it.band[3]) * cell[1],
                it.band[3] * it.band[2] + (1 - it.band[3]) * cell[2],
              ]
            : cell;
          const bgL = lum(bg[0], bg[1], bg[2]);
          const cl = lum(it.fg[0], it.fg[1], it.fg[2]);
          const textL = it.op * cl + (1 - it.op) * bgL;
          const rr = ratio(textL, bgL);
          if (rr < min) {
            min = rr;
            // The cell that produced the worst ratio, so a failing pair can be
            // read as two colours instead of one number.
            minBg = bg.map((v) => Math.round(v));
          }
        }
      }
      const rec = { zone, ...it, need, ratio: Number.isFinite(min) ? min : null, bg: minBg };
      if (!worst || (rec.ratio ?? 0) < (worst.ratio ?? 0)) worst = rec;
      // Union across frames: a dip on any sampled frame is a real state a
      // reader can land on, so it counts even if the last frame is clean.
      if (rec.ratio != null && rec.ratio < need) fail.push(rec);
    }
    await page.waitForTimeout(300);
  }
  if (worst && worst.ratio != null) {
    console.log(`${zone.padEnd(11)} worst ${worst.ratio.toFixed(2)}:1 (need ${worst.need}) ${worst.size}px ${worst.sel} "${worst.text}" fg ${hex(worst.fg)} bg ${hex(worst.bg)}`);
  }
}

const uniq = [...new Map(fail.map((f) => [`${f.zone}|${f.sel}|${f.text}`, f])).values()].sort((a, b) => a.ratio - b.ratio);
console.log(`\n${uniq.length} below AA over the field, ${THEME} ${WIDTH}px (union of ${FRAMES} frames):`);
uniq.slice(0, 24).forEach((f) => console.log(`  ${f.ratio.toFixed(2)}:1 ${f.zone.padEnd(11)} ${f.sel} (${f.size}px/${f.weight}) "${f.text}" fg ${hex(f.fg)} bg ${hex(f.bg)}`));
await browser.close();
process.exit(uniq.length ? 1 : 0);
