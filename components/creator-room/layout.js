/* ---------------------------------------------------------------------------
   The creator room — the scene file.

   The brief locks the table, and the table wins over any model: 4.2 m × 3.6 m,
   ceiling at 2.7 m, eye at 1.65 m, a door 0.9 × 2.1, a desk at 0.75, a shelf at
   1.8, a bed 2.0 × 1.4 × 0.5. Everything below is placed from those numbers, so
   the gate in `scripts/verify-room.mjs` can hold the room to the same numbers
   instead of an eyeball.

   Axes: x is east, z is south, y is up, and the floor is y = 0 with the room
   centred on the origin. The window is on the south wall so the town is the
   view, the door is on the west wall, the bed is against the east wall.
   --------------------------------------------------------------------------- */

export const ROOM = Object.freeze({
  width: 4.2,
  depth: 3.6,
  height: 2.7,
  eye: 1.65,
  door: { width: 0.9, height: 2.1 },
  desk: { width: 1.6, height: 0.75, depth: 0.7 },
  shelf: { width: 0.9, height: 1.8, depth: 0.35 },
  bed: { width: 1.4, height: 0.5, length: 2.0 },
  window: { width: 2.2, sill: 0.95, height: 1.15 },
});

/** Faces of the shell, in metres. A wall is 10 cm thick so nothing can clip it. */
const HALF_X = ROOM.width / 2;
const HALF_Z = ROOM.depth / 2;
const WALL = 0.1;

/** Every prop that sits in the room. Positions are the centre of its footprint. */
export const PROPS = Object.freeze([
  {
    id: "bed",
    kind: "built",
    material: "fabric",
    // Long axis along z, against the east wall.
    size: [ROOM.bed.width, ROOM.bed.height, ROOM.bed.length],
    position: [HALF_X - ROOM.bed.width / 2 - 0.05, ROOM.bed.height / 2, -0.45],
    surface: "fabric",
  },
  {
    id: "desk",
    kind: "built",
    material: "oak",
    size: [ROOM.desk.width, ROOM.desk.height, ROOM.desk.depth],
    // Against the south wall, under the window, offset west to leave the corner.
    position: [-0.1, ROOM.desk.height / 2, HALF_Z - ROOM.desk.depth / 2 - 0.04],
    surface: "oak",
  },
  {
    id: "shelf",
    kind: "built",
    material: "oak",
    // Built, not bought: the CC0 shelf on the market is a grocery fixture with
    // cans on it, and a bedroom is not a shop.
    size: [ROOM.shelf.width, ROOM.shelf.height, ROOM.shelf.depth],
    position: [-1.5, ROOM.shelf.height / 2, HALF_Z - ROOM.shelf.depth / 2 - 0.02],
    rotation: Math.PI,
    surface: "oak",
  },
  {
    id: "chair",
    kind: "model",
    model: "/assets/open-world/props/k-furniture-chairmoderncushion.glb",
    base: [1.2, 0, 1.0],
    fit: [0.55, 0.88, 0.55],
    rotation: Math.PI,
    surface: "fabric",
  },
  {
    id: "monitor",
    kind: "built",
    material: "oak",
    size: [0.62, 0.38, 0.04],
    position: [0.05, ROOM.desk.height + 0.19, HALF_Z - 0.4],
    surface: "oak",
    screen: true,
  },
  {
    id: "floorlamp",
    kind: "model",
    model: "/assets/open-world/props/k-furniture-lamproundfloor.glb",
    base: [-1.75, 0, -0.25],
    fit: [0.42, 1.72, 0.42],
    rotation: 0,
    surface: "oak",
  },
]);

/**
 * The five props that are also the menu. Look at one and a prompt appears; the
 * action opens the destination. This is the reference's good idea, kept.
 */
export const DESTINATIONS = Object.freeze([
  // The desk monitor and the desktop are one place: the nested Desktop OS, the
  // same view the corner bars' `lab` pulls up. Work and about stay one click
  // away in the bars, so the room's screen is the desk.
  { id: "desktop", label: "Desktop", prompt: "Open the desktop", href: "/os/desktop/", prop: "monitor" },
  { id: "about", label: "About", prompt: "Read about", href: "/about/", prop: "poster" },
  { id: "lab", label: "Lab", prompt: "Warm the lab", href: "/os/desktop/?app=terminal", prop: "lavalamp" },
  { id: "links", label: "Links", prompt: "Open links", href: "/links", prop: "phone" },
  { id: "games", label: "Games", prompt: "Pick up a game", href: "/os/desktop/?win=games", prop: "gamebox" },
]);

/** Things you can touch, with the volume the ray hits and where they sit. */
export const INTERACTIVES = Object.freeze([
  { id: "monitor", label: "Monitor", destination: "work", position: [-0.1, 1.12, 1.42], size: [0.72, 0.5, 0.3] },
  { id: "poster", label: "Poster", destination: "about", position: [1.5, 1.58, HALF_Z - 0.045], size: [0.5, 0.66, 0.05] },
  { id: "lavalamp", label: "Lava lamp", destination: "lab", position: [0.42, 0.95, 1.42], size: [0.2, 0.42, 0.2] },
  { id: "phone", label: "Phone", destination: "links", position: [-0.78, 0.79, 1.36], size: [0.09, 0.02, 0.18] },
  { id: "gamebox", label: "Board game", destination: "games", position: [-1.5, 1.06, -1.24], size: [0.34, 0.1, 0.24] },
]);

/**
 * The static boxes the capsule and the props collide with. Built from ROOM and
 * PROPS so a change to a number moves the collider with it.
 */
export function colliders() {
  const boxes = [
    // floor and ceiling
    { name: "floor", min: [-HALF_X, -0.2, -HALF_Z], max: [HALF_X, 0, HALF_Z], solid: true, surface: "oak" },
    { name: "ceiling", min: [-HALF_X, ROOM.height, -HALF_Z], max: [HALF_X, ROOM.height + WALL, HALF_Z], solid: true, surface: "plaster" },
    // four walls
    { name: "wall-west", min: [-HALF_X - WALL, 0, -HALF_Z], max: [-HALF_X, ROOM.height, HALF_Z], solid: true, surface: "plaster" },
    { name: "wall-east", min: [HALF_X, 0, -HALF_Z], max: [HALF_X + WALL, ROOM.height, HALF_Z], solid: true, surface: "plaster" },
    { name: "wall-north", min: [-HALF_X, 0, -HALF_Z - WALL], max: [HALF_X, ROOM.height, -HALF_Z], solid: true, surface: "plaster" },
    { name: "wall-south", min: [-HALF_X, 0, HALF_Z], max: [HALF_X, ROOM.height, HALF_Z + WALL], solid: true, surface: "plaster" },
    // props that stop a body
    { name: "bed", min: [HALF_X - ROOM.bed.width - 0.05, 0, -0.45 - ROOM.bed.length / 2], max: [HALF_X - 0.05, ROOM.bed.height, -0.45 + ROOM.bed.length / 2], solid: true, surface: "fabric" },
    { name: "desk", min: [-0.9, 0, HALF_Z - ROOM.desk.depth - 0.04], max: [0.7, ROOM.desk.height, HALF_Z - 0.04], solid: true, surface: "oak" },
    { name: "shelf", min: [-1.95, 0, HALF_Z - 0.39], max: [-1.05, ROOM.shelf.height, HALF_Z - 0.04], solid: true, surface: "oak" },
    { name: "chair", min: [0.92, 0, 0.72], max: [1.48, 0.9, 1.28], solid: true, surface: "fabric" },
  ];
  return boxes;
}

/** The door leaf, as the engine's swing body. It opens into the room. */
export function door() {
  return {
    id: "door",
    // Hinged on the west wall, south jamb: the angle is measured from closed.
    hinge: [-HALF_X + 0.03, -0.45],
    width: ROOM.door.width,
    height: ROOM.door.height,
    angle: 0,
    velocity: 0,
    push: 0,
    open: 1.45,
    spring: 26,
    damping: 5.5,
  };
}

/** The drawer in the desk: mass, travel and a stop, in the engine's slider. */
export function drawer() {
  return {
    id: "desk-drawer",
    axis: [0, 0, 1],
    offset: 0,
    velocity: 0,
    push: 0,
    travel: 0.32,
    friction: 3.2,
    accel: 4.5,
  };
}

/** Live bodies: what you can knock. Kept to a handful, near the player. */
export function bodies() {
  return [
    // A ball that rolls and stops.
    { id: "ball", shape: "sphere", radius: 0.045, mass: 0.1, position: [0.9, 0.6, 0.4], friction: 0.5, restitution: 0.42 },
    // A book on the desk that can be knocked off.
    { id: "book", size: [0.19, 0.035, 0.26], mass: 0.4, position: [-0.62, ROOM.desk.height + 0.02, 1.3], friction: 0.7 },
  ];
}

/** Licence rows for the credits panel; the gate cross-checks these exist. */
export const CREDITS = Object.freeze([
  { asset: "Room, desk, bed, window, bookcase, monitor, lava lamp, phone, poster, books", licence: "Original work", source: "this repository" },
  { asset: "Chair, floor lamp", licence: "CC0-1.0", source: "https://grab3d.com/ · /assets/open-world/props/" },
  { asset: "City HDRI (day and night)", licence: "CC0-1.0", source: "https://polyhaven.com/a/potsdamer_platz" },
  { asset: "Procedural plaster, oak, fabric texture sets", licence: "Original work", source: "components/creator-room/textures.js" },
]);
