#!/usr/bin/env node
/* R-202: absorbed ascii-magic-art part applied to the Image Lab ASCII look. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ASCII_LOOKS, ASCII_LOOK_DEFAULT, asciiLook } from "../lib/ascii-look.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("vendored ascii-magic-art runtime is whole, pinned and MIT licensed", () => {
  const licence = readFileSync(join(ROOT, "vendor/ascii-magic-art/LICENSE"));
  assert.equal(createHash("sha256").update(licence).digest("hex"), "ab46447f1fe9f5e3c5f20367870a58997b2d0c85b2da34a877b4705196561a26");
  const provenance = read("vendor/ascii-magic-art/AVANTE-PROVENANCE.md");
  assert.match(provenance, /kailashsr38\/ascii-magic-art/);
  assert.match(provenance, /b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1/);
  assert.match(provenance, /MIT/);
  const runtime = read("vendor/ascii-magic-art/runtime/glyphs.js");
  assert.match(runtime, /export function restyle/);
});

test("asciiLook keeps the original frame and restyles through the vendor looks", () => {
  const frame = "ab\ncd";
  assert.equal(asciiLook(frame), frame);
  assert.equal(asciiLook(frame, "original"), frame);
  assert.equal(asciiLook("", "blocks"), "");
  const blocks = asciiLook(frame, "blocks");
  assert.notEqual(blocks, frame);
  assert.match(blocks, /[░▒▓█]/);
  assert.ok(ASCII_LOOKS.some((item) => item.id === "blocks"));
  assert.equal(ASCII_LOOK_DEFAULT, "original");
});

test("Image Lab ASCII tab calls the adapter and keeps its local-only copy", () => {
  const lab = read("components/ToolImageLab.js");
  assert.match(lab, /import \{ ASCII_LOOKS, asciiLook \} from "\.\.\/lib\/ascii-look"/);
  assert.match(lab, /setAscii\(asciiLook\(asciiArt\(/);
  assert.match(lab, /px-ascii-look/);
  assert.match(lab, /ASCII_LOOKS\.map/);
});
