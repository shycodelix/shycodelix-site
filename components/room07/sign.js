/* The station sign above the bed, after animate-a-station-sign.
   Two painted rows in one atlas, a recessed luminous panel, a dusty cover and
   a warm spill on the wall. The mix never drops the light to zero. */
import { signMix, signEmission, roomFont } from "./geometry.js";

const ROWS = [
  { title: "KANDA", line: "23:40 · LAST TRAIN", sub: "14°C · AQI 32" },
  { title: "KANDA", line: "00:06 · PLATFORM 3", sub: "13°C · AQI 29" },
];

function paint(THREE, row) {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 300;
  const g = c.getContext("2d");
  g.fillStyle = "#0b0d10";
  g.fillRect(0, 0, 1536, 300);
  const glow = g.createLinearGradient(0, 0, 0, 300);
  glow.addColorStop(0, "#f6ecd2");
  glow.addColorStop(1, "#e9d9b4");
  g.fillStyle = glow;
  g.fillRect(26, 26, 1484, 248);
  g.fillStyle = "#16130f";
  const family = roomFont();
  g.font = `700 118px ${family}`;
  g.textAlign = "center";
  g.fillText(row.title, 420, 132);
  g.font = `600 52px ${family}`;
  g.fillText(row.line, 1120, 120);
  g.font = `400 44px ${family}`;
  g.fillText(row.sub, 1120, 196);
  g.fillStyle = "#FE3C01";
  g.fillRect(70, 214, 300, 22);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createSign(THREE) {
  const group = new THREE.Group();
  group.name = "sign";

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.34, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x22201c, roughness: 0.5, metalness: 0.2 }),
  );
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.38, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x4a463c, roughness: 0.35, metalness: 0.6 }),
  );
  rim.position.z = -0.02;
  const rows = ROWS.map((row, i) => {
    const mat = new THREE.MeshBasicMaterial({ map: paint(THREE, row), toneMapped: false, transparent: true, opacity: i === 0 ? 1 : 0 });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.26), mat);
    panel.position.z = 0.043; // clear of the housing face: no z-fighting
    return panel;
  });
  const cover = new THREE.Mesh(
    new THREE.PlaneGeometry(1.34, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xdfe8ff, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.09 }),
  );
  cover.position.z = 0.05;
  group.add(housing, rim, ...rows, cover);
  group.position.set(0, 1.96, -1.74); // proud of the wall, not inside it

  const spill = new THREE.PointLight(0xffe0b0, 0.8, 3.4, 2);
  spill.position.set(0, 1.76, -1.58);
  group.add(spill);

  return {
    group,
    picks: [housing],
    id: "sign",
    update(elapsed) {
      const mix = signMix(elapsed);
      const emission = signEmission(elapsed);
      // emission is a floor on the light, never on the paint: the panel stays
      // legible (0.7) and only dips a little when a row changes.
      const light = 0.7 + 0.45 * emission;
      rows[0].material.opacity = 1 - mix;
      rows[0].material.color.setScalar(light);
      rows[1].material.opacity = mix;
      rows[1].material.color.setScalar(light);
      // The wipe: each row shifts by a couple of pixels as it takes over.
      rows[1].position.x = (1 - mix) * -0.02;
      spill.intensity = 0.5 + 0.5 * emission;
    },
  };
}
