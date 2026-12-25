/* R-495: a walker who leans into an outside corner slides round it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYER, ROOM_STEP, box, createRoom, resolvePlayer, stepRoom } from "../packages/avante-engine/src/room.js";

const R = PLAYER.radius;
const wall = (x0, z0, x1, z1) => box([x0, 0, z0], [x1, 3, z1]);
/** Distance from a point to a box, 0 inside it. */
const gap = (b, x, z) => Math.hypot(Math.max(b.min[0] - x, 0, x - b.max[0]), Math.max(b.min[2] - z, 0, z - b.max[2]));
/** Walk east/south by a compass direction, whatever the solver's own axes are. */
function walk(boxes, from, [east, south], { run = false, ticks = 600 } = {}) {
  const room = createRoom({ boxes }), p = Object.assign(room.player, { x: from[0], z: from[1] }), d = Math.hypot(east, south);
  let longest = 0;
  for (let i = 0; i < ticks; i++) {
    const was = { x: p.x, z: p.z };
    stepRoom(room, { move: { x: east / d, z: -south / d }, run }, ROOM_STEP);
    longest = Math.max(longest, Math.hypot(p.x - was.x, p.z - was.z));
    for (const b of boxes) assert.ok(gap(b, p.x, p.z) > R - 1e-6, `pressed ${R - gap(b, p.x, p.z)} m into a wall`);
  }
  return { x: p.x, z: p.z, longest };
}

test("leaning into any outside corner slides round it, at walk and run", () => {
  const lone = [wall(0, 0, 5, 5)];
  for (const run of [false, true]) for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const alongX of [false, true]) {
    // Mirror one approach onto all four corners and both faces of each.
    const at = (a, b) => { const [x, z] = alongX ? [b, a] : [a, b]; return [2.5 + sx * (x - 2.5), 2.5 + sz * (z - 2.5)]; };
    const [dx, dz] = alongX ? [2, 1] : [1, 2];
    const end = walk(lone, at(-.4, -.6), [sx * dx, sz * dz], { run });
    const moved = alongX ? (end.x - 2.5) * sx + 2.5 : (end.z - 2.5) * sz + 2.5;
    assert.ok(moved > 5, `held at ${end.x.toFixed(2)}, ${end.z.toFixed(2)} (corner ${sx},${sz}, run ${run})`);
    // Rounding a corner may add a sliver to a stride: 0.25% at a run.
    assert.ok(end.longest <= (run ? PLAYER.run : PLAYER.walk) * ROOM_STEP * 1.005, `thrown ${end.longest.toFixed(3)} m in one step`);
  }
});

test("two flush walls feel like one wall in both directions", () => {
  const flush = [wall(0, 0, 3, 2), wall(3, 0, 6, 2)];
  for (const boxes of [flush, flush.toReversed()]) for (const run of [false, true]) for (const way of [1, -1]) {
    const speed = (run ? PLAYER.run : PLAYER.walk) * ROOM_STEP, end = walk(boxes, [way > 0 ? .5 : 5.5, 2 + R], [2 * way, -1], { run, ticks: 100 });
    assert.ok(Math.abs(end.x - (way > 0 ? .5 : 5.5)) > 100 * speed * .85, `slowed at the seam: ${end.x.toFixed(2)}`);
    assert.ok(end.longest <= speed + 1e-6, `thrown ${end.longest.toFixed(3)} m at the seam`);
  }
});

test("a flat wall, an inside corner and a walker already inside a box answer as before", () => {
  const b = wall(0, 0, 4, 4), at = (x, z, boxes = [b]) => { const p = resolvePlayer({ x, y: 0, z }, boxes); return [p.x, p.z]; };
  assert.deepEqual(at(-.1, 2), [-R, 2]); assert.deepEqual(at(4.1, 2), [4 + R, 2]);
  assert.deepEqual(at(2, -.1), [2, -R]); assert.deepEqual(at(2, 4.1), [2, 4 + R]);
  assert.deepEqual(at(.5, 2), [-R, 2], "from inside, the nearest face still wins"); assert.deepEqual(at(2, 3.7), [2, 4 + R]);
  assert.deepEqual(at(-.3, -.3), [-.3, -.3], "clear of the corner is left alone");
  const room = walk([wall(-1, 0, 0, 5), wall(-1, 5, 5, 6)], [1, 4], [-1, 1]);
  assert.ok(Math.abs(room.x - R) < 1e-9 && Math.abs(room.z - (5 - R)) < 1e-9, "an inside corner still stops you");
});

test("no angle or speed gets a walker through a wall as thin as the room's own", () => {
  const thin = [wall(-4, 0, 4, .1)];
  for (let i = 0; i < 90; i++) { const a = Math.PI * i / 90, end = walk(thin, [0, 1], [Math.cos(a) * .4, -Math.sin(a)], { run: i % 2 === 0, ticks: 60 }); assert.ok(end.z >= .1 + R - 1e-9); }
});
