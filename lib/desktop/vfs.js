/* ---------------------------------------------------------------------------
   lib/desktop/vfs.js — one filesystem for the desk.

   A tree of plain objects: a directory is `{ kind: "dir", children }`, a file is
   `{ kind: "file", text }`. Every operation is a pure function over that tree, so
   Finder, TextEdit, the Terminal, the code runner and the `check:desktop` gate
   all exercise the same code. Persistence is the caller's job: the desk keeps the
   tree in IndexedDB (lib/desktop/idb.js) and the gate keeps it in memory.

   Errors carry a code, the way a POSIX call does: ENOENT, EEXIST, ENOTDIR, EISDIR,
   ENOTEMPTY, EPERM. The Terminal prints them, and the gate asserts them.
   --------------------------------------------------------------------------- */

export const HOME = "/home/shy";
export const TRASH = "/home/shy/.Trash";

export class FsError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "FsError";
    this.code = code;
  }
}

export const dir = (children = {}) => ({ kind: "dir", children, updated: 0 });
export const file = (text = "", updated = 0) => ({ kind: "file", text, updated });

/* What a fresh desk holds: a home directory with the three folders a Mac has,
   a trash, and a note that says where the files live. */
export function seedTree(now = 0) {
  return dir({
    home: dir({
      shy: dir({
        Documents: dir(),
        Downloads: dir(),
        Desktop: dir(),
        ".Trash": dir(),
        "readme.txt": file(
          "shycodelix OS — this desk runs in your browser.\n" +
            "Every file you make is stored in IndexedDB on this device and nowhere else.\n" +
            "Finder, TextEdit, the Terminal and Code share this one filesystem.\n",
          now,
        ),
        "notes.txt": file("A scratch note. Edit it in TextEdit or with `edit notes.txt`.\n", now),
      }),
    }),
  });
}

export function splitPath(path) {
  return path.split("/").filter(Boolean);
}

/* Resolve `input` against `cwd`, with the three shells a person types: `~`,
   `..` and a relative name. */
export function resolvePath(cwd, input = ".") {
  const raw = input === "~" ? HOME : input.startsWith("~/") ? HOME + input.slice(1) : input;
  const out = raw.startsWith("/") ? [] : splitPath(cwd);
  for (const part of splitPath(raw)) {
    if (part === ".") continue;
    if (part === "..") {
      out.pop();
      continue;
    }
    out.push(part);
  }
  return "/" + out.join("/");
}

export function basename(path) {
  return splitPath(path).pop() || "/";
}

export function dirname(path) {
  const parts = splitPath(path);
  parts.pop();
  return "/" + parts.join("/");
}

export function nodeAt(tree, path) {
  let node = tree;
  for (const part of splitPath(path)) {
    if (!node || node.kind !== "dir") return null;
    node = node.children[part] || null;
  }
  return node;
}

export function exists(tree, path) {
  return nodeAt(tree, path) !== null;
}

function needDir(tree, path) {
  const node = nodeAt(tree, path);
  if (!node) throw new FsError("ENOENT", `no such file or directory: ${path}`);
  if (node.kind !== "dir") throw new FsError("ENOTDIR", `not a directory: ${path}`);
  return node;
}

function needNode(tree, path) {
  const node = nodeAt(tree, path);
  if (!node) throw new FsError("ENOENT", `no such file or directory: ${path}`);
  return node;
}

function parentOf(tree, path) {
  if (path === "/") throw new FsError("EPERM", "cannot change the root");
  const parent = needDir(tree, dirname(path));
  return { parent, name: basename(path) };
}

/* `ls`: sorted, directories marked with a trailing slash. */
export function list(tree, path = HOME) {
  const node = needDir(tree, path);
  return Object.entries(node.children)
    .map(([name, child]) => ({
      name,
      path: `${path === "/" ? "" : path}/${name}`,
      kind: child.kind,
      bytes: child.kind === "file" ? new TextEncoder().encode(child.text).length : 0,
      updated: child.updated || 0,
    }))
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "dir" ? -1 : 1));
}

export function readFile(tree, path) {
  const node = needNode(tree, path);
  if (node.kind === "dir") throw new FsError("EISDIR", `is a directory: ${path}`);
  return node.text;
}

export function writeFile(tree, path, text, now = Date.now()) {
  const { parent, name } = parentOf(tree, path);
  const current = parent.children[name];
  if (current && current.kind === "dir") throw new FsError("EISDIR", `is a directory: ${path}`);
  parent.children[name] = file(String(text), now);
  return path;
}

export function appendFile(tree, path, text, now = Date.now()) {
  const current = exists(tree, path) ? readFile(tree, path) : "";
  return writeFile(tree, path, current + String(text), now);
}

export function mkdir(tree, path, { parents = false } = {}) {
  if (path === "/") return path;
  if (exists(tree, path)) throw new FsError("EEXIST", `file exists: ${path}`);
  const parentPath = dirname(path);
  if (!exists(tree, parentPath)) {
    if (!parents) throw new FsError("ENOENT", `no such file or directory: ${parentPath}`);
    mkdir(tree, parentPath, { parents: true });
  }
  const { parent, name } = parentOf(tree, path);
  parent.children[name] = dir();
  return path;
}

export function touch(tree, path, now = Date.now()) {
  if (exists(tree, path)) {
    const node = needNode(tree, path);
    node.updated = now;
    return path;
  }
  return writeFile(tree, path, "", now);
}

export function remove(tree, path, { recursive = false } = {}) {
  const { parent, name } = parentOf(tree, path);
  const node = parent.children[name];
  if (!node) throw new FsError("ENOENT", `no such file or directory: ${path}`);
  if (node.kind === "dir" && !recursive && Object.keys(node.children).length) {
    throw new FsError("ENOTEMPTY", `directory not empty: ${path}`);
  }
  delete parent.children[name];
  return path;
}

/* Move to the trash instead of deleting: Finder offers both, and the Trash app
   can put it back. A name already in the trash gets a counter, never an overwrite. */
export function trash(tree, path, now = Date.now()) {
  if (path === TRASH || path.startsWith(`${TRASH}/`)) return remove(tree, path, { recursive: true });
  if (path === "/" || path === HOME) throw new FsError("EPERM", "refusing to trash the home folder");
  const node = needNode(tree, path);
  if (!exists(tree, TRASH)) mkdir(tree, TRASH, { parents: true });
  const bin = needDir(tree, TRASH);
  const stamp = new Date(now).toISOString().replace(/[:.]/g, "-");
  let name = `${basename(path)} ${stamp}`;
  let n = 2;
  while (bin.children[name]) name = `${basename(path)} ${stamp} (${n++})`;
  bin.children[name] = node;
  remove(tree, path, { recursive: true });
  return `${TRASH}/${name}`;
}

export function move(tree, from, to) {
  const node = needNode(tree, from);
  if (to === from) return to;
  if (to.startsWith(`${from}/`)) throw new FsError("EINVAL", "cannot move a folder into itself");
  if (exists(tree, to)) throw new FsError("EEXIST", `file exists: ${to}`);
  const { parent, name } = parentOf(tree, to);
  parent.children[name] = node;
  remove(tree, from, { recursive: true });
  return to;
}

export function copy(tree, from, to) {
  const node = needNode(tree, from);
  if (exists(tree, to)) throw new FsError("EEXIST", `file exists: ${to}`);
  const clone = (item) =>
    item.kind === "dir"
      ? dir(Object.fromEntries(Object.entries(item.children).map(([key, child]) => [key, clone(child)])))
      : file(item.text, item.updated);
  const { parent, name } = parentOf(tree, to);
  parent.children[name] = clone(node);
  return to;
}

/* `find` and the Spotlight file results: every path under `path` that matches. */
export function walk(tree, path = "/", out = []) {
  const node = nodeAt(tree, path);
  if (!node) return out;
  out.push({ path, kind: node.kind });
  if (node.kind === "dir") {
    for (const name of Object.keys(node.children).sort()) walk(tree, `${path === "/" ? "" : path}/${name}`, out);
  }
  return out;
}

export function search(tree, query, path = "/") {
  const needle = String(query || "").toLowerCase().trim();
  if (!needle) return [];
  return walk(tree, path).filter((row) => row.path !== "/" && basename(row.path).toLowerCase().includes(needle));
}

export function usage(tree) {
  let files = 0;
  let dirs = 0;
  let bytes = 0;
  for (const row of walk(tree)) {
    if (row.kind === "dir") dirs += 1;
    else {
      files += 1;
      bytes += new TextEncoder().encode(nodeAt(tree, row.path).text || "").length;
    }
  }
  return { files, dirs, bytes };
}

export function isEmptyDir(tree, path) {
  const node = nodeAt(tree, path);
  return !!node && node.kind === "dir" && Object.keys(node.children).length === 0;
}
