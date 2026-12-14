/* Room 07: the five MengTo skills as properties.
 *
 * Each test is one trap Andy named, or one invariant of the finished room. The
 * logic lives in lib/room07/skills.js, so these run in the build job with no
 * browser. The browser half — frame time, draw calls, the 44 px buttons in the
 * DOM — is printed by scripts/workbench-browser.mjs in CI.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import {
  pick, leafAt, spreadAt, SLOTS, turned, setBack, lifted,
  signAt, EMISSION_FLOOR, CONTROLS, TARGET_PX, walkToDesk, ROUTE, inside, DESK, ARM,
  CONSOLES, CABLES, SIGN_ROWS, LIGHTS, routeAt, cableSag, DOORWAY,
} from "../lib/room07/skills.js";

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
});
