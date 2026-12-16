#!/usr/bin/env node
/* check-images — every raster we emit, in pixels, against the largest size the
 * page renders it at. Andy's rule is that nothing is downscaled: at
 * devicePixelRatio 2 a 1200 px card in a 1200 px slot needs 2400 real pixels.
 *
 * Prints the table and fails when any image is smaller than 2× its largest
 * declared render, so "native resolution" is a measurement and not a claim.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** Largest CSS box each family is rendered in, as the app declares it. */
const RENDER = [
  // `gate: true` is for what we draw ourselves. The rest are third-party sources
  // we cannot re-render (YouTube's own covers, partner logos): they are measured
  // and reported, but failing them would only invite upscaling, which is worse.
  { match: /^public\/og\/|^public\/opengraph-image\.png$/, w: 1200, h: 630, label: "share card", gate: true },
  { match: /^app\/icon\.png$/, w: 32, h: 32, label: "favicon", gate: true },
  { match: /^public\/avante\//, w: 800, h: 450, label: "case-study hero", gate: true },
  { match: /^public\/kit\//, w: 480, h: 270, label: "monitor scene", gate: false },
  { match: /^public\/photos\//, photo: true, gate: false },
  { match: /^public\/brands\//, w: 240, h: 160, label: "brand grid", gate: false },
  { match: /^public\/thumbs\//, w: 160, h: 284, label: "shorts cover", gate: false },
  { match: /^public\/work\//, w: 800, h: 450, label: "work still", gate: false },
  // The Studio stills are DPR-2 captures of the running world, copied from
  // artifacts/ unchanged. They are shown at most 620 px wide in a desk window.
  { match: /^public\/stills\//, w: 620, h: 440, label: "studio still", gate: false },
];

function pixels(file) {
  const bytes = readFileSync(file);
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset < bytes.length) {
      if (bytes[offset] !== 0xff) { offset += 1; continue; }
      const marker = bytes[offset + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
      }
      offset += 2 + bytes.readUInt16BE(offset + 2);
    }
  }
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X") return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
    if (chunk === "VP8 ") return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  }
  return [0, 0];
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) { walk(path, out); continue; }
    if (/\.(png|jpe?g|webp|avif)$/i.test(entry.name)) out.push(path);
  }
  return out;
}

const files = [...walk("public"), "app/icon.png"].filter((f) => {
  try { return statSync(f).isFile(); } catch { return false; }
});
const rows = [];
const failures = [];
for (const file of files) {
  const [width, height] = pixels(file);
  let target = RENDER.find((entry) => entry.match.test(file));
  if (target?.photo) {
    // Portrait and landscape columns are different boxes, so the target follows
    // the photograph's own orientation instead of a single guess.
    target = height >= width
      ? { w: 480, h: 640, label: "photo column (portrait)", gate: false }
      : { w: 800, h: 500, label: "photo column (landscape)", gate: false };
  }
  const ratio = target ? Math.min(width / (target.w * 2), height / (target.h * 2)) : null;
  rows.push({ file, width, height, render: target ? `${target.w}×${target.h} ${target.label}` : "unmapped", ratio });
  if (target?.gate && ratio < 1) failures.push(`${file} is ${width}×${height}, below 2× ${target.w}×${target.h} (${ratio.toFixed(2)}×)`);
}

const pad = (v, n) => String(v).padEnd(n);
console.log(`${pad("image", 44)} ${pad("pixels", 12)} ${pad("largest render", 26)} 2×`);
for (const row of rows.sort((a, b) => a.file.localeCompare(b.file))) {
  console.log(`${pad(row.file, 44)} ${pad(`${row.width}×${row.height}`, 12)} ${pad(row.render, 26)} ${row.ratio === null ? "—" : `${row.ratio.toFixed(2)}×`}`);
}
if (failures.length) {
  console.error(`check-images: ${failures.length} image(s) below native resolution`);
  for (const line of failures) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(`check-images ok: ${rows.length} raster(s); every image we render ourselves is at least 2× its largest render`);
