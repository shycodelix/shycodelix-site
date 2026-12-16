/**
 * The workbench's compute, in JavaScript.
 *
 * Three things read this file: the worker, when the WebAssembly module is not
 * there; the page, when a browser has no workers at all; and `npm test`, which
 * holds it to the same results the Rust module produces. It imports nothing, so
 * it can be loaded by URL in a worker and by Node in a test.
 *
 * The numbers are the ones the tools already used — `BLIND` matches
 * `lib/color.js`, the pixelate average matches `RASTER.TXT`, and `trimWav`
 * matches `lib/wav.js` — so choosing an engine changes the speed, not the file.
 */

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((value) => value / 16));

const BLIND = {
  1: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
  2: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
  3: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
};

const clampByte = (value) => (value < 0 ? 0 : value > 255 ? 255 : Math.round(value));

/** Block averaging and the colour-blindness matrices, without the dither. */
function pipelineGeometry(data, width, height, { block = 1, blind = 0 } = {}) {
  const step = Math.max(1, Math.round(block));
  if (step > 1) {
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let dy = 0; dy < step && y + dy < height; dy += 1) {
          for (let dx = 0; dx < step && x + dx < width; dx += 1) {
            const i = ((y + dy) * width + x + dx) * 4;
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count += 1;
          }
        }
        r = clampByte(r / count);
        g = clampByte(g / count);
        b = clampByte(b / count);
        for (let dy = 0; dy < step && y + dy < height; dy += 1) {
          for (let dx = 0; dx < step && x + dx < width; dx += 1) {
            const i = ((y + dy) * width + x + dx) * 4;
            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
          }
        }
      }
    }
  }

  if (blind) {
    const matrix = BLIND[blind];
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (matrix) {
        for (let row = 0; row < 3; row += 1) {
          data[i + row] = clampByte(matrix[row][0] * r + matrix[row][1] * g + matrix[row][2] * b);
        }
      } else {
        const v = clampByte(0.2126 * r + 0.7152 * g + 0.0722 * b);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      }
    }
  }
}

/** The dither, over rows [y0, y1) of a grey plane the caller owns. */
function ditherRows(data, width, height, mode, y0, y1, grey) {
  if (mode === 1) {
    for (let y = y0; y < y1; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        const threshold = BAYER[y % 4][x % 4] * 255;
        for (let c = 0; c < 3; c += 1) data[i + c] = data[i + c] > threshold ? 255 : 0;
      }
    }
  } else if (mode === 2) {
    for (let y = y0; y < y1; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const at = y * width + x;
        const old = grey[at];
        const next = old < 128 ? 0 : 255;
        const error = old - next;
        if (x + 1 < width) grey[at + 1] += (error * 7) / 16;
        if (y + 1 < height) {
          if (x > 0) grey[at + width - 1] += (error * 3) / 16;
          grey[at + width] += (error * 5) / 16;
          if (x + 1 < width) grey[at + width + 1] += error / 16;
        }
        data[at * 4] = next;
        data[at * 4 + 1] = next;
        data[at * 4 + 2] = next;
      }
    }
  }
}

function greyPlane(data, width, height) {
  const grey = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i += 1) {
    grey[i] = data[i * 4] * 0.2126 + data[i * 4 + 1] * 0.7152 + data[i * 4 + 2] * 0.0722;
  }
  return grey;
}

export function pipeline(rgba, width, height, settings = {}) {
  const data = rgba instanceof Uint8ClampedArray ? rgba : new Uint8ClampedArray(rgba);
  if (!width || !height || data.length < width * height * 4) return data;

  const { dither = 0 } = settings;
  pipelineGeometry(data, width, height, settings);
  if (dither === 1 || dither === 2) {
    ditherRows(data, width, height, dither, 0, height, dither === 2 ? greyPlane(data, width, height) : null);
  }

  return data;
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** Full-width row chunks that preserve block and Bayer alignment. */
export function pipelineStripeRows(height, { block = 1, dither = 0 } = {}) {
  const step = Math.max(1, Math.round(Number(block) || 1));
  if (!(step > 1 || dither === 1)) return 0;
  const bayer = dither === 1 ? 4 : 1;
  const alignment = (step * bayer) / gcd(step, bayer);
  const rows = Math.max(alignment, Math.floor(64 / alignment) * alignment);
  return height > rows ? rows : 0;
}

/** How many rows one progress band of the error-diffusing dither gets. */
export function pipelineBandRows(height) {
  return height > 64 ? 64 : 0;
}

/** JS implementation of the worker's row stripes, also used to test parity. */
export function pipelineProgress(rgba, width, height, settings = {}, onProgress = () => {}) {
  const data = rgba instanceof Uint8ClampedArray ? rgba : new Uint8ClampedArray(rgba);
  const rows = pipelineStripeRows(height, settings);
  if (rows) {
    for (let y = 0; y < height; y += rows) {
      const end = Math.min(height, y + rows);
      pipeline(data.subarray(y * width * 4, end * width * 4), width, end - y, settings);
      onProgress(Math.round((end / height) * 100));
    }
    return data;
  }
  // Floyd–Steinberg's error crosses rows, so it cannot be striped without
  // changing the picture. It is yielded band by band inside one call instead:
  // the geometry runs first, the grey plane is computed once over the whole
  // image, and the diffusion keeps its order — the bytes come out the same as
  // one pass, and the bar can finally be honest about this dither.
  const band = settings.dither === 2 && width && height && data.length >= width * height * 4
    ? pipelineBandRows(height)
    : 0;
  if (!band) return pipeline(data, width, height, settings);
  pipelineGeometry(data, width, height, settings);
  const grey = greyPlane(data, width, height);
  for (let y = 0; y < height; y += band) {
    const end = Math.min(height, y + band);
    ditherRows(data, width, height, 2, y, end, grey);
    onProgress(Math.round((end / height) * 100));
  }
  return data;
}

export function trimBox(rgba, width, height) {
  if (!width || !height) return [];
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (rgba[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < x0 || y1 < y0) return [];
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

export function palette(rgba, max = 8) {
  const buckets = new Map();
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] <= 16) continue;
    const r = rgba[i] & 0b1110_0000;
    const g = rgba[i + 1] & 0b1110_0000;
    const b = rgba[i + 2] & 0b1110_0000;
    const key = (r << 16) | (g << 8) | b;
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(1, max))
    .map(([key, count]) => ({ r: (key >> 16) & 0xff, g: (key >> 8) & 0xff, b: key & 0xff, count }));
}

/** The rows of a diff: `{ kind: "same" | "del" | "add", text }`. */
export function rowsFromText(text) {
  const lines = String(text || "").split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines.map((line) => ({
    kind: line[0] === "+" ? "add" : line[0] === "-" ? "del" : "same",
    text: line.slice(1),
  }));
}

// Past this many comparisons a table is a memory problem rather than a diff, so
// the middle of a huge file is reported as a block of removed and added lines
// instead of a longest common subsequence nobody asked to see.
const CELLS = 4_000_000;

export function diffRows(before, after) {
  const a = String(before ?? "").split("\n");
  const b = String(after ?? "").split("\n");
  const rows = [];
  if (a.length * b.length > CELLS) {
    let head = 0;
    while (head < a.length && head < b.length && a[head] === b[head]) head += 1;
    let tail = 0;
    while (
      tail < a.length - head &&
      tail < b.length - head &&
      a[a.length - 1 - tail] === b[b.length - 1 - tail]
    ) tail += 1;
    for (let i = 0; i < head; i += 1) rows.push({ kind: "same", text: a[i] });
    for (let i = head; i < a.length - tail; i += 1) rows.push({ kind: "del", text: a[i] });
    for (let i = head; i < b.length - tail; i += 1) rows.push({ kind: "add", text: b[i] });
    for (let i = a.length - tail; i < a.length; i += 1) rows.push({ kind: "same", text: a[i] });
    return rows;
  }
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      rows.push({ kind: "same", text: a[i] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      rows.push({ kind: "del", text: a[i] });
      i += 1;
    } else {
      rows.push({ kind: "add", text: b[j] });
      j += 1;
    }
  }
  while (i < a.length) rows.push({ kind: "del", text: a[i++] });
  while (j < b.length) rows.push({ kind: "add", text: b[j++] });
  return rows;
}

export function peaks(samples, buckets = 256) {
  const count = Math.max(1, buckets | 0);
  const out = new Float32Array(count + 1);
  if (!samples?.length) return out;
  const per = Math.max(1, Math.ceil(samples.length / count));
  let overall = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const size = Math.abs(samples[i]);
    if (size > overall) overall = size;
    const at = Math.min(count - 1, Math.floor(i / per));
    if (size > out[at]) out[at] = size;
  }
  out[count] = overall;
  return out;
}

export function trimWav(samples, sampleRate = 44100, { start = 0, end = 0, fadeIn = 0, fadeOut = 0 } = {}) {
  const rate = Math.max(1, Math.round(Number(sampleRate) || 44100));
  const total = samples?.length || 0;
  const from = Math.min(total, Math.max(0, Math.round((Number(start) || 0) * rate)));
  const to = end > 0 ? Math.min(total, Math.max(from, Math.round(end * rate))) : total;
  const window = Float32Array.from(samples.subarray(from, to));
  const length = window.length;
  const frameCount = (seconds) => Math.min(length, Math.max(0, Math.round((Number(seconds) || 0) * rate)));
  const fade = (seconds, atStart) => {
    const frames = frameCount(seconds);
    for (let i = 0; i < frames; i += 1) {
      const gain = frames === 1 ? 0 : i / (frames - 1);
      window[atStart ? i : length - 1 - i] *= gain;
    }
  };
  fade(fadeIn, true);
  fade(fadeOut, false);

  const bytes = new Uint8Array(44 + length * 2);
  const view = new DataView(bytes.buffer);
  const text = (at, value) => {
    for (let i = 0; i < value.length; i += 1) bytes[at + i] = value.charCodeAt(i);
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i += 1) {
    const value = Math.max(-1, Math.min(1, window[i] || 0));
    view.setInt16(44 + i * 2, value < 0 ? value * 0x8000 : value * 0x7fff, true);
  }
  return bytes;
}

export function srtToVtt(input) {
  const lines = String(input || "").replace(/\r\n/g, "\n").split("\n");
  const out = ["WEBVTT", ""];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || /^\d+$/.test(trimmed)) continue;
    if (trimmed.includes("-->")) {
      out.push(trimmed.replace(/,/g, "."));
      continue;
    }
    out.push(line);
  }
  return `${out.join("\n")}\n`;
}

/** Dispatch a request the way the worker does, without a worker. */
export function runLocal(op, payload = {}) {
  switch (op) {
    case "image.pipeline": {
      const rgba = pipeline(payload.rgba, payload.width, payload.height, payload);
      return { rgba };
    }
    case "image.trim":
      return { box: trimBox(payload.rgba, payload.width, payload.height) };
    case "image.palette":
      return { colors: palette(payload.rgba, payload.max) };
    case "text.diff":
      return { rows: diffRows(payload.before, payload.after) };
    case "audio.peaks": {
      const out = peaks(payload.samples, payload.buckets);
      return { peaks: out, peak: out[out.length - 1] };
    }
    case "audio.wav":
      return { wav: trimWav(payload.samples, payload.rate, payload) };
    case "audio.vtt":
      return { text: srtToVtt(payload.text) };
    case "pdf.pages": {
      const bytes = payload.bytes;
      const valid = bytes?.length >= 5 && String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-";
      // Without a parser the honest answer is what the header promises: a PDF,
      // with a page count this engine cannot read. The Rust module is the one
      // that counts, and the UI says which engine answered.
      return { pages: valid ? 1 : 0, valid };
    }
    case "pdf.images":
      // Writing a PDF is Rust's job: an object tree and an xref table guessed
      // at in JS would be a file that half the readers reject. An empty buffer
      // is this path declining, and `PAGES.PDF` answers it by writing the PDF
      // with `lib/pdf.js` instead.
      return { pdf: new Uint8Array(0) };
    default:
      throw new Error(`Unknown tool operation: ${op}`);
  }
}
