/* ---------------------------------------------------------------------------
 * A very small PDF writer and reader.
 *
 * The workbench needs two things from a PDF and neither is worth a dependency:
 * one PDF out of a stack of images, and a page count out of a file somebody
 * already has. Both happen in the tab, on bytes that never leave it.
 *
 * The writer embeds each image as a JPEG (DCTDecode), which is the one format
 * every PDF reader accepts without re-encoding it, so the caller hands over the
 * JPEG bytes and the size they were made at. The reader is a page-count and a
 * header version: it does not pretend to be a parser.
 * --------------------------------------------------------------------------- */

const ascii = (text) => {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) out[i] = text.charCodeAt(i) & 0xff;
  return out;
};

function join(chunks) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

const PAGES = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/**
 * One image per page. `images` are `{ width, height, data }` with `data` the
 * bytes of a JPEG. A page is A4 or Letter with the image fitted inside the
 * margin, or the image's own size at 72 dpi when `size` is "fit".
 */
export function imagesToPdf(images, { size = "a4", margin = 24 } = {}) {
  const list = (images || []).filter((image) => image && image.data && image.data.length);
  if (!list.length) throw new Error("There are no images to put on a page.");

  const box = PAGES[size] || null;
  const count = list.length;
  const kids = list.map((_, index) => `${3 + index * 3} 0 R`).join(" ");

  // Every object is numbered up front: a catalog, the page tree, then three per
  // page (the page, its content stream, its image). Nothing is left to a second
  // pass, so the xref offsets can be written as the file is built.
  const objects = new Map();
  objects.set(1, ascii("<< /Type /Catalog /Pages 2 0 R >>"));
  objects.set(2, ascii(`<< /Type /Pages /Kids [${kids}] /Count ${count} >>`));

  list.forEach((image, index) => {
    const page = 3 + index * 3;
    const content = page + 1;
    const xobject = page + 2;
    const width = Math.max(1, Math.round(Number(image.width) || 1));
    const height = Math.max(1, Math.round(Number(image.height) || 1));

    let pageWidth = width;
    let pageHeight = height;
    let drawWidth = width;
    let drawHeight = height;
    let left = 0;
    let bottom = 0;

    if (box) {
      pageWidth = box[0];
      pageHeight = box[1];
      const usableWidth = Math.max(1, pageWidth - margin * 2);
      const usableHeight = Math.max(1, pageHeight - margin * 2);
      const scale = Math.min(usableWidth / width, usableHeight / height);
      drawWidth = width * scale;
      drawHeight = height * scale;
      left = (pageWidth - drawWidth) / 2;
      bottom = (pageHeight - drawHeight) / 2;
    }

    const stream = `q\n${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${left.toFixed(2)} ${bottom.toFixed(2)} cm\n/Im0 Do\nQ\n`;

    objects.set(page, ascii(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] `
      + `/Resources << /XObject << /Im0 ${xobject} 0 R >> >> /Contents ${content} 0 R >>`
    ));
    objects.set(content, join([
      ascii(`<< /Length ${stream.length} >>\nstream\n`),
      ascii(stream),
      ascii("endstream"),
    ]));
    objects.set(xobject, join([
      ascii(
        `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} `
        + `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.data.length} >>\nstream\n`
      ),
      image.data,
      ascii("\nendstream"),
    ]));
  });

  const header = ascii("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  const chunks = [header];
  const offsets = [];
  let length = header.length;

  for (let number = 1; number <= objects.size; number += 1) {
    const body = objects.get(number);
    if (!body) continue;
    const open = ascii(`${number} 0 obj\n`);
    const close = ascii("\nendobj\n");
    offsets.push({ number, at: length });
    chunks.push(open, body, close);
    length += open.length + body.length + close.length;
  }

  const startxref = length;
  const xref = [
    "xref",
    `0 ${objects.size + 1}`,
    "0000000000 65535 f ",
    ...Array.from({ length: objects.size }, (_, index) => {
      const entry = offsets.find((item) => item.number === index + 1);
      return `${String(entry ? entry.at : 0).padStart(10, "0")} 00000 n `;
    }),
    "trailer",
    `<< /Size ${objects.size + 1} /Root 1 0 R >>`,
    "startxref",
    String(startxref),
    "%%EOF",
    "",
  ].join("\n");

  chunks.push(ascii(xref));
  return join(chunks);
}

const latin1 = (bytes) => {
  let text = "";
  const step = 8192;
  for (let at = 0; at < bytes.length; at += step) {
    text += String.fromCharCode.apply(null, bytes.subarray(at, at + step));
  }
  return text;
};

/**
 * What a PDF already is: its version, how many page objects it holds, and
 * whether it is encrypted (in which case the count may be a best effort).
 */
export function pdfInfo(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
  if (!data.length) throw new Error("There is nothing in that file.");
  const text = latin1(data);
  if (!/^%PDF-/.test(text)) throw new Error("That is not a PDF. The header is missing.");
  const version = (text.match(/%PDF-(\d+(?:\.\d+)?)/) || [])[1] || "unknown";
  const pages = (text.match(/\/Type\s*\/Page[^s]/g) || []).length;
  const declared = text.match(/\/Count\s+(\d+)/);
  const encrypted = /\/Encrypt\b/.test(text);
  return {
    version,
    pages,
    count: declared ? Number(declared[1]) : pages,
    encrypted,
    size: data.length,
  };
}
