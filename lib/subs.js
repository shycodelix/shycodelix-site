/* ---------------------------------------------------------------------------
 * Subtitles: three formats in, four out.
 *
 * A cue is `{ start, end, text }` in milliseconds, which is the one shape that
 * survives a conversion. SRT and VTT are the same file with a different header
 * and a different separator for the milliseconds; ASS keeps its cues on one line
 * with eight fields of furniture in front of the words. Nothing here reads a
 * binary format, and nothing leaves the tab.
 * --------------------------------------------------------------------------- */

const pad = (value, length = 2) => String(Math.max(0, Math.floor(value))).padStart(length, "0");

/** `00:01:02,500` or `01:02.500` or `0:00:01.5` as milliseconds. */
export function toMs(stamp) {
  const text = String(stamp || "").trim().replace(",", ".");
  const match = text.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (!match) return null;
  const [, hours, minutes, seconds] = match;
  return Math.round(((Number(hours || 0) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000);
}

/** Milliseconds as SRT's `00:01:02,500` (or VTT's dot, or ASS's two decimals). */
export function fromMs(ms, style = "srt") {
  const total = Math.max(0, Number(ms) || 0);
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = Math.round(total % 1000);
  if (style === "ass") return `${hours}:${pad(minutes)}:${pad(seconds)}.${pad(Math.floor(millis / 10))}`;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}${style === "vtt" ? "." : ","}${pad(millis, 3)}`;
}

/** Strip the tags a subtitle line carries rather than says. */
const plain = (line) => String(line)
  .replace(/\{[^}]*\}/g, "")
  .replace(/<\/?[^>]+>/g, "")
  .replace(/\r/g, "")
  .trim();

/**
 * What a file is, and its cues. A block with a timing line is a cue; the lines
 * after it are its words. ASS keeps its cues on `Dialogue:` lines instead.
 */
export function parseSubs(text) {
  const source = String(text || "").replace(/\r\n?/g, "\n");
  if (!source.trim()) throw new Error("Paste a subtitle file first.");

  if (/^\s*\[Script Info\]/i.test(source) || /^\s*Dialogue\s*:/im.test(source)) {
    const cues = [];
    for (const line of source.split("\n")) {
      const match = line.match(/^\s*Dialogue\s*:\s*(.*)$/i);
      if (!match) continue;
      const fields = match[1].split(",");
      if (fields.length < 10) continue;
      const start = toMs(fields[1]);
      const end = toMs(fields[2]);
      if (start === null || end === null) continue;
      cues.push({ start, end, text: plain(fields.slice(9).join(",")) });
    }
    if (!cues.length) throw new Error("That looks like ASS, but no Dialogue line could be read.");
    return { format: "ass", cues };
  }

  const format = /^\s*WEBVTT/i.test(source) ? "vtt" : "srt";
  const blocks = source.split(/\n{2,}/);
  const cues = [];
  for (const block of blocks) {
    const lines = block.split("\n").filter((line) => line.trim() !== "");
    if (!lines.length) continue;
    const arrow = lines.findIndex((line) => line.includes("-->"));
    if (arrow < 0) continue;
    const [from, to] = lines[arrow].split("-->");
    const start = toMs(from);
    const end = toMs((to || "").trim().split(/\s+/)[0]);
    if (start === null || end === null) continue;
    const words = lines.slice(arrow + 1).map(plain).filter(Boolean).join("\n");
    cues.push({ start, end, text: words });
  }
  if (!cues.length) throw new Error("No cues found. A cue is a timecode with an arrow and a line under it.");
  return { format, cues };
}

/** SRT: a number, the range, the words, a blank line. */
export function toSrt(cues) {
  return `${(cues || []).map((cue, index) => [
    String(index + 1),
    `${fromMs(cue.start, "srt")} --> ${fromMs(cue.end, "srt")}`,
    cue.text,
  ].join("\n")).join("\n\n")}\n`;
}

/** VTT: the same, behind a header, with a dot before the milliseconds. */
export function toVtt(cues) {
  return `WEBVTT\n\n${(cues || []).map((cue) => [
    `${fromMs(cue.start, "vtt")} --> ${fromMs(cue.end, "vtt")}`,
    cue.text,
  ].join("\n")).join("\n\n")}\n`;
}

/** ASS: one style, then one line per cue with nine fields in front of the words. */
export function toAss(cues) {
  const head = [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1920",
    "PlayResY: 1080",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Default,Arial,64,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,60,60,60,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  const body = (cues || []).map((cue) => (
    `Dialogue: 0,${fromMs(cue.start, "ass")},${fromMs(cue.end, "ass")},Default,,0,0,0,,${String(cue.text).replace(/\n/g, "\\N")}`
  ));
  return `${[...head, ...body].join("\n")}\n`;
}

/** Just the words, one cue per paragraph, with its time above it. */
export function toPlain(cues) {
  return `${(cues || []).map((cue) => `${fromMs(cue.start, "vtt")}  ${cue.text}`).join("\n")}\n`;
}

export const FORMATS = [
  ["srt", "SRT", toSrt],
  ["vtt", "VTT", toVtt],
  ["ass", "ASS", toAss],
  ["plain", "Plain text", toPlain],
];
