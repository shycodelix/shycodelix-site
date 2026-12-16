import test from "node:test";
import assert from "node:assert/strict";
import {
  DESKTOP_LOCAL_KEYS,
  isDesktopLayout,
  isStringArray,
  readStoredJson,
  resetDesktopSession,
  sanitizeDesktopLayout,
  writeStoredJson,
} from "../lib/storage.js";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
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


test("a layout with one bad window keeps the good ones, once each, capped", () => {
  const good = { id: "about", x: 12, y: 24 };
  const kept = sanitizeDesktopLayout({
    wins: [good, { id: "tools", x: "far", y: 0 }, { ...good, x: 99 }, null, { id: "snake", x: 1, y: 2, hid: true }],
  });
  assert.deepEqual(kept?.map((row) => row.id), ["about", "snake"]);
  assert.equal(kept?.[0].x, 12, "the first window with an id wins");
  assert.equal(sanitizeDesktopLayout([]), null);
  assert.equal(sanitizeDesktopLayout({ wins: "none" }), null);
  const many = { wins: Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, x: i, y: i })) };
  assert.equal(sanitizeDesktopLayout(many)?.length, 24);
});

test("resetting the desktop session clears its keys and keeps the scores", () => {
  const local = memoryStorage({
    "shycodelix.desktop": "{broken",
    "shycodelix.wallpaper": "grid",
    "shycodelix.snake.best.normal": "120",
    "shycodelix.achievements.v1": "{}",
  });
  const session = memoryStorage({ welcomed: "1", "shycodelix.skipboot": "1", other: "kept" });
  const cleared = resetDesktopSession(local, session);
  assert.equal(cleared, DESKTOP_LOCAL_KEYS.length + 3);
  assert.equal(local.getItem("shycodelix.desktop"), null);
  assert.equal(local.getItem("shycodelix.wallpaper"), null);
  assert.equal(local.getItem("shycodelix.snake.best.normal"), "120");
  assert.equal(local.getItem("shycodelix.achievements.v1"), "{}");
  assert.equal(session.getItem("welcomed"), null);
  assert.equal(session.getItem("other"), "kept");
});

test("resetting with storage blocked or missing never throws", () => {
  const blocked = { getItem() { return null; }, setItem() {}, removeItem() { throw new Error("blocked"); } };
  assert.doesNotThrow(() => resetDesktopSession(blocked, null));
  assert.equal(resetDesktopSession(null, null), 0);
});
