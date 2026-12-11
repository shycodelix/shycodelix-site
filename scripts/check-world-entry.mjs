#!/usr/bin/env node
/* One door into Avante Open World.

   The game used to have many: a hero button, a rail door, a `?mode=room` URL
   and a route that booted the scene. All of them are gone. This gate fails if
   one comes back, and it fails if the one door is missing.

   Run: node scripts/check-world-entry.mjs */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SKIP = new Set(["node_modules", ".next", "out", ".git", "public", "patches", "packages", "licences"]);

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue;
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (/\.(js|mjs|jsx)$/.test(entry)) files.push(path);
  }
};
walk(ROOT);

/* A link into the scene, in any spelling the tree has used. The world route is
   `/os`; the desk is `/os/desktop`. `url: "/os"` in the redirect page's own
   metadata is not a link, so the patterns name an href. */
const FORBIDDEN = [
  [String.raw`href="/os"`, "href=\"/os\""],
  [String.raw`href={'/os'}`, "href={'/os'}"],
  [String.raw`href={"/os"}`, "href={\"/os\"}"],
  [String.raw`/os/\?mode=`, "/os/?mode=…"],
  [String.raw`/os\?mode=`, "/os?mode=…"],
  [String.raw`\?mode=world`, "?mode=world"],
  [String.raw`\?mode=open-world`, "?mode=open-world"],
];

/* This gate and the door helper name the forbidden spellings on purpose. */
const SELF = new Set(["scripts/check-world-entry.mjs", "scripts/lib/open-world.mjs"]);

const bad = [];
for (const file of files) {
  const rel = relative(ROOT, file);
  if (SELF.has(rel)) continue;
  const text = readFileSync(file, "utf8").split("\n");
  text.forEach((line, index) => {
    if (line.trimStart().startsWith("*") || line.trimStart().startsWith("//")) return;
    for (const [pattern, label] of FORBIDDEN) {
      if (new RegExp(pattern).test(line)) bad.push(`${rel}:${index + 1}  ${label}  ${line.trim().slice(0, 90)}`);
    }
  });
}

/* The one door: an app with the visible extension, in the registry, the dock
   and the app body, plus a window that says what the build is. */
const required = [
  ["lib/desktop/apps.js", /title: "AVANTE_OPEN_WORLD\.EXE"/],
  ["lib/desktop/apps.js", /DOCK_APPS = \[[^\]]*"openworld"/],
  ["components/desktop/AppBody.js", /openworld: OpenWorld/],
  ["components/OpenWorldApp.js", /releases\/latest/],
  ["app/os/page.js", /WorldRedirect/],
];
const missing = required.filter(([file, pattern]) => {
  try {
    return !pattern.test(readFileSync(join(ROOT, file), "utf8"));
  } catch {
    return true;
  }
});

if (bad.length) {
  console.error(`check-world-entry — ${bad.length} direct world link(s) left:`);
  for (const row of bad) console.error(`  ✗ ${row}`);
}
if (missing.length) {
  console.error(`check-world-entry — the one door is incomplete:`);
  for (const [file, pattern] of missing) console.error(`  ✗ ${file} does not match ${pattern}`);
}
if (bad.length || missing.length) process.exit(1);
console.log(`check-world-entry — ok: ${files.length} source files, no direct world link, one door (AVANTE_OPEN_WORLD.EXE)`);
