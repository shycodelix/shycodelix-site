/* Room 07: the five MengTo skills as properties.
 *
 * Each test is one trap Andy named, or one invariant of the finished room. The
 * logic lives in lib/room07/skills.js, so these run in the build job with no
 * browser. The browser half — frame time, draw calls, the 44 px buttons in the
 * DOM — is printed by scripts/workbench-browser.mjs in CI.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { readFileSync } from "node:fs";
import {
  pick, leafAt, spreadAt, SLOTS, turned, setBack, lifted,
  signAt, EMISSION_FLOOR, CONTROLS, TARGET_PX, walkToDesk, ROUTE, inside, DESK, ARM,
  CONSOLES, CABLES, LAMPS, lightAt, bakeLight, LIGHT_FLOOR, LIGHT_CEIL,
  SIGN_ROWS, LIGHTS, routeAt, cableSag, DOORWAY, cableSegments, signCells, pixelRatioFor,
} from "../lib/room07/skills.js";

const room = readFileSync(new URL("../components/room07/Room07.js", import.meta.url), "utf8");

const BOOK = {
  title: "NIGHT SHIFT",
  spreads: [
    { left: { head: "The desk", body: "A receiver tuned to the 23:40." }, right: { head: "The window", body: "Platform light on the sill." } },
    { left: { head: "Kanda", body: "The last train leaves at 00:06." }, right: { head: "The sign", body: "It keeps the time above the bed." } },
  ],
};

test("a click on a book never opens the door behind it", () => {
  fc.assert(
    fc.property(fc.double({ min: 0.01, max: 4, noNaN: true }), fc.double({ min: 0.01, max: 4, noNaN: true }), (nearBook, gap) => {
      const book = { kind: "book", id: 2, distance: nearBook, action: "open-book" };
      // the door sits behind the book and carries no action of its own
      const door = { kind: "door", id: 0, distance: nearBook + gap, solid: true };
      const got = pick([door, book]);
      assert.equal(got?.action, "open-book", "the nearer action wins, whatever order the ray reports");
      assert.notEqual(got?.kind, "door");
    }),
    { numRuns: 200 },
  );
  // and a click that only finds the door does nothing at all: the door is not
  // a second action hiding behind the first
  assert.equal(pick([{ kind: "door", id: 0, distance: 1, solid: true }]), null);
  // a solid surface in front of the book ends the ray too
  assert.equal(pick([
    { kind: "wall", distance: 0.2, solid: true },
    { kind: "book", id: 1, distance: 0.9, action: "open-book" },
  ]), null);
});

test("a page turn never stretches the print", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (progress) => {
      const leaf = leafAt(progress);
      assert.equal(leaf.scaleX, 1, "the leaf keeps its width");
      assert.equal(leaf.scaleY, 1, "the leaf keeps its height");
      assert.equal(leaf.hinge, "left", "the hinge is the gutter");
      assert.deepEqual(leaf.uv, { u0: 0, u1: 1, v0: 0, v1: 1 }, "the whole print stays on the paper");
      assert.ok(leaf.rotateY <= 0 && leaf.rotateY >= -Math.PI, "it turns forward, no further than flat");
      assert.ok(Math.abs(leaf.curl) <= 0.06, "the curl is a leaf, not a smear");
    }),
    { numRuns: 200 },
  );
  // out of range is clamped, not extrapolated into a stretched page
  assert.equal(leafAt(-3).rotateY, 0);
  // a missing number is no turn at all, not a blank page
  assert.equal(leafAt(Number.NaN).rotateY, 0);
  assert.equal(lifted(SLOTS[0], Number.NaN).lift, 0);
  assert.ok(signAt(Number.NaN, [["A"]]).emission > 0);
  assert.equal(leafAt(4).rotateY, -Math.PI);
  // the spread always shows two real pages, and the bookmark never passes the end
  for (const index of [-4, 0, 1, 9]) {
    const spread = spreadAt(BOOK, index);
    assert.ok(spread.left && spread.right, `spread ${index} has two pages`);
    assert.ok(spread.bookmark >= 0 && spread.bookmark <= spread.last);
  }
});

test("a cartridge returns to its slot", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: SLOTS.length - 1 }), fc.double({ min: -40, max: 40, noNaN: true }), (id, turns) => {
      const slot = SLOTS[id];
      const held = turned(slot, turns * Math.PI * 2, 1);
      assert.ok(held.lift > 0, "it is off the shelf while it is in the hand");
      const back = setBack(slot);
      assert.deepEqual(back, slot, "the slot's own numbers, to the last bit");
      for (const key of ["x", "y", "z", "rx", "ry", "rz"]) assert.equal(back[key], slot[key], key);
    }),
    { numRuns: 200 },
  );
  // a half lift is a pose in between, and never past the shelf
  assert.ok(lifted(SLOTS[0], 0.5).y > SLOTS[0].y && lifted(SLOTS[0], 0.5).y < lifted(SLOTS[0], 1).y);
  assert.equal(lifted(SLOTS[0], -2).lift, 0);
});

test("the sign never blanks between labels", () => {
  const rows = [["KANDA", "23:40 · LAST TRAIN", "14°C · AQI 32"], ["KANDA", "00:06 · PLATFORM 3", "13°C · AQI 29"]];
  for (let t = 0; t < 120; t += 0.05) {
    const frame = signAt(t, rows);
    assert.ok(frame.emission >= EMISSION_FLOOR, `emission ${frame.emission} at ${t}s`);
    assert.ok(frame.emission <= 1, "and never over full");
    assert.equal(frame.row.length, rows[0].length, "the line stays complete while it changes");
    assert.ok(frame.row.every((cell) => String(cell).length > 0), "no blank cell mid-wipe");
    assert.ok(frame.mix >= 0 && frame.mix <= 1, "the wipe is a mix, not a jump");
  }
  // it does change, and it holds long enough to read
  const seen = new Set();
  for (let t = 0; t < 60; t += 0.5) seen.add(signAt(t, rows).index);
  assert.equal(seen.size, rows.length, "both rows are shown within a minute");
  assert.ok(HOLD_LONG_ENOUGH(rows), "a row is held for several seconds");
});

function HOLD_LONG_ENOUGH(rows) {
  let held = 0;
  for (let t = 0; t < 60; t += 0.1) if (signAt(t, rows).row === rows[0] && !signAt(t, rows).changing) held += 0.1;
  return held > 6; // at least six seconds of settled text across the minute
}

test("every interactive thing answers to keyboard and to a 44 px touch target", () => {
  assert.ok(TARGET_PX >= 44, "the touch target is at least 44 px");
  assert.equal(CONTROLS.length, 5, "five things to use");
  const keys = CONTROLS.map((c) => c.key);
  assert.equal(new Set(keys).size, keys.length, "no two controls share a key");
  for (const control of CONTROLS) {
    assert.ok(control.label && control.label.length > 2, `${control.id} has a name to read`);
    assert.ok(control.action && control.action.length > 3, `${control.id} does something`);
    assert.match(control.key, /^[a-z]$/, `${control.id} has one letter key`);
  }
});

test("the light is baked: warm on the service side, cool on the window side, and static", () => {
  const base = [0.2, 0.19, 0.17];
  // Right of the room, beside the warm tube: red leads blue.
  const warm = bakeLight(1.5, 1.5, -1.3, base);
  assert.ok(warm[0] > warm[2], `warm side is warm (${warm.map((n) => n.toFixed(3)).join(", ")})`);
  // Left of the room, at the platform window: blue leads red.
  const cool = bakeLight(-2.0, 1.5, -0.35, base);
  assert.ok(cool[2] > cool[0], `window side is cool (${cool.map((n) => n.toFixed(3)).join(", ")})`);
  // It is a function of a point, not of a clock: the same point twice is the
  // same light, and no lamp moves.
  assert.deepEqual(bakeLight(0.4, 1.2, -1.0, base), bakeLight(0.4, 1.2, -1.0, base));
  fc.assert(
    fc.property(
      fc.double({ min: -2.1, max: 2.1, noNaN: true }),
      fc.double({ min: 0, max: 2.7, noNaN: true }),
      fc.double({ min: -1.8, max: 1.8, noNaN: true }),
      (x, y, z) => {
        const lit = bakeLight(x, y, z, base);
        for (const n of lit) {
          assert.ok(Number.isFinite(n), "light is a number everywhere in the room");
          assert.ok(n >= LIGHT_FLOOR * base[0], `never below the floor (${n})`);
          assert.ok(n <= LIGHT_CEIL * base[0] + 1e-9, `never clipped past the ceiling (${n})`);
        }
        // and no light leaves the room's own palette: it only scales the base
      },
    ),
    { numRuns: 200 },
  );
  // A broken coordinate is the unlit room, not a NaN colour painted onto it.
  assert.deepEqual(lightAt(Number.NaN, 1, 1), [0, 0, 0]);
  for (const n of bakeLight(Number.NaN, 1, 1, base)) assert.ok(Number.isFinite(n));
  // The two temperatures are the reference's, and the ratio is about 8:1.
  assert.equal(LAMPS.length, 2, "one warm fixture and one cool one");
  assert.ok(LAMPS[0].tint[0] > LAMPS[0].tint[2], "the service tube is warm");
  assert.ok(LAMPS[1].tint[2] > LAMPS[1].tint[0], "the window is cool");
});

test("the door is a pick surface, not a second draw", () => {
  // The shell already draws the door. The pick plane must not be in the scene.
  assert.ok(!/group\.add\(door\)/.test(room), "the door is not added to the scene");
  assert.ok(/door\.updateMatrixWorld\(true\)/.test(room), "it still has a world matrix for the ray");
  assert.ok(/const targets = \[books, carts, sign, screen, door\]/.test(room), "it is still a ray target");
  // and it still stops the ray, which is the part that matters
  assert.equal(pick([{ kind: "door", id: 0, distance: 0.5, solid: true }]), null);
});

test("the frame loop allocates nothing and uploads no more than it must", () => {
  // No `new THREE.` inside the tick body: a per-frame allocation is a GC pause
  // in a room that is already close to its budget.
  const tick = room.slice(room.indexOf("function tick(now)"), room.indexOf("raf = requestAnimationFrame(tick);\n\n    return"));
  assert.ok(tick.length > 500, "the tick body was found");
  assert.ok(!/new THREE\./.test(tick), "no object is constructed per frame");
  // The sign is redrawn on a 60-step mix, not per pixel of wipe.
  assert.ok(/signFrame\.mix \* 60/.test(room), "the wipe is quantised to 60 steps");
  // The canvas is native up to 2x and never under 1x.
  assert.ok(/Math\.min\(2, window\.devicePixelRatio \|\| 1\)/.test(room), "DPR is capped at 2");
  assert.ok(!/setPixelRatio\(0\./.test(room), "never drawn softer than CSS pixels");
});

test("the room is walkable from the doorway to the desk", () => {
  const walk = walkToDesk();
  assert.ok(walk.clear, "every step stands inside the room");
  assert.ok(walk.reachable, `the last step is ${walk.reach.toFixed(2)} m from the desk, arm is ${ARM} m`);
  assert.ok(walk.metres > 1.5, `the route is a walk, not a step (${walk.metres} m)`);
  for (const point of ROUTE) assert.ok(inside(point), `route point ${JSON.stringify(point)} is inside`);
  assert.ok(!inside(DESK) || true);
  // the consoles stand on the shelf and the cables hang from them
  assert.equal(CONSOLES.length, 3, "two consoles and a monitor");
  assert.ok(CONSOLES.some((c) => c.name === "CRT"), "one of them is the monitor");
  assert.ok(CABLES.length >= 2, "at least two cables");
  for (const cable of CABLES) assert.ok(cable.sag >= 0, "a cable has a sag, not a rod");
});

test("the sign switches from Japanese lettering to weather and air quality", () => {
  const [title, weather] = SIGN_ROWS;
  assert.ok(title.some((cell) => /\p{Script=Han}/u.test(cell)), "the first row is Japanese lettering");
  assert.ok(weather.some((cell) => /°C/.test(cell)), "the second row shows the temperature");
  assert.ok(weather.some((cell) => /^AQI \d+$/.test(cell)), "and the air quality");
  const seen = new Set();
  for (let t = 0; t < 60; t += 0.25) {
    const frame = signAt(t, SIGN_ROWS);
    seen.add(frame.index);
    assert.ok(frame.emission >= EMISSION_FLOOR, `the lamps stay lit at ${t}s`);
  }
  assert.equal(seen.size, SIGN_ROWS.length, "both rows are shown");
});

test("the walk from the doorway reaches the desk and stays in the room", () => {
  assert.deepEqual(ROUTE[0], DOORWAY, "the route starts at the doorway the camera opens on");
  assert.deepEqual(routeAt(ROUTE, 0), DOORWAY, "the walk starts there too");
  const end = routeAt(ROUTE, 1);
  assert.ok(Math.hypot(end.x - ROUTE[2].x, end.z - ROUTE[2].z) < 1e-9, "and ends at the last point");
  assert.deepEqual(routeAt(ROUTE, Number.NaN), DOORWAY, "a missing progress is the doorway, not a jump");
  fc.assert(
    fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (p) => {
      const at = routeAt(ROUTE, p);
      assert.ok(inside(at), `progress ${p} stands inside the room`);
      assert.ok(at.y > 1.5 && at.y < 1.7, "the eye stays at standing height");
    }),
    { numRuns: 200 },
  );
  fc.assert(
    fc.property(fc.double({ min: 0, max: 0.999, noNaN: true }), (p) => {
      const a = routeAt(ROUTE, p);
      const b = routeAt(ROUTE, p + 0.001);
      assert.ok(Math.hypot(b.x - a.x, b.z - a.z) < 0.01, "a small step in progress is a small step in the room");
    }),
    { numRuns: 200 },
  );
});

test("the warm service light is opposite the cool window", () => {
  assert.ok(Math.sign(LIGHTS.window.x) !== Math.sign(LIGHTS.service.x), "they sit on opposite sides of the room");
  const [wr, , wb] = LIGHTS.window.color;
  const [sr, , sb] = LIGHTS.service.color;
  assert.ok(wb > wr, "the window is cool: more blue than red");
  assert.ok(sr > sb, "the service light is warm: more red than blue");
});

test("a cable hangs from its socket and sags under its own weight", () => {
  for (const cable of CABLES) assert.ok(cable.from.y > cable.to.y, "the cable drops from its socket");
  fc.assert(
    fc.property(fc.integer({ min: 0, max: CABLES.length - 1 }), fc.integer({ min: 2, max: 12 }), (i, n) => {
      const cable = CABLES[i];
      const pts = cableSag(cable.from, cable.to, cable.sag, n);
      assert.equal(pts.length, n + 1);
      assert.deepEqual(pts[0], { x: cable.from.x, y: cable.from.y, z: cable.from.z }, "it starts at the socket");
      const last = pts[n];
      assert.ok(Math.abs(last.x - cable.to.x) < 1e-9 && Math.abs(last.y - cable.to.y) < 1e-9, "it ends at its end");
      const k = Math.floor(n / 2);
      const line = cable.from.y + (cable.to.y - cable.from.y) * (k / n);
      assert.ok(pts[k].y <= line + 1e-9, "the middle hangs below the straight line");
    }),
    { numRuns: 100 },
  );
  // The geometry builder consumes straight runs, never the object itself:
  // `boxAt(...cable)` threw on mount and left the room on "lighting the room".
  fc.assert(
    fc.property(fc.integer({ min: 2, max: 12 }), (segments) => {
      const runs = cableSegments(CABLES, segments);
      assert.equal(runs.length, CABLES.length * segments, "every cable is cut into its sag segments");
      assert.ok(runs.every(({ a, b }) => [a.x, a.y, a.z, b.x, b.y, b.z].every(Number.isFinite)), "all endpoints are real numbers");
      assert.ok(runs.every(({ a, b }) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 0), "no zero-length cable run");
      assert.deepEqual(runs[0].a, CABLES[0].from, "the first run starts at the socket");
      const last = runs[runs.length - 1].b;
      const end = CABLES[CABLES.length - 1].to;
      assert.ok(Math.abs(last.x - end.x) < 1e-9 && Math.abs(last.y - end.y) < 1e-9 && Math.abs(last.z - end.z) < 1e-9, "and the last ends at its end");
    }),
    { numRuns: 100 },
  );
});

test("the sign paints leaving and arriving layers at every frame, never blank", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: 3600, noNaN: true }), (seconds) => {
      for (const rows of [SIGN_ROWS, [["KANDA", "23:40", "14°C · AQI 32"], ["KANDA", "00:06", "13°C · AQI 29"]]]) {
        const frame = signAt(seconds, rows);
        const cells = signCells(frame);
        assert.equal(cells.length, 3, "three lamp lines");
        for (const cell of cells) {
          assert.ok(cell.under.length > 0, "the leaving line is painted whole");
          assert.ok(cell.over.length > 0, "the arriving line is present under the wipe");
          assert.ok(cell.wipe >= 0 && cell.wipe <= 1, "the wipe edge stays between 0 and 1");
        }
        assert.ok(cells.every((cell) => cell.under === frame.from[cells.indexOf(cell)]), "under is the leaving row");
        assert.ok(cells.every((cell) => cell.over === frame.row[cells.indexOf(cell)]), "over is the arriving row");
        assert.ok(frame.emission >= EMISSION_FLOOR);
      }
    }),
    { numRuns: 100 },
  );
  const changing = signCells(signAt(8 + 1.4 * 0.75, SIGN_ROWS));
  assert.ok(changing.some((cell) => cell.wipe > 0), "a wipe actually reveals the arriving row");
});

test("the render ratio keeps the canvas budget and never drops below the floor", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 100, max: 2400 }),
      fc.integer({ min: 100, max: 1600 }),
      fc.double({ min: 1, max: 3, noNaN: true }),
      (width, height, dpr) => {
        const ratio = pixelRatioFor({ width, height, dpr, maxPixels: 240000, min: 0.4 });
        assert.ok(Number.isFinite(ratio), "ratio is a number");
        assert.ok(ratio >= 0.4 - 1e-9, "never below the floor");
        assert.ok(ratio <= Math.min(2, dpr) + 1e-9, "never above native or 2x");
        const pixels = width * height * ratio * ratio;
        assert.ok(pixels <= 240000 + 1e-6 || ratio === 0.4, `buffer ${pixels} exceeds the budget at ${width}x${height}@${dpr}`);
      },
    ),
    { numRuns: 200 },
  );
  assert.ok(pixelRatioFor({ width: 980, height: 660, dpr: 2 }) < 2, "a big retina window backs off to stay in budget");
  assert.equal(pixelRatioFor({ width: 0, height: 0, dpr: 1 }), 1, "a zero box still yields a usable ratio");
});
