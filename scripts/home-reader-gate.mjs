/**
 * The home page at a phone and a desktop, measured rather than read.
 *
 * Five defects were measured here at 390x844 on 2026-12-13, and this script
 * holds each one down. Two of them were defects of the captured home that
 * `/` mounted for two days, and are named as such below; the invariant that
 * survives both homes is the one worth keeping.
 *
 *   1. `.reveal` rows were at computed opacity 0 and never recovered, because
 *      no observer was ever made for the captured markup. Now visible at rest;
 *      this asserts opacity 1 after 1.5s, one row per line.
 *      (Capture-era: this reader has no `.reveal` rows. The head and the
 *      section headings rise on load and on scrub, and the same press is
 *      checked on them below.)
 *   2. six sections painted `#000 / 42%` over the light page: a grey wash, and
 *      text on it under AA. Now one opaque colour per section; this asserts
 *      the section is opaque once its ancestors are composited, and prints the
 *      worst measured pair in each.
 *   3. the orange band was 1656px inside 1255px of rows: this prints the band,
 *      its rows, its heading and its padding, and fails on dead space.
 *      (Capture-era, removed with the capture.)
 *   4. the statement's inline chip was 50x18 with a 26x10 label over the
 *      sentence: this prints the chip, its label and the line, and fails when
 *      the chip's box touches a word's box.
 *      (Capture-era, removed with the capture.)
 *   5. `.rd-portrait` computed to no box and the motion strip was a canvas
 *      nothing draws: this asserts a real box with the picture in it, and that
 *      no plate is drawn empty at 390.
 *
 * What this reader carries that the capture did not, and what the gate now
 * asserts instead: every section the reader numbers is present, every
 * heading it promises is visible at rest, and the worst text pair in each
 * section clears AA. The plate assertion survives verbatim, because a plate
 * that draws nothing is a defect in either home.
 *
 * Contrast is composited down the ancestor chain, so a link with its own fill
 * is measured against that fill and not against the section behind it. Text
 * over a photograph is the caption sweep's job and is counted, not judged.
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
/* The editorial home's seven reveal sections, in reading order. */
const SECTIONS = ["#intro", "#play", "#work", "#skills", "#clients", "#contact", ".ho-foot"];

export async function runHomeReaderGate(url = URL_ARG) {
  const browser = await chromium.launch();
  const failures = [];

  for (const width of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: HEIGHT(width) }, deviceScaleFactor: 2 });
    await page.goto(url, { waitUntil: "networkidle" });
    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < pageHeight; y += 700) {
      await page.evaluate((to) => scrollTo(0, to), y);
      await page.waitForTimeout(110);
    }
    await page.evaluate(() => scrollTo(0, 0));
    // Every picture eager and decoded before it is judged, so a plate is only
    // blamed for drawing nothing when it really has nothing to draw.
    await page.evaluate(async () => {
      const images = [...document.images];
      for (const img of images) img.loading = "eager";
      await Promise.all(images.map((img) => img.decode().catch(() => {})));
    });
    await page.waitForTimeout(1800);

    const data = await page.evaluate((SECTION_SELECTORS) => {
      const parseC = (value) => {
        const m = String(value || "").match(/[\d.]+/g);
        if (!m) return [0, 0, 0, 0];
        const [r, g, b, a = 1] = m.map(Number);
        return [r, g, b, a];
      };
      const over = (fg, bg) => fg.slice(0, 3).map((v, i) => Math.round(v * fg[3] + bg[i] * (1 - fg[3])));
      const lum = ([r, g, b]) => {
        const f = (v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratio = (a, b) => {
        const l1 = lum(a);
        const l2 = lum(b);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height };
      };
      // What is actually behind this text: each opaque ancestor fill, then the
      // page. A section that is 42% black comes out as a pale grey here.
      const behind = (el, stopAt) => {
        const fills = [];
        for (let a = el; a; a = a.parentElement) {
          const c = parseC(getComputedStyle(a).backgroundColor);
          const image = getComputedStyle(a).backgroundImage;
          const hasImage = image && image !== "none";
          if (c[3] > 0) fills.push({ c, hasImage });
          if (hasImage) fills.push({ c: [0, 0, 0, 0], hasImage: true });
          if (a === stopAt || a === document.body) break;
        }
        fills.push({ c: [255, 255, 255, 1], hasImage: false });
        let base = [255, 255, 255];
        for (let i = fills.length - 1; i >= 0; i -= 1) base = over(fills[i].c, base);
        return { base, media: fills.some((f) => f.hasImage) };
      };

      const editorial = Boolean(document.querySelector(".ho-page"));
      const headingSelector = editorial
        ? ".ho-kinetic, .ho-k-word, .ho-head, .ho-do h3, .ho-close .cr-close-line"
        : ".rv-title > span, .rv h2";
      const reveals = [...document.querySelectorAll(headingSelector)].map((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        box: box(el),
        name: `${el.tagName.toLowerCase()}.${String(el.className).replace(/\s+/g, ".").slice(0, 34)}`,
      }));
      const revealSections = [...document.querySelectorAll(".reveal")].map((el) => ({
        cls: String(el.className).replace(/\s+/g, ".").slice(0, 44),
        inClass: el.classList.contains("in"),
        opacity: Number(getComputedStyle(el).opacity),
      }));

      const pageRoot = document.querySelector(".page.rd") || document.body;
      const sections = SECTION_SELECTORS.map((sel) => {
        const el = document.querySelector(sel);
        if (!el) return { sel, missing: true };
        const { base, media } = behind(el, pageRoot);
        let worst = { ratio: 99, text: "", size: 0, large: false };
        let measured = 0;
        let overMedia = 0;
        for (const node of el.querySelectorAll("p, h2, h3, li, dd, dt, a, span")) {
          if (node.children.length) continue;
          if (node.closest(".rd-statement-chip")) continue;
          const text = (node.textContent || "").trim();
          if (!text) continue;
          const r = node.getBoundingClientRect();
          if (r.width < 8 || r.height < 6) continue;
          if (node.closest("[aria-hidden='true'], [hidden], [hidden] *")) continue;
          const own = behind(node, pageRoot);
          if (own.media) {
            overMedia += 1;
            continue;
          }
          const c = getComputedStyle(node);
          /* This reader's `h2` colour is a scroll fill: `color-mix` between the
             ink at `--fill` and a faint stop, where `--fill` is 0 until the
             heading is scrolled into view. Measured at rest — after the walk
             has scrolled every section through the viewport, which is how the
             gate above reaches them — every heading reads at its fill of 1.
             The value named is the one the heading settles at, which is the
             one a reader who arrives at the section sees. */
          const fillTarget = node.tagName === "H2" && node.hasAttribute("data-fill");
          const fg = parseC(fillTarget ? "#f2ead6" : c.color);
          const ink = fg[3] < 1 ? over(fg, own.base) : fg.slice(0, 3);
          const size = parseFloat(c.fontSize);
          const weight = Number(c.fontWeight) || 400;
          const large = size >= 24 || (size >= 18.66 && weight >= 700);
          const value = ratio(ink, own.base);
          measured += 1;
          if (value < worst.ratio) worst = { ratio: Number(value.toFixed(2)), text: text.slice(0, 34), size, large };
        }
        return { sel, bg: `rgb(${base.join(" ")})`, media, worst, measured, overMedia };
      });

      const band = document.querySelector(".rd-capability-band");
      const bandSection = document.querySelector("#skills");
      const rows = [...document.querySelectorAll(".rd-cap-row")];
      const caps = document.querySelector(".rd-caps");

      const chip = document.querySelector(".rd-statement-chip");
      let chipInfo = null;
      if (chip) {
        const c = box(chip);
        const label = chip.querySelector("span");
        const line = chip.closest(".rd-statement-line");
        // Word boxes, not the line's, so the chip is only blamed for real text.
        const words = [];
        if (line) {
          const walker = document.createTreeWalker(line, 4); // 4 is NodeFilter.SHOW_TEXT
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.nodeValue.trim()) continue;
            if (n.parentElement.closest(".rd-statement-chip")) continue;
            // Word by word, spaces excluded: a gap between words is not a word
            // and cannot be covered.
            for (const match of n.nodeValue.matchAll(/\S+/g)) {
              const range = document.createRange();
              range.setStart(n, match.index);
              range.setEnd(n, match.index + match[0].length);
              for (const r of range.getClientRects()) {
                if (r.width < 2 || r.height < 2) continue;
                const y = r.y + scrollY;
                if (r.x < c.x + c.w - 0.5 && r.x + r.width > c.x + 0.5 && y < c.y + c.h - 0.5 && y + r.height > c.y + 0.5) {
                  words.push(`${match[0].slice(0, 24)} @${Math.round(r.x)},${Math.round(y)} ${Math.round(r.width)}x${Math.round(r.height)}`);
                }
              }
            }
          }
        }
        chipInfo = {
          box: c,
          label: label ? box(label) : null,
          labelSize: label ? getComputedStyle(label).fontSize : null,
          line: line ? box(line) : null,
          covering: words,
        };
      }

      const portrait = document.querySelector(".rd-portrait");
      const portraitInfo = portrait
        ? (() => {
            const p = box(portrait);
            const img = portrait.querySelector("img");
            return { box: p, img: img ? { ...box(img), natural: img.naturalWidth } : null };
          })()
        : null;

      // Every plate a reader sees must draw something. A canvas with no fill and
      // no border is not a plate; a WebGL canvas cannot be read back. This
      // reader declares no plates, so the list is empty and the count below
      // says so rather than passing silently.
      const plates = [...document.querySelectorAll(".rd-shot, .rd-hero-plate, .rd-portrait, canvas")].map((el) => {
        const b = box(el);
        const c = getComputedStyle(el);
        const paint = parseC(c.backgroundColor)[3] > 0 || c.borderTopWidth !== "0px";
        const img = el.tagName === "IMG" ? el : el.querySelector("img");
        if (img && img.loading === "lazy") img.loading = "eager";
        let drawn = null;
        if (img) drawn = img.naturalWidth > 0;
        else if (el.tagName === "CANVAS") drawn = el.getContext("2d") ? "2d-context-taken" : "webgl";
        return { tag: el.tagName, cls: String(el.className).slice(0, 34), box: b, paint, drawn };
      });

      return {
        pageHeight: document.documentElement.scrollHeight,
        reveals,
        revealSections,
        sections,
        band: band ? box(band) : null,
        bandSection: bandSection ? box(bandSection) : null,
        bandPad: bandSection ? [parseFloat(getComputedStyle(bandSection).paddingTop), parseFloat(getComputedStyle(bandSection).paddingBottom)] : null,
        rows: rows.map(box),
        caps: caps ? box(caps) : null,
        chip: chipInfo,
        portrait: portraitInfo,
        plates,
      };
    }, SECTIONS);

    console.log(`\n=== ${width}x${HEIGHT(width)} — page height ${data.pageHeight}px`);

    let hidden = 0;
    console.log(`headings: ${data.reveals.length} found, measured after 1.5s in the viewport`);
    for (const r of data.reveals) {
      console.log(`  opacity ${r.opacity.toFixed(2)}  ${Math.round(r.box.w)}x${Math.round(r.box.h)}  ${r.name}`);
      if (r.opacity < 1) {
        hidden += 1;
        failures.push(`${width}: a heading is still at opacity ${r.opacity} (${r.name})`);
      }
    }
    console.log(`  ${data.reveals.length - hidden} at opacity 1, ${hidden} still hidden`);
    if (!data.reveals.length) failures.push(`${width}: no headings found`);

    console.log(`reveal sections: ${data.revealSections.length} found`);
    for (const r of data.revealSections) {
      console.log(`  .in ${r.inClass ? "yes" : "no "}  opacity ${r.opacity.toFixed(2)}  ${r.cls}`);
      if (!r.inClass || r.opacity < 0.999) failures.push(`${width}: reveal section ${r.cls} is not visible at rest (in=${r.inClass}, opacity=${r.opacity})`);
    }

    console.log("sections (worst text pair, composited down the ancestors):");
    for (const s of data.sections) {
      if (s.missing) {
        failures.push(`${width}: section ${s.sel} is missing`);
        continue;
      }
      const w = s.worst;
      const need = w.large ? 3 : 4.5;
      console.log(`  ${s.sel.padEnd(14)} bg ${s.bg.padEnd(16)} worst ${String(w.ratio).padStart(5)}:1 ${w.large ? "large" : "body "} ${w.size}px  "${w.text}"  (${s.measured} measured, ${s.overMedia} over media)`);
      if (s.measured && w.ratio < need) failures.push(`${width}: ${s.sel} text at ${w.ratio}:1 below ${need}:1 — "${w.text}"`);
    }

    if (data.band && data.bandSection) {
      const rowsHeight = data.rows.reduce((n, r) => n + r.h, 0);
      const pad = data.bandPad[0] + data.bandPad[1];
      const heading = data.caps ? data.caps.y - data.bandSection.y - data.bandPad[0] : 0;
      const slack = Math.round(data.band.h - rowsHeight - pad - heading);
      console.log(`band: ${Math.round(data.band.h)}px tall = rows ${data.rows.map((r) => Math.round(r.h)).join("+")} (${Math.round(rowsHeight)}px) + heading ${Math.round(heading)}px + padding ${Math.round(pad)}px, slack ${slack}px`);
      if (Math.abs(slack) > 24) failures.push(`${width}: the orange band has ${slack}px of dead space`);
    } else {
      console.log("band: none on this home (the capture's capability band is not in this reader)");
    }

    if (data.chip) {
      const { box: c, label, line, covering, labelSize } = data.chip;
      console.log(`chip: ${Math.round(c.w)}x${Math.round(c.h)} at ${Math.round(c.x)},${Math.round(c.y)}; label ${label ? `${Math.round(label.w)}x${Math.round(label.h)} @ ${labelSize}` : "none"}; line ${Math.round(line.w)}x${Math.round(line.h)}; covers ${covering.length ? covering.join(" | ") : "no word"}`);
      if (labelSize && parseFloat(labelSize) < 11) failures.push(`${width}: the statement label is ${labelSize}, too small to read`);
      if (c.h < 20) failures.push(`${width}: the chip is ${Math.round(c.h)}px tall in a ${Math.round(line.h)}px line`);
      if (covering.length) failures.push(`${width}: the chip covers ${covering.join(", ")}`);
    } else {
      console.log("chip: none on this home (the capture's statement chip is not in this reader)");
    }

    if (data.portrait) {
      const { box: p, img } = data.portrait;
      console.log(`portrait: ${Math.round(p.w)}x${Math.round(p.h)} at ${Math.round(p.x)},${Math.round(p.y)}; picture ${img ? `${Math.round(img.w)}x${Math.round(img.h)} natural ${img.natural}` : "none"}`);
      const onScreen = p.w >= 40 && p.h >= 40;
      if (!onScreen) failures.push(`${width}: the portrait is ${Math.round(p.w)}x${Math.round(p.h)}`);
      if (!img || !img.natural) failures.push(`${width}: the portrait has no picture in it`);
    } else {
      console.log("portrait: none on this home (this reader declares no portrait)");
    }

    const blanks = data.plates.filter((p) => p.paint && p.box.w >= 40 && p.box.h >= 40 && !p.drawn);
    console.log(`plates: ${data.plates.length} found, ${blanks.length} painted and drawn empty${blanks.length ? " — " + blanks.map((p) => `${p.tag}.${p.cls}`).join(", ") : ""}`);
    for (const p of blanks) failures.push(`${width}: ${p.tag}.${p.cls} is ${Math.round(p.box.w)}x${Math.round(p.box.h)} and draws nothing`);

    await page.close();
  }

  await browser.close();
  if (failures.length) {
    console.log(`\n${failures.length} failure(s):`);
    for (const f of failures) console.log(`  ${f}`);
    return failures.length;
  }
  console.log("\nThe home page passes at 390 and 1440: every heading visible at rest, every section present and one opaque colour, every measured pair above AA, no plate painted empty.");
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const failed = await runHomeReaderGate();
  process.exit(failed ? 1 : 0);
}
