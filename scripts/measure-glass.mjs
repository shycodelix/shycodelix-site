#!/usr/bin/env node
/**
 * measure-glass — read a rendered frame and say what the glass does to it.
 *
 * It takes a PNG screenshot (Playwright writes 8-bit, non-interlaced, RGBA or
 * RGB), decodes it with zlib, and reports the mean relative luminance of the
 * rectangles you name. The point is the difference between a window pane and the
 * wallpaper beside it: with a 72% tint over a busy backdrop the pane must be
 * measurably darker than the field and must still clear 4.5:1 against its own
 * text. A claim about "the glass reads" that is not a number is not a claim.
 *
 *   node scripts/measure-glass.mjs <png> <name:x,y,w,h> [name:x,y,w,h ...]
 *
 * Coordinates are pixels of the file, so at DPR 2 a CSS position doubles.
 */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

function decode(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32BE(0) !== 0x89504e47) throw new Error(`${file} is not a PNG`);
  let offset = 8;
  let width = 0;
  let height = 0;
  let depth = 0;
  let colour = 0;
  const idat = [];
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      colour = data[9];
      if (data[12] !== 0) throw new Error("interlaced PNG is not supported");
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }
  if (depth !== 8) throw new Error(`only 8-bit PNG is supported, got ${depth}`);
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colour];
  if (!channels) throw new Error(`unsupported colour type ${colour}`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(height * stride);
  let pos = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[pos];
    pos += 1;
    const row = raw.subarray(pos, pos + stride);
    pos += stride;
    const line = out.subarray(y * stride, (y + 1) * stride);
    const above = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels ? line[x - channels] : 0;
      const b = above ? above[x] : 0;
      const c = above && x >= channels ? above[x - channels] : 0;
      let value = row[x];
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      line[x] = value & 0xff;
    }
  }
  return { width, height, channels, pixels: out };
}

/* WCAG relative luminance, on the 0-255 values as sRGB. */
function luminance(r, g, b) {
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function mean(image, [x, y, w, h]) {
  const { pixels, channels, width, height } = image;
  let sum = 0;
  let n = 0;
  for (let py = Math.max(0, y); py < Math.min(height, y + h); py += 1) {
    for (let px = Math.max(0, x); px < Math.min(width, x + w); px += 1) {
      const at = (py * width + px) * channels;
      sum += luminance(pixels[at], pixels[at + 1], pixels[at + 2]);
      n += 1;
    }
  }
  return n ? sum / n : NaN;
}

const [file, ...rects] = process.argv.slice(2);
if (!file || !rects.length) {
  console.error("usage: node scripts/measure-glass.mjs <png> <name:x,y,w,h> [...]");
  process.exit(2);
}
const image = decode(file);
console.log(`${file} — ${image.width}×${image.height}`);
const samples = [];
for (const rect of rects) {
  const [name, numbers] = rect.split(":");
  const box = numbers.split(",").map(Number);
  const value = mean(image, box);
  samples.push({ name, box, value });
  console.log(`  ${name.padEnd(14)} ${box.join(",").padEnd(20)} luminance ${value.toFixed(4)}`);
}
const by = Object.fromEntries(samples.map((s) => [s.name, s.value]));
if (by.wall !== undefined && by.pane !== undefined) {
  const ratio = by.wall > 0 ? by.wall / by.pane : Infinity;
  console.log(`  pane vs wallpaper: ${by.pane.toFixed(4)} against ${by.wall.toFixed(4)} — ${ratio.toFixed(2)}× darker`);
  if (ratio < 1.25) {
    console.error("  FAIL: the pane is not distinguishable from the wallpaper under it (under 1.25×)");
    process.exit(1);
  }
}
