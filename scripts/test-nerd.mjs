/**
 * The nerd shelf and the PDF writer, tested without a browser.
 *
 * `lib/nerd.js` and `lib/pdf.js` are plain modules on purpose: a cipher, a
 * schedule, an image's opaque box and a page count are decisions, and a decision
 * that cannot be tested is a decision nobody has checked.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  alphaBounds,
  braille,
  bytes,
  caesar,
  describeCron,
  fitBox,
  fromMorse,
  jwtParts,
  metaTags,
  morse,
  nato,
  nextRuns,
  parseCron,
  rot13,
  statusText,
  vigenere,
  zoneTimes,
} from "../lib/nerd.js";
import { imagesToPdf, pdfInfo } from "../lib/pdf.js";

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
