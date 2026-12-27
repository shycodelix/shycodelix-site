// Sitting at the Room 03 desk. The simulated player never moves: these poses are
// what the body and chair show while `state.pose` runs from 0 (standing) to 1
// (seated), so standing up always returns to the exact place, facing and pitch.
export const DESK = "studio-pc";
export const SEAT_STEPS = 84;
export const SEAT = Object.freeze({
  chair: [6.7, 5.17], side: [7.38, 5.15], yaw: Math.PI,
  // The model's hip is 0.92 m up; the pad is at 0.5 m.
  // `roll` is how far the chair slides in once the player is on it.
  drop: -0.36, back: 0.02, roll: 0.3, walk: 0.46, turn: 0.72,
});
/** The chair rests a little open to the room when nobody uses it. */
export const CHAIR_IDLE = 0.62;

const ease = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
export const turnTo = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export function deskSeat({ room: { player: p }, pose, rising }) {
  const [cx, cz] = SEAT.chair, [sx, sz] = SEAT.side;
  const walk = ease(pose / SEAT.walk), sit = ease((pose - SEAT.walk) / (SEAT.turn - SEAT.walk)), swivel = ease((pose - 0.62) / 0.38);
  const dx = sx - p.x, dz = sz - p.z, far = Math.hypot(dx, dz);
  // Facing: turn into the short walk, turn to put the chair behind, then swivel in.
  const stride = far > 0.15 ? Math.atan2(rising ? -dx : dx, rising ? dz : -dz) : p.yaw;
  const t = pose / SEAT.walk;
  let yaw = turnTo(p.yaw, stride, ease(t / 0.28));
  yaw = turnTo(yaw, Math.PI / 2, ease((t - 0.72) / 0.28));
  yaw = turnTo(yaw, SEAT.yaw, swivel);
  const chair = turnTo(turnTo(CHAIR_IDLE, Math.PI / 2, walk), 0, swivel);
  // Hips stay over the pad while the chair turns under them.
  const bx = cx - Math.sin(yaw) * SEAT.back, seatZ = cz + SEAT.roll * swivel, bz = seatZ + Math.cos(yaw) * SEAT.back;
  return {
    x: lerp(lerp(p.x, sx, walk), bx, sit), z: lerp(lerp(p.z, sz, walk), bz, sit), y: SEAT.drop * sit,
    yaw, sit, chair, chairZ: seatZ, type: swivel, view: ease((pose - 0.18) / 0.82),
    // Metres per second, so the walk clip matches the ground it covers.
    speed: pose > 0 && t < 1 ? (far * 6 * t * (1 - t) * 60) / (SEAT.walk * SEAT_STEPS) : 0,
    heading: [Math.sin(stride), Math.cos(stride) * -1],
  };
}
