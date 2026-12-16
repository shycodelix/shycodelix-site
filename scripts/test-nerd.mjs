/**
 * The nerd shelf, the PDF writer, the square, the stripe and the WAV, tested
 * without a browser.
 *
 * `lib/nerd.js`, `lib/pdf.js`, `lib/qr.js`, `lib/barcode.js`, `lib/subs.js` and
 * `lib/wav.js` are plain modules on purpose: a cipher, a schedule, an image's
 * opaque box, a page count, a Reed–Solomon block and a subtitle cue are
 * decisions, and a decision that cannot be tested is a decision nobody checked.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  alphaBounds,
  asciiArt,
  braille,
  bytes,
  caesar,
  describeCron,
  fitBox,
  fromMorse,
  jsonCheck,
  jwtParts,
  metaTags,
  morse,
  nato,
  nextRuns,
  parseCron,
  passwordStrength,
  rot13,
  statusText,
  vigenere,
  zoneTimes,
} from "../lib/nerd.js";
import { ean13, eanCheck } from "../lib/barcode.js";
import { imagesToPdf, pdfInfo } from "../lib/pdf.js";
import { MAX_BYTES, capacityFor, qrMatrix, qrSvg } from "../lib/qr.js";
import { FORMATS, fromMs, parseSubs, toAss, toMs, toPlain, toSrt, toVtt } from "../lib/subs.js";
import { encodeWav, normalise, peakOf, trimSamples } from "../lib/wav.js";

test("a Caesar shift moves the letters and leaves the rest alone", () => {
  assert.equal(caesar("Hello, World", 3), "Khoor, Zruog");
  assert.equal(caesar("Khoor, Zruog", 3, true), "Hello, World");
  assert.equal(caesar("abc", 0), "abc");
  assert.equal(caesar("abc", 26), "abc", "a full turn is no turn");
  assert.equal(caesar("abc", -1), "zab", "a negative shift is a shift the other way");
});

test("ROT13 is its own way back", () => {
  assert.equal(rot13("shy"), "ful");
  assert.equal(rot13(rot13("operations, production, content")), "operations, production, content");
});

test("a Vigenère advances its key on letters only", () => {
  assert.equal(vigenere("attack at dawn", "lemon"), "lxfopv ef rnhr");
  assert.equal(vigenere("lxfopv ef rnhr", "lemon", true), "attack at dawn");
  assert.equal(vigenere("attack", ""), "attack", "no key is no cipher");
});

test("Morse writes letters, words and its way back", () => {
  assert.equal(morse("sos"), "... --- ...");
  assert.equal(morse("hey you"), ".... . -.-- / -.-- --- ..-");
  assert.equal(fromMorse("... --- ..."), "sos");
  assert.equal(fromMorse(".... . -.-- / -.-- --- ..-"), "hey you");
  assert.equal(morse(""), "");
});

test("NATO and Braille spell the same line two ways", () => {
  assert.equal(nato("ab"), "Alfa Bravo");
  assert.equal(nato("a b"), "Alfa / Bravo");
  assert.equal(braille("ab1"), "⠁⠃⠼⠁", "a digit takes a number sign");
  assert.equal(braille("a b"), "⠁ ⠃");
});

test("a JWT is decoded, and a token that is not one says so", () => {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const token = `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: "1", exp: 1700000000 })}.signature`;
  const parts = jwtParts(token);
  assert.equal(parts.header.alg, "HS256");
  assert.equal(parts.payload.sub, "1");
  assert.equal(parts.signature, "signature");
  assert.ok(parts.exp instanceof Date);
  assert.equal(parts.exp.getUTCFullYear(), 2023);
  assert.throws(() => jwtParts(""), /Paste a token/);
  assert.throws(() => jwtParts("nope"), /three parts/);
});

test("a cron expression is read and its next runs are real ones", () => {
  assert.equal(describeCron("*/15 * * * *"), "Every 15 minutes");
  assert.equal(describeCron("0 * * * *"), "Every hour at minute 00");
  assert.equal(describeCron("30 9 * * 1"), "Monday at 09:30");
  assert.throws(() => parseCron("* * * *"), /five fields/);
  assert.throws(() => parseCron("99 * * * *"), /outside minute/);

  const from = new Date(2026, 0, 1, 12, 0, 0); // Thursday 1 January 2026, noon
  const runs = nextRuns("0 9 * * 1", from, 2);
  assert.equal(runs.length, 2);
  for (const run of runs) {
    assert.equal(run.getDay(), 1, "a Monday");
    assert.equal(run.getHours(), 9);
    assert.equal(run.getMinutes(), 0);
    assert.ok(run.getTime() > from.getTime(), "never in the past");
  }
  assert.equal(runs[0].getDate(), 5, "the first Monday after 1 January 2026");
});

test("a status is its family and its name", () => {
  assert.equal(statusText(404).text, "Not Found");
  assert.equal(statusText(418).family, "4xx");
  assert.equal(statusText(999), null);
});

test("meta tags carry the four things a share needs, escaped", () => {
  const tags = metaTags({ title: 'A "quoted" title', description: "One line", url: "https://example.com", image: "https://example.com/og.png" });
  assert.match(tags, /<meta property="og:title" content="A &quot;quoted&quot; title" \/>/);
  assert.match(tags, /og:description/);
  assert.match(tags, /rel="canonical"/);
  assert.match(tags, /twitter:card/);
  assert.equal(metaTags({}), "");
});

test("the same instant is written in every zone", () => {
  const date = new Date(Date.UTC(2026, 5, 1, 12, 0, 0));
  const zones = zoneTimes(date);
  assert.equal(zones.length, 10);
  assert.equal(zones.find((zone) => zone.zone === "UTC").time, "12:00");
  assert.equal(zones.find((zone) => zone.zone === "Asia/Manila").time, "20:00");
});

test("bytes and pictures are measured the way a person reads them", () => {
  assert.equal(bytes(0), "0 B");
  assert.equal(bytes(2048), "2.0 KB");
  assert.equal(bytes(1048576), "1.0 MB");

  const pixels = new Uint8ClampedArray(4 * 4 * 4);
  pixels[(2 * 4 + 1) * 4 + 3] = 255;
  assert.deepEqual(alphaBounds(pixels, 4, 4), { x: 1, y: 2, width: 1, height: 1 });
  assert.deepEqual(alphaBounds(new Uint8ClampedArray(4 * 4 * 4), 4, 4), { x: 0, y: 0, width: 4, height: 4 });
});

test("ASCII art follows pixel brightness and treats transparency as white", () => {
  const pixels = new Uint8ClampedArray([
    0, 0, 0, 255,
    255, 255, 255, 255,
    0, 0, 0, 0,
  ]);
  assert.equal(asciiArt(pixels, 3, 1), "@  ");
  assert.throws(() => asciiArt(new Uint8ClampedArray(0), 1, 1), /sample is incomplete/);
  assert.throws(() => asciiArt(new Uint8ClampedArray(4), 1, 1, "x"), /two brightness/);
});

test("a picture is fitted inside a box, or made to fill it", () => {
  const fitted = fitBox(200, 100, 100, 100, true);
  assert.equal(fitted.width, 100);
  assert.equal(fitted.drawWidth, 100);
  assert.equal(fitted.drawHeight, 50, "locked keeps the whole picture");

  const filled = fitBox(200, 100, 100, 100, false);
  assert.equal(filled.drawWidth, 200);
  assert.equal(filled.drawHeight, 100, "unlocked keeps the whole box");
});

test("a PDF is written and read back", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const written = imagesToPdf([{ width: 4, height: 2, data: jpeg }], { size: "a4", margin: 24 });
  const text = Buffer.from(written).toString("latin1");

  assert.equal(text.slice(0, 5), "%PDF-");
  assert.match(text, /\/Type \/Catalog/);
  assert.match(text, /\/Type \/Pages/);
  assert.match(text, /\/Filter \/DCTDecode/);
  assert.match(text, /startxref/);
  assert.match(text, /%%EOF/);

  const info = pdfInfo(written);
  assert.equal(info.version, "1.4");
  assert.equal(info.pages, 1);
  assert.equal(info.count, 1);
  assert.equal(info.encrypted, false);
  assert.throws(() => pdfInfo(written.subarray(5)), /not a PDF/);
  assert.throws(() => imagesToPdf([]), /no images/);
});

test("two pictures make two pages, numbered in order", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const written = imagesToPdf([
    { width: 4, height: 2, data: jpeg },
    { width: 2, height: 4, data: jpeg },
  ], { size: "letter" });
  const text = Buffer.from(written).toString("latin1");
  assert.equal((text.match(/\/Type \/Page /g) || []).length, 2);
  assert.equal(pdfInfo(written).pages, 2);
  assert.match(text, /\/Count 2/);
});


/* ---------- A block that has to hold ---------- */

test("JSON is read as it is typed, with a line to go to", () => {
  assert.equal(jsonCheck("").state, "empty");
  assert.equal(jsonCheck("   ").state, "empty");

  const good = jsonCheck('{"a": [1, 2]}');
  assert.equal(good.state, "ok");
  assert.deepEqual(good.value, { a: [1, 2] });

  const broken = jsonCheck('{\n  "a": 1,\n  "b": ,\n  "c": 2\n}');
  assert.equal(broken.state, "bad");
  assert.ok(broken.message.length > 0);
  assert.equal(broken.line, 3, "a runtime without position details still gets the bad line");
  assert.equal(broken.column, 8, "the fallback points to the unexpected comma");
});

test("a password is a score, its entropy and the reasons for both", () => {
  assert.equal(passwordStrength("").score, 0);
  assert.equal(passwordStrength("aaaaaaaaaaaaaaa").score, 0, "one character repeated is not a password");
  assert.ok(passwordStrength("password").score <= 1, "a word every list tries first cannot be strong");
  assert.ok(passwordStrength("qwertyuiop12").score <= 2, "a keyboard run is one long guess");

  const strong = passwordStrength("v3X!q7Lz#Rm2Tk9p");
  assert.ok(strong.score >= 3, `expected a strong result, got ${strong.score}`);
  assert.ok(strong.bits >= 60);
  assert.ok(strong.notes.length > 0);
  assert.ok(strong.quip.length > 0);

  assert.ok(passwordStrength("abcdefgh").bits < passwordStrength("abcdefghijklmnop").bits, "length adds bits");
});

/* ---------- The square ---------- */

test("a QR code is the size its version says, with its finders in the corners", () => {
  const small = qrMatrix("hello");
  assert.equal(small.version, 1);
  assert.equal(small.size, 21);
  assert.equal(small.bytes, 5);

  // The top-left finder: dark centre, a light ring, then the dark border.
  assert.equal(small.modules[0][0], true);
  assert.equal(small.modules[0][6], true);
  assert.equal(small.modules[1][0], true);
  assert.equal(small.modules[1][1], false);
  assert.equal(small.modules[3][3], true, "the middle of a finder is dark");
  assert.equal(small.modules[5][5], false, "the ring between the middle and the border is light");
  assert.equal(small.modules[7][0], false, "the separator under the finder is light");

  // The one module that is always dark, and the timing row that alternates.
  assert.equal(small.modules[small.size - 8][8], true);
  assert.equal(small.modules[6][8], true);
  assert.equal(small.modules[6][9], false);
});

test("a longer line takes a bigger square, and too long a line says so", () => {
  const medium = qrMatrix("x".repeat(100));
  assert.equal(medium.version, 6, "100 bytes is a version 6 square at level M");
  assert.equal(medium.size, 41);

  const wide = qrMatrix("y".repeat(200));
  assert.ok(wide.version >= 9);
  assert.equal(wide.size, wide.version * 4 + 17);

  assert.throws(() => qrMatrix("z".repeat(MAX_BYTES + 1)), /holds/);
  assert.equal(capacityFor(10), MAX_BYTES);
  assert.equal(capacityFor(1), 14, "14 bytes in the smallest square");
});

test("every square is the size it says, with its three finders where a reader looks", () => {
  // Three finders, so three corners of the grid are dark; the fourth is data and
  // may be either, which is why it is not asserted.
  for (const text of ["a", "shycodelix.vercel.app", "https://example.com/work/"]) {
    const { modules, size } = qrMatrix(text);
    assert.equal(modules.length, size);
    assert.equal(modules[0].length, size);
    for (const [y, x] of [[0, 0], [0, size - 1], [size - 1, 0]]) {
      assert.equal(modules[y][x], true);
    }
    const dark = modules.flat().filter(Boolean).length;
    assert.ok(dark > size * size * 0.3, "a square is neither blank nor solid");
    assert.ok(dark < size * size * 0.7, "a square is neither blank nor solid");
  }
});

test("the square can be written as an SVG as well as drawn", () => {
  const svg = qrSvg(qrMatrix("shy"), { scale: 4, quiet: 2 });
  assert.match(svg, /^<svg [^>]*width="100"/, "25 modules plus two of margin, four pixels each");
  assert.match(svg, /shape-rendering="crispEdges"/);
  assert.match(svg, /<path d="M/);
  assert.match(svg, /<\/svg>$/);
});

/* ---------- The stripe ---------- */

test("an EAN-13's check digit is arithmetic, not a guess", () => {
  assert.equal(eanCheck("400638133393"), 1);
  assert.throws(() => eanCheck("123"), /twelve digits/);

  const done = ean13("4006381333931");
  assert.equal(done.check, 1);
  assert.equal(done.bits.length, 95);
  assert.ok(done.bits.startsWith("101"));
  assert.ok(done.bits.endsWith("101"));
  assert.equal(done.bits.slice(45, 50), "01010", "the centre guard");
  assert.deepEqual(done.groups, ["4", "006381", "333931"]);
});

test("twelve digits are completed and a wrong check digit is refused", () => {
  assert.equal(ean13("400638133393").digits, "4006381333931", "the thirteenth is decided by the twelve");
  assert.throws(() => ean13("4006381333932"), /check digit is 1/);
  assert.throws(() => ean13("400638133393199"), /thirteen/);
  assert.throws(() => ean13("12"), /twelve or thirteen/);
});

/* ---------- Subtitles ---------- */

const SRT = [
  "1",
  "00:00:01,000 --> 00:00:03,500",
  "A cue is a timecode and a line.",
  "",
  "2",
  "00:00:04,000 --> 00:00:06,250",
  "<i>And a second one.</i>",
  "",
].join("\n");

test("a timecode is milliseconds, written three ways", () => {
  assert.equal(toMs("00:00:01,500"), 1500);
  assert.equal(toMs("00:00:01.500"), 1500);
  assert.equal(toMs("01:02.250"), 62250, "VTT drops the hours when they are zero");
  assert.equal(toMs("1:02:03"), 3723000);
  assert.equal(toMs("nope"), null);

  assert.equal(fromMs(1500), "00:00:01,500");
  assert.equal(fromMs(1500, "vtt"), "00:00:01.500");
  assert.equal(fromMs(1500, "ass"), "0:00:01.50");
  assert.equal(fromMs(3723000, "srt"), "01:02:03,000");
});

test("SRT is read, its tags dropped, and written back four ways", () => {
  const { format, cues } = parseSubs(SRT);
  assert.equal(format, "srt");
  assert.equal(cues.length, 2);
  assert.equal(cues[0].start, 1000);
  assert.equal(cues[0].end, 3500);
  assert.equal(cues[1].text, "And a second one.", "the markup is not the words");

  const vtt = toVtt(cues);
  assert.match(vtt, /^WEBVTT\n\n/);
  assert.match(vtt, /00:00:01\.000 --> 00:00:03\.500/);

  const srt = toSrt(cues);
  assert.match(srt, /^1\n00:00:01,000 --> 00:00:03,500\nA cue/);

  const ass = toAss(cues);
  assert.match(ass, /\[Script Info\]/);
  assert.match(ass, /Dialogue: 0,0:00:01\.00,0:00:03\.50,Default,,0,0,0,,A cue/);

  const plain = toPlain(cues);
  assert.match(plain, /00:00:01\.000 {2}A cue/);
  assert.equal(FORMATS.length, 4);
});

test("VTT and ASS are read the way they are written", () => {
  const vtt = parseSubs(`WEBVTT\n\n00:01.000 --> 00:02.000\nFrom a web file\n`);
  assert.equal(vtt.format, "vtt");
  assert.equal(vtt.cues[0].start, 1000);
  assert.equal(vtt.cues[0].text, "From a web file");

  const ass = parseSubs([
    "[Script Info]",
    "ScriptType: v4.00+",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    "Dialogue: 0,0:00:01.00,0:00:02.50,Default,,0,0,0,,{\\an8}A styled line",
  ].join("\n"));
  assert.equal(ass.format, "ass");
  assert.equal(ass.cues.length, 1);
  assert.equal(ass.cues[0].end, 2500);
  assert.equal(ass.cues[0].text, "A styled line", "the override block is furniture, not speech");

  assert.throws(() => parseSubs(""), /Paste a subtitle/);
  assert.throws(() => parseSubs("just words"), /No cues/);
});

/* ---------- A WAV ---------- */

test("a WAV is a header and the samples, and the header says what they are", () => {
  const wav = encodeWav([Float32Array.of(0, 0.5, -1, 1)], 8000);
  const view = new DataView(wav.buffer);
  const text = (at, length) => String.fromCharCode(...wav.subarray(at, at + length));

  assert.equal(wav.length, 44 + 8, "four samples of two bytes");
  assert.equal(text(0, 4), "RIFF");
  assert.equal(text(8, 4), "WAVE");
  assert.equal(text(12, 4), "fmt ");
  assert.equal(view.getUint16(20, true), 1, "PCM");
  assert.equal(view.getUint16(22, true), 1, "one channel");
  assert.equal(view.getUint32(24, true), 8000);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(view.getUint32(40, true), 8);
  assert.equal(view.getInt16(44, true), 0);
  assert.equal(view.getInt16(46, true), 16383, "half scale, rounded down by the writer");
  assert.equal(view.getInt16(48, true), -32768, "full negative scale is exact");
  assert.equal(view.getInt16(50, true), 32767);

  assert.throws(() => encodeWav([]), /no audio/);
});

test("a trim is the samples between two times, with the fades asked for", () => {
  const data = Float32Array.of(0, 1, 1, 1, 1, 0);
  assert.deepEqual([...trimSamples(data, 4, { start: 0.25, end: 1.25 })], [1, 1, 1, 1]);
  assert.deepEqual([...trimSamples(data, 4, { start: 0.25 })], [1, 1, 1, 1, 0], "no end means the end");

  const faded = trimSamples(Float32Array.of(1, 1, 1, 1), 4, { fadeIn: 0.5 });
  assert.deepEqual([...faded], [0, 1, 1, 1], "a fade in starts at nothing and reaches the sample");

  const out = trimSamples(Float32Array.of(1, 1, 1, 1), 4, { fadeOut: 0.5 });
  assert.deepEqual([...out], [1, 1, 1, 0], "a fade out ends at nothing");

  assert.ok(Math.abs(peakOf(Float32Array.of(0.2, -0.6, 0.1)) - 0.6) < 1e-6);
  const level = normalise(Float32Array.of(0.5, -0.25));
  assert.ok(Math.abs(level[0] - 0.98) < 1e-6);
  assert.ok(Math.abs(level[1] + 0.49) < 1e-6);
  assert.deepEqual([...normalise(Float32Array.of(0, 0))], [0, 0], "silence stays silence rather than dividing by nothing");
});
