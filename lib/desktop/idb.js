/* ---------------------------------------------------------------------------
   lib/desktop/idb.js — where the desk's files actually live.

   One IndexedDB database, one object store, one key: the whole filesystem tree.
   Finder, TextEdit, the Terminal, the code runner, Preview and Spotlight read
   and write through this module, so they cannot see different files. If the
   browser refuses IndexedDB (private mode, a locked-down policy), the desk falls
   back to localStorage and then to memory, and says which one it is using.
   --------------------------------------------------------------------------- */

const DB_NAME = "shycodelix-desk";
const STORE = "vfs";
const KEY = "tree";
const LOCAL_KEY = "shy.desk.vfs.v1";

let cache = null;
let mode = "idb";

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available"));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB refused to open"));
  });
}

async function idbGet() {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(KEY);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function idbPut(value) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export function storageMode() {
  return mode;
}

/* Load the saved tree, or say there is none. Never throws: the desk has to boot. */
export async function loadTree() {
  if (cache) return cache;
  try {
    const stored = await idbGet();
    mode = "idb";
    cache = stored || null;
    return cache;
  } catch {
    /* fall through */
  }
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    mode = "localStorage";
    cache = raw ? JSON.parse(raw) : null;
    return cache;
  } catch {
    mode = "memory";
    cache = null;
    return null;
  }
}

/* Save, then say whether it stuck. A failed write is reported, not swallowed. */
export async function saveTree(tree) {
  cache = tree;
  if (mode === "idb") {
    try {
      await idbPut(tree);
      return { ok: true, mode };
    } catch {
      mode = "localStorage";
    }
  }
  if (mode === "localStorage") {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(tree));
      return { ok: true, mode };
    } catch {
      mode = "memory";
    }
  }
  return { ok: false, mode: "memory" };
}

/* What the browser would let this desk store, in bytes, if it says. */
export async function quota() {
  try {
    if (navigator.storage?.estimate) {
      const { usage = 0, quota: total = 0 } = await navigator.storage.estimate();
      return { usage, quota: total };
    }
  } catch {
    /* no estimate on this browser */
  }
  return null;
}

export function bytesOf(text) {
  return new TextEncoder().encode(text || "").length;
}
