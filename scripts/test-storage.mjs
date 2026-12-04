import test from "node:test";
import assert from "node:assert/strict";
import { isDesktopLayout, isStringArray, readStoredJson, writeStoredJson } from "../lib/storage.js";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, value); },
    values,
  };
}

test("stored JSON is parsed only when it matches its schema", () => {
  const store = memoryStorage({ recent: '["studio", "tooljson"]', bad: "{broken" });
  assert.deepEqual(readStoredJson("recent", [], isStringArray, store), ["studio", "tooljson"]);
  assert.deepEqual(readStoredJson("bad", ["fallback"], isStringArray, store), ["fallback"]);
  assert.deepEqual(readStoredJson("missing", [], isStringArray, store), []);
  assert.deepEqual(readStoredJson("recent", [], (value) => value === null, store), []);
});

test("writes use the read schema and report unavailable storage", () => {
  const store = memoryStorage();
  assert.equal(writeStoredJson("recent", ["studio"], isStringArray, store), true);
  assert.equal(store.values.get("recent"), '["studio"]');
  assert.equal(writeStoredJson("recent", [1], isStringArray, store), false);
  assert.equal(writeStoredJson("recent", ["studio"], isStringArray, null), false);
  assert.equal(readStoredJson("recent", [], isStringArray, null).length, 0);
});

test("saved desktop layouts reject malformed rows but accept legacy optional fields", () => {
  assert.equal(isDesktopLayout({ wins: [{ id: "about", x: 12, y: 24 }] }), true);
  assert.equal(isDesktopLayout({ wins: [{ id: "about", x: Infinity, y: 24 }] }), false);
  assert.equal(isDesktopLayout({ wins: [{ id: "about", x: 12, y: 24, hid: "yes" }] }), false);
  assert.equal(isDesktopLayout({ wins: [null] }), false);
  assert.equal(isDesktopLayout([]), false);
});

test("cyclic values and quota failures do not overwrite saved data", () => {
  const store = memoryStorage({ recent: '["kept"]' });
  const cyclic = {};
  cyclic.self = cyclic;
  assert.equal(writeStoredJson("recent", cyclic, (value) => value === cyclic, store), false);
  assert.equal(store.values.get("recent"), '["kept"]');
});

test("storage exceptions fall back instead of taking down the UI", () => {
  const blocked = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("quota"); },
  };
  assert.deepEqual(readStoredJson("recent", [], isStringArray, blocked), []);
  assert.equal(writeStoredJson("recent", ["studio"], isStringArray, blocked), false);
});
