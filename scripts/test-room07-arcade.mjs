/* The room's PC: three games, and the invariants the brief names.
   Run: node --test scripts/test-room07-arcade.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { readFileSync } from "node:fs";
import {
  GAMES, createGame, stepGame, actionGame, settled, seedFor, gameById,
  rotateCells, lockPiece, RACER, STACK, SHOOTER,
} from "../lib/room07/arcade.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("three games, each with a title, a blurb, a machine and its own key", () => {
  assert.equal(GAMES.length >= 3, true, "at least three games");
  assert.equal(new Set(GAMES.map((g) => g.id)).size, GAMES.length, "no two games share an id");
  assert.equal(new Set(GAMES.map((g) => g.key)).size, GAMES.length, "no two games share a key");
  for (const game of GAMES) {
    assert.ok(game.title.length > 2, `${game.id} has a title`);
    assert.ok(game.blurb.length > 10, `${game.id} says what it is`);
    assert.ok(["C-64", "MEGA", "CRT"].includes(game.machine), `${game.id} runs on one of the room's three machines`);
    assert.ok(createGame(game.id, 1, 0), `${game.id} builds a run`);
  }
  assert.equal(gameById("nope"), null);
});

test("a run starts ready, and only a started run moves", () => {
  fc.assert(
    fc.property(fc.constantFrom(...GAMES.map((g) => g.id)), (id) => {
      const fresh = createGame(id, 42, 0);
      assert.equal(fresh.status, "ready", `${id} waits for start`);
      assert.equal(fresh.score, 0);
      const still = stepGame(fresh, 0.016, {});
      assert.equal(still, fresh, "stepping a run that has not started returns the same state");
      const live = actionGame(fresh, "start");
      assert.equal(live.status, "playing", `${id} starts`);
    }),
    { numRuns: GAMES.length * 20 },
  );
});

test("pause freezes the run and resume picks it up where it stopped", () => {
  fc.assert(
    fc.property(fc.constantFrom(...GAMES.map((g) => g.id)), (id) => {
      let s = actionGame(createGame(id, 7, 0), "start");
      for (let i = 0; i < 30; i += 1) s = stepGame(s, 0.016, {});
      const paused = actionGame(s, "pause");
      assert.equal(paused.status, "paused");
      let idle = paused;
      for (let i = 0; i < 30; i += 1) idle = stepGame(idle, 0.016, {});
      assert.equal(idle, paused, `${id}: a paused run does not advance`);
      const back = actionGame(paused, "resume");
      assert.equal(back.status, "playing");
      assert.equal(back.t, paused.t, "the clock resumes where it stopped");
    }),
    { numRuns: GAMES.length * 10 },
  );
});

test("restart is a fresh run of the same game, and the best is kept", () => {
  fc.assert(
    fc.property(fc.constantFrom(...GAMES.map((g) => g.id)), fc.integer({ min: 0, max: 5000 }), (id, best) => {
      let s = actionGame(createGame(id, 11, best), "start");
      for (let i = 0; i < 40; i += 1) s = stepGame(s, 0.016, {});
      const again = actionGame(s, "restart");
      assert.equal(again.status, "ready", `${id} restarts to ready`);
      assert.equal(again.score, 0, `${id} restarts at zero`);
      assert.equal(again.seed, s.seed, `${id} keeps its seed, so a run can be replayed`);
      assert.ok(again.best >= Math.round(best), `${id} never loses a best`);
    }),
    { numRuns: GAMES.length * 20 },
  );
});

test("the score never falls while a run is playing", () => {
  for (const { id } of GAMES) {
    let s = actionGame(createGame(id, 3, 0), "start");
    let last = s.score;
    for (let i = 0; i < 900 && s.status === "playing"; i += 1) {
      s = stepGame(s, 0.016, {});
      assert.ok(s.score >= last, `${id}: score went from ${last} to ${s.score}`);
      last = s.score;
    }
  }
});

test("the racer: traffic ends the run, the lane never leaves the road", () => {
  let s = actionGame(createGame("racer", 1, 0), "start");
  // No input at all: the traffic comes to the reader.
  for (let i = 0; i < 60 * 120 && s.status === "playing"; i += 1) s = stepGame(s, 1 / 60, {});
  assert.equal(s.status, "lost", "staying still in one lane is not a way to survive");
  assert.ok(s.score > 0, "the run scored distance before it ended");

  fc.assert(
    fc.property(fc.integer({ min: -40, max: 40 }), (taps) => {
      let run = actionGame(createGame("racer", 5, 0), "start");
      for (let i = 0; i < Math.abs(taps); i += 1) run = actionGame(run, taps > 0 ? "right" : "left");
      assert.ok(run.lane >= 0 && run.lane <= RACER.lanes - 1, "the car stays in a lane");
    }),
    { numRuns: 100 },
  );
});

test("the stacker: a rotation is four turns back to itself, and the grid never grows", () => {
  const piece = { cells: [[0, 0], [0, 1], [1, 1], [2, 1]], w: 3 };
  let cells = piece.cells;
  for (let turn = 0; turn < 4; turn += 1) cells = rotateCells(cells, piece.w);
  assert.deepEqual(cells, piece.cells, "four quarter turns are the piece again");

  let s = actionGame(createGame("stack", 9, 0), "start");
  for (let i = 0; i < 600; i += 1) {
    s = stepGame(s, 0.016, {});
    s = actionGame(s, "drop");
    assert.equal(s.grid.length, STACK.rows, "the stack is always the height of the screen");
    assert.equal(s.grid.every((row) => row.length === STACK.cols), true, "and always ten columns");
  }
});

test("the stacker clears a full row and scores the clear", () => {
  let s = actionGame(createGame("stack", 4, 0), "start");
  // Nine columns filled on the floor: one block from a clear. The piece is put
  // on the floor, in the gap, so lockPiece runs the same path a real drop does.
  s = {
    ...s,
    grid: s.grid.map((row, y) => (y === STACK.rows - 1 ? row.map((cell, x) => (x === 0 ? 0 : 1)) : row)),
    piece: { cells: [[0, 0]], w: 1, x: 0, y: STACK.rows - 1, rot: 0 },
  };
  const before = s.lines;
  const locked = lockPiece(s);
  assert.equal(locked.lines, before + 1, "one row cleared");
  assert.ok(locked.score >= 100, "and it scored the clear");
  assert.equal(locked.grid[STACK.rows - 1].some(Boolean), false, "the cleared row is empty");
});

test("the shooter: fire is a bullet, a hit scores, three waves is the win", () => {
  let s = actionGame(createGame("shooter", 2, 0), "start");
  s = actionGame(s, "fire");
  assert.equal(s.bullets.length, 1, "a shot is a bullet");
  assert.ok(s.fireIn > 0, "and the gun needs a moment before the next one");

  // One alien left, one bullet under it: a hit scores, and the wave ends with
  // the next one starting at full strength.
  const one = {
    ...s,
    aliens: s.aliens.map((a, i) => ({ ...a, alive: i === 0 })),
    bullets: [{ x: s.aliens[0].x, y: s.aliens[0].y + 0.2 }],
  };
  const after = stepGame(one, 0.016);
  assert.ok(after.score > one.score, "a hit scores");
  assert.equal(after.wave, 2, "and the next wave starts");
  assert.equal(after.aliens.filter((a) => a.alive).length, SHOOTER.cols * SHOOTER.rows, "the wave is whole again");

  // The last wave, cleared, is the win.
  const won = stepGame({ ...one, wave: SHOOTER.waves }, 0.016);
  assert.equal(won.status, "won", "clearing the last wave wins");
  assert.ok(won.lives >= 1, "with the lives it had left");
});

test("a settled run reports a score once, and only then", () => {
  fc.assert(
    fc.property(fc.constantFrom(...GAMES.map((g) => g.id)), (id) => {
      const fresh = createGame(id, 21, 3);
      assert.equal(settled(fresh), null, `${id}: a fresh run has no result`);
      const playing = actionGame(fresh, "start");
      assert.equal(settled(playing), null, `${id}: a live run has no result`);
    }),
    { numRuns: GAMES.length * 10 },
  );
  const ended = { ...createGame("racer", 1, 5), status: "lost", score: 42 };
  assert.deepEqual(settled(ended), { id: "racer", score: 42, won: false, best: 42 });
});

test("a seed that is not a number still gives a run", () => {
  fc.assert(
    fc.property(fc.anything(), (junk) => {
      const seed = seedFor(junk);
      assert.ok(Number.isInteger(seed) && seed >= 0);
    }),
    { numRuns: 100, examples: [[{ toString: {} }]] },
  );
});

/* ---------- the invariants the brief names, as source and data ---------- */

test("closing a game returns to the room at the same spot", () => {
  const room = read("components/room07/Room07.js");
  // The PC's exit is the room's own close(), which clears panels only.
  assert.match(room, /<Arcade onExit=\{close\}[^>]* \/>/);
  const closeBody = room.slice(room.indexOf("const close = () =>"), room.indexOf("const { ready"));
  assert.ok(!/walkRef/.test(closeBody), "closing a panel never touches the walk");
  assert.ok(!/target:/.test(closeBody), "and never re-targets the camera");
});

test("the room keeps drawing while the PC is on", () => {
  const room = read("components/room07/Room07.js");
  // The frame loop has no early return on the mode, so the scene renders behind
  // the panel: the games add a second, small canvas rather than replacing it.
  // The slice ends at the last statement inside tick, not at the first
  // `requestAnimationFrame(tick)` — that one is tick's own first line.
  const tick = room.slice(room.indexOf("function tick(now)"), room.indexOf("if (frame === 3)"));
  assert.ok(!/mode === "console"\)\s*return/.test(tick), "the room does not stop for the games");
  assert.ok(tick.includes("renderer.render(scene, camera)"), "and still draws the scene every frame");
  const arcade = read("components/room07/Arcade.js");
  assert.match(arcade, /width=\{W\} height=\{H\}/, "the game screen is its own small canvas");
  assert.match(arcade, /const W = 240;/, "240 px wide: cheap enough to sit over a live scene");
  // The run is published at most four times a second, not once a frame.
  assert.match(arcade, /since >= 0\.25/, "the panel re-renders on a clock, not per frame");
});

test("the PC is one object in the room, and the games are inside it", () => {
  const room = read("components/room07/Room07.js");
  assert.match(room, /mode === "console" \? <Arcade/, "the console opens the PC");
  assert.equal((room.match(/<Arcade/g) || []).length, 1, "one PC, mounted once");
  const arcade = read("components/room07/Arcade.js");
  assert.match(arcade, /localStorage/, "the best score is kept");
  assert.match(arcade, /Back to the room/, "and there is a way back at any time");
  assert.match(arcade, /MengTo\/Skills \(MIT\)/, "the room's own credit stays");
  assert.match(arcade, /href="\/os\/desktop"/, "and the monitor reaches the desk in one hop");
  assert.ok(!/href="\/os"/.test(arcade), "/os would be a redirect hop, not a link");
});

test("every control on the PC is a 44 px target and has a key", () => {
  const css = read("components/room07/Room07.module.css");
  const rule = css.slice(css.indexOf(".control {"), css.indexOf("}", css.indexOf(".control {")));
  assert.match(rule, /min-height:\s*44px/);
  assert.match(rule, /min-width:\s*44px/);
  const arcade = read("components/room07/Arcade.js");
  for (const key of ["ArrowLeft", "ArrowRight", "Enter", "Escape"]) {
    assert.ok(arcade.includes(key), `${key} reaches the PC`);
  }
  assert.ok(!/prefers-reduced-motion|matchMedia/.test(arcade), "motion is never reduced");
});
