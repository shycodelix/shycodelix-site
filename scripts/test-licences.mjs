import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  KIND_ORDER,
  LICENCE_STATEMENT,
  allText,
  badgeFor,
  disallowed,
  filterLicences,
  groupLicences,
  rowText,
} from "../packages/avante-engine/src/licences.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(process.env.LICENCES_FILE || join(ROOT, "licenses.json"), "utf8"));
const entries = data.entries;

test("every entry has the fields the panel draws", () => {
  for (const entry of entries) {
    for (const field of ["id", "name", "kind", "licence", "licenceUrl", "source", "copyright", "added"]) {
      assert.ok(entry[field], `${entry.id || "?"} is missing ${field}`);
    }
    assert.ok(KIND_ORDER.includes(entry.kind), `${entry.id} has kind ${entry.kind}`);
  }
});

test("ids are unique", () => {
  assert.equal(new Set(entries.map((e) => e.id)).size, entries.length);
});

test("nothing on the list is outside the allowed set", () => {
  assert.deepEqual(disallowed(entries, data.allowed), []);
});

test("groups follow the fixed order and hide empty categories", () => {
  const groups = groupLicences(entries);
  const order = groups.map((g) => KIND_ORDER.indexOf(g.kind));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(groups.every((g) => g.entries.length > 0));
});

test("the filter matches name and licence, and ignores case", () => {
  assert.ok(filterLicences(entries, "OFL").length >= 1);
  assert.equal(filterLicences(entries, "ofl").length, filterLicences(entries, "OFL").length);
  assert.equal(filterLicences(entries, "zzzz-not-here").length, 0);
  assert.equal(filterLicences(entries, "   ").length, entries.length);
});

test("copy-all text names every entry and leads with the statement", () => {
  const text = allText(entries);
  assert.ok(text.startsWith(LICENCE_STATEMENT));
  for (const entry of entries) assert.ok(text.includes(entry.name), `${entry.name} missing from copy-all`);
});

test("a row copies the licence, the copyright and a link", () => {
  const row = rowText(entries[0]);
  assert.ok(row.includes(entries[0].licence));
  assert.ok(row.includes(entries[0].copyright));
  assert.ok(row.includes(entries[0].source));
});

test("badges speak plainly and never invent a licence", () => {
  assert.equal(badgeFor("CC0-1.0"), "Public domain");
  assert.equal(badgeFor("OFL-1.1"), "Open font");
  assert.equal(badgeFor("GPL-3.0"), "Unlisted");
});

test("the engine's allowed list matches the licence file's", () => {
  const allowed = new Set(data.allowed);
  for (const licence of ["MIT", "Apache-2.0", "ISC", "CC0-1.0", "CC-BY-4.0", "OFL-1.1"]) {
    assert.ok(allowed.has(licence), `${licence} should be allowed`);
  }
  for (const licence of ["GPL-3.0", "CC-BY-NC-4.0", "Proprietary"]) {
    assert.ok(!allowed.has(licence), `${licence} must not be allowed`);
  }
});
