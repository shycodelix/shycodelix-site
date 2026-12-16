// R-013 #4: mobile first. Every R-013 capture set starts with 390 wide and
// only then 1440, and the PNG header proves the file really has that width.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const DIR = new URL("../qa/captures/r013/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("manifest.json", DIR), "utf8"));

function pngSize(file) {
  const bytes = readFileSync(new URL(file, DIR));
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG", `${file} is a PNG`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test("every capture set is listed at 390 before 1440", () => {
  const first = new Map();
  manifest.captures.forEach((entry, index) => {
    if (!first.has(entry.page)) first.set(entry.page, { index, width: entry.width });
  });
  assert.ok(first.size > 0, "at least one captured page");
  for (const [page, info] of first) {
    assert.equal(info.width, 390, `${page} starts at 390`);
    const second = manifest.captures.findIndex((entry, index) => index > info.index && entry.page === page && entry.width === 1440);
    assert.ok(second > info.index, `${page} has a 1440 capture after its 390`);
  }
});

test("the PNG headers match the manifest sizes", () => {
  for (const entry of manifest.captures) {
    const size = pngSize(entry.file);
    assert.equal(size.width, entry.width, `${entry.file} width`);
    assert.equal(size.height, entry.height, `${entry.file} height`);
  }
});
