// Sticky sensitivity, read back the way a reopen does it: write through the one
// settings module into a store, then read a fresh store from that same key.
import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, SETTINGS_KEY, readSettings, writeSettings } from "../lib/openworld/settings.js";

const store = () => {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
};

test("sensitivity survives a reopen", () => {
  const disk = store();
  writeSettings({ ...DEFAULT_SETTINGS, sensitivity: 1.7 }, disk);
  assert.ok(disk.getItem(SETTINGS_KEY), "nothing was written to the settings key");
  const reopened = readSettings(disk);
  assert.equal(reopened.sensitivity, 1.7, "the sensitivity came back different after a reopen");
});

test("a nonsense stored value falls back instead of breaking the look", () => {
  const disk = store();
  disk.setItem(SETTINGS_KEY, JSON.stringify({ sensitivity: "very fast" }));
  const reopened = readSettings(disk);
  assert.equal(typeof reopened.sensitivity, "number");
  assert.ok(reopened.sensitivity > 0 && reopened.sensitivity <= 4, `sensitivity came back as ${reopened.sensitivity}`);
});
