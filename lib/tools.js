/**
 * The workbench's registry: what the folder holds, what a search finds, what the
 * lucky button opens, and what a paste or a drop is for.
 *
 * `TOOLS/` is a folder of tools rather than a list to scroll, so the registry is
 * the one place an id, a group and the words a visitor would look for it by are
 * decided. A panel opens inside the folder; a window opens its own, as the eight
 * original tools always did.
 */

/** @typedef {"Colour" | "Images" | "Text" | "Media" | "Dev" | "PDF"} ToolGroup */
/** @typedef {{ id: string, name: string, group: ToolGroup, panel?: boolean, window?: boolean, note: string, keys?: string }} Tool */
/** @typedef {{ name?: string, type?: string }} FileLike */
/** @typedef {"image" | "audio" | "video" | "pdf" | "file-text" | "color" | "json" | "timecode" | "url" | "text"} HandoffKind */
/** @typedef {{ id: string | null, label: string, kind?: HandoffKind }} RouteResult */
/** @typedef {{ text?: string, files?: FileLike[] }} RoutePayload */

/** @type {Array<"All" | ToolGroup | "Workflows">} */
export const GROUPS = ["All", "Colour", "Images", "Text", "Media", "Dev", "PDF", "Workflows"];

/** @type {Tool[]} */
export const TOOLS = [
  // The panels: one surface in the folder, one tool at a time.
  { id: "atlas", name: "COLOUR.TXT", group: "Colour", panel: true, note: "HEX, RGB, HSL, OKLCH and CMYK on one screen, with tints, shades, a Tailwind scale, a contrast ratio and a palette from an image.", keys: "colour color hex rgb hsl oklch cmyk tint shade tailwind scale palette swatch convert contrast wcag" },
  { id: "raster", name: "RASTER.TXT", group: "Images", panel: true, note: "Dither, pixelate, recolour for colour blindness, crop to a social preset and download, all from a local image.", keys: "image dither pixelate crop social favicon blind protan deutan tritan achromatopsia canvas compress" },
  { id: "studio", name: "STUDIO.TXT", group: "Text", panel: true, note: "A diff, a markdown scratchpad, a type scale with px and rem, paper sizes and a timecode.", keys: "diff markdown type scale px rem line height paper a4 letter timecode frames fps" },
  { id: "imagelab", name: "PIXELS.EXE", group: "Images", panel: true, note: "Compress and convert a local image, trim its transparent edge, watermark it, cut a favicon set and read its data URI.", keys: "image compress convert shrink webp png jpeg jpg avif trim watermark favicon base64 data uri metadata exif aspect lock resize" },
  { id: "medialab", name: "MEDIA.EXE", group: "Media", panel: true, note: "Draw audio as a waveform, grab a still frame, trim audio to WAV or video to a clip, mute a video export, record the microphone or screen, and convert subtitles.", keys: "audio video waveform frame still extract media duration sound mic screen record trim fade wav mute export subtitle srt vtt ass captions" },
  { id: "devlab", name: "NERD.EXE", group: "Dev", panel: true, note: "Decode a JWT, run a cipher, build a cron expression and its next runs, compare time zones, write meta tags and look up an HTTP status.", keys: "jwt cipher caesar vigenere rot13 cron schedule meta og http status token zones timezone decode" },
  { id: "codelab", name: "CODE.EXE", group: "Dev", panel: true, note: "A QR code for a link or a line of text, and an EAN-13 barcode with its check digit worked out, both drawn as files you can keep.", keys: "qr code square barcode ean13 ean barcode scan url link label upc" },
  { id: "letters", name: "LETTERS.TXT", group: "Text", panel: true, note: "Case and slug transforms, a glyph browser, Morse with its own beep, the NATO alphabet and Braille.", keys: "case slug glyph unicode morse nato braille letters copy transform symbol" },
  { id: "pdflab", name: "PAGES.PDF", group: "PDF", panel: true, note: "Turn local images into one PDF, and count the pages of a PDF you already have, without either leaving the tab.", keys: "pdf page pages images print inspect count merge" },
  { id: "sens", name: "SENS_CONVERTER.EXE", group: "Dev", panel: true, note: "Convert mouse sensitivity between VALORANT, CS2, Apex, Farlight, Roblox, PUBG and eleven more by the turn your hand actually makes, then apply it to Avante.", keys: "sensitivity sens mouse dpi edpi cm/360 cm 360 convert valorant cs2 csgo apex farlight roblox pubg overwatch marvel rivals fortnite cod warzone siege rainbow deadlock tarkov rust avante aim" },

  // The windows: their own, exactly as they were.
  { id: "toolimage", name: "IMAGE.TXT", group: "Images", note: "Resize and convert an image, and name a colour.", window: true, keys: "resize convert image colour" },
  { id: "toolcolor", name: "COLOR.TXT", group: "Colour", note: "A WCAG contrast ratio, a gradient and a shadow.", window: true, keys: "contrast gradient shadow wcag" },
  { id: "tooljson", name: "JSON.TXT", group: "Dev", note: "Format, minify, validate and diff a block.", window: true, keys: "json format minify validate diff" },
  { id: "tooldata", name: "DATA.TXT", group: "Dev", note: "Base64, URL, JWT, CSV and a SHA-256.", window: true, keys: "base64 url jwt csv sha hash encode" },
  { id: "tooltext", name: "CAPTION.TXT", group: "Text", note: "Case, counts and a clip stamp.", window: true, keys: "case count word reading time stamp" },
  { id: "tooldev", name: "DEV.TXT", group: "Dev", note: "A regex tester and a unit converter.", window: true, keys: "regex unit convert test" },
  { id: "toolgen", name: "GENERATE.EXE", group: "Dev", note: "A UUID, a password, a slug and a focus timer.", window: true, keys: "uuid password slug focus timer generate" },
  { id: "toolmoney", name: "MONEY.XLS", group: "Dev", note: "A margin and an invoice, tax after discount.", window: true, keys: "money margin invoice tax discount" },
];

export const BIG_FILE = "smart";

/** @type {Record<string, string>} */
const FILE_TYPES = {
  avif: "image/avif", bmp: "image/bmp", gif: "image/gif", jpeg: "image/jpeg", jpg: "image/jpeg", png: "image/png", svg: "image/svg+xml", tif: "image/tiff", tiff: "image/tiff", webp: "image/webp",
  ass: "text/x-ssa", csv: "text/csv", json: "application/json", md: "text/markdown", srt: "text/plain", txt: "text/plain", vtt: "text/vtt",
  aac: "audio/aac", flac: "audio/flac", m4a: "audio/mp4", mp3: "audio/mpeg", oga: "audio/ogg", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", weba: "audio/webm",
  avi: "video/x-msvideo", m4v: "video/mp4", mkv: "video/x-matroska", mov: "video/quicktime", mp4: "video/mp4", mpeg: "video/mpeg", mpg: "video/mpeg", ogv: "video/ogg", webm: "video/webm",
  pdf: "application/pdf",
};

/** @param {FileLike | null | undefined} file */
export function mediaType(file) {
  const extension = String(file?.name || "").split(".").pop()?.toLowerCase() || "";
  const declared = String(file?.type || "").toLowerCase();
  return !declared || declared === "application/octet-stream" || declared === "binary/octet-stream"
    ? FILE_TYPES[extension] || declared
    : declared;
}

/** @param {string} value */
const normalize = (value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

/** @param {Tool[]} tools @param {string} query @param {string} group */
export function searchTools(tools, query, group) {
  const q = normalize(query);
  return tools.filter((tool) => {
    if (group && group !== "All" && tool.group !== group) return false;
    if (!q) return true;
    const record = `${tool.name} ${tool.note} ${tool.group} ${tool.keys || ""}`.toLowerCase();
    return q.split(" ").every((word) => record.includes(word));
  });
}

// "I'm feeling lucky": one tool, chosen from the whole folder, never from the
// filtered list — a random tool is only useful if it is one you did not pick.
/**
 * @template T
 * @param {T[]} tools
 * @param {() => number} [random]
 * @returns {T | null}
 */
export function luckyTool(tools, random = Math.random) {
  if (!tools.length) return null;
  return tools[Math.floor(random() * tools.length)];
}

/**
 * What a paste or a drop is: the folder reads it and suggests the tool, rather
 * than asking a visitor which of them a colour is for. Unsupported input is a
 * sentence rather than an error.
 * @param {RoutePayload} [payload]
 * @returns {RouteResult | null}
 */
export function routePayload({ text = "", files = [] } = {}) {
  if (files.length) {
    const type = mediaType(files[0]);
    if (type.startsWith("image/")) return { id: "imagelab", kind: "image", label: "Compress, trim or convert this image" };
    if (type.startsWith("audio/")) return { id: "medialab", kind: "audio", label: "Draw this audio as a waveform" };
    if (type.startsWith("video/")) return { id: "medialab", kind: "video", label: "Trim this video or grab a frame" };
    if (type === "application/pdf") return { id: "pdflab", kind: "pdf", label: "Count the pages of this PDF" };
    if (type.startsWith("text/") || type === "application/json") return { id: "studio", kind: "file-text", label: "Read this file in the scratchpad" };
    return { id: null, label: "That file is not one the folder reads yet. Text, an image, audio, video or a PDF it will." };
  }

  const value = String(text || "").trim();
  if (!value) return null;
  if (/^#([0-9a-f]{3,8})$/i.test(value) || /^(rgba?|hsla?)\(/i.test(value)) {
    return { id: "atlas", kind: "color", label: "Read this colour, its tints and its contrast" };
  }
  if (/^[\[{][\s\S]*[\]}]$/.test(value)) return { id: "tooljson", kind: "json", label: "Format or validate this JSON" };
  if (/^\d{1,2}:\d{2}(:\d{2})?([:;. ]\d{1,2})?$/.test(value)) return { id: "studio", kind: "timecode", label: "Read this as a timecode" };
  if (/^https?:\/\//i.test(value)) return { id: "codelab", kind: "url", label: "Make this link a QR code" };
  return { id: "studio", kind: "text", label: "Diff, count or inspect this text" };
}

/**
 * What a link into the folder asks for: `?win=tools&tool=raster` on
 * `/os/desktop` opens TOOLS/ on that panel. An id that is not a panel is not a
 * link into one, so a copied address says what is actually on screen rather
 * than pointing at something the folder does not have.
 * @param {string} search
 * @param {Tool[]} [tools]
 * @returns {string | null}
 */
export function panelFrom(search, tools = TOOLS) {
  const params = new URLSearchParams(search);
  if (params.get("win") !== "tools") return null;
  const chosen = params.get("tool");
  return tools.some((tool) => tool.id === chosen && tool.panel) ? chosen : null;
}

/**
 * The address a panel is: what `panelFrom` reads, written back. A null id is
 * the folder's list, which is not a panel and so is not part of the address;
 * any other parameter the visitor arrived with is kept.
 * @param {string} search
 * @param {string | null} id
 * @returns {string}
 */
export function panelLink(search, id) {
  const params = new URLSearchParams(search);
  if (id) {
    params.set("win", "tools");
    params.set("tool", id);
  } else {
    params.delete("tool");
    params.delete("win");
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

// The workflows: six named chains, each one a click, each answer the tool the
// visitor would have opened by hand.
/** @type {Array<[string, string, string]>} */
export const WORKFLOWS = [
  ["workflow-dither", "Paste image → dither → download", "Drop a photograph, dither it, take the PNG."],
  ["workflow-palette", "Image → palette → contrast", "Read a photograph's palette, then how it reads on white."],
  ["workflow-type", "Pick px → rem → line height", "A type scale and the leading it wants."],
  ["workflow-strip", "Image → strip metadata → compress", "A screenshot with its location in it, re-encoded without one."],
  ["workflow-frame", "Video → still frame → dither", "A second of the video, kept as a pixel still."],
  ["workflow-qr", "Link → QR → PNG", "A URL, a line, a label: as a square a phone can read."],
];
