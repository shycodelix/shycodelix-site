/* ---------------------------------------------------------------------------
   lib/desktop/filework.js — the two file gestures Finder was missing.

   R-013 #17 asked for upload, download, drag between two Finder windows, rename
   inline and Quick Look on space. Upload, download and rename already shipped;
   the gestures to add are the drop and the look. Both were DOM handlers inside
   `components/desktop/Apps.js`, where no test can reach them, so the rules that
   decide what a drop does live here instead: a plain function over the same
   tree the gate builds in memory.

   Nothing here resamples anything. Quick Look hands back the stored data URL
   byte for byte, which is the whole point of the fit-to-window CSS rather than
   a scaled copy: a 2400 px screenshot is still 2400 px inside the panel.
   --------------------------------------------------------------------------- */

import { basename, dirname, exists, nodeAt, readFile } from "./vfs.js";

/** The drag payload's type: one path, so a drop cannot smuggle anything else. */
export const DRAG_TYPE = "text/x-shy-path";

/**
 * Where a Finder row dropped into folder `at` lands.
 *
 * Returns `{ ok: true, path }` for a move worth making, and `{ ok: false,
 * reason }` for the four cases that must do nothing: no drag, no folder, a
 * drop back into its own folder, and a name already taken. The folder-into-
 * itself case is refused too, because `move` would otherwise copy a directory
 * under one of its own children.
 */
export function dropTargetPath(tree, { from, at } = {}) {
  if (!from) return { ok: false, reason: "nothing to drop" };
  if (!at) return { ok: false, reason: "nowhere to drop it" };
  const source = nodeAt(tree, from);
  if (!source) return { ok: false, reason: `no such file: ${from}` };
  const folder = nodeAt(tree, at);
  if (!folder) return { ok: false, reason: `no such folder: ${at}` };
  if (folder.kind !== "dir") return { ok: false, reason: `not a folder: ${at}` };
  if (from === at || at.startsWith(`${from}/`)) return { ok: false, reason: "cannot move a folder into itself" };
  if (dirname(from) === at) return { ok: false, reason: "already in this folder" };
  const path = `${at === "/" ? "" : at}/${basename(from)}`;
  if (exists(tree, path)) return { ok: false, reason: `file exists: ${path}` };
  return { ok: true, path };
}

/**
 * What Quick Look shows for a path.
 *
 * `{ kind: "image", src }` hands back the stored data URL untouched;
 * `{ kind: "text", text }` the file's own text; `{ kind: "folder", count }` the
 * number of entries; `{ kind: "missing", ... }` for a path that is gone (a file
 * trashed in another window while this one still points at it).
 */
export function quickLook(tree, path) {
  const name = path ? basename(path) : "";
  const node = path ? nodeAt(tree, path) : null;
  if (!node) return { kind: "missing", name, src: "", text: "", count: 0 };
  if (node.kind === "dir") return { kind: "folder", name, src: "", text: "", count: Object.keys(node.children).length };
  const text = readFile(tree, path);
  if (/^data:image\//i.test(text)) return { kind: "image", name, src: text, text: "", count: 0 };
  return { kind: "text", name, src: "", text, count: 0 };
}
