/* ---------------------------------------------------------------------------
   test-desk-filework — R-013 #17's drop and its Quick Look.

   The gesture itself is a browser event and this machine has no browser, so
   the test holds the rules the handlers call: what a drop may do, what it must
   refuse and leave alone, and that a Quick Look of an image returns the stored
   bytes rather than a resampled copy.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";

import { HOME, dir, file, move, readFile, seedTree } from "../lib/desktop/vfs.js";
import { DRAG_TYPE, dropTargetPath, quickLook } from "../lib/desktop/filework.js";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function desk(extra = {}) {
  return dir({
    home: dir({
      shy: dir({
        Documents: dir({ "note.txt": file("hello", 7), "hero.png": file(PNG, 8) }),
        Desktop: dir(),
        Downloads: dir(),
        ".Trash": dir(),
        ...extra,
      }),
    }),
  });
}

test("a drop into another folder moves the file and keeps its text", () => {
  const tree = desk();
  const target = dropTargetPath(tree, { from: `${HOME}/Documents/note.txt`, at: `${HOME}/Desktop` });
  assert.deepEqual(target, { ok: true, path: `${HOME}/Desktop/note.txt` });
  move(tree, `${HOME}/Documents/note.txt`, target.path);
  assert.equal(readFile(tree, `${HOME}/Desktop/note.txt`), "hello");
});

test("a drop back into its own folder does nothing", () => {
  const tree = desk();
  const result = dropTargetPath(tree, { from: `${HOME}/Documents/note.txt`, at: `${HOME}/Documents` });
  assert.equal(result.ok, false);
  assert.match(result.reason, /already in this folder/);
  assert.equal(readFile(tree, `${HOME}/Documents/note.txt`), "hello");
});

test("a folder dropped into one of its own children is refused", () => {
  const tree = desk({ Sub: dir() });
  const result = dropTargetPath(tree, { from: `${HOME}/Sub`, at: `${HOME}/Sub` });
  assert.equal(result.ok, false);
  assert.match(result.reason, /into itself/);
});

test("a drop onto a name already taken is refused, and the file stays put", () => {
  const tree = desk({ Desktop: dir({ "note.txt": file("other", 9) }) });
  const result = dropTargetPath(tree, { from: `${HOME}/Documents/note.txt`, at: `${HOME}/Desktop` });
  assert.equal(result.ok, false);
  assert.match(result.reason, /file exists/);
  assert.equal(readFile(tree, `${HOME}/Documents/note.txt`), "hello");
  assert.equal(readFile(tree, `${HOME}/Desktop/note.txt`), "other");
});

test("a drop with nothing dragged, or onto a file, is refused by name", () => {
  const tree = desk();
  assert.match(dropTargetPath(tree, { at: `${HOME}/Desktop` }).reason, /nothing to drop/);
  assert.match(dropTargetPath(tree, { from: `${HOME}/Documents/note.txt` }).reason, /nowhere to drop/);
  assert.match(
    dropTargetPath(tree, { from: `${HOME}/Documents/hero.png`, at: `${HOME}/Documents/note.txt` }).reason,
    /not a folder/,
  );
  assert.match(dropTargetPath(tree, { from: `${HOME}/Documents/gone.txt`, at: `${HOME}/Desktop` }).reason, /no such file/);
});

test("Quick Look returns the stored image bytes, never a resampled copy", () => {
  const tree = desk();
  const look = quickLook(tree, `${HOME}/Documents/hero.png`);
  assert.equal(look.kind, "image");
  assert.equal(look.src, PNG, "the data URL is handed back byte for byte");
  assert.equal(look.name, "hero.png");
});

test("Quick Look reads text, a folder's count, and a path that is gone", () => {
  const tree = desk();
  assert.deepEqual(quickLook(tree, `${HOME}/Documents/note.txt`), { kind: "text", name: "note.txt", src: "", text: "hello", count: 0 });
  assert.equal(quickLook(tree, HOME).kind, "folder");
  assert.equal(quickLook(tree, HOME).count, 4);
  assert.equal(quickLook(tree, `${HOME}/Documents/missing.txt`).kind, "missing");
  assert.equal(quickLook(tree, null).kind, "missing");
});

test("the drag payload names one path, and the seeded desk drops between its folders", () => {
  assert.equal(DRAG_TYPE, "text/x-shy-path");
  const tree = seedTree(0);
  const result = dropTargetPath(tree, { from: `${HOME}/readme.txt`, at: `${HOME}/Downloads` });
  assert.equal(result.ok, true, result.reason);
});
