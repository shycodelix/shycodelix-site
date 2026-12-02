/**
 * Colour, as numbers rather than a picture.
 *
 * The workbench reads a colour from whatever a visitor pasted (a name is not a
 * colour here: HEX, `rgb()`, `hsl()`), converts it into every form it prints,
 * builds a Tailwind scale out of it, and answers the two questions a colour is
 * usually asked: how it reads next to another one, and how it looks to a visitor
 * who cannot separate two of its channels.
 *
 * All pure, so the tools hold only the value on screen and this has a test.
 */

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const hex2 = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");

export function parseColor(value) {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return null;

  const hex = text.match(/^#?([0-9a-f]{3,8})$/i);
  if (hex) {
    const digits = hex[1];
    if (![3, 4, 6, 8].includes(digits.length)) return null;
    const size = digits.length <= 4 ? 1 : 2;
    const parts = [];
    for (let i = 0; i < digits.length; i += size) {
      const part = digits.slice(i, i + size);
      parts.push(parseInt(size === 1 ? part + part : part, 16));
    }
    const [r, g, b, a] = parts;
    return { r, g, b, a: a === undefined ? 1 : a / 255 };
  }

  const rgb = text.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const parts = rgb[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;
    return { r: clamp(parts[0], 0, 255), g: clamp(parts[1], 0, 255), b: clamp(parts[2], 0, 255), a: parts[3] === undefined ? 1 : clamp(parts[3], 0, 1) };
  }

  const hsl = text.match(/^hsla?\(([^)]+)\)$/);
  if (hsl) {
    const parts = hsl[1].split(/[\s,/]+/).filter(Boolean);
    const h = parseFloat(parts[0]);
    const s = parseFloat(parts[1]) / 100;
    const l = parseFloat(parts[2]) / 100;
    if ([h, s, l].some((n) => Number.isNaN(n))) return null;
    const a = parts[3] === undefined ? 1 : clamp(parseFloat(parts[3]), 0, 1);
    return { ...hslToRgb(h, s, l), a };
  }

  return null;
}

export function hslToRgb(h, s, l) {
  const hue = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t) => {
    const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return {
    r: Math.round(channel(hue + 1 / 3) * 255),
    g: Math.round(channel(hue) * 255),
    b: Math.round(channel(hue - 1 / 3) * 255),
  };
}

export function toHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: h * 360, s, l };
}

const srgb = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c) => {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.round(clamp(v, 0, 1) * 255);
};

// sRGB → OKLCH, the space a modern palette is actually chosen in.
export function toOklch({ r, g, b }) {
  const lr = srgb(r);
  const lg = srgb(g);
  const lb = srgb(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const okL = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const okA = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const okB = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.sqrt(okA * okA + okB * okB);
  const h = (Math.atan2(okB, okA) * 180) / Math.PI;
  return { l: okL, c, h: h < 0 ? h + 360 : h };
}

export function toCmyk({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 1 };
  return {
    c: (1 - rn - k) / (1 - k),
    m: (1 - gn - k) / (1 - k),
    y: (1 - bn - k) / (1 - k),
    k,
  };
}

export const hex = ({ r, g, b }) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;
export const rgbString = ({ r, g, b }) => `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;
export function hslString(color) {
  const { h, s, l } = toHsl(color);
  return `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%)`;
}
export function oklchString(color) {
  const { l, c, h } = toOklch(color);
  return `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${h.toFixed(0)})`;
}
export function cmykString(color) {
  const { c, m, y, k } = toCmyk(color);
  const pct = (n) => `${Math.round(n * 100)}%`;
  return `cmyk(${pct(c)} ${pct(m)} ${pct(y)} ${pct(k)})`;
}

const mix = (a, b, t) => ({
  r: a.r + (b.r - a.r) * t,
  g: a.g + (b.g - a.g) * t,
  b: a.b + (b.b - a.b) * t,
});

// Tailwind's own scale is a mix towards white and towards black, which is why a
// generated one looks like the sheet's when the colour is right.
export const SCALE = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

export function tailwindScale(color) {
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };
  return SCALE.map((step) => {
    const t = step <= 500 ? (500 - step) / 500 : (step - 500) / 500;
    const toward = step <= 500 ? white : black;
    const shade = mix(color, toward, t * 0.9);
    return { step, hex: hex(shade) };
  });
}

export function tints(color) {
  const white = { r: 255, g: 255, b: 255 };
  return Array.from({ length: 9 }, (_, i) => hex(mix(color, white, (i + 1) / 10)));
}

export function shades(color) {
  const black = { r: 0, g: 0, b: 0 };
  return Array.from({ length: 9 }, (_, i) => hex(mix(color, black, (i + 1) / 10)));
}

export function gradient(from, to, steps = 6) {
  const stops = Array.from({ length: steps }, (_, i) => hex(mix(from, to, i / (steps - 1))));
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

const luminance = ({ r, g, b }) => 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);

export function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

// Which grade a pair earns, at the size the copy is usually set in.
export function grade(ratio) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA large";
  return "below AA";
}

const BLIND = {
  protan: [
    [0.567, 0.433, 0],
    [0.558, 0.442, 0],
    [0, 0.242, 0.758],
  ],
  deutan: [
    [0.625, 0.375, 0],
    [0.7, 0.3, 0],
    [0, 0.3, 0.7],
  ],
  tritan: [
    [0.95, 0.05, 0],
    [0, 0.433, 0.567],
    [0, 0.475, 0.525],
  ],
};

// An approximation of what a visitor with one of the three common forms of colour
// blindness sees, and the one with none of the colour at all.
export function simulate(color, kind) {
  if (kind === "achromatopsia") {
    const v = Math.round(0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b);
    return { r: v, g: v, b: v };
  }
  const matrix = BLIND[kind];
  if (!matrix) return color;
  const { r, g, b } = color;
  const channel = (row) => Math.round(clamp(row[0] * r + row[1] * g + row[2] * b, 0, 255));
  return { r: channel(matrix[0]), g: channel(matrix[1]), b: channel(matrix[2]) };
}

// A palette from an image: the most frequent buckets, coarsened to 32 levels a
// channel so a photograph does not return ten thousand colours.
export function paletteFrom(pixels, limit = 8) {
  const buckets = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const r = pixels[i] & 0xf8;
    const g = pixels[i + 1] & 0xf8;
    const b = pixels[i + 2] & 0xf8;
    const key = (r << 16) | (g << 8) | b;
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({
      hex: `#${((key >> 16) & 255).toString(16).padStart(2, "0")}${((key >> 8) & 255).toString(16).padStart(2, "0")}${(key & 255).toString(16).padStart(2, "0")}`,
      count,
    }));
}
