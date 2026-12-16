/* The station sign, as data. The sign is a wipe between two rows: one leaves
 * whole, the other arrives under a moving edge. These properties are what a
 * painter needs from signAt() so it can never draw an empty sign.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { signAt, HOLD, WIPE } from "../lib/room07/skills.js";

const ROWS = [
  ["KANDA", "23:40 · LAST TRAIN", "14°C · AQI 32"],
  ["KANDA", "00:06 · PLATFORM 3", "13°C · AQI 29"],
];
const period = HOLD + WIPE;

test("at every moment there is a row to draw, in full", () => {
  for (let ms = 0; ms < period * 12; ms += 25) {
    const f = signAt(ms / 1000, ROWS);
    assert.ok(Array.isArray(f.from) && f.from.length === 3, `t=${ms}ms: the leaving row exists`);
    assert.ok(Array.isArray(f.row) && f.row.length === 3, `t=${ms}ms: the arriving row exists`);
    assert.ok(f.from.every((cell) => typeof cell === "string" && cell.length), "every leaving cell is text");
    assert.ok(f.row.every((cell) => typeof cell === "string" && cell.length), "every arriving cell is text");
    assert.ok(f.mix >= 0 && f.mix <= 1, "the wipe stays inside 0..1");
    assert.ok(f.emission > 0.4 && f.emission <= 1, "the lamp never goes dark");
  }
});

test("a wipe has two different rows, and a hold has one", () => {
  const holding = signAt(HOLD * 0.5, ROWS);
  assert.equal(holding.changing, false);
  assert.deepEqual(holding.row, holding.from, "while holding, leaving and arriving are the same row");
  const wiping = signAt(HOLD + WIPE * 0.75, ROWS);
  assert.equal(wiping.changing, true);
  assert.notDeepEqual(wiping.row, wiping.from, "while wiping, the two rows differ");
});

test("both states are reachable, and they are the two rows", () => {
  const a = signAt(0.5, ROWS);
  const b = signAt(period + 0.5, ROWS);
  assert.deepEqual(a.row, ROWS[0]);
  assert.deepEqual(b.row, ROWS[1]);
  assert.notDeepEqual(a.row, b.row, "the two states differ");
});
