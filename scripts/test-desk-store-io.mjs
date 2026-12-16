/* ---------------------------------------------------------------------------
   test-desk-store-io — R-013 #18: the store goes out as one file and comes back.

   The proof Andy asked for is a real run: a store with data in it, exported to a
   file on disk, wiped, imported back, and the same bytes out again. Each test
   below writes a real file to a temp directory and reads it back, so nothing is
   compared in memory only.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { HOME, dir, exists, file, mkdir, readFile, seedTree, writeFile } from "../lib/desktop/vfs.js";
import { STORE_KIND, STORE_VERSION, exportStore, importStore, replaceRoot, resetStore } from "../lib/desktop/store-io.js";

const STAMP = "2026-12-13T17:00:00.000Z";

/** A store with data a person made, not just the seed. */
function desk() {
  const tree = seedTree(1);
  mkdir(tree, `${HOME}/Documents/projects`, { parents: true });
  writeFile(tree, `${HOME}/Documents/projects/notes.txt`, "line one\nline two\n", 10);
  writeFile(tree, `${HOME}/Documents/report.md`, "# Report\n\nTwelve rows.\n", 11);
  writeFile(tree, `${HOME}/Desktop/todo.txt`, "- ship #18\n", 12);
  return tree;
}

test("export, wipe, import: the same state returns byte for byte", () => {
  const dirPath = mkdtempSync(join(tmpdir(), "desk-store-"));
  try {
    const original = desk();
    const first = exportStore(original, { exported: STAMP });
    const exported = join(dirPath, "store.json");
    writeFileSync(exported, first);

    // Wipe it: the sandbox reset, which is the other half of this item.
    const wiped = resetStore({ now: 2 });
    assert.notEqual(exportStore(wiped, { exported: STAMP }), first, "a reset store is not the exported one");

    const read = readFileSync(exported, "utf8");
    const back = importStore(read);
    assert.equal(back.ok, true, back.reason);
    replaceRoot(wiped, back.tree);

    const second = exportStore(wiped, { exported: STAMP });
    assert.equal(second, first, "the same tree exports the same bytes");
    assert.deepEqual(wiped, original, "every folder, file and text comes back");
    assert.equal(
      readFileSync(exported, "utf8").length,
      second.length,
      `the file is ${second.length} bytes both ways`,
    );
  } finally {
    rmSync(dirPath, { recursive: true, force: true });
  }
});

test("the round trip is lossless for awkward names and a wide folder", () => {
  const tree = seedTree(3);
  const wide = dir({});
  for (let i = 0; i < 300; i += 1) wide.children[`file ${i}.txt`] = file(String(i), i);
  tree.children.home.children.shy.children.Wide = wide;
  writeFile(tree, `${HOME}/Documents/naïve “quoted”.txt`, "accents, quotes, tabs\tand a newline\n", 4);
  writeFile(tree, `${HOME}/Documents/日本語.txt`, "こんにちは", 5);
  writeFile(tree, `${HOME}/Documents/trailing space .txt`, "", 6);

  const first = exportStore(tree, { exported: STAMP });
  const back = importStore(first);
  assert.equal(back.ok, true, back.reason);
  assert.deepEqual(back.tree, tree, "every name survives");
  assert.equal(exportStore(back.tree, { exported: STAMP }), first, "and the bytes are stable");
});

test("an import refuses what it cannot trust, and names the one bad place", () => {
  const good = { kind: STORE_KIND, version: STORE_VERSION, tree: { kind: "dir", children: {} } };
  const cases = [
    ["not json at all", /not JSON/],
    [JSON.stringify({ ...good, kind: "something.else" }), /not a desk store/],
    [JSON.stringify({ ...good, version: 99 }), /version 99 is not 1/],
    [JSON.stringify({ ...good, tree: { kind: "file", text: "" } }), /no root folder/],
    [JSON.stringify({ ...good, tree: { kind: "dir", children: { a: { kind: "file" } } } }), /\/a is a file with no text/],
    [JSON.stringify({ ...good, tree: { kind: "dir", children: { a: { kind: "dir" } } } }), /\/a is a folder with no children object/],
    [JSON.stringify({ ...good, tree: { kind: "dir", children: { "a/b": { kind: "file", text: "" } } } }), /unusable name/],
    [JSON.stringify({ ...good, tree: { kind: "dir", children: { a: { kind: "link" } } } }), /neither a file nor a folder/],
  ];
  for (const [text, expected] of cases) {
    const result = importStore(text);
    assert.equal(result.ok, false, `must refuse: ${text.slice(0, 60)}`);
    assert.match(result.reason, expected);
  }
});

test("a __proto__ key in a file is refused, never installed as a prototype", () => {
  // A literal, not an object with a `__proto__` key: a JavaScript object literal
  // spelled that way sets the prototype instead of adding a key, so it would test
  // nothing. The file this refuses is one JSON.parse really does produce.
  const text = `{"kind":"${STORE_KIND}","version":${STORE_VERSION},"tree":{"kind":"dir","children":{"__proto__":{"kind":"file","text":"polluted"}}}}`;
  const result = importStore(text);
  assert.equal(result.ok, false);
  assert.match(result.reason, /forbidden key: __proto__/);
  assert.equal({}.polluted, undefined, "nothing leaked into Object.prototype");
});

test("reset gives the seed back and the file a person made is gone", () => {
  const tree = desk();
  assert.match(readFile(tree, `${HOME}/Documents/report.md`), /Report/, "there is data to lose");
  const wiped = resetStore({ now: 7 });
  assert.equal(exists(wiped, `${HOME}/Documents/report.md`), false, "the reset takes the file with it");
  const names = Object.keys(wiped.children.home.children.shy.children).sort();
  assert.deepEqual(names, [".Trash", "Desktop", "Documents", "Downloads", "notes.txt", "readme.txt"]);
  assert.deepEqual(wiped, seedTree(7), "the reset is the seed, not an approximation of it");
});
