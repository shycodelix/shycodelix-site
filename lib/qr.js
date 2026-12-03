/* ---------------------------------------------------------------------------
 * A QR code, written here rather than fetched.
 *
 * Byte mode, error correction M, versions 1 to 10 — 14 bytes at the smallest
 * square and 213 at the largest. That ceiling is a decision: beyond it the block
 * layout stops being something this file can state with a straight face, and a
 * code that scans on one phone and not another is worse than one that says what
 * it holds.
 *
 * Reed–Solomon over GF(256), the eight masks with their four penalties, the
 * format bits and (from version 7) the version bits. Everything below is pure
 * arithmetic: no canvas, no DOM, so `scripts/test-nerd.mjs` can read it.
 * --------------------------------------------------------------------------- */

/* The block layout of every version this file writes: ec codewords per block,
 * then [how many blocks, how many codewords in the block, how many of them data].
 * The totals are the standard ones — 26, 44, 70, 100, 134, 172, 196, 242, 292,
 * 346 — and each row adds up to its own. */
const SPEC = {
  1: { ec: 10, blocks: [[1, 26, 16]] },
  2: { ec: 16, blocks: [[1, 44, 28]] },
  3: { ec: 26, blocks: [[1, 70, 44]] },
  4: { ec: 18, blocks: [[2, 50, 32]] },
  5: { ec: 24, blocks: [[2, 67, 43]] },
  6: { ec: 16, blocks: [[4, 43, 27]] },
  7: { ec: 18, blocks: [[4, 49, 31]] },
  8: { ec: 22, blocks: [[2, 60, 38], [2, 61, 39]] },
  9: { ec: 22, blocks: [[3, 58, 36], [2, 59, 37]] },
  10: { ec: 26, blocks: [[4, 69, 43], [1, 70, 44]] },
};

// Where the alignment squares sit. The last is always `size - 7` from the edge.
const ALIGN = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

export const MAX_BYTES = capacityOf(10);

/* ---------- GF(256) ---------- */

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);

{
  let value = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = value;
    LOG[value] = i;
    value <<= 1;
    if (value & 0x100) value ^= 0x11d; // x^8 + x^4 + x^3 + x^2 + 1
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
}

const mul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

/** The divisor polynomial for `degree` error codewords, highest power first. */
function divisor(degree) {
  const poly = new Uint8Array(degree);
  poly[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) {
      poly[j] = mul(poly[j], root);
      if (j + 1 < degree) poly[j] ^= poly[j + 1];
    }
    root = mul(root, 2);
  }
  return poly;
}

/** What is left of the data after dividing it by the divisor: the check bytes. */
function remainder(data, by) {
  const out = new Uint8Array(by.length);
  for (const byte of data) {
    const factor = byte ^ out[0];
    out.copyWithin(0, 1);
    out[out.length - 1] = 0;
    for (let i = 0; i < out.length; i += 1) out[i] ^= mul(by[i], factor);
  }
  return out;
}

/* ---------- What fits ---------- */

function dataCodewords(version) {
  const spec = SPEC[version];
  return spec.blocks.reduce((sum, [count, , length]) => sum + count * length, 0);
}

function capacityOf(version) {
  const countBits = version >= 10 ? 16 : 8;
  return Math.floor((dataCodewords(version) * 8 - 4 - countBits) / 8);
}

export function capacityFor(version = 10) {
  return capacityOf(version);
}

function versionFor(bytes) {
  for (let version = 1; version <= 10; version += 1) {
    if (bytes <= capacityOf(version)) return version;
  }
  throw new Error(`That is ${bytes} bytes. The square this page writes holds ${MAX_BYTES}.`);
}

/* ---------- The codewords ---------- */

/** Byte mode: the mode nibble, the byte count, the bytes, a terminator, padding. */
function payload(text, version) {
  const bytes = new TextEncoder().encode(text);
  const total = dataCodewords(version);
  const bits = [];
  const push = (value, length) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };

  push(4, 4); // byte mode
  push(bytes.length, version >= 10 ? 16 : 8);
  for (const byte of bytes) push(byte, 8);

  const room = total * 8;
  push(0, Math.min(4, room - bits.length));
  while (bits.length % 8) bits.push(0);

  const out = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
    out.push(byte);
  }
  let pad = 0xec;
  while (out.length < total) {
    out.push(pad);
    pad = pad === 0xec ? 0x11 : 0xec;
  }
  return Uint8Array.from(out);
}

/** The blocks, split, given their check bytes, then interleaved the way a reader expects. */
function codewords(data, version) {
  const spec = SPEC[version];
  const blocks = [];
  let at = 0;
  for (const [count, , length] of spec.blocks) {
    for (let n = 0; n < count; n += 1) {
      blocks.push({ data: data.subarray(at, at + length), check: null });
      at += length;
    }
  }
  const by = divisor(spec.ec);
  for (const block of blocks) block.check = remainder(block.data, by);

  const out = [];
  const longest = Math.max(...blocks.map((block) => block.data.length));
  for (let i = 0; i < longest; i += 1) {
    for (const block of blocks) if (i < block.data.length) out.push(block.data[i]);
  }
  for (let i = 0; i < spec.ec; i += 1) {
    for (const block of blocks) out.push(block.check[i]);
  }
  return out;
}

/* ---------- The square ---------- */

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x, y) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

const blank = (size) => Array.from({ length: size }, () => new Array(size).fill(false));

/** The 15 format modules, twice, for one mask. Error correction M is 00. */
function withFormat(grid, size, mask, fixed = null) {
  let rem = mask;
  for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  const bits = ((mask << 10) | rem) ^ 0x5412;
  const bit = (i) => ((bits >>> i) & 1) !== 0;
  const put = (x, y, dark) => {
    grid[y][x] = dark;
    if (fixed) fixed[y][x] = true;
  };

  for (let i = 0; i <= 5; i += 1) put(8, i, bit(i));
  put(8, 7, bit(6));
  put(8, 8, bit(7));
  put(7, 8, bit(8));
  for (let i = 9; i < 15; i += 1) put(14 - i, 8, bit(i));

  for (let i = 0; i < 8; i += 1) put(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i += 1) put(8, size - 15 + i, bit(i));
  put(8, size - 8, true); // the one module that is always dark
  return grid;
}

function penalty(grid) {
  const n = grid.length;
  let score = 0;

  const scan = (get) => {
    let run = 1;
    let dark = get(0);
    for (let i = 1; i < n; i += 1) {
      const value = get(i);
      if (value === dark) run += 1;
      else {
        if (run >= 5) score += 3 + (run - 5);
        dark = value;
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  };
  for (let y = 0; y < n; y += 1) scan((x) => grid[y][x]);
  for (let x = 0; x < n; x += 1) scan((y) => grid[y][x]);

  for (let y = 0; y < n - 1; y += 1) {
    for (let x = 0; x < n - 1; x += 1) {
      const value = grid[y][x];
      if (value === grid[y][x + 1] && value === grid[y + 1][x] && value === grid[y + 1][x + 1]) score += 3;
    }
  }

  // 1:1:3:1:1 in a line, with the four light modules beside it: a finder's echo.
  const rowOf = (y) => grid[y].map((value) => (value ? "1" : "0")).join("");
  const colOf = (x) => grid.map((row) => (row[x] ? "1" : "0")).join("");
  for (let i = 0; i < n; i += 1) {
    for (const line of [rowOf(i), colOf(i)]) {
      for (const pattern of ["10111010000", "00001011101"]) {
        let at = line.indexOf(pattern);
        while (at !== -1) {
          score += 40;
          at = line.indexOf(pattern, at + 1);
        }
      }
    }
  }

  let dark = 0;
  for (const row of grid) for (const value of row) if (value) dark += 1;
  score += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  return score;
}

/**
 * The square: `{ version, size, modules }` with `modules[y][x]` true for a dark
 * module and no quiet zone around it — a renderer adds the four-module margin,
 * because that margin is a canvas's business rather than the code's.
 */
export function qrMatrix(text) {
  const value = String(text ?? "");
  const bytes = new TextEncoder().encode(value);
  const version = versionFor(bytes.length);
  const size = version * 4 + 17;
  const grid = blank(size);
  const fixed = blank(size);

  const put = (x, y, dark) => {
    grid[y][x] = Boolean(dark);
    fixed[y][x] = true;
  };

  // Timing first: the finders paint over the ends of it.
  for (let i = 0; i < size; i += 1) {
    put(6, i, i % 2 === 0);
    put(i, 6, i % 2 === 0);
  }

  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        put(x, y, ring !== 2 && ring !== 4);
      }
    }
  }

  const align = ALIGN[version];
  for (let i = 0; i < align.length; i += 1) {
    for (let j = 0; j < align.length; j += 1) {
      const corner = (i === 0 && j === 0)
        || (i === 0 && j === align.length - 1)
        || (i === align.length - 1 && j === 0);
      if (corner) continue;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          put(align[i] + dx, align[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  // Reserve the format area and the dark module, so no codeword lands on them.
  // Exactly those modules: the space beside them is data, and a blanket corner
  // would quietly freeze a bit that belongs to the payload.
  withFormat(grid, size, 0, fixed);

  // A version 7 square says which version it is, twice, in 18 bits.
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      put(a, b, dark);
      put(b, a, dark);
    }
  }

  const words = codewords(payload(value, version), version);
  const bits = [];
  for (const byte of words) for (let i = 7; i >= 0; i -= 1) bits.push((byte >>> i) & 1);

  // Two columns at a time, upwards then downwards, skipping the function modules.
  let at = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      for (let column = 0; column < 2; column += 1) {
        const x = right - column;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!fixed[y][x] && at < bits.length) {
          grid[y][x] = bits[at] === 1;
          at += 1;
        }
      }
    }
  }

  // Every mask is a valid code; the penalties pick the one that reads best.
  let best = null;
  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = grid.map((row) => row.slice());
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!fixed[y][x] && MASKS[mask](x, y)) candidate[y][x] = !candidate[y][x];
      }
    }
    withFormat(candidate, size, mask);
    const score = penalty(candidate);
    if (!best || score < best.score) best = { score, grid: candidate };
  }

  return { version, size, modules: best.grid, bytes: bytes.length };
}

/** The same square as an SVG, for a file rather than a canvas. */
export function qrSvg(matrix, { scale = 6, quiet = 4 } = {}) {
  const side = (matrix.size + quiet * 2) * scale;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges">`];
  parts.push(`<rect width="${side}" height="${side}" fill="#ffffff"/>`);
  const runs = [];
  for (let y = 0; y < matrix.size; y += 1) {
    let start = -1;
    for (let x = 0; x <= matrix.size; x += 1) {
      const dark = x < matrix.size && matrix.modules[y][x];
      if (dark && start < 0) start = x;
      if (!dark && start >= 0) {
        runs.push(`M${(start + quiet) * scale} ${(y + quiet) * scale}h${(x - start) * scale}v${scale}h-${(x - start) * scale}z`);
        start = -1;
      }
    }
  }
  parts.push(`<path d="${runs.join("")}" fill="#000000"/>`);
  parts.push("</svg>");
  return parts.join("");
}
