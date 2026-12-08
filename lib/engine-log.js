/* ---------------------------------------------------------------------------
   Two receipts the engine hands out, and where they are kept.

   The engine client used to hold both in memory, which made two facts
   unavailable at the moment they matter: what ran last (the reload loses it)
   and how long a stopped run had been going (the stop itself said only what
   the op was). A stopped run is undone, and a visitor asked "how far did I
   get?" deserves a number rather than a shrug.

   `sessionStorage` is the right home for the first: it survives a reload and a
   link out, and dies with the tab, which is the lifetime a task receipt has.
   Everything here degrades to a null store on the server and in a private
   window, so the page never throws for the want of it.

   Pure functions and a store that is passed in, so a test can drive them
   without a browser.
   --------------------------------------------------------------------------- */

/** The key the one-line receipt is stored under. */
export const RECEIPT_KEY = "shycodelix.engine.last.v1";

/**
 * The page's session store when there is one, else what the caller passed.
 * `globalThis[name]` rather than the bare name: a name that does not exist in
 * this environment must be a null store, not a ReferenceError.
 */
export function storeOrNull(name = "sessionStorage") {
  try {
    const store = globalThis[name];
    if (!store || typeof store.getItem !== "function" || typeof store.setItem !== "function") return null;
    return store;
  } catch {
    // A private window that refuses storage is not a reason to lose the run.
    return null;
  }
}

/** A receipt is what the engine panel prints: the op, how long, which engine. */
export function normaliseReceipt(entry) {
  if (!entry || typeof entry !== "object") return null;
  const op = typeof entry.op === "string" && entry.op ? entry.op : null;
  const engine = typeof entry.engine === "string" && entry.engine ? entry.engine : null;
  const ms = Number.isFinite(entry.ms) ? Math.max(0, Math.round(entry.ms)) : null;
  if (!op || !engine || ms === null) return null;
  return { op, ms, engine };
}

/** The stored receipt, or null when there is nothing valid in the store. */
export function readReceipt(store) {
  if (!store) return null;
  try {
    return normaliseReceipt(JSON.parse(store.getItem(RECEIPT_KEY)));
  } catch {
    return null;
  }
}

/** Keeps only a valid receipt; a bad shape writes nothing and reads back null. */
export function writeReceipt(store, entry) {
  const safe = normaliseReceipt(entry);
  if (!safe || !store) return safe;
  try {
    store.setItem(RECEIPT_KEY, JSON.stringify(safe));
  } catch {
    // A full store is not a reason to stop the work.
  }
  return safe;
}

/** Forget the receipt: the page's answer to "I meant to stop that". */
export function clearReceipt(store) {
  if (!store) return null;
  try {
    store.removeItem(RECEIPT_KEY);
  } catch {
    // Nothing to clear in a store that refuses writes.
  }
  return null;
}

/** How much of the run a now-ending task had done, from its own clock. */
export function elapsedMs(started, now) {
  if (!Number.isFinite(started) || !Number.isFinite(now)) return 0;
  return Math.max(0, Math.round(now - started));
}

/** The detail a stop or a timeout carries, so the bin can say what it was. */
export function stopDetail(op, started, now) {
  return { op: typeof op === "string" && op ? op : null, ms: elapsedMs(started, now) };
}

/** A duration a bin line may print without a clock: "840 ms", "6.4 s". */
export function formatElapsed(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(Math.round(ms / 100) / 10).toFixed(1)} s`;
}