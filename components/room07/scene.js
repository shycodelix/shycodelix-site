/* The room shell: a small night streamer room beside a train platform.
   Blocked from the doorway first (a warm service lamp opposite the cool
   window), then dressed: desk, receiver, mic, bed, shelf, rug, door.
   Walls are named for the engine's roomBounds(): west, east, north, south. */
export const ROOM = Object.freeze({ width: 4.2, depth: 3.6, height: 2.7 });

export function createScene(THREE) {
  const group = new THREE.Group();
  group.name = "room-shell";
  const { width: W, depth: D, height: H } = ROOM;

  const plaster = new THREE.MeshStandardMaterial({ color: 0x2b2a26, roughness: 0.94 });
  const paperWall = new THREE.MeshStandardMaterial({ color: 0x33312a, roughness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x2a2119, roughness: 0.72 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x171613, roughness: 0.6 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), floorMat);
  floor.position.y = -0.05;
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), trim);
  ceiling.position.y = H + 0.05;

  const wall = (name, w, h, d, x, y, z, mat = plaster) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.name = name;
    return m;
  };
  const walls = [
    wall("wall-west", 0.1, H, D, -W / 2 - 0.05, H / 2, 0),
    wall("wall-east", 0.1, H, D, W / 2 + 0.05, H / 2, 0),
    wall("wall-north", W, H, 0.1, 0, H / 2, -D / 2 - 0.05, paperWall),
    wall("wall-south", W, H, 0.1, 0, H / 2, D / 2 + 0.05),
  ];
  group.add(floor, ceiling, ...walls);

  // A skirting line and a rug give the floor two materials at two distances.
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.09, 0.02), trim);
  skirting.position.set(0, 0.045, -D / 2 + 0.03);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), new THREE.MeshStandardMaterial({ color: 0x3d3230, roughness: 0.96 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.2, 0.002, -0.4);
  group.add(skirting, rug);

  // The window: a cut in the west wall with a deep sill, cool light and a
  // platform outside. The train crosses from -Z to +Z on the same clock as
  // the passing highlight, so its light and its body always agree.
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 2.2), trim);
  frame.position.set(-W / 2 + 0.02, 1.55, -0.35);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fc4d4, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.2), glassMat);
  glass.rotation.y = Math.PI / 2;
  glass.position.set(-W / 2 + 0.03, 1.55, -0.35);
  glass.name = "window-glass";
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 2.1), trim);
  sill.position.set(-W / 2 + 0.14, 0.94, -0.35);
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.24, 0.04), trim);
  mullion.position.set(-W / 2 + 0.07, 1.55, -0.35);
  group.add(frame, glass, sill, mullion);

  const platform = new THREE.Group();
  platform.name = "platform";
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 9), new THREE.MeshStandardMaterial({ color: 0x3a3a36, roughness: 0.9 }));
  deck.position.set(-W / 2 - 1.4, 0.06, 0);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 9), trim);
  canopy.position.set(-W / 2 - 1.5, 2.5, 0);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, toneMapped: false });
  for (let i = -2; i <= 2; i += 1) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.1), lampMat);
    lamp.position.set(-W / 2 - 1.5, 2.44, i * 1.7);
    platform.add(lamp);
  }
  const train = new THREE.Group();
  train.name = "train";
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x6f7d84, metalness: 0.6, roughness: 0.35 });
  for (let i = 0; i < 3; i += 1) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 2.6), bodyMat);
    car.position.set(-W / 2 - 2.2, 0.75, -2.8 + i * 2.7);
    const windows = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xf2e2b8, toneMapped: false }),
    );
    windows.rotation.y = Math.PI / 2;
    windows.position.set(-W / 2 - 1.64, 0.92, -2.8 + i * 2.7);
    train.add(car, windows);
  }
  platform.add(train);
  group.add(platform);

  const windowLight = new THREE.RectAreaLight(0xbcd6ff, 3.4, 2.0, 1.3);
  windowLight.position.set(-W / 2 + 0.06, 1.6, -0.35);
  windowLight.rotation.y = Math.PI / 2;
  group.add(windowLight);

  // Warm service lamp opposite the window, with visible emitter geometry.
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.24, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.5, side: THREE.DoubleSide }));
  shade.position.set(1.5, 1.58, -1.3);
  shade.rotation.x = Math.PI;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }));
  bulb.position.set(1.5, 1.48, -1.3);
  const lampLight = new THREE.PointLight(0xffc98a, 1.5, 4.2, 2);
  lampLight.position.set(1.5, 1.44, -1.3);
  group.add(shade, bulb, lampLight);

  // The desk: radio receiver, mic arm, laptop screen and a folded metal lip.
  const desk = new THREE.Group();
  desk.position.set(0.55, 0, -1.5);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.62), new THREE.MeshStandardMaterial({ color: 0x453126, roughness: 0.68 }));
  top.position.y = 0.76;
  const lip = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0x8a8f93, metalness: 0.75, roughness: 0.35 }));
  lip.position.set(0, 0.735, 0.31);
  const legs = [-0.66, 0.66].map((x) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), trim);
    leg.position.set(x, 0.38, 0);
    return leg;
  });
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0x2c2f2a, roughness: 0.45 }));
  receiver.position.set(-0.4, 0.845, 0);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 18), new THREE.MeshStandardMaterial({ color: 0xd8cfae, roughness: 0.35 }));
  dial.rotation.x = Math.PI / 2;
  dial.position.set(-0.4, 0.85, 0.16);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x1c1b19, roughness: 0.5 }));
  mic.position.set(0.1, 1.0, 0.1);
  mic.rotation.z = 0.2;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), trim);
  arm.position.set(0.2, 0.92, 0.1);
  arm.rotation.z = 1.1;
  desk.add(top, lip, ...legs, receiver, dial, mic, arm);
  group.add(desk);

  // Bed against the north wall, under the sign.
  const bed = new THREE.Group();
  bed.position.set(-1.35, 0, -1.05);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 2.0), new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.85 }));
  base.position.y = 0.17;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 1.94), new THREE.MeshStandardMaterial({ color: 0xd9d2bd, roughness: 0.95 }));
  mattress.position.y = 0.42;
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.36), new THREE.MeshStandardMaterial({ color: 0xe8e2cd, roughness: 0.98 }));
  pillow.position.set(0, 0.54, -0.72);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 1.1), new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.97 }));
  blanket.position.set(0, 0.52, 0.36);
  bed.add(base, mattress, pillow, blanket);
  group.add(bed);

  // Door frame on the south wall, behind the visitor.
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.1, 0.06), trim);
  doorFrame.position.set(1.2, 1.05, D / 2 - 0.02);
  const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.0, 0.04), new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.7 }));
  doorSlab.position.set(1.2, 1.0, D / 2 - 0.06);
  doorSlab.rotation.y = -0.22;
  group.add(doorFrame, doorSlab);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return {
    group,
    lights: { window: windowLight, lamp: lampLight },
    platform,
    train,
    update(elapsed) {
      // The train passes every 26 s; its body, its window glow and the sill
      // highlight are driven by one clock.
      const pass = (elapsed % 26) / 26;
      const travel = -6 + pass * 13;
      train.position.z = travel;
      train.visible = pass > 0.05 && pass < 0.75;
      windowLight.intensity = 2.6 + (train.visible ? 1.6 : 0) * Math.max(0, Math.sin(pass * Math.PI));
    },
  };
}
