// Fits the supplied walk and run clips to the Engine's speeds. The simulation moves
// the player; this only poses legs and head, after the mixer and before drawing.
//
// People share extra speed between quicker and longer steps, and the clips were made
// for other speeds (about 1.5 and 4.5 m/s). So: cadence takes `tempo`, the stride takes
// the rest, and a foot that carries weight is held where it landed.
import { PLAYER } from "../../packages/avante-engine/src/room.js";

const SAMPLES = 48, SIDES = ["Left", "Right"];
/** Steps a minute at full pace, and how high the feet swing compared with the clip. */
const STYLE = { walk: { steps: 150, lift: 1, drop: .034 }, run: { steps: 164, lift: .6, drop: .014 } };

/** The supplied walk ends up to 10 degrees from where it starts. Spread that over the last third. */
export function closeLoop(THREE, clip) {
  const first = new THREE.Quaternion(), last = new THREE.Quaternion(), q = new THREE.Quaternion(), none = new THREE.Quaternion();
  for (const { times, values, ValueTypeName } of clip.tracks) {
    const n = times.length, size = values.length / n, share = (i) => THREE.MathUtils.smoothstep(times[i] / times[n - 1], .67, 1);
    if (n < 4) continue;
    if (ValueTypeName === "quaternion") {
      first.fromArray(values, 0); last.fromArray(values, 4 * (n - 1)).invert().premultiply(first);
      for (let i = 0; i < n; i++) q.fromArray(values, 4 * i).premultiply(first.copy(none).slerp(last, share(i))).toArray(values, 4 * i);
    } else {
      const gap = Array.from({ length: size }, (_, k) => values[k] - values[size * (n - 1) + k]);
      for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) values[size * i + k] += gap[k] * share(i);
    }
  }
}

export function createGait(THREE, root, mixer, actions) {
  const node = (name) => root.getObjectByName(name);
  const legs = SIDES.map((s) => ({ hip: node(s + "UpLeg"), knee: node(s + "Leg"), ankle: node(s + "Foot"), toe: node(s + "ToeBase"), pinned: null, slide: new THREE.Vector3(), target: new THREE.Vector3(), sole: new THREE.Quaternion() }));
  const arms = SIDES.map((s) => ({ shoulder: node(s + "Arm"), elbow: node(s + "ForeArm"), wrist: node(s + "Hand") })).filter((m) => m.shoulder && m.elbow && m.wrist);
  const hips = node("Hips"), head = node("Head");
  if (!hips || !head || legs.some((l) => !l.hip || !l.knee || !l.ankle || !l.toe)) return null;

  // Read each clip once: when a foot bears weight, and how fast the ground passes under it.
  const cycles = {};
  for (const name of ["walk", "run"]) if (actions[name]) {
    const action = actions[name].play(), { duration } = action.getClip(), feet = [[], []], at = new THREE.Vector3(), gaze = [0, 0, 0, 0], look = new THREE.Quaternion();
    for (let i = 0; i < SAMPLES; i++) {
      action.time = duration * i / SAMPLES; mixer.update(0); root.updateMatrixWorld(true);
      head.getWorldQuaternion(look); const sign = Math.sign(look.w) || 1; look.toArray().forEach((n, k) => { gaze[k] += n * sign; });
      legs.forEach((leg, s) => { leg.toe.getWorldPosition(at); feet[s].push({ y: at.y, z: at.z, ankle: leg.ankle.getWorldPosition(new THREE.Vector3()).y }); });
    }
    action.stop();
    const floor = feet.map((f) => Math.min(...f.map((p) => p.y))), down = feet.map((f, s) => f.map((p) => p.y < floor[s] + (name === "run" ? .03 : .018)));
    let back = 0, held = 0;
    feet.forEach((f, s) => f.forEach((p, i) => { const q = f[(i + 1) % SAMPLES]; if (down[s][i] && down[s][(i + 1) % SAMPLES]) { back += p.z - q.z; held++; } }));
    const speed = back / held / (duration / SAMPLES), ref = name === "run" ? PLAYER.run : PLAYER.walk, tempo = STYLE[name].steps / 60 * duration / 2;
    // Passing stance with the left leg loaded: the calmest moment to leave or join a stand.
    let pass = 0; for (let i = 0; i < SAMPLES; i++) if (down[0][i] && Math.abs(feet[0][i].z - feet[1][i].z) < (down[0][pass] ? Math.abs(feet[0][pass].z - feet[1][pass].z) : 9)) pass = i;
    cycles[name] = { gaze: new THREE.Quaternion(...gaze).normalize(), duration, down, tempo, reach: ref / (speed * tempo), pass: pass / SAMPLES, floor: feet.map((f) => Math.min(...f.map((p) => p.ankle))), ...STYLE[name] };
  }
  if (!cycles.walk || !cycles.run) return null;

  const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3(), T = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), axis = new THREE.Vector3(), side = new THREE.Vector3(), ahead = new THREE.Vector3();
  const q = new THREE.Quaternion(), p = new THREE.Quaternion(), level = new THREE.Quaternion();
  let weight = 0, stride = 1, lift = 1, drop = 0, jog = 0;

  /** Turn a bone by a world rotation. */
  function turn(bone, world) {
    bone.parent.getWorldQuaternion(p);
    bone.quaternion.premultiply(world.premultiply(level.copy(p).invert()).multiply(p));
    bone.updateWorldMatrix(false, true);
  }
  function place(leg) {
    leg.hip.getWorldPosition(H); leg.knee.getWorldPosition(K); leg.ankle.getWorldPosition(A);
    const thigh = H.distanceTo(K), shin = K.distanceTo(A);
    a.copy(leg.target).sub(H); const whole = thigh + shin, soft = .955 * whole, asked = a.length();
    // Ease towards full length. A hard stop would make the knee pop straight.
    const far = Math.max(Math.abs(thigh - shin) + .05, asked < soft ? asked : soft + .04 * whole * (1 - Math.exp((soft - asked) / (.04 * whole))));
    leg.target.copy(H).addScaledVector(a.normalize(), far);
    // Close or open the knee until the ankle is the right distance from the hip…
    a.copy(K).sub(H).normalize(); b.copy(A).sub(K).normalize();
    axis.crossVectors(a, b); if (axis.length() < .02 || axis.dot(side) < 0) axis.copy(side); axis.normalize();
    const now = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)), want = Math.PI - Math.acos(THREE.MathUtils.clamp((thigh ** 2 + shin ** 2 - far ** 2) / (2 * thigh * shin), -1, 1));
    turn(leg.knee, q.setFromAxisAngle(axis, want - now));
    // …then swing the whole leg from the hip, and give the sole its own angle back.
    leg.ankle.getWorldPosition(A); a.copy(A).sub(H).normalize(); b.copy(leg.target).sub(H).normalize();
    turn(leg.hip, q.setFromUnitVectors(a, b));
    leg.ankle.parent.getWorldQuaternion(p); leg.ankle.quaternion.copy(p.invert().multiply(leg.sole)); leg.ankle.updateWorldMatrix(false, true);
  }
  /** The run clip throws a straight arm forward. At a jog the elbow stays near a
   *  right angle, and closes a little more as the hand comes up in front. */
  function fold({ shoulder, elbow, wrist }, amount) {
    shoulder.getWorldPosition(H); elbow.getWorldPosition(K); wrist.getWorldPosition(A);
    a.copy(K).sub(H).normalize(); b.copy(A).sub(K).normalize();
    const now = a.angleTo(b), want = THREE.MathUtils.lerp(now, 1.46 + .6 * Math.max(0, a.dot(ahead)) + .1 * (now - 1.5), amount);
    // Bend the way the clip does, or forwards when the arm is nearly straight.
    axis.crossVectors(a, b).addScaledVector(side, -.4); axis.addScaledVector(a, -axis.dot(a)).normalize();
    T.copy(a).applyAxisAngle(axis, want);
    turn(elbow, q.setFromUnitVectors(b, T));
  }
  return {
    cycles,
    /** Cadence for a pace from 0 to 1. Half of any slowing is shorter steps. */
    tempo: (name, pace) => cycles[name].tempo * Math.sqrt(Math.max(0, pace)),
    /** Where `to` should start so both feet carry on with the step they are in. */
    join(from, to, phase) { const c = cycles[to]; return ((cycles[from] ? phase - cycles[from].pass + c.pass : c.pass) % 1 + 1) % 1 * c.duration; },
    release() { weight = 0; for (const leg of legs) { leg.pinned = null; leg.slide.set(0, 0, 0); } },
    update({ name, phase, pace, moving, yaw }, dt) {
      const cycle = cycles[name], ease = 1 - Math.exp(-10 * dt);
      weight += ((moving && cycle ? 1 : 0) - weight) * (1 - Math.exp(-14 * dt));
      if (cycle) { stride += (cycle.reach * Math.sqrt(pace) - stride) * ease; lift += (cycle.lift - lift) * ease; drop += (cycle.drop * pace - drop) * ease; }
      if (weight < .002) { for (const leg of legs) { leg.pinned = null; leg.slide.set(0, 0, 0); } return; }
      root.updateWorldMatrix(true, true);
      ahead.set(Math.sin(yaw), 0, -Math.cos(yaw)); side.set(-Math.cos(yaw), 0, -Math.sin(yaw)); // A folding knee turns about his left.
      hips.getWorldPosition(H);
      legs.forEach((leg, s) => {
        leg.ankle.getWorldPosition(A); leg.toe.getWorldPosition(T); leg.ankle.getWorldQuaternion(leg.sole);
        const along = T.clone().sub(H).dot(ahead), up = A.y - root.position.y - (cycle?.floor[s] ?? 0);
        leg.target.copy(A).addScaledVector(ahead, along * (stride - 1) * weight);
        if (up > 0) leg.target.y += up * (lift - 1) * weight;
        T.add(leg.target).sub(A);
        const bears = moving && cycle?.down[s][Math.floor(phase * SAMPLES) % SAMPLES];
        if (bears) {
          leg.pinned ??= T.clone().add(leg.slide);
          leg.slide.subVectors(leg.pinned, T).setY(0);
          // A sharp turn or a blocked step would stretch the leg: let go and step again.
          if (leg.slide.length() > .24) leg.slide.setLength(.24);
        } else { leg.pinned = null; leg.slide.multiplyScalar(Math.exp(-7 * dt)); }
        leg.target.add(leg.slide.clone().multiplyScalar(weight));
      });
      // Longer steps need a slightly lower pelvis, or the trailing leg runs out of length.
      hips.parent.getWorldScale(b); hips.position.y -= drop * weight / b.y; hips.updateWorldMatrix(false, true);
      legs.forEach(place);
      jog += ((moving && name === "run" ? 1 : 0) - jog) * (1 - Math.exp(-9 * dt));
      if (jog > .002) for (const arm of arms) fold(arm, jog * weight);
      // The eyes look where he is going. Take back half of the nod and sway the
      // spine passes up, around the tilt the clip holds on average.
      if (!cycle) return;
      root.getWorldQuaternion(q).multiply(cycle.gaze).premultiply(head.parent.getWorldQuaternion(level).invert()).normalize();
      head.quaternion.slerp(q, .5 * weight);
    },
  };
}

