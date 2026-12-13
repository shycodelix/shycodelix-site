/* Retro consoles and a CRT, after model-retro-consoles.
   Two silhouettes that read apart at the doorway: a front loader with a dark
   lower pan and a hinged flap, and a top loader with a stepped shell and a
   raised slot. Ivory shells, thumb-polished contact areas, cables with sag. */
function legend(THREE, text) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#e6ddc4";
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#23201a";
  g.font = "600 44px Helvetica, Arial, sans-serif";
  g.fillText(text, 20, 82);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function screenTexture(THREE) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const g = c.getContext("2d");
  g.fillStyle = "#0d1412";
  g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#8bf5c4";
  g.font = "600 34px monospace";
  g.fillText("ROOM 07", 32, 70);
  g.fillText("23:40  KANDA", 32, 118);
  g.fillStyle = "#FE3C01";
  g.fillRect(32, 150, 120, 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return { tex: t, canvas: c, ctx: g };
}

export function createConsoles(THREE) {
  const group = new THREE.Group();
  group.name = "consoles";
  const ivory = new THREE.MeshStandardMaterial({ color: 0xe3dac2, roughness: 0.62, metalness: 0 });
  const worn = new THREE.MeshStandardMaterial({ color: 0xcbc0a4, roughness: 0.78 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1916, roughness: 0.5, metalness: 0.1 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.4), new THREE.MeshStandardMaterial({ color: 0x2c2119, roughness: 0.8 }));
  table.position.set(0.02, 0.98, -1.62);
  table.receiveShadow = true;
  group.add(table);

  // Front loader: wide low box, dark lower pan, hinged flap, vent stripe.
  const front = new THREE.Group();
  front.position.set(-0.28, 1.0, -1.58);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.066, 0.28), dark);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.042, 0.3), ivory);
  upper.position.y = 0.054;
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.16), worn);
  flap.position.set(0, 0.04, 0.16);
  flap.rotation.x = -0.14;
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.24), dark);
  vent.position.set(0.16, 0.054, 0);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.04),
    new THREE.MeshStandardMaterial({ map: legend(THREE, "SHY-01"), roughness: 0.8 }),
  );
  label.position.set(-0.04, 0.055, 0.151);
  front.add(lower, upper, flap, vent, label);
  front.name = "console-front";

  // Top loader: stepped shell, raised slot, two paddle switches.
  const top = new THREE.Group();
  top.position.set(0.22, 1.0, -1.56);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.26), ivory);
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.2), worn);
  step.position.y = 0.043;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.04), dark);
  slot.position.set(0, 0.063, 0.01);
  const sw1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.02), dark);
  sw1.position.set(-0.07, 0.063, 0.075);
  const sw2 = sw1.clone();
  sw2.position.x = 0.07;
  const label2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.035),
    new THREE.MeshStandardMaterial({ map: legend(THREE, "SHY-02"), roughness: 0.8 }),
  );
  label2.position.set(0, 0.014, 0.132);
  top.add(base, step, slot, sw1, sw2, label2);
  top.name = "console-top";

  // Cables: a tube with sag, from each pad to a visible anchor behind the table.
  const cable = (from, to) => {
    const curve = new THREE.CatmullRomCurve3([from, from.clone().add(new THREE.Vector3(0, -0.03, -0.08)), to]);
    return new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.0045, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x24211c, roughness: 0.7 }),
    );
  };
  group.add(cable(new THREE.Vector3(-0.4, 1.03, -1.5), new THREE.Vector3(-0.4, 0.98, -1.76)));
  group.add(cable(new THREE.Vector3(0.1, 1.03, -1.5), new THREE.Vector3(0.1, 0.98, -1.76)));

  // The CRT: bezel, gasket, bowed glass, emissive desktop.
  const screen = screenTexture(THREE);
  const crt = new THREE.Group();
  crt.position.set(0.74, 1.0, -1.58);
  crt.rotation.y = -0.3;
  const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.29, 0.34), ivory);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.03, 20), worn);
  foot.position.y = -0.16;
  const gasket = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.21, 0.01), dark);
  gasket.position.z = 0.171;
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: screen.tex, roughness: 0.15, metalness: 0.1, emissive: 0xffffff, emissiveMap: screen.tex, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
  );
  glass.scale.set(0.13, 0.05, 0.04);
  glass.rotation.x = -Math.PI / 2;
  glass.position.z = 0.176;
  crt.add(caseMesh, foot, gasket, glass);

  group.add(front, top, crt);

  return {
    group,
    // The whole case is the target: a visitor aims at a console, not at one
    // of its buttons.
    picks: [front, top],
    screen,
    ids: ["console-front", "console-top"],
    update(elapsed) {
      const g = screen.ctx;
      g.fillStyle = "#0d1412";
      g.fillRect(0, 0, 512, 384);
      g.fillStyle = "#8bf5c4";
      g.font = "600 34px monospace";
      g.fillText("ROOM 07", 32, 70);
      g.fillText(`${String(23 + (elapsed % 1 < 0.5 ? 0 : 0)).padStart(2, "0")}:${String(Math.floor(elapsed) % 60).padStart(2, "0")}`, 32, 118);
      g.fillStyle = "#FE3C01";
      g.fillRect(32, 150, 120, 10);
      g.fillStyle = "#8bf5c4";
      g.font = "400 22px monospace";
      g.fillText("platform light 32%", 32, 220);
      screen.tex.needsUpdate = true;
    },
  };
}
