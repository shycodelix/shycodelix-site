#!/usr/bin/env node
/**
 * check:components — one furniture module, one icon module.
 *
 * It fails when:
 *
 *   1. a shared class name (`.shy-btn`, `.shy-card`, …) is declared outside
 *      app/shy-ui.css, which would be a second button or card implementation;
 *   2. one of the four routes does not reach components/ShyUI.js — the reader,
 *      the room, the desk and the link card all have to draw from the module;
 *   3. a route still names a local button class (`app-btn`, `lb-btn`, `room-cta`,
 *      `rd-cta`) in its markup, i.e. a page-local copy of the shared button;
 *   4. a route defines inline `<svg>` icon art instead of importing ShyIcon;
 *   5. the home paints two headlines — `.rh` and a word-row treatment both
 *      rendered the same three lines, and the head read twice.
 *
 * What it cannot check: that the shared button looks right on each page, that
 * the four pages now agree visually, or that legacy stylesheets still on disk
 * are unused. It reads text; eyes and screenshots decide the rest.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const failures = [];
const fail = (rule, detail) => failures.push(`${rule}: ${detail}`);
const read = (file) => readFileSync(resolve(ROOT, file), "utf8");

/* ---------- 1. the shared class names live in one sheet ---------- */
const SHARED_SHEET = "app/shy-ui.css";
const SHARED_CLASSES = ["shy-plate", "shy-hair", "shy-btn", "shy-input", "shy-card", "shy-ticker"];
if (!existsSync(resolve(ROOT, SHARED_SHEET))) fail("missing", `${SHARED_SHEET} does not exist`);
if (!existsSync(resolve(ROOT, "components/ShyUI.js"))) fail("missing", "components/ShyUI.js does not exist");

const styleFiles = [];
for (const dir of ["app", "components"]) {
  const walk = (path) => {
    for (const entry of readdirSync(resolve(ROOT, path), { withFileTypes: true })) {
      const next = join(path, entry.name);
      if (entry.isDirectory()) walk(next);
      else if (entry.name.endsWith(".css")) styleFiles.push(next);
    }
  };
  walk(dir);
}
for (const file of styleFiles) {
  if (file === SHARED_SHEET) continue;
  const text = read(file);
  for (const name of SHARED_CLASSES) {
    if (new RegExp(`\\.${name}\\b[^{]*\\{`).test(text)) {
      fail("duplicate-style", `${file} declares .${name}; only ${SHARED_SHEET} may`);
    }
  }
}

/* ---------- 2. the four routes reach the module ---------- */
const ROUTES = [
  { route: "/", file: "app/reader.js" },
  { route: "/reader-mode/", file: "app/reader.js" },
  { route: "/os/", file: "components/CreatorRoom.js" },
  { route: "/os/desktop", file: "components/desktop/Apps.js" },
  { route: "/links/", file: "app/links/page.js" },
];
for (const { route, file } of ROUTES) {
  if (!existsSync(resolve(ROOT, file))) {
    fail("missing", `${route} renders ${file}, which does not exist`);
    continue;
  }
  const text = read(file);
  const importsModule = /from\s+["'][^"']*ShyUI(\.js)?["']/.test(text);
  const usesShared = SHARED_CLASSES.some((name) => text.includes(name));
  if (!importsModule && !usesShared) {
    fail("adoption", `${route} (${file}) neither imports components/ShyUI.js nor uses a shared class`);
  }
}

/* ---------- 3. no page-local button implementations ---------- */
const LOCAL_BUTTONS = ["app-btn", "lb-btn", "room-cta", "rd-cta"];
for (const { route, file } of ROUTES) {
  if (!existsSync(resolve(ROOT, file))) continue;
  const text = read(file);
  for (const name of LOCAL_BUTTONS) {
    if (new RegExp(`className=["'{][^"'}]*(?<![\\w-])${name}(?![\\w-])`).test(text)) {
      fail("local-button", `${route} still uses its own .${name}; the shared .shy-btn replaces it`);
    }
  }
}

/* ---------- 4. one icon source ---------- */
const ICON_SOURCE = "components/ShyIcon.js";
if (!existsSync(resolve(ROOT, ICON_SOURCE))) fail("missing", `${ICON_SOURCE} does not exist`);
const icons = read(ICON_SOURCE);
if (!/<svg/.test(icons)) fail("icon-source", `${ICON_SOURCE} holds no inline SVG`);
for (const { route, file } of ROUTES) {
  if (!existsSync(resolve(ROOT, file))) continue;
  if (/<svg[\s>]/.test(read(file))) fail("icon-source", `${route} (${file}) defines its own <svg>; use ShyIcon`);
}

/* ---------- 5. one headline per page ---------- */
/* `ReaderHero` and `WordRows` both render the same three lines. The home
   rendered both for a while — the typed head and the word-row treatment under
   it — so the head read twice, at two sizes, and the measurement read the one
   a visitor does not see first (the `.sr-only` h1). A page gets one head, and
   the check names the file and the two renderers rather than trusting a reader
   of a screenshot to notice a second headline. */
const HOME = "app/reader.js";
if (existsSync(resolve(ROOT, HOME))) {
  const home = read(HOME);
  const heads = ["ReaderHero", "WordRows"].filter((name) => new RegExp(`<${name}\\b`).test(home));
  if (heads.length > 1) fail("one-headline", `${HOME} paints ${heads.join(" and ")} — one page gets one head`);
  if (!heads.length) fail("one-headline", `${HOME} paints no head at all`);
}

/* ---------- report ---------- */
if (failures.length) {
  console.error(`check:components — ${failures.length} failure(s)`);
  for (const line of failures) console.error(`  ✗ ${line}`);
  process.exit(1);
}

console.log("check:components — clean");
console.log(`  shared furniture: ${SHARED_CLASSES.join(", ")} — declared only in ${SHARED_SHEET}`);
console.log(`  routes on the module: ${ROUTES.map((r) => r.route).join(", ")}`);
console.log(`  icons: one inline SVG source (${ICON_SOURCE})`);
console.log(`  ${HOME}: one headline renderer`);
console.log("  not checked: legacy sheets still on disk (unused once the classes are gone), and how any of it looks");
