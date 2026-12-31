/* The lab grid: real files from public/media/, the measured captions, and the
   three doors into it — the desktop, the play* corner label and Finder.
   Run: node --test scripts/test-lab.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { existsSync, readFileSync, statSync } from "node:fs";
import { LAB_FILES, LAB_HEADING, labStamp, labFile } from "../lib/desktop/lab.js";
import { CORNERS } from "../lib/site/corners.js";
import { APPS, appById } from "../lib/desktop/apps.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const lab = read("components/desktop/Lab.js");
const css = read("app/desktop.css");

test("the lab grid lists real files from public/media/, in order", () => {
  assert.ok(LAB_FILES.length >= 8, "a full grid of media");
  assert.equal(LAB_HEADING, "lab*");
  const names = LAB_FILES.map((file) => file.name);
  assert.equal(new Set(names).size, names.length, "no duplicate file names");
  for (const file of LAB_FILES) {
    assert.ok(file.src.startsWith("/media/"), `${file.name} lives under public/media/`);
    assert.ok(file.stamp.length > 4, `${file.name} has a timestamp caption`);
    const onDisk = new URL(`../public${file.src}`, import.meta.url);
    assert.ok(existsSync(onDisk), `${file.src} exists`);
    assert.ok(statSync(onDisk).size > 0, `${file.src} is not empty`);
  }
  assert.equal(labFile(LAB_FILES[0].name).src, LAB_FILES[0].src);
  assert.equal(labFile("nope.txt"), null);
});

test("the grid has the reference measurements: 60 px thumbs, 16 px gap, 14/12.6 names, 13/11.7 timestamps", () => {
  assert.match(css, /\.desk \.lab-grid\s*\{[^}]*gap:\s*16px/s, "16 px gap");
  assert.match(css, /\.desk \.lab-grid\s*\{[^}]*padding:\s*18px/s, "18 px padding");
  assert.match(css, /\.desk \.lab-grid \.lab-thumb\s*\{[^}]*width:\s*60px[^}]*height:\s*60px/s, "60 px thumbnail");
  assert.match(css, /\.desk \.lab-grid \.lab-name\s*\{[^}]*font-size:\s*14px[^}]*line-height:\s*12\.6px/s, "14/12.6 names");
  assert.match(css, /\.desk \.lab-grid \.lab-file-time\s*\{[^}]*font-size:\s*13px[^}]*line-height:\s*11\.7px/s, "13/11.7 timestamps");
  assert.match(css, /\.desk \.lab-grid \.lab-file:hover \.lab-thumb[^{]*\{[^}]*transform:\s*translateY/s, "hover lift");
  assert.match(css, /\.desk \.lab-grid\[data-armed="true"\] \.lab-file\[data-in="true"\][^{]*\{[^}]*transition:/s, "scroll/load reveal motion");
  assert.ok(!/prefers-reduced-motion/.test(lab + css), "motion is never reduced");
  assert.ok(!/yanxinzhang\.com/.test(lab + read("lib/desktop/lab.js")), "no link or reference to the source site in the build");
  assert.match(lab, /lab-title/, "the heading is rendered");
  assert.match(lab, /lab-name/, "file-name captions are rendered");
  assert.match(lab, /lab-file-time/, "timestamps are rendered under each tile");
});

test("the lab grid opens from the desktop, the play* corner label and the file browser", () => {
  // Desktop icon
  const shell = read("components/desktop/DesktopShell.js");
  assert.match(shell, /className="desk-icons"[\s\S]*?openApp\("lab"\)/, "a desktop icon opens the lab app");
  assert.ok(appById("lab"), "lab is in the app registry");
  assert.ok(APPS.some((app) => app.id === "lab" && app.keywords.includes("lab")));
  // Play corner label
  const play = CORNERS.find((corner) => corner.id === "play");
  assert.ok(play, "the play corner exists");
  assert.match(play.href, /^\/play\?app=lab/, "play opens the Lab desktop");
  assert.match(read("app/lab/page.js"), /redirect\("\/play\?app=lab"\)/, "the old /lab URL lands on the lab grid");
  // File browser
  assert.match(read("components/desktop/Apps.js"), /at === "lab" \?[\s\S]*?<Lab ctx=\{ctx\} embedded/, "Finder's lab folder renders the same grid");
  assert.match(read("components/desktop/Apps.js"), /\["lab", "lab"\]/, "Finder lists lab in its sidebar");
  assert.match(read("components/desktop/AppBody.js"), /lab: Lab/, "the lab app has a window body");
});

test("every tile opens real media in Preview and no placeholder reference remains", () => {
  const apps = read("components/desktop/Apps.js");
  assert.ok(!/REFERENCE_FILES|bytes awaited|reference — bytes/.test(apps), "no placeholder reference entries remain");
  assert.ok(!/REFERENCE_FILES/.test(read("packages/desktop/index.js")), "the placeholder export is deleted");
  const preview = read("components/desktop/Apps2.js");
  assert.match(preview, /LAB_FILES\.map/, "Preview offers the lab media");
  assert.match(preview, /file\.src/, "the media list is shared");
});

test("a stamp always has a day and a time", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 4102444800000 }), (ms) => {
      const text = labStamp(new Date(ms));
      const lines = text.split("\n");
      assert.equal(lines.length, 2, "day over time");
      assert.ok(lines[0].length >= 4 && lines[1].length >= 4, "both lines are non-empty");
    }),
    { numRuns: 50 },
  );
});


test("Lab deep links render eight direct previews on the desktop without auto-opening a folder", () => {
  const shell = read("components/desktop/DesktopShell.js");
  assert.match(shell, /const directLab = !licences && \(wanted === "lab" \|\| \(initialLab/);
  assert.match(shell, /if \(!directLab\) openApp/);
  assert.match(shell, /<Lab desktop onOpen=\{openLabPreview\}/);
  assert.match(shell, /openApp\("preview", \{ path: file.src, title: file.name \}\)/);
  assert.match(shell, /labSurface \? LAB_DOCK_APPS : DOCK_APPS/);
  assert.match(lab, /data-layout=\{desktop \? "desktop" : "folder"\}/);
  for (const file of LAB_FILES) {
    const stem = file.name.replace(/\.[^.]+$/, "");
    const path = new URL(`../public/media/lab-thumbs/${stem}.webp`, import.meta.url);
    assert.ok(statSync(path).size < 12_000, `${stem} desktop shortcut must stay small`);
  }
});
