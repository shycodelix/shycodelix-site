import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import * as media from "../packages/avante-engine/src/media-compute.js";
import { recorded } from "../packages/avante-engine/scripts/vendor-media.mjs";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "packages/avante-engine");
const read = (path) => readFileSync(join(packageRoot, path), "utf8");

/** The canonical bytes: the vendored file minus the header this repo adds. */
function canonical(path, marker) {
  const text = read(path);
  const at = text.indexOf(marker);
  assert.ok(at >= 0, `${path} lost its vendor header, so it can no longer be checked`);
  return text.slice(at + marker.length);
}

const JS_MARKER = "   --------------------------------------------------------------------------- */\n\n";
const TYPES_MARKER = "// Vendored from the Avante SDK `types/media-compute.d.ts`. See ../VENDOR.md.\n";

test("the vendored media module is byte-identical to the revision VENDOR.md names", () => {
  const expected = recorded();
  assert.ok(expected.commit, "VENDOR.md records no commit");
  const js = createHash("sha256").update(canonical("src/media-compute.js", JS_MARKER)).digest("hex");
  const types = createHash("sha256").update(canonical("src/media-compute.d.ts", TYPES_MARKER)).digest("hex");
  assert.equal(js, expected.js, "src/media-compute.js was edited by hand or not re-vendored");
  assert.equal(types, expected.types, "src/media-compute.d.ts was edited by hand or not re-vendored");
});

test("the vendored copy exports what a surface is allowed to call", () => {
  for (const name of [
    "clipContext",
    "scoreWindow",
    "scoreWindows",
    "captionLines",
    "captionSrt",
    "captionBox",
    "reframeCrops",
    "snapToCut",
    "mapPool",
    "MediaCompute",
  ]) {
    assert.ok(name in media, `${name} is missing from the vendored copy`);
  }
});

test("the vendored copy still answers the golden vector", () => {
  // The same numbers `avante` pins in Rust and TypeScript. A copy that drifts
  // refuses to load a score anyone published.
  const score = media.scoreWindow({
    start: 0,
    end: 30,
    speech: [{ start: 0, end: 30 }],
    words: [
      { text: "why", start: 0, end: 0.3 },
      { text: "does", start: 0.3, end: 0.6 },
      { text: "this", start: 0.6, end: 0.9 },
      { text: "haha", start: 0.9, end: 1.2 },
    ],
    nicheKeywords: ["this"],
    peakDb: -10,
  });
  assert.equal(score.total, 62);
  assert.equal(score.hook, 75);
  assert.equal(score.hookLine, "why does this haha…");
});

test("a 9:16 crop of a 16:9 source keeps the source's full height", () => {
  const [rect] = media.reframeCrops({ width: 3840, height: 2160 }, "9:16");
  assert.equal(rect.height, 2160);
  assert.equal(rect.width, 1215);
});
