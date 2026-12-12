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
import { createState, windowsReducer, topWindow, SHORTCUTS, MIN_W, MIN_H } from "../lib/desktop/windows.js";
import { searchApps, SEARCHABLE } from "../lib/desktop/search.js";
import { contrastRatio, composite, parseColor } from "../lib/desktop/contrast.js";
import { seedTree, writeFile, readFile, mkdir, list, trash, move, exists } from "../lib/desktop/vfs.js";
import { run as shellRun, COMMANDS } from "../lib/desktop/shell.js";
import { runInWorker, WORKER_SOURCE, RUN_TIMEOUT } from "../lib/desktop/runner.js";
import { CHROME, clampWindow, inside, workArea } from "../lib/desktop/layout.js";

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

/* The launcher chord: Cmd/Ctrl+Space (and the legacy Cmd/Ctrl+K, which never
   reaches the page on Windows/Linux Chromium because the browser owns plain
   Ctrl+K). A launcher that cannot be summoned is a decoration. */
const key = (over) => ({ metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, key: "k", code: "KeyK", ...over });
const chordCases = [
  [key({ metaKey: true, key: " ", code: "Space" }), true, "Cmd+Space"],
  [key({ ctrlKey: true, key: " ", code: "Space" }), true, "Ctrl+Space"],
  [key({ metaKey: true }), true, "Cmd+K (legacy)"],
  [key({ ctrlKey: true }), true, "Ctrl+K (legacy)"],
  [key({ ctrlKey: true, shiftKey: true }), true, "Ctrl+Shift+K (legacy)"],
  [key({ metaKey: true, shiftKey: true }), false, "Cmd+Shift+K"],
  [key({ ctrlKey: true, altKey: true }), false, "Alt+Ctrl+K"],
  [key({}), false, "plain K"],
  [key({ metaKey: true, key: "w", code: "KeyW" }), false, "Cmd+W"],
];
for (const [event, expected, label] of chordCases) {
  if (SHORTCUTS.spotlight(event) !== expected) {
    fail("spotlight", `${label} ${expected ? "does not open" : "opens"} Spotlight`);
  }
}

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
  ["className=\"desk-dock-item\"", "dock item"],
  ["searchApps(query)", "spotlight search"],
  ["SHORTCUTS.close", "Cmd/Ctrl+W"],
  ["SHORTCUTS.minimise", "Cmd/Ctrl+M"],
  ["SHORTCUTS.cycle", "Cmd/Ctrl+Tab"],
  ["SHORTCUTS.spotlight", "Cmd/Ctrl+K spotlight"],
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

/* ---------- 10. the filesystem round-trips and survives a reload ---------- */
const disk = seedTree(1);
const home = "/home/shy";
writeFile(disk, `${home}/Documents/a.txt`, "hello desk");
mkdir(disk, `${home}/Documents/sub`);
writeFile(disk, `${home}/Documents/sub/b.js`, "console.log(1)");
if (readFile(disk, `${home}/Documents/a.txt`) !== "hello desk") fail("vfs", "a written file did not read back");
if (list(disk, `${home}/Documents`).length !== 2) fail("vfs", "a new folder is not listed beside the file");
// What IndexedDB stores is JSON: the reload below is the same round-trip.
const reloaded = JSON.parse(JSON.stringify(disk));
if (readFile(reloaded, `${home}/Documents/a.txt`) !== "hello desk") fail("vfs", "the tree did not survive serialisation");
const binned = trash(disk, `${home}/Documents/a.txt`, 2);
if (exists(disk, `${home}/Documents/a.txt`)) fail("vfs", "trash left the file where it was");
if (!exists(disk, binned)) fail("vfs", "trash did not put the file in the bin");
move(disk, binned, `${home}/Documents/restored.txt`);
if (readFile(disk, `${home}/Documents/restored.txt`) !== "hello desk") fail("vfs", "restoring from the trash lost the text");
let refused = false;
try {
  readFile(disk, `${home}/Documents/nope.txt`);
} catch (error) {
  refused = error.code === "ENOENT";
}
if (!refused) fail("vfs", "reading a missing file did not raise ENOENT");

/* ---------- 11. every Terminal verb, success and failure ---------- */
const io = { cwd: home, user: "shy", now: 1700000000000 };
const sandbox = seedTree(1);
const ok = (line) => shellRun(sandbox, line, io);
const VERB_CASES = [
  ["help", 0], ["pwd", 0], ["ls", 0], ["ls -l", 0], ["cat readme.txt", 0], ["echo hi", 0],
  ["mkdir -p Documents/deep/er", 0], ["touch Documents/t.txt", 0], ["write Documents/w.txt hello", 0],
  ["find Documents *.txt", 0], ["grep hello Documents/w.txt", 0], ["head -n 1 Documents/w.txt", 0],
  ["tail Documents/w.txt", 0], ["wc Documents/w.txt", 0], ["df", 0], ["date", 0], ["whoami", 0],
  ["js 1+1", 0], ["open readme.txt", 0], ["edit readme.txt", 0], ["clear", 0],
  ["mv Documents/t.txt Documents/u.txt", 0], ["cp Documents/u.txt Documents/v.txt", 0],
  ["rm Documents/v.txt", 0], ["cd Documents", 0],
  ["cd Documents && echo sandbox > s.txt && cat s.txt", 0],
  ["cd Documents; pwd", 0],
  ["cat /nowhere || echo recovered", 0],
  ["cd /nowhere && echo skipped", 1],
];
for (const [line, code] of VERB_CASES) {
  const result = ok(line);
  if (result.code !== code) fail("shell", `\`${line}\` exited ${result.code}, expected ${code}: ${result.err.trim()}`);
}
const VERB_FAILS = [
  ["cd /nowhere", 1], ["cat /nowhere", 1], ["ls /nowhere", 1], ["cat /home", 1],
  ["mkdir /home", 1], ["rm", 1], ["mv", 1], ["js 1+", 1], ["grep", 2], ["nothing-here", 127],
];
for (const [line, code] of VERB_FAILS) {
  const result = ok(line);
  if (result.code !== code) fail("shell", `\`${line}\` exited ${result.code}, expected ${code}`);
  if (!result.err.trim()) fail("shell", `\`${line}\` failed without a message on stderr`);
}
const pipe = ok("cat readme.txt | grep IndexedDB");
if (pipe.code !== 0 || !pipe.out.includes("IndexedDB")) fail("shell", "a pipe into grep returned nothing");
if (ok("ls | wc").code !== 0) fail("shell", "a pipe into wc failed");
const seq = ok("cd Documents && echo chained > c.txt && cat c.txt");
if (seq.code !== 0 || seq.cwd !== `${home}/Documents`) fail("shell", "&& did not chain, or cd did not carry into the next pipeline");
if (readFile(sandbox, `${home}/Documents/c.txt`) !== "chained\n") fail("shell", "a redirect inside a chained pipeline did not write");
if (ok("cd /nowhere && echo no").out.includes("no")) fail("shell", "&& ran the next pipeline after a failure");
const alt = ok("cat /nowhere || echo fallback");
if (alt.code !== 0 || !alt.out.includes("fallback")) fail("shell", "|| did not recover from a failure");
ok("echo written > Documents/r.txt");
if (readFile(sandbox, `${home}/Documents/r.txt`) !== "written\n") fail("shell", "a > redirect did not write the file");
ok("echo again >> Documents/r.txt");
if (!readFile(sandbox, `${home}/Documents/r.txt`).includes("again")) fail("shell", "a >> redirect did not append");
for (const verb of COMMANDS) {
  if (!/help|ls|cd|pwd|cat|echo|mkdir|touch|rm|mv|cp|open|edit|write|find|grep|head|tail|wc|date|whoami|df|js|clear/.test(verb)) fail("shell", `unknown verb ${verb}`);
}

/* ---------- 12. the code runner stops a loop ---------- */
const fake = (behaviour) => {
  const worker = {
    terminated: false,
    onmessage: null,
    onerror: null,
    postMessage() {
      if (behaviour === "log") {
        setTimeout(() => {
          worker.onmessage({ data: { type: "log", value: "42" } });
          worker.onmessage({ data: { type: "status", value: "ok" } });
        }, 0);
      }
    },
    terminate() {
      worker.terminated = true;
    },
  };
  return worker;
};
const fast = fake("log");
const fastRun = await runInWorker("console.log(42)", { timeout: 200, createWorker: () => fast });
if (fastRun.status !== "ok" || !fastRun.output.join(" ").includes("42")) fail("runner", "a logging run did not return its console output");
if (!fast.terminated) fail("runner", "the Worker was not terminated after the run");
const hang = fake("hang");
const hung = await runInWorker("while(true){}", { timeout: 60, createWorker: () => hang });
if (hung.status !== "timeout") fail("runner", "an endless loop did not time out");
if (!hang.terminated) fail("runner", "the timed-out Worker was left running");
if (!WORKER_SOURCE.includes("new Function") || !/postMessage/.test(WORKER_SOURCE)) fail("runner", "the worker source does not run the sent code and report back");
if (RUN_TIMEOUT < 500) fail("runner", "the run timeout is too short to be useful");

/* ---------- 13. the window fits the phone, the dock, the menubar ---------- */
for (const [vw, vh] of [[320, 568], [390, 844], [430, 932], [1440, 900]]) {
  const narrow = vw <= 640;
  const dock = narrow ? 62 : CHROME.dock;
  const menubar = narrow ? 28 : CHROME.menubar;
  const area = workArea({ vw, vh, menubar, dock, safeTop: narrow ? 47 : 0, safeBottom: narrow ? 34 : 0 });
  const win = clampWindow({ x: 96, y: 84, w: 720, h: 460 }, area);
  if (!inside(win, area)) fail("layout", `a window at ${vw}×${vh} sits outside its work area`);
  if (win.y < menubar) fail("layout", `a window at ${vw}×${vh} covers the menu bar`);
  if (win.y + win.h > vh - dock) fail("layout", `a window at ${vw}×${vh} runs under the dock`);
  if (area.h <= 0) fail("layout", `${vw}×${vh} leaves no room for a window`);
}
if (DOCK_APPS.length > 8) fail("layout", `the dock lists ${DOCK_APPS.length} apps; a phone can hold 8`);
if (!/env\(safe-area-inset-bottom/.test(deskCss)) fail("layout", "the dock has no safe-area inset");
if (!/scrollbar-color/.test(deskCss)) fail("layout", "the pane scrollbars are not styled for a dark desk");

/* ---------- 14. every app has a body, and the old tools still open ---------- */
const bodies = readFileSync(resolve(ROOT, "components/desktop/AppBody.js"), "utf8");
for (const app of APPS) {
  if (!new RegExp(`\\b${app.id}\\s*:`).test(bodies)) fail("apps", `${app.id} has no body in AppBody.js`);
}
for (const id of ["aim", "mines", "scenes", "achievements", "finder", "textedit", "terminal", "code", "browser", "preview", "calculator", "activity", "settings", "trash", "launchpad"]) {
  const opened = windowsReducer(createState(), { type: "open", app: appById(id), options: { x: 8, y: 40, w: 640, h: 420 } });
  const win = opened.windows.find((w) => w.appId === id);
  if (!win) fail("apps", `${id} did not open a window`);
  if (win && (win.w !== 640 || win.h !== 420)) fail("apps", `${id} ignored its geometry`);
}
if (!/Minesweeper/.test(readFileSync(resolve(ROOT, "components/desktop/Apps2.js"), "utf8"))) fail("apps", "the minesweeper was not carried forward");
if (!/Achievements/.test(readFileSync(resolve(ROOT, "components/desktop/Apps2.js"), "utf8"))) fail("apps", "achievements were not carried forward");
/* The old components call beep/say/celebrate on their host. A window that hands
   them nothing throws on the first press, so the callbacks must be wired. */
const legacy = readFileSync(resolve(ROOT, "components/desktop/Apps2.js"), "utf8");
for (const wire of ["beep={beep}", "say={say}", "celebrate={celebrate}"]) {
  if (!legacy.includes(wire)) fail("apps", `the old tools are mounted without ${wire.split("=")[0]}`);
}
if (!/function useBeep/.test(legacy)) fail("apps", "no beep for the old tools");
/* An app's own width replaces the spot's, so the open path must clamp after it. */
if (!/clampWindow\(\{ \.\.\.spot/.test(shell)) fail("layout", "openApp replaces the spot size without clamping it again");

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
console.log(`  files: round-trip, serialise, trash, restore, ENOENT — ${COMMANDS.length} commands, ${VERB_CASES.length + VERB_FAILS.length} verb cases`);
console.log(`  runner: console capture, ${RUN_TIMEOUT} ms timeout, Worker terminated on both paths`);
console.log(`  layout: 320×568, 390×844, 430×932 and 1440×900 all clamp inside the work area`);
console.log(`  apps: ${APPS.length} with a body, dock ${DOCK_APPS.length}, old tools (aim, mines, scenes, achievements) open`);
console.log("  not verified here: rendered pixels and blur quality — measured separately from a DPR-2 frame by scripts/measure-glass.mjs");
