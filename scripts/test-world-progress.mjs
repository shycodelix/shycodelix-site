/* ---------------------------------------------------------------------------
   test-world-progress — Phase 3 feature 7: local high scores.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { MAX_SCORES, NAME_MAX, cleanName, createBoard, qualifies, addScore, topScore, saveBoard, loadBoard } from "../lib/world/progress.js";

const fill = (board, scores) => scores.reduce((b, s, i) => addScore(b, `P${i}`, s).board, board);

test("INV1 — always sorted high → low, never longer than the cap", () => {
  fc.assert(
    fc.property(fc.array(fc.integer({ min: 0, max: 100000 }), { minLength: 0, maxLength: 40 }), (scores) => {
      const board = fill(createBoard(), scores);
      assert.ok(board.scores.length <= MAX_SCORES, "within the cap");
      for (let i = 1; i < board.scores.length; i += 1) {
        assert.ok(board.scores[i - 1].score >= board.scores[i].score, "sorted descending");
      }
    }),
    { numRuns: 150 },
  );
});

test("INV2 — qualifies iff not full or beats the lowest; a reject changes nothing", () => {
  const board = fill(createBoard(), [50, 40, 30, 20, 10, 9, 8, 7, 6, 5]); // full (10)
  assert.equal(board.scores.length, MAX_SCORES);
  assert.equal(qualifies(board, 4), false, "below the lowest, no");
  const rejected = addScore(board, "LOW", 4);
  assert.equal(rejected.rank, null, "no rank");
  assert.deepEqual(rejected.board, board, "board unchanged");
  assert.equal(qualifies(board, 5), false, "equal to the lowest is not beating it");
  assert.ok(qualifies(board, 6), "just above the lowest, yes");
  assert.ok(qualifies(board, 25), "well above the lowest, yes");
  const added = addScore(board, "mid", 25);
  assert.ok(added.rank >= 1 && added.rank <= MAX_SCORES, `got rank ${added.rank}`);
  assert.equal(added.board.scores.length, MAX_SCORES, "still capped");
  assert.equal(topScore(added.board), 50);
});

test("INV3 — names are cleaned: trimmed, capped, upper, never empty", () => {
  assert.equal(cleanName("  andy "), "ANDY");
  assert.equal(cleanName(""), "AAA");
  assert.equal(cleanName(null), "AAA");
  assert.equal(cleanName("a".repeat(50)).length, NAME_MAX, "capped length");
  assert.ok(!/[\u0000-\u001f]/.test(cleanName("bad\u0007name")), "control chars stripped");
  fc.assert(
    fc.property(fc.string(), (s) => {
      const n = cleanName(s);
      assert.ok(n.length >= 1 && n.length <= NAME_MAX, "length in range");
      assert.equal(n, n.toUpperCase(), "upper-cased");
    }),
    { numRuns: 100 },
  );
});

test("INV4 — round-trips through save/load; a bad version is refused", () => {
  const board = fill(createBoard(), [100, 90, 80]);
  const back = loadBoard(saveBoard(board));
  assert.deepEqual(back.scores, board.scores, "same scores after a round-trip");
  assert.throws(() => loadBoard(JSON.stringify({ v: 2, scores: [] })), /not a v1 blob/);
  assert.throws(() => loadBoard(JSON.stringify({ v: 1 })), /not a v1 blob/);
  // load also re-sorts and cleans a tampered blob
  const messy = loadBoard(JSON.stringify({ v: 1, scores: [{ name: " x ", score: 5 }, { name: "y", score: 9 }, { name: "z", score: "bad" }] }));
  assert.deepEqual(messy.scores.map((s) => s.score), [9, 5], "non-numeric dropped, sorted");
  assert.equal(messy.scores[1].name, "X", "names cleaned on load");
});

test("INV5 — add is deterministic and does not mutate input", () => {
  const board = fill(createBoard(), [10, 20]);
  const frozen = JSON.stringify(board);
  assert.deepEqual(addScore(board, "AA", 15), addScore(board, "AA", 15));
  assert.equal(JSON.stringify(board), frozen, "input untouched");
});
