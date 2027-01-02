// Original Skyhouse rain fitting in unit-box coordinates, shared by the
// static mesh and the live spray. The brass rim surrounds the inset plate.
// The tray is flush: the player walks in at floor level, so a step would swallow the feet.
export const TRAY_TOP = .0136;
export const PLATE = Object.freeze([.08, .88, -.04, .21, .006, .24]);

export function rainShower(THREE, fixture) {
  const [w, d, h] = fixture.size;
  const [x, y, z, width, thickness, depth] = PLATE;
  const height = (y - thickness / 2 - TRAY_TOP) * h;
  const count = 85;
  const points = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
  points.setUsage(THREE.DynamicDrawUsage);
  // A fixed spiral keeps every jet inside the octagonal face. No random
  // stream, per-frame allocation or dependence on previous render frames.
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996323;
    const radius = .44 * Math.sqrt((i + .5) / count);
    const dx = width * w * radius * Math.cos(angle);
    const dz = depth * d * radius * Math.sin(angle);
    points.setXYZ(2 * i, dx, 0, dz);
    points.setXYZ(2 * i + 1, dx, -height, dz);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", points);
  geometry.computeBoundingSphere();
  const spray = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color: 0xc1e4f2, transparent: true, opacity: .56, depthWrite: false,
  }));
  spray.position.set(fixture.at[0] + x * w, (y - thickness / 2) * h, fixture.at[1] + z * d);
  spray.visible = false;

  // Metres and seconds. Accelerate from the plate to the tray and clip
  // the tail at the plate so a new streak never starts above the fitting.
  const speed = 1.25, gravity = 9.81;
  const flight = (Math.sqrt(speed ** 2 + 2 * gravity * height) - speed) / gravity;
  const fall = age => age * (speed + gravity * age / 2);
  function update(t, running) {
    spray.visible = running;
    if (!spray.visible) return;
    for (let i = 0; i < count; i++) {
      const age = (t + flight * ((i * 37) % count) / count) % flight;
      points.setY(2 * i, -fall(Math.max(0, age - .022)));
      points.setY(2 * i + 1, -fall(age));
    }
    points.needsUpdate = true;
  }
  return { spray, update };
}
