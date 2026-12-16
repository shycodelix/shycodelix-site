/* ---------------------------------------------------------------------------
   The Wangan card, and the one save that came before it.

   The cabinet writes one record per browser: the driver's name, the car, the
   course, the mileage and four bests. It lives under a versioned key so a run
   written by an older build can be read and moved forward once, and never twice.

   What the old save holds, in full, because this file is where that is written
   down: the cabinet was `wmmtd` and its card is the same JSON under the key
   `shycodelix.wmmt.card` — `name`, `car`, `course`, `km` and
   `records: { distance, top, split, rival }`, with **no version field**. There
   is no binary `WMMTD_XYZ.EXE` save file in this repository and no documented
   layout for one; if one ever arrives, its reader belongs beside this one and
   not inside it. A guessed layout is worse than none.
   --------------------------------------------------------------------------- */

/** The shape this build writes. A save without this is the old cabinet's. */
export const CARD_VERSION = 2;

/** Where this build's card lives. */
export const CARD_KEY = "shycodelix.wangan.card";

/** Where the cabinet that wrote before it kept the same card. */
export const LEGACY_CARD_KEY = "shycodelix.wmmt.card";

export const NAME = "SHY-032";
export const CARS = 4;
export const COURSES = 4;

const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const count = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function emptyCard() {
  return { version: CARD_VERSION, name: NAME, car: 0, course: 0, km: 0, records: { distance: 0, top: 0, split: 0, rival: 0 } };
}

/**
 * One card from whatever a store held.
 *
 * Every field is checked, because a store is data and data can be wrong: a name
 * that is not a string, a car index past the end of the list, a record that is
 * text. `version` in the answer says which one it was read from, so the caller
 * knows whether a write is a migration or a plain save.
 */
export function migrate(raw) {
  const value = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
  if (!value) return { card: emptyCard(), version: 0, migrated: false };
  const from = Number(value.version) || 0;
  const records = value.records && typeof value.records === "object" ? value.records : {};
  const card = {
    version: Math.max(CARD_VERSION, from),
    name: typeof value.name === "string" && value.name.trim() ? value.name.trim().slice(0, 12).toUpperCase() : NAME,
    car: clamp(Math.round(Number(value.car) || 0), 0, CARS - 1),
    course: clamp(Math.round(Number(value.course) || 0), 0, COURSES - 1),
    km: count(value.km),
    records: {
      distance: count(records.distance),
      top: count(records.top),
      split: count(records.split),
      rival: count(records.rival),
    },
  };
  // Forward only: a card written by a newer build is read as it is and the
  // version is never lowered, so a downgraded page cannot make it older.
  if (from > CARD_VERSION) return { card, version: from, migrated: false };
  return { card, version: CARD_VERSION, migrated: from !== CARD_VERSION };
}

/** Parse text a store held. Returns null for anything that is not a card. */
export function parseCard(text) {
  if (typeof text !== "string" || !text.trim()) return null;
  try {
    const value = JSON.parse(text);
    // Only an object is a card. `null`, `42`, `"card"` and `[]` all parse, and
    // none of them is a save: reading them as an empty card would turn a wrong
    // file into a silent wipe.
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return migrate(value);
  } catch {
    return null;
  }
}

/**
 * The card this browser has, reading the old key once and copying it forward.
 *
 * `migrated` is true only when the card came from somewhere other than the
 * versioned key, which is what makes the copy a one-time act: the second read
 * finds the new key and does nothing.
 */
export function readCard(storage) {
  try {
    const current = storage?.getItem?.(CARD_KEY);
    const fresh = parseCard(current);
    if (fresh) return { card: fresh.card, migrated: false, version: fresh.version };
    const legacy = storage?.getItem?.(LEGACY_CARD_KEY);
    const old = parseCard(legacy);
    if (old) {
      // Copied forward under the new key, so the migration happens once.
      try { storage.setItem(CARD_KEY, JSON.stringify(old.card)); } catch { /* a full store still reads */ }
      return { card: old.card, migrated: true, version: CARD_VERSION };
    }
    return { card: emptyCard(), migrated: false, version: CARD_VERSION };
  } catch {
    // A store that throws on read is a store with nothing in it; the card the
    // player sees is empty, and nothing is written.
    return { card: emptyCard(), migrated: false, version: CARD_VERSION };
  }
}

/**
 * Write the card, stamped.
 *
 * Returns false when a newer build's card is already there: the version only
 * goes forward, so an older page cannot overwrite a newer save. Never throws.
 */
export function writeCard(storage, card) {
  try {
    const existing = parseCard(storage?.getItem?.(CARD_KEY));
    if (existing && existing.version > CARD_VERSION) return false;
    const next = { ...migrate({ ...card, version: CARD_VERSION }).card, version: CARD_VERSION };
    storage.setItem(CARD_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
