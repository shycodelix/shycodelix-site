/* The tools the desk rebuilds from jellykit, as pure functions.

   Jellykit advertises 548 tools across 12 categories. Six of them are worth
   having inside this desktop: they are text in, answer out, they need no file
   upload, and they are things a person writing or checking a page actually
   reaches for. The rest (PDF, image, video, ZIP) are file pipelines that exist
   elsewhere and would arrive here as a worse copy, so they were rejected — see
   the report.

   Every function is pure, tested by `check:desktop`, and returns plain data. */

import { contrastRatio, parseColor } from "./contrast.js";

export const TOOL_LIST = [
  { id: "words", name: "Word count", from: "Word / Character Counter", hint: "Words, characters, sentences, reading time" },
  { id: "json", name: "JSON", from: "JSON Formatter", hint: "Format, validate, minify" },
  { id: "base64", name: "Base64", from: "Base64 Encoder / Decoder", hint: "Text to Base64 and back" },
  { id: "time", name: "Time", from: "Timestamp Converter", hint: "Epoch, ISO 8601, local" },
  { id: "ids", name: "IDs", from: "UUID + Password Generator", hint: "UUID v4, passwords with entropy" },
  { id: "contrast", name: "Contrast", from: "Contrast Checker", hint: "WCAG ratio between two colours" },
];

export function wordCount(text) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const characters = [...text].length;
  const charactersNoSpaces = [...text.replace(/\s/g, "")].length;
  const sentences = trimmed ? (trimmed.match(/[.!?]+(?:\s|$)/g) || []).length || 1 : 0;
  const paragraphs = trimmed ? trimmed.split(/\n{2,}/).filter((block) => block.trim()).length : 0;
  const minutes = words / 220;
  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    reading: words === 0 ? "0 min" : minutes < 1 ? `${Math.max(1, Math.round(minutes * 60))} s` : `${Math.round(minutes)} min`,
  };
}

export function formatJson(text, indent = 2) {
  if (!text.trim()) return { ok: true, value: "" };
  try {
    return { ok: true, value: JSON.stringify(JSON.parse(text), null, indent) };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

export function minifyJson(text) {
  if (!text.trim()) return { ok: true, value: "" };
  try {
    return { ok: true, value: JSON.stringify(JSON.parse(text)) };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

/* UTF-8 safe: btoa alone breaks on anything outside Latin-1. */
export function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function fromBase64(value) {
  try {
    const binary = atob(value.trim());
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return { ok: true, value: new TextDecoder().decode(bytes) };
  } catch (error) {
    return { ok: false, error: "Not valid Base64" };
  }
}

export function convertTime(input, now = new Date()) {
  const raw = String(input).trim();
  if (!raw) {
    return { epoch: Math.floor(now.getTime() / 1000), iso: now.toISOString(), local: now.toString() };
  }
  if (/^\d+$/.test(raw)) {
    const value = Number(raw);
    // Ten digits is seconds, thirteen is milliseconds; both are accepted.
    const date = new Date(raw.length >= 13 ? value : value * 1000);
    if (Number.isNaN(date.getTime())) return null;
    return { epoch: Math.floor(date.getTime() / 1000), iso: date.toISOString(), local: date.toString() };
  }
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return { epoch: Math.floor(date.getTime() / 1000), iso: date.toISOString(), local: date.toString() };
}

export function uuid(cryptoImpl = globalThis.crypto) {
  if (!cryptoImpl || typeof cryptoImpl.randomUUID !== "function") return null;
  return cryptoImpl.randomUUID();
}

const ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%^&*-_=+";

export function password(length = 20, random = Math.random) {
  const size = Math.max(8, Math.min(128, Math.round(length)));
  let out = "";
  for (let i = 0; i < size; i += 1) out += ALPHABET[Math.floor(random() * ALPHABET.length)];
  const bits = size * Math.log2(ALPHABET.length);
  return { value: out, bits: Math.round(bits), strength: bits >= 100 ? "strong" : bits >= 60 ? "fair" : "weak" };
}

export function checkContrast(foreground, background) {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg) return { ok: false, error: "Use #rgb, #rrggbb or rgb(r g b)" };
  const ratio = contrastRatio(fg, bg);
  return {
    ok: true,
    ratio: Number(ratio.toFixed(2)),
    aa: ratio >= 4.5,
    aaa: ratio >= 7,
    largeAA: ratio >= 3,
  };
}
