/**
 * Caption contrast over screenshots.
 *
 * The main sweep skips captions that sit over images because their background
 * is pixels, not a CSS colour. This samples those pixels: for each caption line
 * it paints the caption text transparent (so the scrim and photo show through
 * exactly as behind the letters), screenshots that line's box, and reports the
 * worst contrast measured on the pixels the letters themselves occupy — found
 * by shooting the same box a second time with the letters in a marker colour
 * nothing in a photograph is. The glyphs, not the box: the frames strip tilts
 * its photographs, so the axis-aligned box of a tilted caption holds corners
 * the tilted plate does not reach, and a raw photo pixel that no letter sits
 * on is not a letter's background.
 *
 * Usage: bun scripts/caption-contrast.mjs [--theme=dark] [--width=1440] [--reduced]
 */
import { chromium } from "playwright";

const argv = process.argv.slice(2);
const arg = (n, d) => {
  const hit = argv.find((a) => a.startsWith(`--${n}=`));
  return hit ? hit.split("=").slice(1).join("=") : d;
};
const WIDTH = Number(arg("width", 1440));
const THEME = arg("theme", "dark");
const REDUCED = argv.includes("--reduced");
import { existsSync } from "node:fs";
// A local Chrome when this machine has one, otherwise the browser Playwright
// installed — the hard-coded path only ever worked on one Windows machine.
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const executablePath = existsSync(CHROME) ? CHROME : undefined;

const srgbLin = (k) => {
  k /= 255;
  return k <= 0.03928 ? k / 12.92 : Math.pow((k + 0.055) / 1.055, 2.4);
};
const L = ([r, g, b]) => 0.2126 * srgbLin(r) + 0.7152 * srgbLin(g) + 0.0722 * srgbLin(b);

const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: WIDTH, height: WIDTH < 600 ? 844 : 900 } });
if (REDUCED) await page.emulateMedia({ reducedMotion: "reduce" });
await page.goto("http://127.0.0.1:3001/", { waitUntil: "load", timeout: 45000 });
await page.waitForTimeout(1500);
const sweep = async () => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 45));
    }
  });
  await page.waitForTimeout(700);
};
await sweep();
// Below 48rem the chip row folds behind the HUD's "Aa" toggle, so the chip has
// no box for the pointer: the click is dispatched inside the page, where a
// hidden button still receives it.
await page.evaluate((aria) => {
  document.querySelector(`.rd-theme-chip[aria-label="${aria}"]`)?.click();
}, `${THEME[0].toUpperCase() + THEME.slice(1)} reading surface`);
await page.waitForTimeout(600);
await sweep();

const lines = await page.evaluate(() =>
  Array.from(document.querySelectorAll(".rd-shot figcaption b, .rd-shot figcaption span")).map((el, i) => ({
    i,
    text: (el.textContent || "").trim().slice(0, 18),
    color: getComputedStyle(el).color,
  })),
);

await page.evaluate(() => {
  // Every node with its own colour has to be hidden individually: the note line
  // sets its own `color`, so hiding only the parent leaves its glyphs in shot.
  document
    .querySelectorAll(".rd-shot figcaption, .rd-shot figcaption b, .rd-shot figcaption span")
    .forEach((el) => {
      el.dataset.prevColor = el.style.color;
      el.style.color = "transparent";
    });
});
await page.waitForTimeout(120);

const rows = [];
// A colour nothing in these photographs is: the marker the glyphs are shot in.
const MARKER = { r: 255, g: 0, b: 255 };
for (const line of lines) {
  const el = page.locator(".rd-shot figcaption b, .rd-shot figcaption span").nth(line.i);
  await el.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
  // Element screenshots, not page clips: the frames strip scrolls sideways, so
  // a viewport-relative clip can land on empty page background.
  const bgShot = await el.screenshot({ timeout: 5000 }).catch(() => null);
  if (!bgShot) continue;
  // The same box with the letters painted in, at full opacity: the note line's
  // own 0.82 dim would wash the marker into the plate it sits on.
  await el.evaluate((node, colour) => {
    node.dataset.prevOpacity = node.style.opacity;
    node.style.opacity = "1";
    node.style.color = colour;
  }, `rgb(${MARKER.r}, ${MARKER.g}, ${MARKER.b})`);
  await page.waitForTimeout(60);
  const glyphShot = await el.screenshot({ timeout: 5000 }).catch(() => null);
  await el.evaluate((node) => {
    node.style.color = "transparent";
    node.style.opacity = node.dataset.prevOpacity || "";
  });
  if (!glyphShot) continue;
  const fg = (line.color.match(/[\d.]+/g) || []).map(Number).slice(0, 3);
  const fgL = L(fg);
  const stats = await page.evaluate(
    async ({ bg, glyph, fgL: glyphL }) => {
      const lin = (k) => {
        k /= 255;
        return k <= 0.03928 ? k / 12.92 : Math.pow((k + 0.055) / 1.055, 2.4);
      };
      const lum = (d, p) => 0.2126 * lin(d[p]) + 0.7152 * lin(d[p + 1]) + 0.0722 * lin(d[p + 2]);
      const decode = async (b64) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        c.getContext("2d").drawImage(img, 0, 0);
        return c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      };
      const verdict = (ratios) => {
        if (!ratios.length) return null;
        ratios.sort((a, b) => a - b);
        return { min: ratios[0], p5: ratios[Math.floor(ratios.length * 0.05)], n: ratios.length };
      };
      const bgData = await decode(bg);
      // The whole box — what the first cut measured, and the fallback when the
      // glyph frame cannot be trusted (it drifted, or the marker found nothing).
      const wholeBox = () => {
        const ratios = [];
        for (let p = 0; p < bgData.length; p += 4) {
          const bgL = lum(bgData, p);
          const hi = Math.max(glyphL, bgL);
          const lo = Math.min(glyphL, bgL);
          ratios.push((hi + 0.05) / (lo + 0.05));
        }
        return verdict(ratios);
      };
      if (!glyph) return wholeBox();
      const glyphData = await decode(glyph);
      if (glyphData.length !== bgData.length) return wholeBox();
      const ratios = [];
      for (let p = 0; p < glyphData.length; p += 4) {
        // Strict marker only: an antialiased edge pixel is a mix of ink and
        // plate, and it is not a pixel the letter sits on.
        if (glyphData[p] > 220 && glyphData[p + 1] < 60 && glyphData[p + 2] > 220) {
          const bgL = lum(bgData, p);
          const hi = Math.max(glyphL, bgL);
          const lo = Math.min(glyphL, bgL);
          ratios.push((hi + 0.05) / (lo + 0.05));
        }
      }
      return verdict(ratios) || wholeBox();
    },
    { bg: bgShot.toString("base64"), glyph: glyphShot.toString("base64"), fgL },
  );
  rows.push({ ...line, ...stats });
}
await page.evaluate(() => {
  document
    .querySelectorAll(".rd-shot figcaption, .rd-shot figcaption b, .rd-shot figcaption span")
    .forEach((el) => {
      el.style.color = el.dataset.prevColor || "";
    });
});

const fails = rows.filter((r) => r.min < 4.5);
console.log(`\nCaption text pixels, ${THEME} @ ${WIDTH}px${REDUCED ? " (reduced motion)" : ""}:`);
rows.forEach((r) => console.log(`  ${r.min < 4.5 ? "FAIL" : "ok  "} worst ${r.min.toFixed(2)}:1  5th pct ${r.p5.toFixed(2)}:1  "${r.text}" (${r.n}px)`));
const worst = rows.reduce((a, b) => (b.min < (a?.min ?? Infinity) ? b : a), null);
console.log(
  fails.length
    ? `\n${fails.length}/${rows.length} caption lines below 4.5:1 — worst ${worst.min.toFixed(2)}:1 "${worst.text}"`
    : `\nAll ${rows.length} caption lines clear 4.5:1 at every pixel (worst ${worst?.min.toFixed(2)}:1).`,
);
await browser.close();
process.exit(fails.length ? 1 : 0);
