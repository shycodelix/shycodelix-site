/**
 * The workbench's registry: what the folder holds, what a search finds, what the
 * lucky button opens, and what a paste or a drop is for.
 *
 * `TOOLS/` is a folder of tools rather than a list to scroll, so the registry is
 * the one place an id, a group and the words a visitor would look for it by are
 * decided. A panel opens inside the folder; a window opens its own, as the eight
 * original tools always did.
 */

export const GROUPS = ["All", "Colour", "Images", "Text", "Media", "Dev", "Workflows"];

export const TOOLS = [
  // The panels: one surface in the folder, one tool at a time.
  { id: "atlas", name: "COLOUR.TXT", group: "Colour", panel: true, note: "HEX, RGB, HSL, OKLCH and CMYK on one screen, with tints, shades, a Tailwind scale, a contrast ratio and a palette from an image.", keys: "colour color hex rgb hsl oklch cmyk tint shade tailwind scale palette swatch convert contrast wcag" },
  { id: "raster", name: "RASTER.TXT", group: "Images", panel: true, note: "Dither, pixelate, recolour for colour blindness, crop to a social preset and download, all from a local image.", keys: "image dither pixelate crop social favicon blind protan deutan tritan achromatopsia canvas compress" },
  { id: "studio", name: "STUDIO.TXT", group: "Text", panel: true, note: "A diff, a markdown scratchpad, a type scale with px and rem, paper sizes and a timecode.", keys: "diff markdown type scale px rem line height paper a4 letter timecode frames fps" },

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

const normalize = (value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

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
export function luckyTool(tools, random = Math.random) {
  if (!tools.length) return null;
  return tools[Math.floor(random() * tools.length)];
}

/**
 * What a paste or a drop is: the workbench looks at it and suggests the tool,
 * rather than asking a visitor to know which of them a colour is for.
 *
 * Nothing here guesses at a file's contents beyond its type, and a payload the
 * folder cannot use is a plain sentence rather than an error.
 */
export function routePayload({ text = "", files = [] } = {}) {
  if (files.length) {
    const type = files[0].type || "";
    if (type.startsWith("image/")) return { id: "raster", label: "Dither, crop or read the palette of this image" };
    if (type.startsWith("text/") || type === "application/json") return { id: "studio", label: "Diff, count or inspect this text" };
    return { id: null, label: "Audio and video are the next tools in this folder." };
  }

  const value = String(text || "").trim();
  if (!value) return null;
  if (/^#([0-9a-f]{3,8})$/i.test(value) || /^(rgba?|hsla?)\(/i.test(value)) {
    return { id: "atlas", label: "Read this colour, its tints and its contrast" };
  }
  if (/^[\[{][\s\S]*[\]}]$/.test(value)) return { id: "tooljson", label: "Format or validate this JSON" };
  if (/^\d{1,2}:\d{2}(:\d{2})?([:;.]\d{1,2})?$/.test(value)) return { id: "studio", label: "Read this as a timecode" };
  if (/^https?:\/\//i.test(value)) return { id: "tooldata", label: "Encode or decode this URL" };
  return { id: "studio", label: "Diff, count or inspect this text" };
}

// The workflows: three named chains, each one a click, each answer the same tool
// the visitor would have opened by hand.
export const WORKFLOWS = [
  ["workflow-dither", "Paste image → dither → download", "Drop a photograph, dither it, take the PNG."],
  ["workflow-palette", "Image → palette → contrast", "Read a photograph's palette, then how it reads on white."],
  ["workflow-type", "Pick px → rem → line height", "A type scale and the leading it wants."],
];
