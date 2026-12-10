import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { destinationForKey, destinationForProp, destinationList, hrefPath } from "../components/creator-room/destinations.js";
import { box, createBody, createRoom, stepRoom, stepBody, stepSlide, stepSwing, stepLift, groundAt, eyePoint, PLAYER, ROOM_STEP } from "../packages/avante-engine/src/room.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const layout = await import("../components/creator-room/layout.js");

/* ---------- the player ---------- */

test("a wall stops the capsule and is not passed through", () => {
  const wall = box([1, 0, -2], [1.2, 2.7, 2], "wall");
  const room = createRoom({ boxes: [wall] });
  room.player.yaw = -Math.PI / 2; // face +x
  for (let i = 0; i < 240; i += 1) stepRoom(room, { move: { x: 0, z: -1 } }, ROOM_STEP);
  assert.ok(room.player.x <= 1 - PLAYER.radius + 1e-6, `player stopped at ${room.player.x}`);
});

test("the camera sits at eye height plus the breath of the walk", () => {
  const room = createRoom({});
  room.player.y = 0;
  const eye = eyePoint(room);
  assert.ok(Math.abs(eye.y - (PLAYER.eye + (room.player.bob || 0))) < 1e-9);
  assert.ok(Math.abs(PLAYER.eye - 1.62) < 1e-9, "engine eye constant");
});

test("the room's own eye height is the brief's 1.65 m", () => {
  assert.equal(layout.ROOM.eye, 1.65);
});

test("a body dropped from height settles on the floor and sleeps", () => {
  const body = createBody({ id: "book", size: [0.2, 0.04, 0.26], position: [0, 1.5, 0] });
  const boxes = [box([-2, -0.2, -2], [2, 0, 2])];
  for (let i = 0; i < 400; i += 1) stepBody(body, boxes, ROOM_STEP);
  assert.ok(Math.abs(body.position[1] - 0.02) < 1e-3, `rests at ${body.position[1]}`);
  assert.equal(body.sleeping, true);
});

test("a body rests on the surface under it, not the floor", () => {
  const boxes = [box([-2, -0.2, -2], [2, 0, 2]), box([-0.3, 0, -0.3], [0.3, 0.75, 0.3], "desk")];
  assert.equal(groundAt(boxes, 0, 0), 0.75);
  const ball = createBody({ id: "ball", shape: "sphere", radius: 0.05, position: [0, 1.2, 0] });
  for (let i = 0; i < 300; i += 1) stepBody(ball, boxes, ROOM_STEP);
  assert.ok(Math.abs(ball.position[1] - 0.8) < 2e-2, `ball rests at ${ball.position[1]}`);
});

test("a ball rolls further than a box slides", () => {
  const run = (shape) => {
    const body = createBody({ id: shape, shape, radius: 0.05, size: [0.1, 0.1, 0.1], position: [0, 0.05, 0], friction: 0.5 });
    body.velocity = [1, 0, 0];
    const boxes = [box([-10, -0.2, -10], [10, 0, 10])];
    for (let i = 0; i < 120; i += 1) stepBody(body, boxes, ROOM_STEP);
    return body.position[0];
  };
  assert.ok(run("sphere") > run("box"), "a sphere keeps its speed longer than a box");
});

test("a drawer stops at its travel and does not pass it", () => {
  const slide = { offset: 0, velocity: 0, push: 1, travel: 0.32, friction: 3.2, accel: 4.5 };
  for (let i = 0; i < 300; i += 1) stepSlide(slide, ROOM_STEP);
  assert.ok(slide.offset <= 0.32 + 1e-9, `offset ${slide.offset}`);
  assert.ok(slide.offset > 0.05, "it did move");
});

test("a pushed door swings open and falls shut on its own", () => {
  const door = { angle: 0, velocity: 0, push: 1, open: 1.45, spring: 26, damping: 5.5 };
  for (let i = 0; i < 20; i += 1) stepSwing(door, ROOM_STEP);
  assert.ok(door.angle > 0.05, "it opened");
  door.push = 0;
  for (let i = 0; i < 600; i += 1) stepSwing(door, ROOM_STEP);
  assert.ok(door.angle < 0.05, `it came back to ${door.angle}`);
});

test("a lift spring reaches its target without overshooting forever", () => {
  const lift = { value: 0, velocity: 0, target: 0.25, stiffness: 42, damping: 9 };
  for (let i = 0; i < 240; i += 1) stepLift(lift, ROOM_STEP);
  assert.ok(Math.abs(lift.value - 0.25) < 0.01, `settled at ${lift.value}`);
});

test("the step is fixed: two half frames equal one whole frame", () => {
  const make = () => {
    const room = createRoom({ boxes: [] });
    room.player.yaw = 0;
    return room;
  };
  const a = make();
  stepRoom(a, { move: { x: 0, z: -1 } }, ROOM_STEP);
  const b = make();
  stepRoom(b, { move: { x: 0, z: -1 } }, ROOM_STEP / 2);
  stepRoom(b, { move: { x: 0, z: -1 } }, ROOM_STEP / 2);
  assert.ok(Math.abs(a.player.z - b.player.z) < 1e-12);
});

/* ---------- the room's content ---------- */

test("the locked table is the table in the layout", () => {
  const r = layout.ROOM;
  assert.deepEqual([r.width, r.depth, r.height, r.eye], [4.2, 3.6, 2.7, 1.65]);
  assert.deepEqual([r.door.width, r.door.height], [0.9, 2.1]);
  assert.equal(r.desk.height, 0.75);
  assert.equal(r.shelf.height, 1.8);
  assert.deepEqual([r.bed.length, r.bed.width, r.bed.height], [2.0, 1.4, 0.5]);
});

test("five props open five destinations, one of them the games shelf", () => {
  assert.equal(layout.DESTINATIONS.length, 5);
  const props = new Set(layout.DESTINATIONS.map((d) => d.prop));
  assert.equal(props.size, 5);
  const hrefs = new Set(layout.DESTINATIONS.map((d) => d.href));
  assert.equal(hrefs.size, 5);
  assert.equal(layout.DESTINATIONS.find((d) => d.id === "games").prop, "gamebox");
});

test("every interactive the HUD can name has a destination", () => {
  for (const item of layout.INTERACTIVES) {
    assert.ok(layout.DESTINATIONS.some((d) => d.prop === item.id), `${item.id} has no destination`);
  }
});

test("every model prop exists on disk and carries a licence in the world manifest", () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, "public/assets/open-world/manifest.json"), "utf8"));
  for (const prop of layout.PROPS.filter((p) => p.kind === "model")) {
    assert.ok(existsSync(join(ROOT, "public", prop.model)), `${prop.model} is missing`);
    const row = manifest.assets.find((a) => a.path === prop.model);
    assert.ok(row, `${prop.model} is not in the manifest`);
    assert.ok(["CC0-1.0", "CC-BY-4.0", "CC-BY-3.0", "MIT", "Apache-2.0", "OFL-1.1"].includes(row.license), `${row.license} is not on the allowed list`);
  }
});

test("the room has no collider at a negative height and no gap at the walls", () => {
  const boxes = layout.colliders();
  const floor = boxes.find((b) => b.name === "floor");
  assert.ok(floor && floor.max[1] === 0);
  const walls = boxes.filter((b) => b.name.startsWith("wall"));
  assert.equal(walls.length, 4);
  for (const wall of walls) assert.ok(wall.solid);
});

test("a player in a corner cannot walk through it or out of the room", () => {
  const room = createRoom({ boxes: layout.colliders() });
  assert.ok(room.bounds, "the room reads its own bounds off the walls");
  room.player.x = 2.08;
  room.player.z = 1.78;
  for (let i = 0; i < 120; i += 1) stepRoom(room, { move: { x: 1, z: 1 } }, ROOM_STEP);
  assert.ok(room.player.x <= layout.ROOM.width / 2 - PLAYER.radius + 1e-6, `x ${room.player.x}`);
  assert.ok(room.player.z <= layout.ROOM.depth / 2 - PLAYER.radius + 1e-6, `z ${room.player.z}`);
  assert.ok(room.player.x > 0 && room.player.z > 0, "it stayed in the corner it started in");
});

/* ---------- the five props, proven to open ----------
   A prop you cannot open is a picture of a prop. These tests do not need a
   pointer: they ask the same module the scene and the HUD ask, for all five. */

test("each of the five props opens its own destination", () => {
  for (const destination of layout.DESTINATIONS) {
    const found = destinationForProp(destination.prop);
    assert.ok(found, `${destination.prop} opens nothing`);
    assert.equal(found.id, destination.id);
    assert.equal(found.href, destination.href);
  }
});

test("the number keys 1 to 5 open the five destinations, in order", () => {
  const keys = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"];
  keys.forEach((code, index) => {
    const found = destinationForKey(code);
    assert.ok(found, `${code} opens nothing`);
    assert.equal(found.id, layout.DESTINATIONS[index].id);
  });
  assert.equal(destinationForKey("Digit6"), null);
  assert.equal(destinationForKey("KeyE"), null);
});

test("the pause list and the props name the same five destinations", () => {
  const list = destinationList();
  assert.equal(list.length, 5);
  assert.deepEqual(list.map((d) => d.prop), layout.INTERACTIVES.map((i) => i.id));
  assert.deepEqual(list.map((d) => d.number), [1, 2, 3, 4, 5]);
});

test("every destination points at a page the export actually built", () => {
  // /work, /, /os?mode=world, /links, /os/desktop/?win=games -> a file in out/.
  const candidates = (href) => {
    const path = hrefPath(href).replace(/^\//, "").replace(/\/$/, "");
    if (!path) return [join(ROOT, "out/index.html")];
    return [join(ROOT, "out", path, "index.html"), join(ROOT, "out", `${path}.html`)];
  };
  for (const destination of layout.DESTINATIONS) {
    const files = candidates(destination.href);
    assert.ok(files.some((file) => existsSync(file)), `${destination.href} has no page in out/ — looked for ${files.join(", ")}`);
  }
});

test("the monitor's screen faces the room, not the wall", () => {
  const scene = readFileSync(join(ROOT, "components/creator-room/scene.js"), "utf8");
  assert.match(scene, /screenMesh\.position\.set\(monitorX, monitorY, monitorZ - 0\.012\)/, "the screen plane must sit in front of the bezel");
  assert.match(scene, /screenMesh\.rotation\.y = Math\.PI/, "the screen plane must turn to face -Z, into the room");
  assert.ok(!/monitorZ \+ 0\.012/.test(scene), "the screen plane is still behind its own bezel");
});
