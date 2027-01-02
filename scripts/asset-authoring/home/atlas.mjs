// Original swatches and art for the rest of the apartment. Shared materials come
// from Room 03; the cells here are the ones only these rooms use.
import { ART as STUDIO_ART, CELLS as STUDIO_CELLS, SWATCH as STUDIO_SWATCH, atlas, noise, pick, rect, rnd } from "../room03/atlas.mjs";

/** Width and height in pixels, and the metres a tiling swatch covers. */
export const CELLS = {
  ...STUDIO_CELLS,
  slab: { at: [0, 0, 256, 256], metres: [1.5, 1.5] },
  stone: { at: [0, 0, 256, 256], metres: [1.7, 1.7] },
  kit: { at: [0, 0, 128, 128], metres: [0.36, 0.3] },
  boucle: { at: [0, 0, 128, 128], metres: [0.3, 0.3] },
  carpet: { at: [0, 0, 384, 288] },
  runner: { at: [0, 0, 512, 96] },
  hanok: { at: [0, 0, 192, 256] },
  tide: { at: [0, 0, 192, 256] },
  ridge: { at: [0, 0, 256, 160] },
  paperlamp: { at: [0, 0, 64, 64], metres: [0.6, 0.14] },
  dish: { at: [0, 0, 64, 64] },
  glass: { at: [0, 0, 256, 128] },
};

const a = noise(11), b = noise(12), c = noise(13), TURN = Math.PI * 2;
const vein = (u, v) => { const f = Math.sin(TURN * (u + 2 * v) + 2.6 * a(u, v, 3) + 1.1 * b(u, v, 7)); return Math.exp(-90 * f * f); };
const SWATCH = {
  ...STUDIO_SWATCH,
  // Honed stone in two by two slabs. Each slab is its own shade; edges are soft.
  slab(u, v) {
    const x = (u * 2) % 1, y = (v * 2) % 1, id = Math.floor(u * 2) + 2 * Math.floor(v * 2), edge = Math.min(x, 1 - x, y, 1 - y);
    return (edge < 0.007 ? 0.42 : edge < 0.016 ? 0.8 : 1) * (0.7 + [0.03, 0.11, 0.08, 0][id] + 0.12 * a(u, v, 5) + 0.07 * b(u, v, 17) + 0.05 * c(u, v, 60) - 0.05 * vein(u, v));
  },
  stone: (u, v) => 0.86 + 0.08 * a(u, v, 4) + 0.04 * c(u, v, 50) - 0.32 * vein(u, v) * (0.35 + 0.65 * b(u, v, 5)),
  // Narrow glazed tiles, set upright; the glaze pools darker at the foot.
  kit(u, v) {
    const col = Math.floor(u * 8), x = u * 8 - col, y = (v * 2 + (col % 2) * 0.5) % 1, tone = ((col * 0.618 + Math.floor(v * 2 + (col % 2) * 0.5) * 0.37) % 1);
    return x < 0.07 || x > 0.93 || y < 0.03 || y > 0.97 ? 0.42 : 0.66 + 0.2 * tone + 0.1 * (1 - y) + (x > 0.2 && x < 0.32 ? 0.08 : 0);
  },
  boucle: (u, v) => 0.6 + 0.2 * a(u, v, 22) + 0.2 * b(u, v, 37),
  paperlamp: (u, v) => (v < 0.09 || v > 0.93 ? 0.55 : 0.86 + 0.1 * a(u, v, 9) + 0.04 * Math.sin(TURN * v)),
};

const weave = (w, h) => { let s = ""; for (let y = 0; y < h; y += 2) s += rect(0, y, w, 1, "#000", 'opacity=".12"'); return s; };
const ART = {
  ...STUDIO_ART,
  // Lounge carpet: broad tufted fields, a river of undyed wool, one low sun.
  carpet() {
    let s = rect(0, 0, 384, 288, "#3a4139") + rect(8, 8, 368, 272, "#474c41");
    s += `<path d="M8 190Q90 130 170 168T376 118V280H8Z" fill="#5d5440"/><path d="M8 226Q110 178 196 214T376 176V280H8Z" fill="#70492f"/>`;
    s += `<path d="M8 186Q90 126 170 164T376 114v9Q250 210 170 173T8 195Z" fill="#b3a181"/><circle cx="286" cy="76" r="33" fill="#8e5231"/><circle cx="286" cy="76" r="25" fill="#9c6238"/>`;
    for (let i = 0; i < 9; i++) s += `<path d="M${20 + i * 40} 262q14 -8 28 0" fill="none" stroke="#8a6a45" stroke-width="2.4"/>`;
    for (let i = 0; i < 900; i++) s += rect(rnd() * 382, rnd() * 286, 2.4, 1.6, pick(["#000", "#fff"]), 'opacity=".07"');
    return s + weave(384, 288);
  },
  // Foyer runner: madder wool, linked lozenges, two narrow borders.
  runner() {
    let s = rect(0, 0, 512, 96, "#2c2f33") + rect(4, 4, 504, 88, "#a08259") + rect(5, 7, 502, 82, "#33383b") + rect(6, 14, 500, 68, "#a08259") + rect(7, 16, 498, 64, "#6d3527");
    for (let i = 0; i < 8; i++) for (const [r, ink] of [[29, "#33383b"], [24, "#a4713f"], [18, "#5a2b21"], [10, "#b99f74"], [5, "#33383b"]]) { const x = 39 + i * 62; s += `<path d="M${x - r * 1.02} 48L${x} ${48 - r}L${x + r * 1.02} 48L${x} ${48 + r}Z" fill="${ink}"/>`; }
    for (let i = 0; i < 520; i++) s += rect(rnd() * 510, rnd() * 94, 2.4, 1.4, pick(["#000", "#fff"]), 'opacity=".09"');
    return s + weave(512, 96);
  },
  // Tiled roofs stepping down a hill under one window light.
  hanok() {
    let s = rect(0, 0, 192, 256, "#d9c8a6") + rect(12, 12, 168, 232, "#c1a27a") + `<circle cx="60" cy="66" r="21" fill="#b4532f"/>`;
    for (let i = 0; i < 5; i++) {
      const y = 104 + i * 27, x = 100 + (i % 2 ? 26 : -30), ink = ["#7d7564", "#66655b", "#4d524f", "#383f41", "#242a2f"][i];
      s += `<path d="M12 ${y + 14}Q${x - 50} ${y + 12} ${x - 34} ${y - 4}Q${x} ${y - 12} ${x + 34} ${y - 4}Q${x + 50} ${y + 12} 180 ${y + 14}V244H12Z" fill="${ink}"/>`;
      for (let k = -4; k < 5; k++) s += `<path d="M${x + k * 7} ${y - 5}l${k * 1.6} 17" stroke="#000" stroke-width="1.4" opacity=".28"/>`;
    }
    return s + rect(122, 214, 9, 11, "#f0b968") + rect(134, 214, 9, 11, "#f0b968");
  },
  // Three brushed bands of water and a pale moon.
  tide() {
    let s = rect(0, 0, 192, 256, "#d5c7ab") + rect(12, 12, 168, 232, "#2c3c42") + `<circle cx="122" cy="72" r="25" fill="#d8caa8"/>`;
    for (let i = 0; i < 22; i++) { const y = 122 + i * 5.4; s += `<path d="M12 ${y}q42 ${(-9 + rnd() * 18).toFixed(1)} 84 0t84 0" fill="none" stroke="${pick(["#5f7a7c", "#8ea19a", "#40565a", "#c2b796"])}" stroke-width="${(1.4 + rnd() * 3).toFixed(1)}"/>`; }
    return s;
  },
  ridge() {
    let s = rect(0, 0, 256, 160, "#7f8c8b") + rect(0, 0, 256, 62, "#a9a28d") + `<circle cx="184" cy="46" r="15" fill="#d9c49a"/>`;
    for (const [i, ink] of ["#6d7f82", "#4c6166", "#33454b", "#1e2a30"].entries()) { let d = `M0 ${70 + i * 22}`; for (let x = 0; x <= 256; x += 16) d += `L${x} ${(66 + i * 23 - 15 * Math.sin(x * 0.019 + i * 2.1) - 6 * Math.sin(x * 0.06 + i)).toFixed(1)}`; s += `<path d="${d}L256 160H0Z" fill="${ink}"/>`; }
    return s;
  },
  // What the vanity mirror holds: the far wall, out of focus. Left is the shower corner.
  glass() {
    const blur = (id, n) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
    let s = `<defs>${blur("far", 2.2)}${blur("halo", 9)}</defs>` + rect(0, 0, 256, 128, "#2b2e26") + '<g filter="url(#far)">';
    s += rect(-8, -8, 272, 26, "#15120f") + rect(-8, 74, 272, 62, "#26332f") + rect(-8, 73, 272, 2.6, "#8a6a3c") + rect(-8, -8, 76, 144, "#2f4d52");
    for (let x = -4; x < 64; x += 7) s += rect(x, 14, 1.2, 120, "#1a2c30");
    s += rect(66, 20, 3.4, 116, "#0b0b0c") + rect(-8, 24, 78, 3, "#0b0b0c") + `<ellipse cx="34" cy="36" rx="17" ry="3.4" fill="#a07a44"/>` + rect(33, 10, 2, 26, "#a07a44") + rect(26, 64, 15, 9, "#c98b4c");
    s += rect(103, 34, 30, 39, "#0c0c0d") + rect(106, 37, 24, 33, "#c4b797") + rect(108, 39, 20, 29, "#24343a") + '<circle cx="121" cy="48" r="4.4" fill="#cfc2a0"/>';
    for (let i = 0; i < 6; i++) s += rect(176, 46 + i * 12, 42, 1.8, "#0d0d0e");
    s += rect(181, 44, 17, 48, "#a3977f") + rect(201, 62, 12, 34, "#80432e") + rect(236, 12, 30, 124, "#241812") + "</g>";
    // Lamp bloom round the rim and two soft bars of sheen.
    s += '<rect x="-3" y="-3" width="262" height="134" fill="none" stroke="#c98d55" stroke-width="9" opacity=".5" filter="url(#halo)"/><path d="M150 0h16L112 128H96ZM176 0h5L127 128h-5Z" fill="#d7e2e0" opacity=".07"/>';
    return s;
  },
  dish: () => rect(0, 0, 64, 64, "#c9bda4") + `<circle cx="32" cy="32" r="31" fill="#d8ccb2"/><circle cx="32" cy="32" r="27" fill="#33474a"/><circle cx="32" cy="32" r="22" fill="#d8ccb2"/>`,
};

/** Shelf-pack the named cells onto one sheet 1024 pixels wide. */
export function pack(names) {
  const spots = {}, order = [...names].sort((p, q) => CELLS[q].at[3] - CELLS[p].at[3] || CELLS[q].at[2] - CELLS[p].at[2] || (p < q ? -1 : 1)), size = 1024, shelves = [];
  let rows = 0;
  for (const name of order) {
    const [, , w, h] = CELLS[name].at;
    let shelf = shelves.find((s) => s.x + w <= size && h <= s.h);
    if (!shelf) { shelf = { x: 0, y: rows, h }; shelves.push(shelf); rows += h; }
    // Short cells stack inside a taller shelf.
    if (shelf.stack && shelf.stack.w >= w && shelf.stack.y + h <= shelf.y + shelf.h) { spots[name] = [shelf.stack.x, shelf.stack.y, w, h]; shelf.stack.y += h; continue; }
    spots[name] = [shelf.x, shelf.y, w, h]; shelf.stack = { x: shelf.x, y: shelf.y + h, w }; shelf.x += w;
  }
  return { at: (cell) => spots[cell], size, rows };
}
export function paint(names, sheet) {
  const only = (list) => Object.fromEntries(Object.entries(list).filter(([name]) => names.has(name)));
  return atlas({ swatch: only(SWATCH), art: only(ART), at: sheet.at, size: sheet.size, rows: sheet.rows });
}
