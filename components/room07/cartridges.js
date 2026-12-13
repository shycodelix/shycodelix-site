/* Game cartridges you can pick up and inspect, after inspect-game-cartridges.
   A stepped outline extruded into two shells, a dark connector board with pads,
   a paper label in a recessed panel and a gold coat that reflects a fixed
   window strip and a dark wall. Drag turns it through 360°. */
import { saveTransform, sameTransform, easeInOut } from "./geometry.js";

function labelTexture(THREE, title, sub) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const g = c.getContext("2d");
  g.fillStyle = "#f4ecd8";
  g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "#1c1a16";
  g.lineWidth = 10;
  g.strokeRect(22, 22, 468, 340);
  g.fillStyle = "#1c1a16";
  g.font = "700 54px Georgia, serif";
  g.fillText(title, 48, 130);
  g.font = "400 28px Georgia, serif";
  g.fillText(sub, 48, 190);
  g.fillStyle = "#FE3C01";
  g.fillRect(48, 232, 150, 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createCartridges(THREE) {
  const group = new THREE.Group();
  group.name = "cartridges";

  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xb08a3c,
    metalness: 0.85,
    roughness: 0.3,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14120f, roughness: 0.55 });

  const cases = [];
  const specs = [
    { id: "cartridge-gold", w: 0.12, h: 0.133, title: "STATION 07", sub: "night shift" },
    { id: "cartridge-wide", w: 0.134, h: 0.086, title: "PLATFORM", sub: "last train" },
  ];

  specs.forEach((spec, i) => {
    // A stepped silhouette: the grip is cut into the side, not drawn on top.
    const s = new THREE.Shape();
    const w = spec.w / 2;
    const h = spec.h / 2;
    s.moveTo(-w, -h);
    s.lineTo(w, -h);
    s.lineTo(w, h - 0.016);
    s.lineTo(w - 0.012, h);
    s.lineTo(-w + 0.012, h);
    s.lineTo(-w, h - 0.016);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.0134,
      bevelEnabled: true,
      bevelSize: 0.0007,
      bevelThickness: 0.0007,
      bevelSegments: 2,
      curveSegments: 4,
    });
    const shell = new THREE.Mesh(geo, gold);
    shell.castShadow = true;
    shell.name = spec.id;

    const seam = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.96, spec.h * 0.96, 0.0012), dark);
    seam.position.z = 0.0068;
    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.w * 0.68, spec.h * 0.5),
      new THREE.MeshStandardMaterial({ map: labelTexture(THREE, spec.title, spec.sub), roughness: 0.8 }),
    );
    front.position.set(0, spec.h * 0.12, 0.0138);
    const pads = new THREE.Group();
    for (let p = 0; p < 9; p += 1) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.003, 0.0008), new THREE.MeshStandardMaterial({ color: 0xc9a44a, metalness: 0.7, roughness: 0.4 }));
      pad.position.set(-0.03 + p * 0.0075, -spec.h * 0.34, 0.0136);
      pads.add(pad);
    }
    const root = new THREE.Group();
    root.add(shell, seam, front, pads);
    root.position.set(0.34 + i * 0.3, 1.352, -1.68);
    root.rotation.set(0, -0.35 + i * 0.2, i === 0 ? 0.06 : -0.08);
    group.add(root);

    cases.push({
      id: spec.id,
      root,
      shell,
      rest: saveTransform(root.position.toArray(), root.quaternion.toArray()),
      lift: 0,
      spin: { x: 0, y: 0 },
      home: { x: root.rotation.x, y: root.rotation.y },
    });
  });

  return {
    group,
    cases,
    picks: cases.map((c) => c.shell),
    byMesh(mesh) {
      let n = mesh;
      while (n && !cases.some((c) => c.shell === n)) n = n.parent;
      return cases.find((c) => c.shell === n) || null;
    },
    /* Return lands on the exact saved matrix; the test calls this too. */
    restore(c, pos, quat) {
      c.root.position.fromArray(pos);
      c.root.quaternion.fromArray(quat);
      return sameTransform(saveTransform(c.root.position.toArray(), c.root.quaternion.toArray()), { position: pos, quaternion: quat });
    },
    drag(c, dx, dy) {
      if (!c) return;
      c.spin.y += dx * 0.01;
      c.spin.x += dy * 0.006;
    },
    update(dt, held) {
      for (const c of cases) {
        const target = held === c.id ? 1 : 0;
        c.lift += Math.sign(target - c.lift) * Math.min(Math.abs(target - c.lift), dt * 2.6);
        const k = easeInOut(c.lift);
        c.root.position.set(c.rest.position[0], c.rest.position[1] + k * 0.06, c.rest.position[2] + k * 0.42);
        if (held === c.id) {
          c.root.rotation.y = c.home.y + Math.PI * 2 * Math.min(1, Math.abs(c.spin.y) / (Math.PI * 2)) * Math.sign(c.spin.y || 1);
          c.root.rotation.x = c.home.x + c.spin.x;
        } else {
          c.spin.x *= 1 - Math.min(1, dt * 6);
          c.spin.y *= 1 - Math.min(1, dt * 6);
          c.root.rotation.y += (c.home.y - c.root.rotation.y) * Math.min(1, dt * 4);
          c.root.rotation.x += (c.home.x - c.root.rotation.x) * Math.min(1, dt * 4);
        }
      }
    },
  };
}
