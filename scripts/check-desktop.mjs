#!/usr/bin/env node
/**
 * The desktop gate.
 *
 * It drives the desktop's own logic — the same reducer, registry and search
 * function the UI dispatches — and fails on:
 *
 *   - a window that cannot be closed, minimised, restored or raised;
 *   - a menu with no actionable item, or a menu action that names an app the
 *     registry does not have;
 *   - a dock item that does not launch a window;
 *   - a spotlight query for an app's own name that returns nothing;
 *   - text over glass under 4.5:1, measured against the worst backdrop the desk
 *     can put behind a window (a white screenshot);
 *   - a traffic light, menu or dock handler missing from the component that is
 *     supposed to wire it.
 *
 * What it cannot verify here: it renders nothing. It cannot see whether a window
 * looks right, whether the blur reads as glass, or whether a drag feels good.
 * This container has no launchable Chromium, so the interaction proof is the
 * reducer plus the screenshots taken on a machine that has one.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { APPS, DOCK_APPS, MENU_BAR, appById } from "../lib/desktop/apps.js";
import { createState, windowsReducer, topWindow, MIN_W, MIN_H } from "../lib/desktop/windows.js";
import { searchApps, SEARCHABLE } from "../lib/desktop/search.js";
import { contrastRatio, composite, parseColor } from "../lib/desktop/contrast.js";

const ROOT = resolve(import.meta.dirname, "..");
const failures = [];
const fail = (rule, detail) => failures.push(`${rule}: ${detail}`);

/* ---------- 1. every app is a window that closes ---------- */
let state = createState();
for (const app of APPS) {
  const before = state.windows.length;
  state = windowsReducer(state, { type: "open", app });
  const opened = state.windows.at(-1);
  if (state.windows.length !== before + 1) fail("open", `${app.id} did not open a window`);
  if (!opened || opened.appId !== app.id) fail("open", `${app.id} opened the wrong app`);

  state = windowsReducer(state, { type: "minimise", id: opened.id });
  if (!state.windows.find((w) => w.id === opened.id)?.min) fail("minimise", `${app.id} did not minimise`);

  state = windowsReducer(state, { type: "restore", id: opened.id });
  if (state.windows.find((w) => w.id === opened.id)?.min) fail("restore", `${app.id} did not restore`);

  state = windowsReducer(state, { type: "close", id: opened.id });
  if (state.windows.some((w) => w.id === opened.id)) fail("close", `${app.id} did not close`);
}

/* ---------- 2. focus, raise, cycle, zoom, clamp ---------- */
state = createState();
for (const app of APPS.slice(0, 3)) state = windowsReducer(state, { type: "open", app });
const [first, second, third] = state.windows;
if (topWindow(state).id !== third.id) fail("focus", "the newest window is not on top");

state = windowsReducer(state, { type: "focus", id: first.id });
if (topWindow(state).id !== first.id) fail("focus", "clicking a window did not raise it");
const zBefore = state.windows.filter((w) => w.id === first.id).length;
if (zBefore !== 1) fail("focus", "raising duplicated a window");

state = windowsReducer(state, { type: "cycle", direction: 1 });
if (!topWindow(state) || topWindow(state).id === first.id) fail("cycle", "Cmd/Ctrl+Tab did not change the front window");

state = windowsReducer(state, { type: "zoom", id: second.id, bounds: { x: 8, y: 8, w: 900, h: 600 } });
const zoomed = state.windows.find((w) => w.id === second.id);
if (!zoomed.zoomed || zoomed.w !== 900) fail("zoom", "double-click did not zoom the window");
state = windowsReducer(state, { type: "zoom", id: second.id, bounds: { x: 8, y: 8, w: 900, h: 600 } });
if (state.windows.find((w) => w.id === second.id).zoomed) fail("zoom", "a second zoom did not restore the window");

state = windowsReducer(state, { type: "resize", id: third.id, w: 10, h: 10 });
const shrunk = state.windows.find((w) => w.id === third.id);
if (shrunk.w < MIN_W || shrunk.h < MIN_H) fail("resize", "a window was resized under its minimum size");

state = windowsReducer(state, { type: "minimiseAll" });
if (state.windows.some((w) => !w.min)) fail("minimiseAll", "show desktop left a window up");

/* ---------- 3. menus ---------- */
const actions = MENU_BAR.flatMap((menu) => menu.items.filter((item) => !item.separator));
if (MENU_BAR.length < 3) fail("menu", "the menu bar has fewer than three menus");
for (const menu of MENU_BAR) {
  if (!menu.items.some((item) => !item.separator)) fail("menu", `${menu.label} has no actionable item`);
}
for (const item of actions) {
  if (item.action.startsWith("open:")) {
    const id = item.action.slice(5);
    if (!appById(id)) fail("menu", `${item.label} opens “${id}”, which is not in the registry`);
  }
}

/* ---------- 4. dock ---------- */
for (const id of DOCK_APPS) {
  if (!appById(id)) fail("dock", `the dock lists “${id}” with no app behind it`);
  const dockState = windowsReducer(createState(), { type: "open", app: appById(id) });
  if (!dockState.windows.some((w) => w.appId === id)) fail("dock", `clicking ${id} launched nothing`);
}

/* ---------- 5. spotlight ---------- */
for (const app of APPS) {
  const hits = searchApps(app.title);
  if (!hits.some((hit) => hit.appId === app.id)) {
    fail("spotlight", `searching “${app.title}” did not find the app`);
  }
}
for (const item of SEARCHABLE.filter((entry) => entry.kind === "setting")) {
  const hits = searchApps(item.title);
  if (!hits.length) fail("spotlight", `searching “${item.title}” returned nothing`);
}
if (searchApps("zzzzqqq").length) fail("spotlight", "a nonsense query returned results");

/* ---------- 6. contrast on glass ---------- */
const paper = parseColor("#111110");
const ink = parseColor("#f7f5ef");
const signal = parseColor("#7cf0c0");
const white = parseColor("#ffffff");
const glass = composite(paper, 0.72, white); // the worst case: a white screenshot behind
const checks = [
  ["ink on glass", contrastRatio(ink, glass)],
  ["signal on glass", contrastRatio(signal, glass)],
  ["ink on paper", contrastRatio(ink, paper)],
];
for (const [label, ratio] of checks) {
  if (ratio < 4.5) fail("contrast", `${label} is ${ratio.toFixed(2)}:1, under 4.5:1`);
}
const dimOnGlass = contrastRatio(parseColor("#cfccc5"), glass);
if (dimOnGlass < 4.5) fail("contrast", `dim ink on glass is ${dimOnGlass.toFixed(2)}:1`);

/* ---------- 7. the component really wires the handlers ---------- */
const shell = readFileSync(resolve(ROOT, "components/desktop/DesktopShell.js"), "utf8");
const wiring = [
  ['type: "close"', "close handler"],
  ['type: "minimise"', "minimise handler"],
  ['type: "zoom"', "zoom handler"],
  ['data-kind="close"', "close traffic light"],
  ['data-kind="min"', "minimise traffic light"],
  ["aria-expanded={openMenu", "menu open state"],
  ["onClick={() => runMenuAction", "menu item click"],
  ["className=\"dock-item\"", "dock item"],
  ["searchApps(query)", "spotlight search"],
  ["SHORTCUTS.close", "Cmd/Ctrl+W"],
  ["SHORTCUTS.minimise", "Cmd/Ctrl+M"],
  ["SHORTCUTS.cycle", "Cmd/Ctrl+Tab"],
];
for (const [needle, label] of wiring) {
  if (!shell.includes(needle)) fail("wiring", `${label} is not in DesktopShell.js`);
}

/* ---------- 8. the wallpaper is a field, not the share card ---------- */
const deskCss = readFileSync(resolve(ROOT, "app/desktop.css"), "utf8");
const wallBlock = deskCss.match(/\.desk-wall\s*\{[\s\S]*?\}/);
if (!wallBlock) fail("wallpaper", ".desk-wall has no rule in app/desktop.css");
if (/url\(/i.test(shell) && /og\//.test(shell)) fail("wallpaper", "the shell still points the wallpaper at a share card");
if (wallBlock && /url\(/i.test(wallBlock[0])) {
  fail("wallpaper", "the wallpaper is a raster URL; it was to be a token-derived field, which cannot be upscaled");
}
if (wallBlock && !/radial-gradient/.test(wallBlock[0])) fail("wallpaper", "the wallpaper has no colour field behind the panes");

/* ---------- 9. one label per surface ---------- */
const mark = shell.match(/className="mb-mark"[^>]*>([\s\S]*?)<\/span>/);
if (!mark) fail("menubar", "no .mb-mark in the menu bar");
if (mark && /[a-z]{2,}/i.test(mark[1].replace(/<[^>]*>/g, ""))) {
  fail("menubar", `the brand mark prints words as well as a glyph: “${mark[1].replace(/<[^>]*>/g, "").trim()}”`);
}
const firstMenu = MENU_BAR[0]?.label;
if (mark && firstMenu && new RegExp(`>\\s*${firstMenu}\\s*<`, "i").test(mark[1])) {
  fail("menubar", `the brand mark repeats the app menu label “${firstMenu}”`);
}
for (const [tag, field] of [["b", "hit.title"], ["small", "hit.blurb"]]) {
  const count = (shell.match(new RegExp(`<${tag}>\\{${field.replace(".", "\\.")}\\}</${tag}>`, "g")) || []).length;
  if (count !== 1) fail("spotlight", `${field} is printed ${count} times in the row label, expected once`);
}
if (!/className="spot-kind"/.test(shell)) fail("spotlight", "the row has no kind column of its own");

/* ---------- report ---------- */
if (failures.length) {
  console.error(`check:desktop — ${failures.length} failure(s)`);
  for (const line of failures) console.error(`  ✗ ${line}`);
  process.exit(1);
}

console.log("check:desktop — clean");
console.log(`  apps: ${APPS.length}, dock items: ${DOCK_APPS.length}, menu actions: ${actions.length}`);
console.log(`  windows: open, close, minimise, restore, focus/raise, cycle, zoom, resize clamp, show desktop`);
console.log(`  spotlight: ${APPS.length}/${APPS.length} app names resolve, settings resolve, nonsense does not`);
console.log(`  contrast on glass (72% paper over a white screenshot): ink ${checks[0][1].toFixed(2)}:1, signal ${checks[1][1].toFixed(2)}:1, dim ${dimOnGlass.toFixed(2)}:1`);
console.log("  wallpaper: token-derived field, no raster, so nothing to upscale");
console.log("  labels: one brand glyph, one app menu, one title and blurb per spotlight row");
console.log("  not verified here: rendered pixels and blur quality — measured separately from a DPR-2 frame by scripts/measure-glass.mjs");
