/* ---------------------------------------------------------------------------
   Avante Open World — the garage, stock and reference.

   The shipped machines are five: a coupe, a convertible, a muscle car, a van and
   a boat. They are the district's own cars, and their numbers were tuned by
   hand against this engine.

   `data/asakura6.json` is the other half: handling profiles recompiled from a
   folder of specification sheets (`scripts/import-asakura.mjs`,
   `packages/avante-engine/src/asakura.js`). They are *reference* cars — the
   engine's own curves, seeded by real specs, not ports of anything — and they
   become drivable by gaining an id, a body and a paint, which is all the vehicle
   model and the renderer ever ask of a car.

   One list, one lookup. A save stores an id, so the id has to be known to the
   save's schema, the bay, the HUD and the renderer at once; a second catalogue
   is how those four stop agreeing.
   --------------------------------------------------------------------------- */

import roster from "../../data/asakura6.json" with { type: "json" };
import { PAINTS, VEHICLES } from "../../packages/avante-engine/src/vehicles.js";

/** Reference ids are prefixed so a hand-edited save cannot confuse the two
 *  catalogues, and so the garage can group them without guessing. */
export const REFERENCE_PREFIX = "ref:";

/** The district has one drivable mesh. A reference car drives that body: the
 *  difference between two cars here is the curve, not the polygon count. */
const REFERENCE_BODY = "coupe";

/** Deterministic paint per car: same id, same colour, every reload. */
function paintFor(id) {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  return PAINTS[hash % PAINTS.length];
}

/** The underglow reads the drivetrain: four driven wheels are cooler, FWD warmer. */
const UNDERGLOW_BY_DRIVE = { AWD: "#38e1ff", RWD: "#ff4a6b", MR: "#c48bff", FWD: "#7cf0c0" };

const isNumber = (value) => typeof value === "number" && Number.isFinite(value);

/** A roster row that cannot drive would be an option that does nothing. */
function driveable(car) {
  if (!car || typeof car.id !== "string" || !car.id) return false;
  return ["top", "accel", "grip", "spool", "drift"].every((key) => isNumber(car[key]));
}

/**
 * The reference class: every roster car the save can select. A car with no
 * body gets the coupe, a car with no name gets its id — and a car whose profile
 * is not five finite numbers is not offered at all, because a garage row that
 * cannot move is worse than a shorter garage.
 */
export const REFERENCE_CARS = Object.freeze(
  (Array.isArray(roster?.cars) ? roster.cars : [])
    .filter(driveable)
    .map((car) => Object.freeze({
      id: `${REFERENCE_PREFIX}${car.id}`,
      label: car.name ? `${car.name} [${car.id}]` : car.id,
      body: REFERENCE_BODY,
      top: car.top,
      accel: car.accel,
      grip: car.grip,
      spool: car.spool,
      drift: car.drift,
      color: paintFor(car.id),
      underglow: UNDERGLOW_BY_DRIVE[car.drive] || "#38e1ff",
      radio: false,
      reference: true,
      drive: car.drive,
      hp: car.hp,
      gears: car.gears,
      tires: car.tire,
      blurb: `${car.drive} reference class · ${car.hp} hp · ${car.gears}-speed. Handling derived by the engine's spec recompiler, not ported.`,
    })),
);

/** Everything the bay can hand back, stock first. */
export const GARAGE = Object.freeze([...VEHICLES, ...REFERENCE_CARS]);

/** Every id a save is allowed to store. */
export const GARAGE_IDS = GARAGE.map((vehicle) => vehicle.id);

const BY_ID = new Map(GARAGE.map((vehicle) => [vehicle.id, vehicle]));

/** @param {unknown} id */
export function garageById(id) {
  return typeof id === "string" ? BY_ID.get(id) || null : null;
}

/** The next car in the bay, wrapping both ways. */
export function nextGarageId(id, step = 1) {
  const index = GARAGE.findIndex((vehicle) => vehicle.id === id);
  if (index < 0) return GARAGE[0].id;
  return GARAGE[(index + step + GARAGE.length * 2) % GARAGE.length].id;
}

/** The garage, grouped for a select: the district's cars, then the reference
 *  class. Stable order, because a menu that reshuffles is a menu nobody trusts. */
export function garageClasses() {
  return [
    { id: "district", label: "District", cars: VEHICLES },
    { id: "reference", label: "Asakura 6 reference", cars: REFERENCE_CARS },
  ].filter((group) => group.cars.length);
}

/** Provenance, for the menu and the debug snapshot. */
export const REFERENCE_NOTE = typeof roster?.note === "string" ? roster.note : "";
