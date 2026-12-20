// Reused whole CC0 assets from the Open World ledger, placed on the Kanda quay
// and terrace. No file is copied: every path is a whole glTF already recorded
// in public/assets/open-world/manifest.json and the engine absorb ledger. The
// tracked narrow fixture scripts/fixtures/kanda-provenance.json is checked for
// exact parity with that ledger at the revision engine.lock.json pins.
export const KANDA_REUSED = [
  {
    id: "vehicle-city-car",
    url: "/assets/open-world/vehicles/CityCar.glb",
    ledger: "vehicle-city-car",
    height: 1.42,
    copies: [{ x: -2.1, y: -4.6, z: -14.05, rot: Math.PI / 2 }],
  },
  {
    id: "vehicle-sedan",
    url: "/assets/open-world/vehicles/k-car-sedan.glb",
    ledger: "vehicle-sedan",
    height: 1.34,
    copies: [{ x: 3.6, y: -4.6, z: -14.2, rot: -Math.PI / 2 }],
  },
  {
    id: "vehicle-box",
    url: "/assets/open-world/vehicles/k-car-box.glb",
    ledger: "vehicle-box",
    height: 1.72,
    copies: [{ x: -8.2, y: -4.6, z: -13.7, rot: Math.PI / 2 }],
  },
  {
    id: "vehicle-ambulance",
    url: "/assets/open-world/vehicles/k-car-ambulance.glb",
    ledger: "vehicle-ambulance",
    height: 1.72,
    copies: [{ x: 7.9, y: -4.6, z: -13.05, rot: -Math.PI / 2 }],
  },
  {
    id: "prop-hydrant",
    url: "/assets/open-world/props/hydrant.glb",
    ledger: "hydrant.glb",
    height: 0.82,
    copies: [{ x: 2.35, y: -0.62, z: -12.2, rot: 0.25 }],
  },
  {
    id: "prop-bench-plaza",
    url: "/assets/open-world/props/bench-plaza.glb",
    ledger: "bench-plaza.glb",
    height: 0.86,
    copies: [{ x: -3.35, y: -0.62, z: -11.85, rot: Math.PI }],
  },
  {
    id: "prop-mailbox",
    url: "/assets/open-world/props/mailbox.glb",
    ledger: "mailbox.glb",
    height: 1.08,
    copies: [{ x: 2.25, y: -0.62, z: -11.25, rot: 0.15 }],
  },
  {
    id: "prop-vending",
    url: "/assets/open-world/props/vending.glb",
    ledger: "vending.glb",
    height: 1.86,
    copies: [{ x: -8.55, y: -0.62, z: -10.15, rot: 0.38 }],
  },
  {
    id: "prop-dumpster",
    url: "/assets/open-world/props/dumpster.glb",
    ledger: "dumpster.glb",
    height: 1.38,
    copies: [{ x: 7.65, y: -4.56, z: -12.35, rot: 0.08 }],
  },
];
