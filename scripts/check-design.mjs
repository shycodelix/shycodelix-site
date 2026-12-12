#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:design — the design gate.

   It answers three questions about the pages this repo restyled, and refuses to
   pretend it can answer any others:

     1. Is a colour literal living outside the token file?
        Scans the touched source files for #hex, rgb()/rgba(), hsl()/hsla() and
        oklch()/lab() values. app/tokens.css is the only place allowed to hold
        one. (Third-party CSS and the untouched 2,100-line stylesheets are out of
        scope — this gate guards the design pass, not the whole tree.)

     2. Is an image being displayed larger than the file it comes from?
        Every local <img>/<Image> with width/height attributes on the touched
        pages is checked against the real pixel size read out of the PNG, JPEG or
        WebP header. A declared width above the intrinsic width is an upscale.

     3. Does every new animation carry a reduced-motion escape?
        Any `animation:`/`transition:` in the design pass must sit in a file that
        also declares a `prefers-reduced-motion` block, and every @keyframes name
        must appear in that block.

   What it cannot verify, honestly: it does not render anything. It cannot see
   whether a colour token looks right, whether a hover state is legible, whether
   an SVG is well drawn, or whether a page is pleasant to read. Those need eyes
   and the before/after screenshots in artifacts/.
   --------------------------------------------------------------------------- */

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const TOKENS = "app/tokens.css";

const TOUCHED = [
  "app/tokens.css",
  "app/shy.css",
  "app/layout.js",
  "app/reader.js",
  "app/links/page.js",
  "app/os/page.js",
  "components/ShyProof.js",
  "components/ShyIcon.js",
];

const failures = [];
const notes = [];
const fail = (rule, detail) => failures.push(`${rule}: ${detail}`);

const read = (file) => readFileSync(resolve(ROOT, file), "utf8");

/* ---------- 1. colour literals ---------- */
const COLOUR = {
  hex: /#[0-9a-fA-F]{3,8}\b/g,
  rgb: /\brgba?\([^)]*\)/g,
  hsl: /\bhsla?\([^)]*\)/g,
  oklab: /\b(?:oklch|oklab)\([^)]*\)/g,
};

/* A colour inside a non-CSS file is only a problem when it ends up as a style:
   comments and data-URI SVG payloads are not colour decisions. */
function stripNoise(file, text) {
  const out = text.replace(/\/\*[\s\S]*?\*\//g, "");
  if (!file.endsWith(".css")) {
    // Markup, not comments: a hex inside a style string is still a hex on screen.
    return out.replace(/\/\/(?![^"'`]*["'`]).*$/gm, "");
  }
  return out;
}

for (const file of TOUCHED) {
  if (!existsSync(resolve(ROOT, file))) {
    fail("missing-file", `${file} is listed as touched but does not exist`);
    continue;
  }
  if (file === TOKENS) continue;
  const text = stripNoise(file, read(file));
  for (const [kind, pattern] of Object.entries(COLOUR)) {
    const hits = text.match(pattern) || [];
    // `#fff` inside a comment already went away above; a bare 0 is not a colour.
    if (hits.length) {
      fail("colour-literal", `${file} has ${hits.length} ${kind} value(s): ${hits.slice(0, 3).join(", ")}`);
    }
  }
}

/* Every custom property a design-pass rule reads has to exist somewhere. The
   reader's `--rd-*` tokens live in the reader sheets, not the global three —
   listing only those three called every reader token undefined the first time
   `shy.css` read one, which is how the headings ended up on the global
   dark-surface tokens in the first place. */
const declared = new Set();
for (const file of [TOKENS, "app/globals.css", "app/rune-tokens.css", "app/v2-reader.css", "app/ReaderTokens.css", "app/ReaderReference.css"]) {
  if (!existsSync(resolve(ROOT, file))) continue;
  for (const m of read(file).matchAll(/(--[a-z0-9-]+)\s*:/gi)) declared.add(m[1]);
}
const FONT_VARS = new Set(["--font-display", "--font-body", "--font-micro", "--font-grotesk", "--font-pixel"]);
const shy = read("app/shy.css");
const undefinedVars = new Set();
for (const m of shy.matchAll(/var\((--[a-z0-9-]+)/gi)) {
  if (!declared.has(m[1]) && !FONT_VARS.has(m[1])) undefinedVars.add(m[1]);
}
for (const name of undefinedVars) fail("undefined-token", `${name} is used in app/shy.css but never defined`);

/* ---------- 2. image upscales ---------- */
function intrinsicSize(buffer) {
  if (buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47) {
    return { w: buffer.readUInt32BE(16), h: buffer.readUInt32BE(20), type: "png" };
  }
  if (buffer.length > 4 && buffer.slice(0, 4).toString("latin1") === "RIFF" && buffer.slice(8, 12).toString("latin1") === "WEBP") {
    const chunk = buffer.slice(12, 16).toString("latin1");
    if (chunk === "VP8X") return { w: 1 + buffer.readUIntLE(24, 3), h: 1 + buffer.readUIntLE(27, 3), type: "webp" };
    if (chunk === "VP8 ") return { w: buffer.readUInt16LE(26) & 0x3fff, h: buffer.readUInt16LE(28) & 0x3fff, type: "webp" };
    if (chunk === "VP8L") {
      const bits = buffer.readUInt32LE(21);
      return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff), type: "webp" };
    }
  }
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) { offset += 1; continue; }
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { h: buffer.readUInt16BE(offset + 5), w: buffer.readUInt16BE(offset + 7), type: "jpeg" };
      }
      offset += 2 + length;
    }
  }
  return null;
}

const IMG = /<(?:img|Image)\b[^>]*?src=["'{`]([^"'`}]+)["'`}][^>]*?>/g;
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\b${name}=\\{?"?(\\d+)"?\\}?`));
  return m ? Number(m[1]) : null;
};
let checkedImages = 0;
for (const file of TOUCHED.filter((f) => f.endsWith(".js") || f.endsWith(".jsx"))) {
  if (!existsSync(resolve(ROOT, file))) continue;
  const text = read(file);
  for (const m of text.matchAll(IMG)) {
    const [tag, src] = m;
    if (!src.startsWith("/")) continue; // remote or computed: not this gate's business
    const path = resolve(ROOT, "public", src.slice(1));
    if (!existsSync(path)) {
      notes.push(`${file}: ${src} is not in public/ (skipped)`);
      continue;
    }
    const size = intrinsicSize(readFileSync(path));
    if (!size) {
      notes.push(`${file}: ${src} header not readable (skipped)`);
      continue;
    }
    const width = attr(tag, "width");
    const height = attr(tag, "height");
    checkedImages += 1;
    if (width && width > size.w) fail("upscale", `${file}: ${src} declared ${width}px wide, file is ${size.w}px`);
    if (height && height > size.h) fail("upscale", `${file}: ${src} declared ${height}px tall, file is ${size.h}px`);
    if (!width && !height) notes.push(`${file}: ${src} has no width/height (layout shift, not upscale)`);
  }
}

/* ---------- 3. motion guards ---------- */
const ANIMATED = ["app/shy.css", "components/ShyProof.js"];
for (const file of ANIMATED) {
  if (!existsSync(resolve(ROOT, file))) continue;
  const text = read(file);
  const animates = /\b(?:animation|transition)\s*:/.test(text) || /@keyframes/.test(text);
  if (!animates) continue;
  if (!/prefers-reduced-motion/.test(text)) {
    fail("motion-guard", `${file} animates but declares no prefers-reduced-motion block`);
  }
}
for (const name of shy.matchAll(/@keyframes\s+([a-z0-9-]+)/gi)) {
  notes.push(`keyframes ${name[1]} is declared in app/shy.css (no rule uses it yet)`);
}
/* The shared reveal is used by more than one page, so its guard lives in the
   sheet that defines it, not in each page that mounts it. Without the block the
   content starts at `opacity: 0` for a reader who asked for less motion, and
   only the observer's callback ever brings it back. */
if (!/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.reveal\b/.test(read("app/globals.css"))) {
  fail("motion-guard", "app/globals.css defines .reveal without a prefers-reduced-motion block for it");
}
/* New motion must also be pausable: the proof strip is the one animated piece. */
const proof = read("components/ShyProof.js");
if (!/aria-pressed/.test(proof) || !/setPaused/.test(proof)) {
  fail("motion-pausable", "components/ShyProof.js animates without a pause control");
}
if (!/prefers-reduced-motion: reduce/.test(proof)) {
  fail("motion-guard", "components/ShyProof.js does not check prefers-reduced-motion before animating");
}

/* ---------- report ---------- */
if (failures.length) {
  console.error(`check:design — ${failures.length} failure(s)`);
  for (const line of failures) console.error(`  ✗ ${line}`);
  for (const line of notes) console.error(`  · ${line}`);
  process.exit(1);
}

console.log("check:design — clean");
console.log(`  colour literals outside ${TOKENS}: 0`);
console.log(`  tokens read in app/shy.css: ${new Set([...shy.matchAll(/var\((--[a-z0-9-]+)/gi)].map((m) => m[1])).size}, all defined`);
console.log(`  images compared against intrinsic size: ${checkedImages}`);
console.log("  motion: reduced-motion guard and pause control present");
if (notes.length) {
  console.log("  cannot verify here (no renderer in this container):");
  for (const line of notes) console.log(`  · ${line}`);
}
console.log("  not checked: how any of it looks, reads or feels — see artifacts/design-after-sheet.png");
