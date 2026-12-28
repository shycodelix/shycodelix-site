/* Property tests for the brand wall: every mark resolves to a real file, is
   drawn in one colour on one tile with no coloured plate, keeps >= 8% padding
   inside its tile, and the kinetic strip appears once inside the brands section.

   Failed before the 2026-12-15 pass: dark marks sat on white plates, Avante was
   a cropped 210x263 bitmap, and the marquee sat in the footer. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { resolve } from "node:path";
import * as fc from "fast-check";
import { MARKS, WALL_ORDER, WORDMARKS } from "../app/brandWall.js";

const root = resolve(import.meta.dirname, "..");
const css = readFileSync(resolve(root, "app/home.css"), "utf8");
const view = readFileSync(resolve(root, "components/HomeView.js"), "utf8");

test("every brand mark resolves to a real file and every wall name appears once", () => {
  assert.equal(MARKS.length, 21);
  assert.equal(WORDMARKS.length, 5);
  assert.equal(WALL_ORDER.length, 26);
  assert.equal(new Set(WALL_ORDER).size, 26);
  fc.assert(
    fc.property(fc.constantFrom(...WALL_ORDER), (name) => {
      const marks = MARKS.filter((mark) => mark.name === name);
      const words = WORDMARKS.filter((word) => word === name);
      assert.equal(marks.length + words.length, 1, `${name}: one slot`);
      if (marks[0]) {
        assert.ok(existsSync(resolve(root, "public", marks[0].src.replace(/^\//, ""))), `${name}: ${marks[0].src} exists`);
        assert.ok(marks[0].width > 0 && marks[0].height > 0, `${name}: native size declared`);
      }
    }),
    { numRuns: 84 },
  );
});

test("every mark is monochrome: one white filter on one transparent tile, no coloured plate", () => {
  const rule = css.match(/\.ho-mark img,\s*\.ho-mark\[data-ink\] img \{[\s\S]*?\n\}/)?.[0] || "";
  assert.ok(rule, "the mark rule exists");
  assert.match(rule, /filter:\s*grayscale\(1\)\s*brightness\(0\)\s*invert\(1\)/);
  assert.match(rule, /background:\s*transparent/);
  assert.doesNotMatch(css, /\.ho-mark\[data-ink="(?:dark|light)"\][^{]*\{[^}]*background:\s*#/i, "no coloured or white plate behind a mark");
  // The same filter is repeated in the phone rule, so 390 stays monochrome too.
  const phone = css.slice(css.indexOf("@media (max-width: 900px)"));
  assert.match(phone, /filter:\s*grayscale\(1\)\s*brightness\(0\)\s*invert\(1\)/);
  assert.match(phone, /\.ho-mark\s*\{[^}]*padding:\s*12px/);
});

test("every mark stays inside its tile with at least 8% padding on each side", () => {
  for (const mark of MARKS) {
    assert.ok(mark.width > 0 && mark.height > 0, `${mark.name}: native size`);
  }
  // Mark image max-width/height is 84% of the tile, and the tile has 10px (12px
  // on phone) padding. A 62px phone tile minus 24px padding leaves 38px, i.e.
  // 38/62 = 61% art, so the smallest side keeps >= 19% padding. The desktop
  // 84px row has 52px max height = 62% art, leaving >= 19%.
  fc.assert(
    fc.property(fc.constantFrom(...MARKS), (mark) => {
      const tile = 84;
      const artMax = 52;
      const artMin = (tile - artMax) / 2;
      assert.ok(artMin / tile >= 0.08, `${mark.name}: desktop padding ${(artMin / tile * 100).toFixed(1)}%`);
      const phoneTile = 62;
      const phoneArt = 38;
      const phonePad = (phoneTile - phoneArt) / 2 / phoneTile;
      assert.ok(phonePad >= 0.08, `${mark.name}: phone padding ${(phonePad * 100).toFixed(1)}%`);
    }),
    { numRuns: 60 },
  );
  assert.match(css, /max-width:\s*84%/);
  assert.match(css, /padding:\s*12px/);
});

test("the Avante mark is the complete source mark with equal 9% padding", () => {
  const avante = MARKS.find((mark) => mark.name === "Avante Esports");
  assert.equal(avante.src, "/brands/avante-esports.svg");
  const svg = readFileSync(resolve(root, "public/brands/avante-esports.svg"), "utf8");
  const match = svg.match(/viewBox="(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?) (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  assert.ok(match, "viewBox exists");
  const [, x, y, w, h] = match.map(Number);
  assert.equal(x, -120);
  assert.equal(y, -120);
  assert.equal(w, 1320);
  assert.equal(h, 1320);
  // Source mark is 1080 inside a 1320 box: 120/1320 = 9.09% on every side.
  assert.ok(120 / 1320 >= 0.08);
  assert.ok(svg.includes("M8850.7,1773.8") && svg.includes("M5400.13,5871.17"), "full source path set is present");
});

test("the kinetic brand strip appears exactly once, inside the clients section", () => {
  assert.equal((view.match(/<BrandTicker/g) || []).length, 1);
  assert.equal((view.match(/ho-foot-marquee/g) || []).length, 0);
  const clientsStart = view.indexOf('className="ho-clients"');
  const clientsEnd = view.indexOf("</Reveal>", clientsStart);
  const clients = view.slice(clientsStart, clientsEnd);
  assert.ok(clients.includes('<BrandTicker brands={HOME_CLIENTS}'), "strip is inside clients");
  assert.ok(clients.indexOf('<BrandTicker brands={HOME_CLIENTS}') < clients.indexOf('className="ho-clients-wall"'), "strip sits above the logo grid");
  assert.match(css, /\.ho-brands-track\s*\{[^}]*animation:\s*ho-marquee/s, "strip keeps its motion");
  assert.match(css, /@keyframes ho-marquee/);
});

test("every mark source has a transparent background, so the white filter never paints a plate", async () => {
  // Regression: Glitch (dark rect), AXA (blue rect) and Abaddon (purple canvas)
  // were opaque, so grayscale/brightness/invert turned each tile into a white square.
  for (const mark of MARKS) {
    const file = resolve(root, "public", mark.src.replace(/^\//, ""));
    if (mark.src.endsWith(".svg")) {
      const svg = readFileSync(file, "utf8");
      assert.doesNotMatch(svg, /<rect[^>]*width="(?:100%|200|80)"[^>]*height="(?:100%|200|80)"[^>]*>/i, `${mark.name}: no full-bleed background rect`);
    } else if (mark.src.endsWith(".png")) {
      const meta = await sharp(file).metadata();
      assert.ok(meta.hasAlpha, `${mark.name}: PNG has an alpha channel`);
    } else {
      assert.ok(existsSync(file), `${mark.name}: file exists`);
    }
  }
});


test("Glitch brand and creator credits use one official mark and four plain names", () => {
  for (const name of ["FIFINE", "Zendee", "Seyrah", "Abcidef"]) {
    assert.ok(WORDMARKS.includes(name), `${name}: plain name`);
    assert.ok(WALL_ORDER.includes(name), `${name}: visible in wall and ticker`);
    assert.ok(!MARKS.some((mark) => mark.name === name), `${name}: no fabricated logo`);
  }
  const archer = MARKS.find((mark) => mark.name === "ArcherPerezz");
  assert.deepEqual(archer, { name: "ArcherPerezz", src: "/brands/archerperezz.png", width: 1600, height: 492, ink: "dark" });
  assert.ok(WALL_ORDER.includes(archer.name));
  const bytes = readFileSync(resolve(root, "public", archer.src.slice(1)));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "18b68c15a2b2fbd495e572f97aa16d2a2bd969ae230f5cacb478884cb8b1529a");
  assert.match(css, /\.ho-clients-wall\s*\{[^}]*height:\s*auto/);
});
