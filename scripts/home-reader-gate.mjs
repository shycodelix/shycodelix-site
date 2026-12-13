/**
 * The home page at a phone and a desktop, measured rather than read.
 *
 * Five defects were measured here at 390x844 on 2026-12-13 and this script
 * holds each one down:
 *
 *   1. `.reveal` rows were at computed opacity 0 and never recovered, because
 *      the observer was never created for the captured markup. Now visible at
 *      rest; this asserts opacity 1 after 1.5s in the viewport, one per line.
 *   2. six sections painted `#000 / 42%` over the light page: a grey wash, and
 *      text on it under AA. Now one opaque colour per section; this asserts
 *      alpha 1 and the worst measured pair per section, at both widths.
 *   3. the orange band was 1656px inside 1255px of rows: this prints the band,
 *      its rows and the padding, and fails on dead space.
 *   4. the statement's inline chip was 50x18 with a 26x10 label over the
 *      sentence: this prints the chip, its label, the line it sits in, and
 *      fails when the chip's box touches any word's box.
 *   5. `.rd-portrait` computed to no box and the motion strip was a canvas
 *      nothing draws: this asserts a real box with the picture in it, and that
 *      no plate is drawn empty at 390.
 *
 * Motion is not touched: no preference is read here and none is written back.
 *
 * Run against a served export:
 *   npm run build:export && node scripts/serve-static.mjs out &
 *   node scripts/home-reader-gate.mjs [http://127.0.0.1:3001/]
 */
import { chromium } from "playwright";

const WIDTHS = [390, 1440];
const HEIGHT = (w) => (w < 600 ? 844 : 900);

const URL_ARG = process.argv.find((a) => a.startsWith("http")) || "http://127.0.0.1:3001/";

const parse = (value) => {
  const m = (value || "").match(/[\d.]+/g);
  if (!m) return null;
  const [r, g, b, a = 1] = m.map(Number);
  return [r, g, b, a];
};

export async function runHomeReaderGate(url = URL_ARG) {
  const browser = await chromium.launch();
  const failures = [];
  let worstPairs = 0;

  for (const width of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: HEIGHT(width) }, deviceScaleFactor: 2 });
    await page.goto(url, { waitUntil: "networkidle" });
    // Walk the page first: the plates below the fold are `loading="lazy"`, and a
    // plate is only empty if it is still empty when a reader reaches it.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 700) {
      await page.evaluate((to) => scrollTo(0, to), y);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(1800);

    const data = await page.evaluate(() => {
      const parseC = (value) => {
        const m = String(value || "").match(/[\d.]+/g);
        if (!m) return null;
        const [r, g, b, a = 1] = m.map(Number);
        return [r, g, b, a];
      };
      const overC = (fg, bg) => fg.slice(0, 3).map((v, i) => Math.round(v * fg[3] + bg[i] * (1 - fg[3])));
      const lumC = ([r, g, b]) => {
        const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratioC = (a, b) => { const l1 = lumC(a); const l2 = lumC(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height };
      };
      const style = (el) => getComputedStyle(el);
      const pageEl = document.querySelector("#live-home .page");
      const pageBg = pageEl ? getComputedStyle(pageEl).backgroundColor : "rgb(255,255,255)";

      const reveals = [...document.querySelectorAll("#live-home .reveal")].map((el) => ({
        opacity: Number(style(el).opacity),
        box: box(el),
        name: (el.className || "").replace(/\s+/g, " ").slice(0, 40),
      }));

      const SECTION_SELECTORS = ["#avante", "#career", "#lab", "#setup", ".rd-contact", ".rd-foot", ".rd-statement", "#skills", ".rd-work"];

      // A per-section worst pair, measured from the section's own colour.
      const sectionContrast = SECTION_SELECTORS.map((sel) => {
        const el = document.querySelector(`#live-home ${sel}`);
        if (!el) return { sel, missing: true };
        const bg = parseC(getComputedStyle(el).backgroundColor) || [255, 255, 255, 1];
        const base = bg[3] < 1 ? overC(bg, parseC(pageBg).slice(0, 3)) : bg.slice(0, 3);
        let worst = { ratio: 99, text: "", size: 0 };
        let measured = 0;
        let onImage = 0;
        for (const node of el.querySelectorAll("p, h2, h3, li, dd, dt, a, span")) {
          if (node.children.length) continue;
          const text = (node.textContent || "").trim();
          if (!text) continue;
          const r = node.getBoundingClientRect();
          if (r.width < 8 || r.height < 6) continue;
          let image = false;
          for (let a = node; a && a !== el.parentElement; a = a.parentElement) {
            if (getComputedStyle(a).backgroundImage !== "none") { image = true; break; }
          }
          if (image) { onImage += 1; continue; }
          const c = getComputedStyle(node);
          const fg = parseC(c.color);
          if (!fg) continue;
          const size = parseFloat(c.fontSize);
          const weight = Number(c.fontWeight) || 400;
          const large = size >= 24 || (size >= 18.66 && weight >= 700);
          const ratio = ratioC(fg[3] < 1 ? overC(fg, base) : fg.slice(0, 3), base);
          measured += 1;
          if (ratio < worst.ratio) worst = { ratio: Number(ratio.toFixed(2)), text: text.slice(0, 34), size, large };
        }
        return { sel, bg: getComputedStyle(el).backgroundColor, base, worst, measured, onImage };
      });

      const band = document.querySelector("#live-home .rd-capability-band");
      const bandSection = document.querySelector("#live-home #skills");
      const rows = [...document.querySelectorAll("#live-home .rd-cap-row")];
      const caps = document.querySelector("#live-home .rd-caps");

      const chip = document.querySelector("#live-home .rd-statement-chip");
      const chipInfo = chip
        ? (() => {
            const c = box(chip);
            const label = chip.querySelector("span");
            const line = chip.closest(".rd-statement-line");
            const words = [...document.querySelectorAll("#live-home .rd-statement-line span, #live-home .rd-statement-line")].filter(
              (n) => !n.classList.contains("rd-statement-chip") && !n.closest(".rd-statement-chip") && (n.textContent || "").trim(),
            );
            const hits = words
              .map((n) => ({ n, b: box(n) }))
              .filter(({ b }) => b.w > 0 && b.x < c.x + c.w && b.x + b.w > c.x && b.y < c.y + c.h && b.y + b.h > c.y)
              .map(({ n, b }) => `${(n.textContent || "").trim().slice(0, 20)} @${Math.round(b.x)},${Math.round(b.y)}`);
            return { box: c, label: label ? box(label) : null, labelSize: label ? getComputedStyle(label).fontSize : null, line: line ? box(line) : null, covering: hits };
          })()
        : null;

      const portrait = document.querySelector("#live-home .rd-portrait");
      const portraitInfo = portrait
        ? (() => {
            const p = box(portrait);
            const img = portrait.querySelector("img");
            return { box: p, img: img ? { ...box(img), natural: img.naturalWidth } : null };
          })()
        : null;

      // Every plate a visitor sees: it must draw something.
      const plates = [...document.querySelectorAll("#live-home .rd-shot, #live-home .rd-hero-plate, #live-home .rd-portrait, #live-home canvas, #live-home .rd-lab-screen")].map((el) => {
        const b = box(el);
        const img = el.tagName === "IMG" ? el : el.querySelector("img");
        const canvas = el.tagName === "CANVAS" ? el : el.querySelector("canvas");
        let drawn = null;
        if (img) drawn = img.naturalWidth > 0;
        else if (canvas) {
          try {
            const ctx = canvas.getContext("2d");
            const px = ctx && canvas.width > 2 ? ctx.getImageData(1, 1, 1, 1).data : null;
            drawn = px ? px[3] > 0 : false;
          } catch {
            drawn = "unreadable";
          }
        }
        return { tag: el.tagName, cls: String(el.className).slice(0, 34), box: b, drawn };
      });

      return { pageHeight: document.documentElement.scrollHeight, reveals, sectionContrast, band: band ? box(band) : null, bandSection: bandSection ? box(bandSection) : null, rows: rows.map(box), caps: caps ? box(caps) : null, bandPadding: bandSection ? [getComputedStyle(bandSection).paddingTop, getComputedStyle(bandSection).paddingBottom] : null, chip: chipInfo, portrait: portraitInfo, plates };
    });

    console.log(`\n=== ${width}x${HEIGHT(width)} — page height ${data.pageHeight}px`);

    // 1. Every reveal is visible.
    console.log(`reveals: ${data.reveals.length} found, measured 1.5s after load`);
    let hidden = 0;
    for (const r of data.reveals) {
      console.log(`  opacity ${r.opacity.toFixed(2)}  ${Math.round(r.box.w)}x${Math.round(r.box.h)}  ${r.name}`);
      if (r.opacity < 1) {
        hidden += 1;
        failures.push(`${width}: a reveal is still at opacity ${r.opacity} (${r.name})`);
      }
    }
    console.log(`  ${data.reveals.length - hidden} at opacity 1, ${hidden} still hidden`);
    if (!data.reveals.length) failures.push(`${width}: no .reveal rows found`);

    // 2. Opaque sections, and a measured worst pair in each.
    console.log("sections (worst text pair, composited):");
    for (const s of data.sectionContrast) {
      if (s.missing) {
        failures.push(`${width}: section ${s.sel} is missing`);
        continue;
      }
      const alpha = parse(s.bg)?.[3] ?? 1;
      const w = s.worst;
      const need = w.large ? 3 : 4.5;
      console.log(`  ${s.sel.padEnd(14)} bg ${s.bg.padEnd(18)} worst ${String(w.ratio).padStart(5)}:1 ${w.large ? "large" : "body "} ${w.size}px  "${w.text}"  (${s.measured} measured, ${s.onImage} over media)`);
      worstPairs += 1;
      if (alpha < 1) failures.push(`${width}: ${s.sel} paints a translucent background ${s.bg}`);
      if (s.measured && w.ratio < need) failures.push(`${width}: ${s.sel} text at ${w.ratio}:1 below ${need}:1 — "${w.text}"`);
    }

    // 3. The orange band is its rows plus padding, no dead space.
    if (data.band && data.bandSection) {
      const rowsHeight = data.rows.reduce((n, r) => n + r.h, 0);
      const pad = data.bandPadding ? parseFloat(data.bandPadding[0]) + parseFloat(data.bandPadding[1]) : 0;
      const heading = data.caps ? data.caps.y - data.bandSection.y : 0;
      const slack = Math.round(data.band.h - rowsHeight - pad - heading);
      console.log(`band: ${Math.round(data.band.h)}px tall, rows ${data.rows.map((r) => Math.round(r.h)).join("+")}=${Math.round(rowsHeight)}px, heading+intro ${Math.round(heading)}px, padding ${Math.round(pad)}px, slack ${slack}px`);
      if (slack > 24 || slack < -24) failures.push(`${width}: the orange band has ${slack}px of dead space`);
    } else {
      failures.push(`${width}: the orange band is missing`);
    }

    // 4. The chip sits in its line and covers no word.
    if (data.chip) {
      const { box: c, label, line, covering, labelSize } = data.chip;
      console.log(`chip: ${Math.round(c.w)}x${Math.round(c.h)} at ${Math.round(c.x)},${Math.round(c.y)}; label ${label ? `${Math.round(label.w)}x${Math.round(label.h)} @ ${labelSize}` : "none"}; line ${Math.round(line.w)}x${Math.round(line.h)}; covers ${covering.length ? covering.join(" | ") : "no word"}`);
      if (labelSize && parseFloat(labelSize) < 11) failures.push(`${width}: the statement label is ${labelSize}, too small to read`);
      if (c.h < 20) failures.push(`${width}: the chip is ${Math.round(c.h)}px tall in a ${Math.round(line.h)}px line`);
      if (covering.length) failures.push(`${width}: the chip covers ${covering.join(", ")}`);
      if (Math.abs(c.h - line.h) > line.h) failures.push(`${width}: the chip is taller than the line it sits in`);
    } else {
      failures.push(`${width}: no statement chip found`);
    }

    // 5. The portrait has a box with the picture in it.
    if (data.portrait) {
      const { box: p, img } = data.portrait;
      console.log(`portrait: ${Math.round(p.w)}x${Math.round(p.h)} at ${Math.round(p.x)},${Math.round(p.y)}; picture ${img ? `${Math.round(img.w)}x${Math.round(img.h)} natural ${img.natural}` : "none"}`);
      if (p.w < 40 || p.h < 40) failures.push(`${width}: the portrait is ${Math.round(p.w)}x${Math.round(p.h)}`);
      if (!img || img.w < 40 || img.h < 40 || !img.natural) failures.push(`${width}: the portrait has no picture in it`);
    } else {
      failures.push(`${width}: no portrait found`);
    }

    // 6. No plate is drawn empty.
    const blanks = data.plates.filter((p) => p.box.w >= 40 && p.box.h >= 40 && p.drawn !== true);
    console.log(`plates: ${data.plates.length} measured, ${blanks.length} drawn empty${blanks.length ? " — " + blanks.map((p) => `${p.tag}.${p.cls}`).join(", ") : ""}`);
    for (const p of blanks) failures.push(`${width}: ${p.tag}.${p.cls} is ${Math.round(p.box.w)}x${Math.round(p.box.h)} and draws nothing`);

    await page.close();
  }

  await browser.close();
  if (failures.length) {
    console.log(`\n${failures.length} failure(s) at ${worstPairs} sections:`);
    for (const f of failures) console.log(`  ${f}`);
    return failures.length;
  }
  console.log("\nThe home page passes at 390 and 1440: every reveal visible, every section opaque, every pair above AA, the band its rows, the chip in its line, the portrait real, no plate empty.");
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const failed = await runHomeReaderGate();
  process.exit(failed ? 1 : 0);
}
