// R-013 #24: local high scores with a name prompt.
import test from "node:test";
import assert from "node:assert/strict";
import { addScore, readScores, readAll, cleanName, clearScores, SCORES_KEY, MAX_SCORES } from "../lib/avante/highscores.js";

function store() {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), dump: () => map };
}

test("a name is trimmed, uppercased and capped at 12 characters", () => {
  assert.equal(cleanName("  shy "), "SHY");
  assert.equal(cleanName("  a very long player name "), "A VERY LONG");
  assert.equal(cleanName(""), "PLAYER");
  assert.equal(cleanName(null), "PLAYER");
});

test("scores stay sorted, keep five and survive a JSON round trip", () => {
  const s = store();
  for (const [name, score] of [["a", 3], ["b", 9], ["c", 1], ["d", 7], ["e", 5], ["f", 11]]) addScore("arena", { name, score }, s, 100 + score);
  const rows = readScores("arena", s);
  assert.equal(rows.length, MAX_SCORES);
  assert.deepEqual(rows.map((r) => r.score), [11, 9, 7, 5, 3]);
  assert.equal(JSON.parse(s.dump().get(SCORES_KEY)).arena.length, 5);
});

test("zero, negative and nonsense scores do not enter the board", () => {
  const s = store();
  addScore("clash", { name: "x", score: 0 }, s);
  addScore("clash", { name: "x", score: -4 }, s);
  addScore("clash", { name: "x", score: "nope" }, s);
  assert.deepEqual(readScores("clash", s), []);
});

test("bad stored JSON, wrong game and wrong shapes are ignored without throwing", () => {
  const s = store();
  s.setItem(SCORES_KEY, "{not json");
  assert.deepEqual(readAll(s), {});
  s.setItem(SCORES_KEY, JSON.stringify({ arena: [{ name: "ok", score: 4 }, { name: "bad", score: "x" }, null], unknown: [1] }));
  assert.deepEqual(readScores("arena", s).map((r) => [r.name, r.score]), [["OK", 4]]);
  assert.deepEqual(readScores("wangan", s), []);
});

test("clearing one board keeps the other games", () => {
  const s = store();
  addScore("arena", { name: "a", score: 2 }, s);
  addScore("wangan", { name: "w", score: 5 }, s);
  clearScores("arena", s);
  assert.deepEqual(readScores("arena", s), []);
  assert.equal(readScores("wangan", s)[0].score, 5);
});
