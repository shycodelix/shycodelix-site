/* ---------------------------------------------------------------------------
   The home tree, as one index Spotlight can search.

   One pass over the files on the first open, not one pass per keystroke: the
   desk's files change rarely and a person types constantly. The index is a flat
   list of rows `{ path, name, folder, kind }`, capped, because a tab that walks
   an unbounded tree on the first keypress is a tab that freezes.

   Two rules are stated here so a test can hold them:

   - every indexed path is inside the home root. A name that is `.`, `..`, or
     carries a slash is refused at the door: joining `${dir}/${name}` is how a
     path leaves a tree it was never given;
   - the walk is one job. Calling `createHomeIndex` twice while the first is
     running answers the same promise, so the walk cannot be started twice.

   Nothing here reads a clock or the DOM; the tree is the caller's.
   --------------------------------------------------------------------------- */

import { HOME, list } from "./vfs.js";

/** The most rows one index may hold before it stops and says it stopped. */
export const INDEX_CAP = 50000;

/** A name a directory can hold safely: not a dot-segment, no separator. */
export function isName(name) {
  return typeof name === "string" && name.length > 0 && name !== "." && name !== ".." && !name.includes("/");
}

/** Resolve `.` and `..` the way a shell does, without touching a disk. */
export function normalise(path) {
  const out = [];
  for (const part of String(path).split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      out.pop();
      continue;
    }
    out.push(part);
  }
  return `/${out.join("/")}`;
}

/** Is `path` at or under `root`, after both are normalised? */
export function inside(path, root = HOME) {
  const p = normalise(path);
  const r = normalise(root);
  return p === r || p.startsWith(r === "/" ? "/" : `${r}/`);
}

/**
 * One pass over `tree`, from `root`, into a flat index.
 *
 * A directory is pushed once and popped once; the stack is a plain array so the
 * walk is breadth-first in directory terms and never recurses deeper than the
 * tree is wide. Returns `{ root, rows, capped, cap }`; `capped` is true only
 * when the cap stopped the walk, never when the tree happened to end.
 */
export function homeIndex(tree, { root = HOME, cap = INDEX_CAP } = {}) {
  const rows = [];
  const start = normalise(root);
  const stack = [start];
  let capped = false;
  while (stack.length) {
    const at = stack.shift();
    if (!inside(at, start)) continue; // a parent that could not be trusted
    let entries = [];
    try {
      entries = list(tree, at);
    } catch {
      continue; // a folder that is gone is not a reason to stop indexing
    }
    for (const entry of entries) {
      if (rows.length >= cap) {
        capped = true;
        break;
      }
      if (!isName(entry.name)) continue;
      const path = at === "/" ? `/${entry.name}` : `${at}/${entry.name}`;
      if (!inside(path, start)) continue;
      rows.push({ path, name: entry.name, folder: at, kind: entry.kind });
      if (entry.kind === "dir") stack.push(path);
    }
    if (capped) break;
  }
  return { root: start, rows, capped, cap };
}

/**
 * Substring first, then prefix, on the name, and the same on the path.
 *
 * "prefix" wins over "substring" at the same place, and the name wins over the
 * path, so typing `no` puts `notes.txt` above `Documents/notes/old.md`. Ties go
 * to the shorter path, because the nearer file is the likelier one.
 */
export function scoreFile(row, query) {
  const q = String(query || "").toLowerCase().trim();
  if (!q || !row) return 0;
  const name = String(row.name || "").toLowerCase();
  const path = String(row.path || "").toLowerCase();
  let score = 0;
  if (name === q) score = 1000;
  else if (name.startsWith(q)) score = 800;
  else if (name.includes(q)) score = 600;
  else if (path.startsWith(q)) score = 400;
  else if (path.includes(q)) score = 200;
  else return 0;
  return score + Math.max(0, 60 - path.length);
}

/** The best `limit` rows for `query`, best first. Never returns a dead row. */
export function searchIndex(index, query, limit = 5) {
  const rows = Array.isArray(index?.rows) ? index.rows : [];
  const scored = [];
  for (const row of rows) {
    const score = scoreFile(row, query);
    if (score > 0) scored.push({ row, score });
  }
  scored.sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name) || a.row.path.localeCompare(b.row.path));
  return scored.slice(0, Math.max(0, limit)).map((entry) => entry.row);
}

/**
 * The index, built once per tree.
 *
 * `createHomeIndex({ tree, get })` answers `index()`: the first call starts the
 * walk, every later call answers the same promise, and a new tree starts a new
 * walk. One worker means one job here: no second walk while the first runs.
 */
export function createHomeIndex({ tree, get = () => tree, cap = INDEX_CAP } = {}) {
  let built = null;
  let building = null;
  let source = null;
  return {
    index() {
      const current = get();
      if (built && source === current) return Promise.resolve(built);
      if (building && source === current) return building;
      source = current;
      building = Promise.resolve().then(() => {
        const next = homeIndex(current, { cap });
        built = next;
        building = null;
        return next;
      });
      return building;
    },
    peek() {
      return built;
    },
  };
}
