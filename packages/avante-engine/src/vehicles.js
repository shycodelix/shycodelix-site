/* ---------------------------------------------------------------------------
   Avante Engine — the vehicle catalogue.

   Five machines, five different arguments: a street coupe that rotates, a
   convertible that oversteers, a muscle car that refuses to stop rotating, a van
   that cannot lose grip, and a boat that has no business being compared to the
   others. The sim reads `top`, `accel`, `grip` and `spool`; the renderer reads
   `color`, `underglow` and `body`.

   Mods are a pure transform over a spec, so a respray in the bay and a save file
   that remembers it cannot disagree: both call `applyMods`.
   --------------------------------------------------------------------------- */

/** @typedef {{ id: string, label: string, body: "coupe" | "convertible" | "muscle" | "van" | "boat", top: number, accel: number, grip: number, spool: number, drift: number, color: string, underglow: string, radio: boolean, water?: boolean, blurb: string }} Vehicle */

/** @type {Vehicle[]} */
export const VEHICLES = [
  {
    id: "coupe",
    label: "Midnight Coupe",
    body: "coupe",
    top: 83,
    accel: 9.4,
    grip: 0.82,
    spool: 0.7,
    drift: 0.95,
    color: "#2b3448",
    underglow: "#38e1ff",
    radio: true,
    blurb: "The one the district shipped with. Turbo spools late and the rear lets go exactly when you ask it to.",
  },
  {
    id: "convertible",
    label: "Bayshore Convertible",
    body: "convertible",
    top: 92,
    accel: 10.2,
    grip: 0.7,
    spool: 0.6,
    drift: 1.15,
    color: "#ff5d8f",
    underglow: "#ffb347",
    radio: true,
    blurb: "Faster than the coupe and less honest about it. The beachfront is one long second gear.",
  },
  {
    id: "muscle",
    label: "Muscle Cruiser",
    body: "muscle",
    top: 76,
    accel: 11.4,
    grip: 0.62,
    spool: 0.5,
    drift: 1.3,
    color: "#2f6b3f",
    underglow: "#ff4a6b",
    radio: true,
    blurb: "Torque first, steering later. A drift score in a straight line if you are careless.",
  },
  {
    id: "van",
    label: "Cyber Delivery Van",
    body: "van",
    top: 64,
    accel: 6.8,
    grip: 0.9,
    spool: 0.8,
    drift: 0.7,
    color: "#c8d2e0",
    underglow: "#7cf0c0",
    radio: true,
    blurb: "Slower than everything and still the fastest way to carry a contract across the map.",
  },
  {
    id: "speedboat",
    label: "Coastal Speedboat",
    body: "boat",
    top: 96,
    accel: 8.9,
    grip: 0.45,
    spool: 0.55,
    drift: 1.4,
    color: "#e8eef8",
    underglow: "#38e1ff",
    radio: false,
    water: true,
    blurb: "No wheels, no brakes worth the name, and the only vehicle that gets to use the bay.",
  },
];

const BY_ID = new Map(VEHICLES.map((vehicle) => [vehicle.id, vehicle]));

/** @param {unknown} id */
export function vehicleById(id) {
  return typeof id === "string" ? BY_ID.get(id) || null : null;
}

/** The next vehicle in the garage, wrapping both ways. */
export function nextVehicle(id, step = 1) {
  const index = VEHICLES.findIndex((vehicle) => vehicle.id === id);
  if (index < 0) return VEHICLES[0].id;
  const at = (index + step + VEHICLES.length * 2) % VEHICLES.length;
  return VEHICLES[at].id;
}

/** The stock paint a bay starts from. */
export const PAINTS = ["#2b3448", "#ff5d8f", "#2f6b3f", "#c8d2e0", "#e8eef8", "#ffd76a", "#c48bff", "#38e1ff", "#ff4a6b", "#7cf0c0"];

/** Three tunes, each a different argument about grip. */
export const TUNES = Object.freeze({
  street: { id: "street", label: "Street", grip: 1, accel: 1, drift: 1 },
  drift: { id: "drift", label: "Drift", grip: 0.82, accel: 1.04, drift: 1.35 },
  grip: { id: "grip", label: "Grip", grip: 1.18, accel: 0.97, drift: 0.7 },
});

/** @typedef {{ paint?: string | null, underglow?: string | null, tune?: "street" | "drift" | "grip" }} Mods */

export const DEFAULT_MODS = Object.freeze({ paint: null, underglow: null, tune: "street" });

/** A stored mod, made safe. Unknown ids fall back to the stock answer. */
export function sanitizeMods(value) {
  if (!value || typeof value !== "object") return { ...DEFAULT_MODS };
  const paint = typeof value.paint === "string" && /^#[0-9a-f]{6}$/i.test(value.paint) ? value.paint : null;
  const underglow = typeof value.underglow === "string" && /^#[0-9a-f]{6}$/i.test(value.underglow) ? value.underglow : null;
  const tune = value.tune && TUNES[value.tune] ? value.tune : "street";
  return { paint, underglow, tune };
}

/**
 * A vehicle with its mods applied. Never mutates the catalogue: the stock spec
 * is what the pause menu claims the car is.
 * @param {Vehicle} vehicle @param {Mods} [mods]
 */
export function applyMods(vehicle, mods = DEFAULT_MODS) {
  const safe = sanitizeMods(mods);
  const tune = TUNES[safe.tune] || TUNES.street;
  return {
    ...vehicle,
    color: safe.paint || vehicle.color,
    underglow: safe.underglow || vehicle.underglow,
    grip: Math.round(vehicle.grip * tune.grip * 1000) / 1000,
    accel: Math.round(vehicle.accel * tune.accel * 1000) / 1000,
    drift: Math.round(vehicle.drift * tune.drift * 1000) / 1000,
    tune: safe.tune,
  };
}

/** The next paint in the bay, from the current one. */
export function nextPaint(current) {
  const index = PAINTS.indexOf(String(current || "").toLowerCase());
  return PAINTS[(index + 1 + PAINTS.length) % PAINTS.length];
}
