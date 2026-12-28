/* The file index, as data. Two properties matter more than the ranking: every
 * indexed path is inside the home root, and a name of `..` never escapes it.
 * Both are proven here, including over random trees.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { HOME, dir, file, mkdir, writeFile, seedTree } from "../lib/desktop/vfs.js";
import { INDEX_CAP, createHomeIndex, homeIndex, inside, isName, normalise, scoreFile, searchIndex } from "../lib/desktop/fileindex.js";

test("every indexed path is inside the home root", () => {
  const tree = seedTree(1);
  mkdir(tree, `${HOME}/Documents/deep/deeper`, { parents: true });
  writeFile(tree, `${HOME}/Documents/deep/deeper/target.txt`, "x");
  const index = homeIndex(tree);
  assert.ok(index.rows.length >= 8, "the seed tree is indexed");
  for (const row of index.rows) {
    assert.ok(inside(row.path, HOME), `${row.path} is inside ${HOME}`);
    assert.ok(row.path.startsWith(`${HOME}/`), `${row.path} names the home folder`);
    assert.ok(isName(row.name), `${row.path} has a safe name`);
    assert.equal(index.capped, false, "a small tree is not capped");
  }
});

test("a name of .. or . or one with a slash never escapes the root", () => {
  // A tree built by hand, the way a corrupt store could arrive: the children map
  // holds the names a person cannot type. The index must refuse all of them.
  const tree = dir({
    home: dir({
      shy: dir({
        "..": dir({ secret: file("no") }),
        ".": file("no"),
        "a/b": file("no"),
        ok: file("yes"),
      }),
    }),
  });
  const index = homeIndex(tree, { root: "/home/shy" });
  const names = index.rows.map((row) => row.name);
  assert.deepEqual(names, ["ok"], "only the safe name is indexed");
  for (const row of index.rows) assert.ok(inside(row.path, "/home/shy"), `${row.path} stays inside`);
  assert.equal(normalise("/home/shy/../.."), "/", "normalise climbs, and stops at the root");
  assert.equal(inside("/home/shy/../secret", "/home/shy"), false, "a climbing path is outside");
  assert.equal(inside("/home/shyx", "/home/shy"), false, "a shared prefix is not inside");
});

test("random trees: the index is always a subset of the root, and the cap holds", () => {
  const names = ["a", "b", "notes.txt", "Reports", "x y", "café", "Deep", "z.txt"];
  const treeOf = (spec) => {
    const tree = dir({});
    const make = (node, depth) => {
      for (const entry of spec) {
        if (entry.kind === "dir" && depth < 3) {
          node.children[entry.name] = dir({});
          make(node.children[entry.name], depth + 1);
        } else if (depth < 3) {
          node.children[entry.name] = file("x");
        }
      }
    };
    make(tree, 0);
    return tree;
  };
  fc.assert(
    fc.property(
      fc.array(fc.record({ name: fc.constantFrom(...names), kind: fc.constantFrom("dir", "file") }), { maxLength: 8 }),
      fc.integer({ min: 1, max: 40 }),
      (spec, cap) => {
        const index = homeIndex(treeOf(spec), { root: "/", cap });
        assert.ok(index.rows.length <= cap, "never more rows than the cap");
        for (const row of index.rows) {
          assert.ok(inside(row.path, "/"), `${row.path} is inside the root`);
          assert.ok(isName(row.name));
        }
        const paths = new Set(index.rows.map((row) => row.path));
        assert.equal(paths.size, index.rows.length, "no path is indexed twice");
      },
    ),
    { numRuns: 120 },
  );
});

test("the cap is 50k rows and it says when it stopped", () => {
  assert.equal(INDEX_CAP, 50000);
  const wide = dir({});
  const home = dir({});
  wide.children.home = home;
  const shy = dir({});
  home.children.shy = shy;
  for (let i = 0; i < 30; i += 1) shy.children[`f${i}.txt`] = file("x");
  const small = homeIndex(wide, { root: "/home/shy", cap: 10 });
  assert.equal(small.rows.length, 10);
  assert.equal(small.capped, true, "a capped walk says so");
  const whole = homeIndex(wide, { root: "/home/shy", cap: 100 });
  assert.equal(whole.rows.length, 30);
  assert.equal(whole.capped, false);
});

test("ranking: name before path, prefix before substring", () => {
  const index = homeIndex(seedTree(1));
  const rows = [
    { path: `${HOME}/Documents/notes/old.md`, name: "old.md" },
    { path: `${HOME}/Documents/older-notes.txt`, name: "older-notes.txt" },
    { path: `${HOME}/notes.txt`, name: "notes.txt" },
    { path: `${HOME}/Documents/annotations.md`, name: "annotations.md" },
  ];
  const ranked = searchIndex({ rows }, "no", 4).map((row) => row.name);
  // notes.txt is a name prefix; older-notes.txt and annotations.md both only
  // contain the query, so the shorter path wins that tie; old.md is a path hit.
  assert.deepEqual(ranked, ["notes.txt", "annotations.md", "older-notes.txt", "old.md"], "prefix on the name first");
  assert.ok(scoreFile({ name: "a", path: "/a" }, "a") > scoreFile({ name: "ba", path: "/ba" }, "a"), "exact beats prefix");
  assert.ok(scoreFile({ name: "ab", path: "/ab" }, "a") > scoreFile({ name: "ba", path: "/ba" }, "a"), "prefix beats substring");
  assert.equal(scoreFile({ name: "x", path: "/x" }, "qq"), 0, "a miss scores nothing");
  assert.deepEqual(searchIndex({ rows: [] }, "x"), []);
  assert.ok(index.rows.length > 0);
});

test("one worker: two calls while the first runs answer one walk", async () => {
  const tree = seedTree(2);
  const worker = createHomeIndex({ tree });
  const [a, b] = await Promise.all([worker.index(), worker.index()]);
  assert.equal(a, b, "both callers get the same index object");
  const again = await worker.index();
  assert.equal(again, a, "a built index is answered without a second walk");
  const other = seedTree(3);
  const fresh = createHomeIndex({ tree, get: () => other });
  const next = await fresh.index();
  assert.notEqual(next, a, "a new tree is a new index");
  assert.equal(worker.peek(), a);
});
