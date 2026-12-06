import test from "node:test";
import assert from "node:assert/strict";
import { fuzzyScore, rankEntries } from "../lib/fuzzy.js";

test("an empty query matches everything equally", () => {
  assert.equal(fuzzyScore("", "AVANTE_ARENA.EXE"), 0);
  assert.equal(fuzzyScore("   ", "anything"), 0);
});

test("a prefix beats a mid-string hit", () => {
  const prefix = fuzzyScore("ava", "AVANTE_STUDIO.EXE");
  const middle = fuzzyScore("ava", "MY_AVATAR.EXE");
  assert.ok(prefix !== null && middle !== null);
  assert.ok(prefix > middle, `prefix ${prefix} should outrank middle ${middle}`);
});

test("matching is case-insensitive and tolerates separators", () => {
  assert.ok(fuzzyScore("arena", "AVANTE_ARENA.EXE") !== null);
  assert.ok(fuzzyScore("ARENA", "avante_arena.exe") !== null);
  assert.ok(fuzzyScore("avante arena", "AVANTE_ARENA.EXE") !== null);
});

test("a subsequence in order matches, characters out of order do not", () => {
  assert.ok(fuzzyScore("lncl", "LANE_CLASH.EXE") !== null);
  assert.equal(fuzzyScore("clashlane", "LANE_CLASH.EXE"), null);
});

test("no match is null, not zero", () => {
  assert.equal(fuzzyScore("zzz", "AVANTE_ARENA.EXE"), null);
  // "arenax" would match: the x in ".exe" is a legal final character of a
  // subsequence. A letter the haystack simply does not have is the real miss.
  assert.equal(fuzzyScore("arenaz", "ARENA.EXE"), null);
});

test("word starts score above the middle of a word", () => {
  const wordStart = fuzzyScore("s", "SKULLMUG_TV.EXE");
  const middle = fuzzyScore("s", "AVANTES.EXE");
  assert.ok(wordStart > middle, `word start ${wordStart} should beat middle ${middle}`);
});

test("ranking keeps the windows a visitor means and drops the rest", () => {
  const entries = [
    { label: "AVANTE_ARENA.EXE" },
    { label: "AVANTE_STUDIO.EXE" },
    { label: "LANE_CLASH.EXE" },
    { label: "Creator room · walk the district" },
    { label: "TOOLS" },
  ];
  const ranked = rankEntries(entries, "avante").map((entry) => entry.label);
  assert.deepEqual(ranked, ["AVANTE_ARENA.EXE", "AVANTE_STUDIO.EXE"]);

  const room = rankEntries(entries, "room").map((entry) => entry.label);
  assert.deepEqual(room, ["Creator room · walk the district"]);

  const nothing = rankEntries(entries, "qqqq");
  assert.deepEqual(nothing, []);
});
