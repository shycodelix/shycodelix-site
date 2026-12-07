/* ---------------------------------------------------------------------------
   Avante Engine — the vehicle solver.

   One model of a car, stepped by every surface that drives: WANGAN.EXE's
   expressway cabinet and the open world's district both call `stepVehicle`, so
   the same gearbox, the same turbo and the same tyre decide both. A car tuned
   on the boulevard is the car that shows up on the bayshore, because there is
   only one car underneath.

   Units are metres and seconds. `top` is the top speed in m/s, `accel` is
   metres per second squared at full throttle in the torque band, `grip` is
   0.2–1.2 (how much lateral load the tyres hold), `spool` is how fast the turbo
   builds. Nothing here reads the clock, the DOM or `Math.random`: a step is a
   function of the state and the input, so a replay is a replay.
   --------------------------------------------------------------------------- */

/** Six speeds, first to top. The ratios are the gearbox, not the car. */
export const GEAR_RATIOS = Object.freeze([3.42, 2.31, 1.66, 1.28, 1.05, 0.86]);
export const FINAL_DRIVE = 3.9;
export const IDLE_RPM = 900;
export const REDLINE_RPM = 7600;

/** How fast the car backs up, in m/s. Brake from rest is a reverse: the floor
 *  is `Vehicle::REVERSE_SPEED` in Rust, the same number, because the mirror is
 *  a mirror — a car that could only stop could not leave the corner it drove
 *  into. */
export const REVERSE_SPEED = 8;

// Where in a gear the box shifts: past 97% of the gear's top for an upshift,
// under 58% of the gear below for a downshift. The gap between them is the
// hysteresis that keeps a car at a steady speed from hunting between two gears.
const SHIFT_UP = 0.97;
const SHIFT_DOWN = 0.58;
const SHIFT_TIME = 0.18;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/**
 * The torque curve as a fraction of peak, peaking at 5200 rpm and falling to the
 * floor by the limiter. A curve, not a table: the same shape for every car,
 * scaled by `accel`, which is what makes a van and a coupé comparable.
 *
 * The fall above the peak is steeper than the climb below it, because that is
 * what a turbo engine does: it pulls from 3000 and then runs out of breath.
 * @param {number} rpm
 */
export function torqueAt(rpm) {
  const x = (rpm - 5200) / 2600;
  return clamp(1 - x * x * (x > 0 ? 0.9 : 0.55), 0.32, 1);
}

/**
 * The road speed (m/s) a gear reaches at the limiter, for a car whose top gear
 * tops out at `top`. First is 25% of top, top gear is all of it.
 * @param {number} gear @param {number} top
 */
export function gearTopSpeed(gear, top) {
  const at = clamp(Math.round(gear), 1, GEAR_RATIOS.length) - 1;
  const tallest = GEAR_RATIOS[GEAR_RATIOS.length - 1];
  return Math.max(0.5, top * (tallest / GEAR_RATIOS[at]));
}

/** The needle in a gear: idle at a standstill, the limiter at the gear's top. */
export function rpmFor(speed, gear, top, redline = REDLINE_RPM) {
  const ceiling = gearTopSpeed(gear, top);
  return clamp(IDLE_RPM + (Math.max(0, speed) / ceiling) * (redline - IDLE_RPM), IDLE_RPM, redline);
}

/** Which gear the box would be in at this speed, top-down. */
export function gearForSpeed(speed, top) {
  for (let gear = GEAR_RATIOS.length; gear > 1; gear -= 1) {
    if (speed >= gearTopSpeed(gear, top) * SHIFT_DOWN) return gear;
  }
  return 1;
}

/**
 * How much of the wake a car `gap` metres ahead gives you, 0 to 1.
 *
 * Drafting is close and behind: past `reach` there is no wake at all, inside
 * `full` the car is in the dirty air and gets the whole thing. Between the two
 * it ramps, so a car closing on a rival feels the tow arrive rather than a step.
 *
 * @param {number} gap metres between the two cars, nose to tail
 * @param {{ reach?: number, full?: number }} [options]
 */
export function draftStrength(gap, { reach = 260, full = 45 } = {}) {
  if (!Number.isFinite(gap) || gap <= 0) return 0;
  if (gap >= reach) return 0;
  if (gap <= full) return 1;
  return (reach - gap) / (reach - full);
}

/** A car, ready to be stepped. `spec` is kept so a step can default to it. */
export function createVehicle(spec = {}) {
  return {
    speed: 0,
    gear: 1,
    rpm: IDLE_RPM,
    boost: 0,
    slip: 0,
    drift: 0,
    limiter: 0,
    shiftAt: 0,
    spec: sanitizeSpec(spec),
  };
}

/** A number the solver can trust: out of range is clamped, nonsense is a default. */
function positive(value, fallback, low, high) {
  const number = Number(value);
  return clamp(Number.isFinite(number) && number > 0 ? number : fallback, low, high);
}

/** A spec with every field a number the solver can trust. */
export function sanitizeSpec(spec = {}) {
  return {
    top: positive(spec.top, 83, 4, 160),
    accel: positive(spec.accel, 9.4, 1, 60),
    grip: positive(spec.grip, 0.82, 0.2, 1.2),
    spool: positive(spec.spool, 0.7, 0.05, 1),
  };
}

/**
 * One step of the car.
 *
 * Input: `throttle` and `brake` 0–1, `steer` -1–1, `handbrake` boolean, `auto`
 * (default true) for the gearbox, and `draft` 0–1 from `draftStrength`.
 *
 * The order is the order a driver feels: the gearbox sets the needle, the
 * needle sets the torque, the turbo lags behind the throttle, the tyres decide
 * how much of that force reaches the road, and the air decides how much of the
 * top end survives.
 *
 * @param {ReturnType<typeof createVehicle>} vehicle mutated in place
 * @param {{ throttle?: number, brake?: number, steer?: number, handbrake?: boolean, auto?: boolean, draft?: number }} [input]
 * @param {object} [spec] defaults to the spec the vehicle was created with
 * @param {number} [dt] seconds
 */
export function stepVehicle(vehicle, input = {}, spec = vehicle.spec, dt = 1 / 60) {
  const car = vehicle;
  const settings = spec ? sanitizeSpec(spec) : car.spec || sanitizeSpec();
  car.spec = settings;

  const step = clamp(Number(dt) || 0, 0, 0.1);
  if (!step) return telemetry(car);

  const throttle = clamp(Number(input.throttle) || 0, 0, 1);
  const brake = clamp(Number(input.brake) || 0, 0, 1);
  const steer = clamp(Number(input.steer) || 0, -1, 1);
  const handbrake = Boolean(input.handbrake);
  const draft = clamp(Number(input.draft) || 0, 0, 1);
  const auto = input.auto !== false;

  car.gear = clamp(Math.round(car.gear || 1), 1, GEAR_RATIOS.length);
  // A negative speed is a state, not an error: brake from rest is a reverse,
  // and wiping it here would make the floor below unreachable.
  car.speed = Number.isFinite(Number(car.speed)) ? Number(car.speed) : 0;
  car.shiftAt = Math.max(0, (car.shiftAt || 0) - step);

  // --- the gearbox ---------------------------------------------------------
  // An automatic box shifts on wheel speed, and only when the last shift has
  // finished: a shift that overlaps the previous one is how a car ends up in
  // two gears at once at 3 a.m.
  if (auto && car.shiftAt <= 0) {
    const ceiling = gearTopSpeed(car.gear, settings.top);
    if (car.speed > ceiling * SHIFT_UP && car.gear < GEAR_RATIOS.length) {
      car.gear += 1;
      car.shiftAt = SHIFT_TIME;
      car.boost = Math.max(0, car.boost - 0.12);
    } else if (car.gear > 1 && car.speed < gearTopSpeed(car.gear - 1, settings.top) * SHIFT_DOWN) {
      car.gear -= 1;
      car.shiftAt = SHIFT_TIME;
    }
  }

  const ceiling = gearTopSpeed(car.gear, settings.top);
  car.rpm = rpmFor(car.speed, car.gear, settings.top);
  // The limiter is a hard cut, not a suggestion: the last 1.5% of the needle
  // takes 85% of the torque away, which is what makes the needle bounce
  // instead of climbing through the red.
  car.limiter = clamp((car.rpm - REDLINE_RPM * 0.985) / (REDLINE_RPM * 0.015), 0, 1);

  const ratio = GEAR_RATIOS[car.gear - 1] / GEAR_RATIOS[0];
  const pull = 0.62 + 0.38 * ratio;
  const torque = torqueAt(car.rpm) * pull * (1 - car.limiter * 0.85);

  // --- the turbo -----------------------------------------------------------
  // Spool is pressure, so it fills the gap it has left rather than climbing in
  // a straight line: the first second is most of the boost and the last is the
  // part nobody notices. A tow spools it faster.
  if (throttle > 0.1) {
    const rate = (0.55 + settings.spool) * (1 + draft * 0.35);
    car.boost = clamp(car.boost + (1 - car.boost) * rate * step, 0, 1);
  } else {
    // Off the throttle the wastegate opens: the drop is faster the fuller it
    // was, because a pressurised pipe empties quickly and then slowly.
    car.boost = clamp(car.boost - step * (0.9 + car.boost), 0, 1);
  }

  const force = throttle * settings.accel * torque + car.boost * settings.accel * 0.32;

  // --- the tyres -----------------------------------------------------------
  // Lateral demand is the steering angle at speed; the tyres hold what grip
  // says they hold, and everything past that becomes a slip angle. The slide is
  // signed, so counter-steering against it recovers it faster.
  const lateral = steer * car.speed * (handbrake ? 2.9 : 2.1);
  const hold = settings.grip * 9.81 * 1.35 * (handbrake ? 0.55 : 1);
  const excess = Math.abs(lateral) / Math.max(0.2, hold) - 0.78;
  const target = excess > 0
    ? clamp(Math.sign(lateral) * excess * (handbrake ? 1.7 : 1.05), -1, 1)
    : 0;
  const slipNow = car.slip || 0;
  const rate = Math.min(1, step * (handbrake ? 8 : 5));
  car.slip = clamp(slipNow + (target - slipNow) * rate, -1, 1);
  // A driver who turns into the slide gets it back; one who holds it gets the
  // wall. Only the steering that opposes the slip counts as counter-steer.
  if (Math.abs(car.slip) > 0.3 && steer * car.slip < 0) {
    car.slip *= 1 - Math.min(0.5, step * 2.2);
  }
  car.drift = car.slip;

  // --- the road and the air ------------------------------------------------
  const draftDrag = 1 - 0.3 * draft;
  const drag = car.speed * 0.012 * (1 + car.speed / settings.top) * draftDrag;
  const scrub = 1 - Math.abs(car.slip) * 0.22;
  car.speed += (force * scrub - brake * 11 - drag) * step;
  if (handbrake) car.speed -= car.speed * 0.35 * step;
  car.speed = clamp(car.speed, -REVERSE_SPEED, settings.top * 1.02);

  return telemetry(car);
}

/** What a surface reads after a step. The car itself is the state. */
export function telemetry(car) {
  return {
    speed: car.speed,
    gear: car.gear,
    rpm: car.rpm,
    boost: car.boost,
    slip: car.slip,
    limiter: car.limiter,
  };
}

/** A manual shift, for a cabinet with a gear lever. Returns the new gear. */
export function shiftVehicle(vehicle, direction) {
  const next = clamp(Math.round(vehicle.gear || 1) + Math.sign(direction || 0), 1, GEAR_RATIOS.length);
  if (next === vehicle.gear) return vehicle.gear;
  vehicle.gear = next;
  vehicle.boost = Math.max(0, (vehicle.boost || 0) - 0.12);
  return vehicle.gear;
}
