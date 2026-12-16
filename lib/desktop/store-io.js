/* ---------------------------------------------------------------------------
   lib/desktop/store-io.js — the whole file store as one JSON file.

   R-013 #18 asked for a sandbox you can reset, and a store you can move. A
   sandbox you cannot reset is not a sandbox, and a store you cannot get out is
   not yours, so both halves live here as plain functions over the tree
   `lib/desktop/vfs.js` already uses: export it, import it back, or replace it
   with the seed.

   The shape is versioned on purpose. An import is the one place a file from
   outside meets this app's store, so it is validated before it is trusted: the
   kind, the version, and every node, with `__proto__` refused by name because
   `Object.assign` over a parsed `__proto__` key replaces an object's prototype
   rather than adding a file.

   A round trip is lossless and byte-stable: the same tree exported twice, with
   the same `exported` stamp, is the same bytes. `scripts/test-desk-store-io.mjs`
   holds that, and holds the refusals.
   --------------------------------------------------------------------------- */

import { seedTree } from "./vfs.js";

/** What an export says it is, and the only version this build reads. */
export const STORE_KIND = "shycodelix.desk.store";
export const STORE_VERSION = 1;

/** Keys that must never arrive from a file: one of them changes an object's prototype. */
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

/** How deep a real store may nest. A file that nests deeper is refused, not walked. */
const MAX_DEPTH = 64;

/**
 * The whole store as one JSON string.
 *
 * `exported` is an ISO date stamped into the file. Pass the same value twice and
 * the bytes are the same twice, which is what makes the round trip checkable.
 */
export function exportStore(tree, { exported = new Date().toISOString() } = {}) {
  return JSON.stringify({ kind: STORE_KIND, version: STORE_VERSION, exported, tree }, null, 2);
}

function checkNode(node, path, depth) {
  if (depth > MAX_DEPTH) return `nests deeper than ${MAX_DEPTH} levels at ${path}`;
  if (!node || typeof node !== "object" || Array.isArray(node)) return `${path} is not a file or folder`;
  if (node.kind === "dir") {
    if (!node.children || typeof node.children !== "object" || Array.isArray(node.children)) {
      return `${path} is a folder with no children object`;
    }
    for (const [name, child] of Object.entries(node.children)) {
      if (!name || name === "." || name === ".." || name.includes("/")) return `${path} has an unusable name: ${JSON.stringify(name)}`;
      if (FORBIDDEN.has(name)) return `${path} carries a forbidden key: ${name}`;
      const problem = checkNode(child, `${path}/${name}`, depth + 1);
      if (problem) return problem;
    }
    return null;
  }
  if (node.kind === "file") {
    if (typeof node.text !== "string") return `${path} is a file with no text`;
    return null;
  }
  return `${path} is neither a file nor a folder`;
}

/**
 * Read one exported store back.
 *
 * Returns `{ ok: true, tree }` or `{ ok: false, reason }` — a refusal names the
 * one place the file is wrong, because "invalid store" tells nobody anything.
 */
export function importStore(text) {
  let parsed;
  try {
    parsed = JSON.parse(String(text));
  } catch (error) {
    return { ok: false, reason: `not JSON: ${error.message}` };
  }
  if (!parsed || typeof parsed !== "object") return { ok: false, reason: "not an object" };
  if (parsed.kind !== STORE_KIND) return { ok: false, reason: `not a desk store (kind ${JSON.stringify(parsed.kind)})` };
  if (parsed.version !== STORE_VERSION) return { ok: false, reason: `version ${parsed.version} is not ${STORE_VERSION}` };
  if (!parsed.tree || parsed.tree.kind !== "dir") return { ok: false, reason: "the store has no root folder" };
  const problem = checkNode(parsed.tree, "/", 0);
  if (problem) return { ok: false, reason: problem };
  return { ok: true, tree: parsed.tree };
}

/** A store in its first state, the same one a fresh desk opens with. */
export function resetStore({ now = Date.now() } = {}) {
  return seedTree(now);
}

/**
 * Put an imported tree in place of the current one, in place: the desk holds one
 * tree object and every window reads it, so the root keeps its identity and its
 * children are swapped. Used by the Finder's Import button.
 */
export function replaceRoot(tree, next) {
  for (const name of Object.keys(tree.children)) delete tree.children[name];
  Object.assign(tree.children, next.children);
  return tree;
}
