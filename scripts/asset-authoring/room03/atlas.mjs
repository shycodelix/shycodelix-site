// Original texture atlas for Room 03. Neutral swatches multiply a vertex tint;
// the art cells carry their own colour. No photo, font or outside image is read.
export const SIZE = 1024, ROWS = 640;
/** Cell rectangles in pixels, and how many metres a tiling swatch covers. */
export const CELLS = {
  walnut: { at: [0, 0, 256, 256], metres: [1.1, 0.55] },
  planks: { at: [256, 0, 256, 256], metres: [1.6, 0.8] },
  rug: { at: [512, 0, 256, 192] },
  plaster: { at: [768, 0, 128, 128], metres: [1.3, 1.3] },
  cloth: { at: [896, 0, 128, 128], metres: [0.34, 0.34] },
  leather: { at: [768, 128, 128, 128], metres: [0.6, 0.6] },
  metal: { at: [896, 128, 128, 128], metres: [0.6, 0.6] },
  keys: { at: [0, 256, 256, 96] },
  rackA: { at: [256, 256, 256, 64] },
  rackB: { at: [256, 320, 256, 64] },
  rackC: { at: [256, 384, 256, 64] },
  books: { at: [512, 256, 256, 128] },
  games: { at: [512, 384, 256, 128] },
  posterA: { at: [768, 256, 128, 192] },
  posterB: { at: [896, 256, 128, 192] },
  plain: { at: [0, 384, 64, 64], metres: [9, 9] },
  vent: { at: [64, 384, 64, 64], metres: [0.16, 0.16] },
  cone: { at: [128, 384, 128, 128] },
  records: { at: [0, 512, 256, 128] },
  notes: { at: [256, 448, 128, 64] },
  leaf: { at: [384, 448, 128, 64] },
  print: { at: [768, 448, 256, 128] },
  board: { at: [256, 512, 256, 128] },
  tower: { at: [512, 512, 128, 128] },
  crate: { at: [640, 512, 128, 128] },
};

const TURN = Math.PI * 2;
/** Periodic value noise, so mirrored tiles never show a seam. */
export function noise(seed) {
  const h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  return (u, v, n, m = n) => {
    const x = u * n, y = v * m, xi = Math.floor(x), yi = Math.floor(y), s = (t) => t * t * (3 - 2 * t);
    const fx = s(x - xi), fy = s(y - yi), at = (i, j) => h((xi + i) % n, (yi + j) % m);
    return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
  };
}
const n1 = noise(1), n2 = noise(2), n3 = noise(3);
export const SWATCH = {
  walnut(u, v) {
    const wave = v * 11 + 0.8 * n1(u, v, 2, 4) + 0.3 * n2(u, v, 7, 9);
    const ring = 0.5 + 0.5 * Math.sin(TURN * wave), pore = n3(u, v, 24, 128);
    return 0.76 + 0.09 * ring + 0.09 * n2(u, v, 5, 30) - (pore > 0.8 ? 0.13 : 0) + 0.05 * n1(u, v, 2, 2);
  },
  planks(u, v) {
    const row = Math.floor(v * 6), f = v * 6 - row, shift = (row * 0.37) % 1, end = Math.abs(((u + shift) % 1) - 0.5) * 2;
    const grain = 0.5 + 0.5 * Math.sin(TURN * (f * 3 + 1.3 * n1(u, v, 4, 6)));
    const gap = f < 0.035 || f > 0.965 || end > 0.992 ? 0.36 : 1;
    return gap * (0.66 + 0.12 * grain + 0.18 * ((row * 0.618) % 1) + 0.1 * n2(u, v, 9, 48) - (n3(u, v, 40, 12) > 0.86 ? 0.08 : 0));
  },
  plaster: (u, v) => 0.82 + 0.09 * n1(u, v, 4) + 0.06 * n2(u, v, 13) + 0.05 * n3(u, v, 40),
  cloth: (u, v) => 0.74 + 0.1 * Math.sin(TURN * u * 16) * Math.sin(TURN * v * 16) + 0.07 * Math.sin(TURN * (u + v) * 8) + 0.13 * n1(u, v, 24),
  leather: (u, v) => { const c = Math.abs(n1(u, v, 11) - n2(u, v, 13)); return 0.86 + 0.08 * n3(u, v, 4) - 0.2 * Math.exp(-c * 26); },
  metal: (u, v) => 0.84 + 0.1 * n1(u, v, 3, 100) + 0.05 * n2(u, v, 5) - (n3(u, v, 60, 60) > 0.94 ? 0.1 : 0),
  plain: () => 1,
  vent: (u, v) => (Math.abs(((v * 6) % 1) - 0.5) < 0.24 && u > 0.08 && u < 0.92 ? 0.16 : 0.9),
};

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const pick = (list) => list[Math.floor(rnd() * list.length)];
export const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${extra}/>`;

function spines(w, h, inks, min, max, label) {
  let out = rect(0, 0, w, h, "#0c0a0b"), x = 0;
  while (x < w - 2) {
    const t = Math.min(w - x, min + rnd() * (max - min)), top = rnd() * h * label.ragged, ink = pick(inks);
    out += rect(x, top, t - 1, h - top, ink) + rect(x, top, 1.4, h - top, "#ffffff", 'opacity=".16"') + rect(x + t - 2.4, top, 1.4, h - top, "#000", 'opacity=".35"');
    const mark = pick(["#e9dcc0", "#d98b4a", "#1b1a1f", "#93a7a4"]);
    if (rnd() < 0.8) out += rect(x + t * 0.22, top + h * (0.12 + rnd() * 0.14), t * 0.5, h * (0.16 + rnd() * 0.3), mark, 'opacity=".85"');
    if (rnd() < 0.6) out += rect(x + 1, h * 0.86, t - 3, 2.4, mark, 'opacity=".7"');
    x += t;
  }
  return out;
}
function knob(x, y, r, a) {
  return `<circle cx="${x}" cy="${y}" r="${r + 1.6}" fill="#0b0b0d"/><circle cx="${x}" cy="${y}" r="${r}" fill="#54504c"/><circle cx="${x}" cy="${y}" r="${r * 0.66}" fill="#2b292a"/><path d="M${x} ${y}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}" stroke="#f0dfbd" stroke-width="1.8"/>`;
}
function rack(kind) {
  const face = ["#3a3633", "#1d2126", "#57504a"][kind];
  let s = rect(0, 0, 256, 64, face) + rect(0, 0, 256, 1.6, "#fff", 'opacity=".25"') + rect(0, 61, 256, 3, "#000", 'opacity=".5"');
  for (const x of [7, 249]) for (const y of [12, 52]) s += `<circle cx="${x}" cy="${y}" r="3" fill="#0d0c0d"/>`;
  if (kind === 0) {
    for (const x of [24, 92]) s += rect(x, 12, 60, 38, "#0c0b0a") + rect(x + 2, 14, 56, 34, "#d9a35c") + `<path d="M${x + 6} 40Q${x + 30} 18 ${x + 54} 40" fill="none" stroke="#3b2412" stroke-width="2"/><path d="M${x + 30} 46L${x + 20} 22" stroke="#1c0f08" stroke-width="2"/>`;
    for (let i = 0; i < 4; i++) s += knob(172 + i * 20, 32, 7, 2 + i);
  } else if (kind === 1) {
    for (let i = 0; i < 9; i++) s += knob(24 + i * 18, 20, 5.4, i * 1.7);
    for (let i = 0; i < 20; i++) s += rect(18 + i * 8, 40, 5, 9, i < 11 ? "#5ec7a4" : i < 15 ? "#e3b04f" : "#4b2521");
    s += rect(190, 12, 50, 38, "#071615") + `<path d="M194 32q6 -18 12 0t12 0t12 0t8 0" fill="none" stroke="#7ff0d0" stroke-width="2"/>`;
  } else {
    for (let y = 14; y < 52; y += 7) s += rect(18, y, 120, 3, "#1b1816");
    for (let i = 0; i < 4; i++) s += rect(152 + i * 22, 16, 15, 14, "#26221f") + `<circle cx="${159 + i * 22}" cy="42" r="2.6" fill="${i === 1 ? "#ffb25e" : "#5a2b20"}"/>`;
  }
  return s;
}
export const ART = {
  // A flat-woven rug: stepped medallions inside two borders.
  rug() {
    let s = rect(0, 0, 256, 192, "#4a2420");
    s += rect(5, 5, 246, 182, "#c0a57e") + rect(9, 9, 238, 174, "#23303a") + rect(19, 19, 218, 154, "#b08c60") + rect(22, 22, 212, 148, "#5c2b23");
    for (let i = 0; i < 24; i++) s += `<path d="M${12 + i * 10} 14l5 -4l5 4l-5 4z" fill="#b8925f"/><path d="M${12 + i * 10} 178l5 -4l5 4l-5 4z" fill="#b8925f"/>`;
    for (const x of [64, 128, 192]) for (const [r, c] of [[40, "#23303a"], [32, "#a87a4b"], [25, "#3c4a48"], [15, "#c9b189"], [7, "#5c2b23"]]) s += `<path d="M${x - r * 0.72} 96L${x} ${96 - r * 1.45}L${x + r * 0.72} 96L${x} ${96 + r * 1.45}Z" fill="${c}"/>`;
    for (let y = 0; y < 192; y += 2) s += rect(0, y, 256, 1, "#000", 'opacity=".13"');
    return s;
  },
  keys() {
    let s = rect(0, 0, 256, 96, "#191a1d") + rect(3, 3, 250, 90, "#26282d");
    for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
      if (r === 4 && c > 3 && c < 10) { if (c === 4) s += rect(8 + 4 * 16, 8 + r * 16.6, 94, 13, "#8f8a80"); continue; }
      const tone = c === 0 && r === 0 ? "#c2633f" : c > 12 || c === 0 ? "#5b5e63" : "#a9a398";
      s += rect(8 + c * 16, 8 + r * 16.6, 13.6, 13, tone) + rect(8 + c * 16, 18.4 + r * 16.6, 13.6, 3, "#000", 'opacity=".28"');
    }
    return s;
  },
  rackA: () => rack(0), rackB: () => rack(1), rackC: () => rack(2),
  books: () => spines(256, 128, ["#7b3b2d", "#c9b48c", "#2f4a4c", "#8d6a3b", "#38302f", "#a4583a", "#59684f", "#d7ccb4"], 9, 21, { ragged: 0.2 }),
  games: () => spines(256, 128, ["#23262c", "#31333a", "#5a2f2a", "#24404a", "#6d6a63", "#1c1c20", "#836334"], 7, 11, { ragged: 0.03 }),
  records: () => spines(256, 128, ["#c7a16a", "#262a33", "#8d3e31", "#dccdae", "#3d5a58", "#5b4636"], 3, 7, { ragged: 0.05 }),
  // Night ridge with a mast and one low moon.
  posterA() {
    let s = rect(0, 0, 128, 192, "#e4d2ae") + rect(6, 6, 116, 180, "#1c2a3c") + `<circle cx="84" cy="60" r="25" fill="#e0713f"/>`;
    for (let i = 0; i < 6; i++) s += rect(6, 74 + i * 5, 116, 2.4, "#1c2a3c");
    s += `<path d="M6 128L34 104L58 118L78 96L122 126V186H6Z" fill="#33506a"/><path d="M76.6 98V58h2.8v40zM73 72h10v5H73z" fill="#33506a"/><path d="M6 150L40 128L74 146L104 132L122 142V186H6Z" fill="#101a28"/>`;
    for (let i = 0; i < 26; i++) s += rect(12 + rnd() * 102, 152 + rnd() * 26, 3, 2.4, pick(["#f2c274", "#e98f55", "#8fb6c9"]));
    return s;
  },
  // Concentric grooves and an offset sleeve.
  posterB() {
    let s = rect(0, 0, 128, 192, "#22302e") + rect(6, 6, 116, 180, "#cbbb95");
    for (let r = 50; r > 4; r -= 5) s += `<circle cx="64" cy="82" r="${r}" fill="${r % 10 ? "#a9482f" : "#27312f"}"/>`;
    for (const [i, w] of [92, 66, 80].entries()) s += rect(18, 148 + i * 10, w, 4.6, "#27312f");
    return s;
  },
  cone: () => `${rect(0, 0, 128, 128, "#17171a")}<circle cx="64" cy="64" r="60" fill="#0a0a0c"/><circle cx="64" cy="64" r="55" fill="#4d4a47"/><circle cx="64" cy="64" r="49" fill="#131316"/><circle cx="64" cy="64" r="44" fill="#24242a"/><circle cx="64" cy="64" r="34" fill="#1b1b20"/><circle cx="64" cy="64" r="18" fill="#3b3836"/><circle cx="58" cy="57" r="7" fill="#6d665e"/>`,
  notes: () => rect(0, 0, 128, 64, "#22201f") + rect(3, 4, 54, 54, "#d8b75c") + rect(66, 6, 54, 54, "#c9805e") + [0, 1, 2, 3].map((i) => rect(10, 16 + i * 9, 38 - i * 5, 2, "#4a3a20") + rect(74, 18 + i * 9, 26 + i * 4, 2, "#45241a")).join(""),
  leaf: () => rect(0, 0, 128, 64, "#7f9a78") + rect(0, 30, 128, 4, "#c4d0ae") + Array.from({ length: 13 }, (_, i) => `<path d="M${i * 11 - 6} 32L${i * 11 + 10} 0M${i * 11 - 6} 32L${i * 11 + 10} 64" stroke="#5c7a5c" stroke-width="1.6"/>`).join(""),
  // A long framed print: rooftops, wires and a pale sky.
  print() {
    let s = rect(0, 0, 256, 128, "#d8c6a2") + rect(8, 8, 240, 112, "#8fa3a4") + rect(8, 60, 240, 60, "#c98d64", 'opacity=".5"');
    let x = 8;
    while (x < 246) { const w = Math.min(248 - x, 16 + rnd() * 24), h = 26 + rnd() * 44; s += rect(x, 120 - h, w, h, pick(["#4b4a4c", "#5d4a40", "#38434a", "#6d5a4a"])); for (let i = 0; i < 3; i++) s += rect(x + 4 + rnd() * (w - 10), 126 - h + rnd() * (h - 16), 3.6, 4.6, "#f1c987"); if (rnd() < 0.5) s += rect(x + 3, 112 - h, 8, 8, "#3f6b5a"); x += w; }
    return s + `<path d="M8 34Q90 58 248 24M8 44Q120 70 248 40" fill="none" stroke="#2b2d30" stroke-width="1.6"/>`;
  },
  // Pinned scraps on cork.
  board() {
    let s = rect(0, 0, 256, 128, "#8c6540");
    for (let i = 0; i < 240; i++) s += rect(rnd() * 252, rnd() * 126, 2, 1.6, pick(["#6d4c2e", "#a67c50"]));
    for (const [x, y, w, h, c] of [[14, 12, 56, 42, "#dfd3bb"], [82, 18, 40, 56, "#2f4a55"], [134, 10, 62, 40, "#c56a44"], [206, 20, 38, 50, "#e6dcc4"], [22, 66, 46, 48, "#c9a14e"], [92, 84, 58, 34, "#d9cdb4"], [164, 62, 34, 50, "#3b5a4c"], [208, 82, 36, 34, "#93a6ad"]]) {
      s += rect(x + 2, y + 3, w, h, "#000", 'opacity=".3"') + rect(x, y, w, h, c) + `<circle cx="${x + w / 2}" cy="${y + 4}" r="2.6" fill="#b9382a"/>`;
      for (let i = 0; i < 3; i++) s += rect(x + 5, y + 12 + i * 8, (w - 10) * (0.5 + rnd() * 0.5), 2, "#000", 'opacity=".35"');
    }
    return s;
  },
  tower() {
    let s = rect(0, 0, 128, 128, "#1a1b1f") + rect(8, 6, 112, 26, "#26272c") + rect(16, 14, 60, 3, "#0b0b0d") + `<circle cx="104" cy="19" r="5" fill="#f2a452"/>`;
    for (let y = 42; y < 120; y += 7) for (let x = 10; x < 118; x += 7) s += `<circle cx="${x + ((y / 7) % 2) * 3}" cy="${y}" r="2.1" fill="#070709"/>`;
    return s;
  },
  crate: () => rect(0, 0, 128, 128, "#a5794c") + [0, 1, 2, 3].map((i) => rect(0, i * 32, 128, 29, i % 2 ? "#9a6f45" : "#ad8153")).join("") + rect(46, 38, 36, 12, "#20140c") + rect(6, 0, 8, 128, "#7b5532") + rect(114, 0, 8, 128, "#7b5532"),
};

/** Paint the named cells. `at` places each one on a sheet of `size` by `rows` pixels. */
export async function atlas({ swatch = SWATCH, art = ART, at = (cell) => CELLS[cell].at, size = SIZE, rows = ROWS } = {}) {
  // Loaded here, so reading the geometry never needs an image library.
  const { default: sharp } = await import("sharp");
  const base = Buffer.alloc(size * rows * 3, 128);
  for (const [name, fn] of Object.entries(swatch)) {
    const [x0, y0, w, h] = at(name);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = Math.max(0, Math.min(1, fn((x + 0.5) / w, (y + 0.5) / h))) * 255, i = ((y0 + y) * size + x0 + x) * 3;
      base[i] = base[i + 1] = base[i + 2] = v;
    }
  }
  const layers = [];
  for (const [name, draw] of Object.entries(art)) {
    const [left, top, w, h] = at(name);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${draw()}</svg>`;
    layers.push({ input: await sharp(Buffer.from(svg)).png().toBuffer(), left, top });
  }
  return sharp(base, { raw: { width: size, height: rows, channels: 3 } }).composite(layers).removeAlpha();
}
