/* The room's PC: three games, as pure state machines.

   The monitor in Room 07 is one object; these are what it runs. Nothing here
   touches the DOM, a canvas or a clock, so every rule — the score, the pause,
   the restart, the win and the lose — is driven in Node by the gate, and the
   component only draws the state and forwards input.

   Each game keeps its own generator in its own state (a seeded mulberry32), so
   a run is reproducible from its seed: two visitors with the same seed see the
   same traffic, the same pieces and the same wave. That is also what makes a
   property test possible — a bug can be replayed instead of described.

   The palette is the room's: black, paper and the one accent (#FE3C01).
*/

export const ACCENT = "#FE3C01";

/* Every game is a cartridge in one of the room's machines. The shelf is one
   merged mesh, so the machines are picked here, at the cartridge list, rather
   than as three more ray targets — which is also why the room still draws in six
   calls with the PC open. */
export const GAMES = [
  { id: "racer", title: "NIGHT RUN", machine: "MEGA", blurb: "A highway at 02:40. Three lanes, traffic that does not stop.", key: "1" },
  { id: "stack", title: "BLOCK STACK", machine: "C-64", blurb: "Ten columns, falling blocks, and the floor rising to meet them.", key: "2" },
  { id: "shooter", title: "LAST LIGHT", machine: "CRT", blurb: "A station at the end of the line, and something coming down.", key: "3" },
];

/* ------------------------------------------------------------------ shared */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function rng(seed) {
  let s = (Number.isFinite(seed) ? Math.trunc(seed) : 1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A seed that is not a number, or is negative, still has to give a run. */
export function seedFor(value) {
  let n;
  try {
    n = Number(value);
  } catch {
    // An object with a non-callable valueOf/toString makes Number() throw.
    return 1;
  }
  return Number.isFinite(n) ? Math.abs(Math.trunc(n)) >>> 0 : 1;
}

export function gameById(id) {
  return GAMES.find((g) => g.id === id) || null;
}

/* A fresh game, ready to start. `best` is passed in by the caller: the high
   score belongs to the store, not to a run. */
export function createGame(id, seed = 1, best = 0) {
  const s = seedFor(seed);
  const top = Number.isFinite(best) ? Math.max(0, Math.round(best)) : 0;
  if (id === "racer") return createRacer(s, top);
  if (id === "stack") return createStack(s, top);
  if (id === "shooter") return createShooter(s, top);
  return null;
}

/* The one entry the component calls: a run only moves while it is playing.
   Input lives in the actions (a lane, a rotation), not in the clock, so a step
   is a step. */
export function stepGame(state, dt) {
  if (!state || state.status !== "playing") return state;
  const step = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.05);
  if (step <= 0) return state;
  if (state.id === "racer") return stepRacer(state, step);
  if (state.id === "stack") return stepStack(state, step);
  if (state.id === "shooter") return stepShooter(state, step);
  return state;
}

/* Discrete input: start, pause, restart, and each game's own moves. */
export function actionGame(state, action) {
  if (!state) return state;
  if (action === "start") return state.status === "ready" ? { ...state, status: "playing" } : state;
  if (action === "pause") return state.status === "playing" ? { ...state, status: "paused" } : state;
  if (action === "resume") return state.status === "paused" ? { ...state, status: "playing" } : state;
  // Restart keeps the seed and the best: a new run of the same game, not a new game.
  if (action === "restart") return createGame(state.id, state.seed, state.best);
  if (state.status !== "playing") return state;
  if (state.id === "racer") return racerAction(state, action);
  if (state.id === "stack") return stackAction(state, action);
  if (state.id === "shooter") return shooterAction(state, action);
  return state;
}

/* The result of a run, for the store. A game that is not over has no score to
   keep yet. */
export function settled(state) {
  if (!state) return null;
  if (state.status !== "won" && state.status !== "lost") return null;
  return { id: state.id, score: Math.round(state.score), won: state.status === "won", best: Math.max(state.best, Math.round(state.score)) };
}

function finish(state, won) {
  const score = Math.round(state.score);
  return { ...state, status: won ? "won" : "lost", score, best: Math.max(state.best, score) };
}

/* ------------------------------------------------------------------- racer */

export const RACER = { lanes: 3, speed0: 11, speedMax: 34, spawn0: 1.15, spawnMin: 0.42 };

export function createRacer(seed = 1, best = 0) {
  return {
    id: "racer", seed: seedFor(seed), best,
    status: "ready", t: 0, score: 0, lane: 1,
    speed: RACER.speed0, cars: [], spawnIn: RACER.spawn0, rnd: rng(seedFor(seed)),
  };
}

export function racerAction(state, action) {
  if (action === "left") return { ...state, lane: clamp(state.lane - 1, 0, RACER.lanes - 1) };
  if (action === "right") return { ...state, lane: clamp(state.lane + 1, 0, RACER.lanes - 1) };
  return state;
}

export function stepRacer(state, dt) {
  const travel = state.speed * dt;
  const cars = [];
  for (const car of state.cars) {
    const z = car.z - travel;
    // Test the crossing, not the point: a fast frame can step over the nose in
    // one move, and "was ahead, is now at or past it" catches that where
    // "is inside a 0.3 m window" let a car pass through the reader.
    if (car.lane === state.lane && car.z > 0.1 && z <= 0.1) {
      return finish({ ...state, score: state.score + travel, cars }, false);
    }
    if (z > -0.2) cars.push({ ...car, z });
  }
  let spawnIn = state.spawnIn - dt;
  const rnd = state.rnd;
  if (spawnIn <= 0) {
    // One lane is always left open: traffic, never a wall across the road.
    const free = Math.floor(rnd() * RACER.lanes);
    for (let lane = 0; lane < RACER.lanes; lane += 1) {
      if (lane !== free) cars.push({ lane, z: 1.2 + rnd() * 0.3 });
    }
    spawnIn = Math.max(RACER.spawnMin, RACER.spawn0 - (state.speed - RACER.speed0) * 0.05);
  }
  const score = state.score + travel;
  return {
    ...state, cars, spawnIn, score,
    t: state.t + dt,
    speed: Math.min(RACER.speedMax, RACER.speed0 + score * 0.02),
  };
}

/* ------------------------------------------------------------------- stack */

export const STACK = { cols: 10, rows: 16, gravity0: 1.1, gravityStep: 0.055 };

const SHAPES = [
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], w: 4 }, // I
  { cells: [[0, 0], [0, 1], [1, 1], [2, 1]], w: 3 }, // J
  { cells: [[2, 0], [0, 1], [1, 1], [2, 1]], w: 3 }, // L
  { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], w: 3 }, // S
  { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], w: 3 }, // Z
  { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], w: 2 }, // O
  { cells: [[1, 0], [0, 1], [1, 1], [2, 1]], w: 3 }, // T
];

function blankGrid() {
  return Array.from({ length: STACK.rows }, () => Array(STACK.cols).fill(0));
}

/* Rotate a piece inside its own box: the same four cells, turned a quarter. */
export function rotateCells(cells, w) {
  return cells.map(([x, y]) => [w - 1 - y, x]);
}

function fits(grid, cells, ox, oy) {
  for (const [x, y] of cells) {
    const gx = ox + x;
    const gy = oy + y;
    if (gx < 0 || gx >= STACK.cols || gy >= STACK.rows) return false;
    if (gy >= 0 && grid[gy][gx]) return false;
  }
  return true;
}

function spawnPiece(state) {
  const shape = SHAPES[Math.floor(state.rnd() * SHAPES.length)];
  const rot = 0;
  const x = Math.floor((STACK.cols - shape.w) / 2);
  const piece = { cells: shape.cells, w: shape.w, x, y: 0, rot };
  if (!fits(state.grid, piece.cells, x, 0)) return { ...state, piece, rnd: state.rnd, status: "lost", score: Math.round(state.score), best: Math.max(state.best, Math.round(state.score)) };
  return { ...state, piece, rnd: state.rnd };
}

export function createStack(seed = 1, best = 0) {
  const base = {
    id: "stack", seed: seedFor(seed), best, status: "ready",
    t: 0, score: 0, lines: 0, level: 1, grid: blankGrid(), piece: null,
    dropIn: 0, rnd: rng(seedFor(seed) + 7),
  };
  return spawnPiece(base);
}

/* Lock the piece, clear full rows, and score the clear. */
export function lockPiece(state) {
  const grid = state.grid.map((row) => row.slice());
  for (const [x, y] of state.piece.cells) {
    const gx = state.piece.x + x;
    const gy = state.piece.y + y;
    if (gy >= 0 && gy < STACK.rows && gx >= 0 && gx < STACK.cols) grid[gy][gx] = 1;
  }
  const kept = grid.filter((row) => row.some((cell) => !cell));
  const cleared = STACK.rows - kept.length;
  while (kept.length < STACK.rows) kept.unshift(Array(STACK.cols).fill(0));
  // 1 row 100, 2 rows 300, 3 rows 600, 4 rows 1000: the stack rewards the risk.
  const points = [0, 100, 300, 600, 1000][cleared] ?? 1000;
  const lines = state.lines + cleared;
  const level = 1 + Math.floor(lines / 8);
  return spawnPiece({
    ...state, grid: kept, lines, level,
    score: state.score + points,
  });
}

function movePiece(state, dx, dy) {
  const { piece } = state;
  if (!piece) return state;
  if (fits(state.grid, piece.cells, piece.x + dx, piece.y + dy)) return { ...state, piece: { ...piece, x: piece.x + dx, y: piece.y + dy } };
  return state;
}

export function stackAction(state, action) {
  const { piece } = state;
  if (!piece) return state;
  if (action === "left") return movePiece(state, -1, 0);
  if (action === "right") return movePiece(state, 1, 0);
  if (action === "rotate") {
    const cells = rotateCells(piece.cells, piece.w);
    // A rotation that does not fit is refused, not applied half-way.
    if (fits(state.grid, cells, piece.x, piece.y)) return { ...state, piece: { ...piece, cells, rot: (piece.rot + 1) % 4 } };
    return state;
  }
  if (action === "drop") {
    let next = state;
    while (fits(next.grid, next.piece.cells, next.piece.x, next.piece.y + 1)) next = { ...next, piece: { ...next.piece, y: next.piece.y + 1 }, score: next.score + 1 };
    return lockPiece(next);
  }
  return state;
}

export function stepStack(state, dt) {
  const gravity = Math.max(0.12, STACK.gravity0 - (state.level - 1) * STACK.gravityStep);
  let dropIn = state.dropIn + dt;
  let s = state;
  while (dropIn >= gravity) {
    dropIn -= gravity;
    if (fits(s.grid, s.piece.cells, s.piece.x, s.piece.y + 1)) s = { ...s, piece: { ...s.piece, y: s.piece.y + 1 } };
    else return { ...lockPiece(s), dropIn, t: state.t + dt };
  }
  return { ...s, dropIn, t: state.t + dt };
}

/* ----------------------------------------------------------------- shooter */

export const SHOOTER = { cols: 7, rows: 4, waves: 3, lives: 3, fireRate: 0.28 };

export function createShooter(seed = 1, best = 0) {
  const s = seedFor(seed);
  const base = {
    id: "shooter", seed: s, best, status: "ready",
    t: 0, score: 0, lives: SHOOTER.lives, wave: 1, x: 3,
    bullets: [], shots: [], alienDir: 1, alienDrop: 0,
    fireIn: 0, alienFireIn: 1.2, rnd: rng(s + 13), won: false,
  };
  return { ...base, aliens: makeWave() };
}

function makeWave() {
  const aliens = [];
  for (let row = 0; row < SHOOTER.rows; row += 1) {
    // Leave a margin on both sides so the block has room to march before the
    // first edge reversal; starting at 0..cols-1 made it edge-bounce and drop
    // every frame, losing the run in under half a second.
    for (let col = 0; col < SHOOTER.cols; col += 1) aliens.push({ col, row, x: 0.6 + col * 0.8, y: row, alive: true });
  }
  return aliens;
}

export function shooterAction(state, action) {
  if (action === "left") return { ...state, x: clamp(state.x - 1, 0, SHOOTER.cols - 1) };
  if (action === "right") return { ...state, x: clamp(state.x + 1, 0, SHOOTER.cols - 1) };
  if (action === "fire" && state.fireIn <= 0) {
    return { ...state, bullets: [...state.bullets, { x: state.x, y: 9.6 }], fireIn: SHOOTER.fireRate };
  }
  return state;
}

export function stepShooter(state, dt) {
  const s = { ...state, t: state.t + dt, fireIn: Math.max(0, state.fireIn - dt) };
  // Bullets go up, alien shots come down; both are points on the same grid.
  const bullets = s.bullets.map((b) => ({ ...b, y: b.y + 14 * dt })).filter((b) => b.y < 11);
  const shots = s.shots.map((b) => ({ ...b, y: b.y - 6 * dt })).filter((b) => b.y > 0);

  let aliens = s.aliens.map((a) => ({ ...a }));
  let score = s.score;
  // A hit is the nearest live alien in the bullet's column.
  for (const b of bullets) {
    const hit = aliens.filter((a) => a.alive && Math.round(a.x) === Math.round(b.x) && a.y <= b.y && a.y > b.y - 1.2).sort((p, q) => q.y - p.y)[0];
    if (hit) {
      hit.alive = false;
      b.y = 99;
      score += 10;
    }
  }
  const keptBullets = bullets.filter((b) => b.y < 11);

  // The wave advances as a block, then drops a row at every edge.
  const live = aliens.filter((a) => a.alive);
  let dir = s.alienDir;
  let drop = s.alienDrop;
  if (live.length) {
    const left = Math.min(...live.map((a) => a.x));
    const right = Math.max(...live.map((a) => a.x));
    if ((dir > 0 && right >= SHOOTER.cols - 1) || (dir < 0 && left <= 0)) {
      dir = -dir;
      drop += 0.5;
      aliens = aliens.map((a) => (a.alive ? { ...a, y: a.y + 0.5 } : a));
    } else {
      aliens = aliens.map((a) => (a.alive ? { ...a, x: a.x + dir * (1.1 + s.wave * 0.35) * dt } : a));
    }
    // Every alien reaches the floor: the room loses.
    if (aliens.some((a) => a.alive && a.y >= 9)) return finish({ ...s, aliens, bullets: keptBullets, shots, score }, false);
  }

  const rnd = s.rnd;
  let alienFireIn = s.alienFireIn - dt;
  let newShots = shots;
  if (alienFireIn <= 0 && live.length) {
    const shooter = live[Math.floor(rnd() * live.length)];
    newShots = [...shots, { x: shooter.x, y: shooter.y + 0.4 }];
    alienFireIn = Math.max(0.35, 1.5 - s.wave * 0.25);
  }
  // A shot in the player's column costs a life, and a life is all the shield there is.
  let lives = s.lives;
  const survived = [];
  for (const shot of newShots) {
    if (Math.round(shot.x) === Math.round(s.x) && shot.y <= 10 && shot.y > 9.2) lives -= 1;
    else survived.push(shot);
  }
  if (lives <= 0) return finish({ ...s, aliens, bullets: keptBullets, shots: survived, score, lives: 0 }, false);

  // A cleared wave is the next one; the third one cleared is the win.
  if (!aliens.some((a) => a.alive)) {
    if (s.wave >= SHOOTER.waves) return finish({ ...s, aliens, bullets: keptBullets, shots: survived, score, lives }, true);
    const nextWave = s.wave + 1;
    const fresh = { ...s, wave: nextWave, score: score + 50, lives, rnd };
    return { ...fresh, aliens: makeWave(), bullets: keptBullets, shots: [], alienDir: 1, alienDrop: 0, alienFireIn: 1.2, x: 3 };
  }

  return {
    ...s, aliens, bullets: keptBullets, shots: survived, score, lives,
    alienDir: dir, alienDrop: drop, alienFireIn, rnd,
  };
}
