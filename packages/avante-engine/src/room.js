/* ---------------------------------------------------------------------------
   Avante Engine — the room step.

   The vehicle solver in `physics.js` knows a car; a room is not a car. Walking
   needs a capsule against walls, and a prop you knock needs mass, a floor and a
   stop. That is this file: one fixed 60 Hz step over a small set of bodies,
   written as a pure function of (state, input, dt) so a replay is a replay and a
   test can hold the numbers still.

   Units are metres and seconds. Nothing reads the clock, the DOM or
   `Math.random`. The site feeds it a layout; the renderer reads back positions.

   Bodies here are deliberately few and simple — a box, a sphere, a hinged panel,
   a slider — because the room holds ten movable things, not a hundred.

   The Rust core has no room step yet (`crates/avante-engine`), so this file is
   the source of truth and the mirror to write next; it answers the same shape
   the rest of the facade does, so a later port changes nothing above it.
   --------------------------------------------------------------------------- */

/** The step the room runs at. Fixed, so physics does not depend on frame rate. */
export const ROOM_STEP = 1 / 60;
export const GRAVITY = -9.81;
/** How fast a sleeping body may be pushed before it counts as awake, m/s. */
const SLEEP_SPEED = 0.02;
const SLEEP_TIME = 0.35;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** A capsule is a cylinder with a rounded floor: radius, height, eye offset. */
export const PLAYER = Object.freeze({ radius: 0.28, height: 1.65, eye: 1.62, walk: 2.4, run: 3.6 });

/**
 * A static axis-aligned box. Walls, floor, ceiling, the bed, the shelf, the desk.
 * `solid: false` boxes are still in the list: they are what a prop rests on.
 * @param {{min:[number,number,number], max:[number,number,number], name?:string, top?:boolean}} spec
 */
export function box(min, max, name = "box", options = {}) {
  return {
    name,
    min: [...min],
    max: [...max],
    solid: options.solid !== false,
    surface: options.surface || "wood",
  };
}

/**
 * Push the player out of every static box it has walked into, and keep its feet
 * on the floor. This is the whole collision answer for a room: step straight
 * back from the nearest point of the box, so a corner is round and a seam
 * between two boxes is not there. Never let a wall be a suggestion.
 */
export function resolvePlayer(player, blockers, radius = PLAYER.radius) {
  for (let pass = 0; pass < 3; pass += 1) {
    for (const b of blockers) {
      if (!b.solid) continue;
      const feet = player.y;
      const head = player.y + PLAYER.height;
      if (head < b.min[1] || feet > b.max[1] - 0.02) continue;
      const nx = clamp(player.x, b.min[0], b.max[0]);
      const nz = clamp(player.z, b.min[2], b.max[2]);
      const dx = player.x - nx;
      const dz = player.z - nz;
      const apart = Math.hypot(dx, dz);
      if (apart >= radius) continue;
      if (apart > 0) {
        player.x = nx + dx / apart * radius;
        player.z = nz + dz / apart * radius;
        continue;
      }

      // Already inside. Nearest face wins: the shallowest escape is the one a body takes.
      const toMinX = Math.abs(player.x - b.min[0]);
      const toMaxX = Math.abs(b.max[0] - player.x);
      const toMinZ = Math.abs(player.z - b.min[2]);
      const toMaxZ = Math.abs(b.max[2] - player.z);
      const smallest = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);
      if (smallest === toMinX) player.x = b.min[0] - radius;
      else if (smallest === toMaxX) player.x = b.max[0] + radius;
      else if (smallest === toMinZ) player.z = b.min[2] - radius;
      else player.z = b.max[2] + radius;
    }
  }
  return player;
}

/** The highest surface under a point, or the floor if nothing is there. */
export function groundAt(boxes, x, z) {
  let top = 0;
  for (const b of boxes) {
    if (x < b.min[0] || x > b.max[0] || z < b.min[2] || z > b.max[2]) continue;
    if (b.max[1] > top && b.max[1] < PLAYER.height) top = b.max[1];
  }
  return top;
}

/**
 * One body: a box with mass, or a sphere that rolls. `spec` carries where it
 * started, so a reset is `createBody(spec)` again.
 */
export function createBody(spec) {
  const size = spec.size ? [...spec.size] : [0.3, 0.3, 0.3];
  return {
    id: spec.id,
    shape: spec.shape || "box",
    size,
    radius: spec.radius ?? Math.min(size[0], size[1], size[2]) / 2,
    position: [...(spec.position || [0, 1, 0])],
    velocity: [0, 0, 0],
    spin: spec.shape === "sphere" ? [0, 0, 0] : null,
    mass: spec.mass ?? 1,
    restitution: spec.restitution ?? 0.12,
    friction: spec.friction ?? 0.55,
    sleeping: false,
    sleepFor: 0,
    restOn: spec.restOn ?? null,
    home: [...(spec.position || [0, 1, 0])],
  };
}

/** Half extent for the support query. A sphere rests on its radius. */
const halfHeight = (b) => (b.shape === "sphere" ? b.radius : b.size[1] / 2);
const bodyRadius = (b) => (b.shape === "sphere" ? b.radius : Math.max(b.size[0], b.size[2]) / 2);

/**
 * Resolve loose prop against loose prop after the bodies move. Per pair: push
 * apart by mass, exchange a restitution-scaled normal impulse and wake a
 * sleeping target. O(n^2) is fine for a room of ten props; no clock, no random.
 */
export function resolveBodyContacts(bodies = []) {
  for (let i = 0; i < bodies.length; i += 1) {
    const a = bodies[i];
    if (!a) continue;
    for (let j = i + 1; j < bodies.length; j += 1) {
      const b = bodies[j];
      if (!b || (a.sleeping && b.sleeping)) continue;
      const dy = b.position[1] - a.position[1];
      if (Math.abs(dy) > halfHeight(a) + halfHeight(b)) continue;
      const ra = bodyRadius(a), rb = bodyRadius(b);
      const reach = ra + rb;
      const dx = b.position[0] - a.position[0];
      const dz = b.position[2] - a.position[2];
      const d2 = dx * dx + dz * dz;
      if (d2 >= reach * reach) continue;
      const dist = Math.sqrt(d2);
      const nx = dist > 1e-6 ? dx / dist : 1;
      const nz = dist > 1e-6 ? dz / dist : 0;
      const massA = Math.max(0.001, Math.abs(Number(a.mass) || 1));
      const massB = Math.max(0.001, Math.abs(Number(b.mass) || 1));
      const invA = 1 / massA, invB = 1 / massB, invSum = invA + invB;
      const overlap = reach - dist;
      a.position[0] -= nx * overlap * (invA / invSum);
      a.position[2] -= nz * overlap * (invA / invSum);
      b.position[0] += nx * overlap * (invB / invSum);
      b.position[2] += nz * overlap * (invB / invSum);
      const approach = (b.velocity[0] - a.velocity[0]) * nx + (b.velocity[2] - a.velocity[2]) * nz;
      if (approach < 0) {
        const restitution = Math.min(0.75, Math.max(0, ((a.restitution ?? 0.12) + (b.restitution ?? 0.12)) / 2));
        const impulse = -(1 + restitution) * approach / invSum;
        a.velocity[0] -= impulse * nx * invA;
        a.velocity[2] -= impulse * nz * invA;
        b.velocity[0] += impulse * nx * invB;
        b.velocity[2] += impulse * nz * invB;
        if (Math.abs(impulse) > 0.005) {
          a.sleeping = false; a.sleepFor = 0;
          b.sleeping = false; b.sleepFor = 0;
        }
      } else if (overlap > 0.0001) {
        a.sleeping = false; a.sleepFor = 0;
        b.sleeping = false; b.sleepFor = 0;
      }
    }
  }
  return bodies;
}

function settleOnFloor(body, boxes) {
  const support = groundAt(boxes, body.position[0], body.position[2]);
  const floor = support + halfHeight(body);
  if (body.position[1] <= floor) {
    body.position[1] = floor;
    if (body.velocity[1] < 0) {
      const bounce = -body.velocity[1] * body.restitution;
      body.velocity[1] = bounce < 0.4 ? 0 : bounce;
    }
    // Ground friction: a ball rolls further than a box slides, which is the
    // difference between a prop and a toy.
    const drag = body.shape === "sphere" ? 0.35 : 2.2;
    const scale = Math.max(0, 1 - drag * body.friction * ROOM_STEP);
    body.velocity[0] *= scale;
    body.velocity[2] *= scale;
  }
}

/**
 * Step one body. Gravitable, drops to the floor, stops, sleeps. A drawer and a
 * door are not free bodies: they are `slideBody` and `swingBody` below.
 */
export function stepBody(body, boxes, dt = ROOM_STEP) {
  if (body.sleeping) return body;
  body.velocity[1] += GRAVITY * dt;
  body.position[0] += body.velocity[0] * dt;
  body.position[1] += body.velocity[1] * dt;
  body.position[2] += body.velocity[2] * dt;
  settleOnFloor(body, boxes);

  const speed = Math.hypot(body.velocity[0], body.velocity[1], body.velocity[2]);
  body.sleepFor = speed < SLEEP_SPEED ? body.sleepFor + dt : 0;
  if (body.sleepFor > SLEEP_TIME) {
    body.sleeping = true;
    body.velocity = [0, 0, 0];
  }
  return body;
}

/**
 * A slider with mass and a stop: the drawer. `travel` is how far it may move
 * from home, `axis` is which way it pulls. It decelerates under the same
 * friction a box does, so it does not slam.
 */
export function stepSlide(slide, dt = ROOM_STEP) {
  const accel = slide.accel ?? 6;
  slide.velocity += slide.push * accel * dt;
  slide.velocity *= Math.max(0, 1 - (slide.friction ?? 3.2) * dt);
  slide.offset = clamp(slide.offset + slide.velocity * dt, 0, slide.travel);
  if (slide.offset === 0 || slide.offset === slide.travel) {
    if (Math.abs(slide.velocity) < 0.05) slide.velocity = 0;
  }
  return slide;
}

/**
 * A hinged leaf: the door. It has an angle, a push and a return spring, so you
 * can shoulder it open and it falls shut behind you.
 */
export function stepSwing(door, dt = ROOM_STEP) {
  const accel = door.accel ?? 9;
  door.velocity += door.push * accel * dt;
  if (!door.push) door.velocity -= door.angle * (door.spring ?? 26) * dt;
  door.velocity *= Math.max(0, 1 - (door.damping ?? 5.5) * dt);
  door.angle = clamp(door.angle + door.velocity * dt, 0, door.open ?? 1.45);
  return door;
}

/**
 * A prop that lifts off a shelf when looked at and settles back when let go:
 * the game box. A damped spring, not an animation — it can be interrupted.
 */
export function stepLift(lift, dt = ROOM_STEP) {
  const stiffness = lift.stiffness ?? 42;
  const damping = lift.damping ?? 9;
  const target = lift.target;
  lift.velocity += ((target - lift.value) * stiffness - lift.velocity * damping) * dt;
  lift.value += lift.velocity * dt;
  return lift;
}

/**
 * The room. `walls` come from the scene file, not from taste: the table in the
 * brief (4.2 × 3.6 × 2.7 m) is what a body is allowed to touch.
 */
/**
 * The inside of the room, read off the four wall boxes. A wall is ten
 * centimetres thick and sits outside the interior, so pushing a body out of a
 * wall it is already inside would put it in the garden. The bounds are the last
 * word: a room is not a place you can leave by walking at a corner.
 */
export function roomBounds(boxes) {
  const wall = (name) => boxes.find((b) => b.name === name);
  const west = wall("wall-west");
  const east = wall("wall-east");
  const north = wall("wall-north");
  const south = wall("wall-south");
  if (!west || !east || !north || !south) return null;
  return { minX: west.max[0], maxX: east.min[0], minZ: north.max[2], maxZ: south.min[2] };
}

export function createRoom({ boxes = [], bodies = [], eye = PLAYER.eye } = {}) {
  return {
    boxes,
    bounds: roomBounds(boxes),
    bodies: bodies.map(createBody),
    player: { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, eye, walk: PLAYER.walk },
    elapsed: 0,
    steps: 0,
  };
}

/**
 * One frame of the room. `dt` may be a frame; the step inside is always 60 Hz,
 * so a slow phone and a fast desktop feel the same. Input is intent, not keys:
 * `move` is a unit vector in the player's own frame, `turn` is radians.
 */
export function stepRoom(room, input = {}, dt = ROOM_STEP) {
  const heading = input.move || { x: 0, z: 0 };

  const player = room.player;
  player.yaw += (input.turn || 0);
  player.pitch = clamp(player.pitch + (input.look || 0), -1.1, 1.1);

  // Walk in the frame the camera faces: forward is -Z at yaw 0.
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  const forward = -heading.z;
  const speed = (input.run ? PLAYER.run : player.walk) * (input.scale || 1);
  const vx = (heading.x * cos - forward * sin) * speed;
  const vz = (heading.x * sin + forward * cos) * speed;

  player.x += vx * dt;
  player.z += vz * dt;
  resolvePlayer(player, room.boxes);
  if (room.bounds) {
    player.x = clamp(player.x, room.bounds.minX + PLAYER.radius, room.bounds.maxX - PLAYER.radius);
    player.z = clamp(player.z, room.bounds.minZ + PLAYER.radius, room.bounds.maxZ - PLAYER.radius);
  }
  player.y = groundAt(room.boxes, player.x, player.z);
  player.bob = Math.sin(room.elapsed * 9) * 0.012 * Math.min(1, Math.hypot(vx, vz));

  for (const body of room.bodies) stepBody(body, room.boxes, dt);
  resolveBodyContacts(room.bodies);
  for (const slide of room.slides || []) stepSlide(slide, dt);
  for (const door of room.doors || []) stepSwing(door, dt);
  for (const lift of room.lifts || []) stepLift(lift, dt);

  room.elapsed += dt;
  room.steps += 1;
  return room;
}

/** What the camera sees: eye height plus the breath of the walk. */
export function eyePoint(room) {
  const p = room.player;
  return { x: p.x, y: p.y + PLAYER.eye + (p.bob || 0), z: p.z, yaw: p.yaw, pitch: p.pitch };
}
