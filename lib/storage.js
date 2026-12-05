/** @typedef {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void, removeItem?: (key: string) => void }} StorageLike */

/**
 * @template T
 * @typedef {(value: unknown) => value is T} Guard
 */

/** @returns {StorageLike | null} */
function localStorageOrNull() {
  try {
    return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

/**
 * Read and validate a JSON value saved in browser storage. Invalid, unavailable,
 * and obsolete values fall back without preventing the rest of the page opening.
 *
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @param {Guard<T>} guard
 * @param {StorageLike | null} [store]
 * @returns {T}
 */
export function readStoredJson(key, fallback, guard, store = localStorageOrNull()) {
  if (!store) return fallback;
  try {
    const raw = store.getItem(key);
    if (raw === null) return fallback;
    const value = /** @type {unknown} */ (JSON.parse(raw));
    return guard(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Write only values that satisfy the same schema used when they are read.
 *
 * @template T
 * @param {string} key
 * @param {T} value
 * @param {Guard<T>} guard
 * @param {StorageLike | null} [store]
 * @returns {boolean}
 */
export function writeStoredJson(key, value, guard, store = localStorageOrNull()) {
  if (!store || !guard(value)) return false;
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) return false;
    store.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}

/** @returns {StorageLike | null} */
function sessionStorageOrNull() {
  try {
    return typeof globalThis.sessionStorage === "undefined" ? null : globalThis.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * What the desktop persists in `localStorage` that a corrupted value could
 * break: the window layout, the display choices and the folders' own memory.
 * Scores and found secrets are not here; a reset must never cost a high score.
 */
export const DESKTOP_LOCAL_KEYS = [
  "shycodelix.desktop",
  "shycodelix.wallpaper",
  "shycodelix.crt",
  "shycodelix.type",
  "shycodelix.sway",
  "shycodelix.sound",
  "shycodelix.tools.v1",
  "shycodelix.skullmug.v1",
];

/** The session-scoped flags that decide whether the boot and the welcome note run. */
export const DESKTOP_SESSION_KEYS = ["welcomed", "shycodelix.skipboot", "shycodelix.bot"];

/**
 * @param {StorageLike | null} store
 * @param {readonly string[]} keys
 * @returns {number}
 */
function clearKeys(store, keys) {
  if (!store) return 0;
  let cleared = 0;
  for (const key of keys) {
    try {
      store.removeItem?.(key);
      cleared += 1;
    } catch {
      // A blocked store is a store with nothing to reset.
    }
  }
  return cleared;
}

/**
 * The recovery path for a desktop that will not start: forget the saved
 * windows, the display choices and the session flags, keep the scores.
 *
 * @param {StorageLike | null} [local]
 * @param {StorageLike | null} [session]
 * @returns {number} how many keys were cleared
 */
export function resetDesktopSession(local = localStorageOrNull(), session = sessionStorageOrNull()) {
  return clearKeys(local, DESKTOP_LOCAL_KEYS) + clearKeys(session, DESKTOP_SESSION_KEYS);
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @param {unknown} value @returns {value is string[]} */
export function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** @param {unknown} value */
function isSavedWindow(value) {
  if (!isRecord(value)) return false;
  return typeof value.id === "string"
    && typeof value.x === "number" && Number.isFinite(value.x)
    && typeof value.y === "number" && Number.isFinite(value.y)
    && (!Object.hasOwn(value, "max") || typeof value.max === "boolean")
    && (!Object.hasOwn(value, "snap") || value.snap === null || typeof value.snap === "string")
    && (!Object.hasOwn(value, "hid") || typeof value.hid === "boolean");
}

/** @param {unknown} value @returns {value is { wins: Array<{ id: string, x: number, y: number, max?: boolean, snap?: string | null, hid?: boolean }> }} */
export function isDesktopLayout(value) {
  return isRecord(value) && Array.isArray(value.wins) && value.wins.every(isSavedWindow);
}


/**
 * A saved layout with its bad rows dropped rather than the whole layout
 * refused: one malformed window must not cost a visitor the other seven. Rows
 * are de-duplicated by id (two windows with one id is a React key collision)
 * and capped, so a hand-edited value cannot mount a hundred windows.
 *
 * @param {unknown} value
 * @returns {Array<{ id: string, x: number, y: number, max?: boolean, snap?: string | null, hid?: boolean }> | null}
 */
export function sanitizeDesktopLayout(value) {
  if (!isRecord(value) || !Array.isArray(value.wins)) return null;
  const seen = new Set();
  const wins = [];
  for (const row of value.wins) {
    if (!isSavedWindow(row) || seen.has(row.id)) continue;
    seen.add(row.id);
    wins.push(row);
    if (wins.length >= 24) break;
  }
  return wins;
}
