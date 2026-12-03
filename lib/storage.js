/** @typedef {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} StorageLike */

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
