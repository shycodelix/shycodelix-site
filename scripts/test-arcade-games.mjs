// R-013 #23: AVANTE_ARENA and LANE_CLASH each have a round with an end, a
// pause, a result plate and a saved record, at native device pixel ratio.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const arena = readFileSync("components/AvanteArena.js", "utf8");
const lane = readFileSync("components/LaneClash.js", "utf8");
const games = [["Arena", arena, /ROUND_MS = 30000/], ["Lane", lane, /ROUND_MS = 60000/]];

for (const [name, src, round] of games) {
  test(`${name}: clock, result plate and saved record`, () => {
    assert.match(src, round, "round length");
    assert.match(src, /elapsed >= ROUND_MS\) finish\(/, "time ends the round");
    assert.match(src, /applyResult\(readRecord\(/, "result updates the saved record");
    assert.match(src, /writeRecord\(/, "result writes the record");
    assert.match(src, /phase === "over" && \(/, "result plate renders on over");
    assert.match(src, /role="dialog" aria-modal="true"/, "pause/result is a dialog");
  });

  test(`${name}: P pauses and resumes without spending the clock`, () => {
    assert.match(src, /const \[paused, setPaused\] = useState\(false\)/);
    assert.match(src, /const togglePause = useCallback\(/);
    assert.match(src, /state\.startedAt \+= now - state\.pausedAt/);
    assert.match(src, /key === "p"|event\.key\.toLowerCase\(\) === "p"/);
    assert.match(src, /if \(state\.paused\) \{ last = now; return; \}/);
  });

  test(`${name}: native pixel ratio and no reduced-motion downgrade`, () => {
    assert.match(src, /window\.devicePixelRatio \|\| 1/);
    assert.ok(!/Math\.min\(2|prefers-reduced-motion|reducedMotion/.test(src));
  });
}
