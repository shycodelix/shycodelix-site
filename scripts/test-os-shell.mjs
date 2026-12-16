/* One machine, two doors. Both OS pages draw the same shell component, and
   neither keeps a copy of the menu bar, the dock or the window manager. This
   test fails the moment a page grows its own chrome: the two would drift.
   The invariants are written in docs/desktop-os.md. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const read = (file) => readFileSync(join(root, file), "utf8");

const PAGES = ["app/os/desktop/page.js", "app/os/creator/page.js"];

test("both OS pages render the one shell component", () => {
  for (const page of PAGES) {
    assert.match(read(page), /import DesktopShell from "[./]*components\/desktop\/DesktopShell"/, `${page} imports the shell`);
    assert.match(read(page), /<DesktopShell/, `${page} renders the shell`);
  }
  assert.match(read("app/os/creator/page.js"), /<DesktopShell initialApp="creator" \/>/, "the creator door opens its own window");
});

test("no page draws its own menu bar or dock", () => {
  for (const page of PAGES) {
    const src = read(page);
    assert.doesNotMatch(src, /className="mb"/, `${page} has no private menu bar`);
    assert.doesNotMatch(src, /className="desk-dock"/, `${page} has no private dock`);
    assert.doesNotMatch(src, /desk-win/, `${page} has no private window frame`);
  }
});

test("the shell exists once: no second copy of the window frame", () => {
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSync(join(root, dir))) {
      const rel = join(dir, name);
      if (statSync(join(root, rel)).isDirectory()) walk(rel);
      else if (name.endsWith(".js") && /className="desk-win"/.test(readFileSync(join(root, rel), "utf8"))) hits.push(rel);
    }
  };
  walk("components");
  walk("app");
  assert.deepEqual(hits, ["components/desktop/DesktopShell.js"], "one window frame");
});

test("the menu bar names the focused app and the dock shows run state", () => {
  const shell = read("components/desktop/DesktopShell.js");
  assert.match(shell, /menu\.label === "shy" && focused\?\.title \? focused\.title : menu\.label/);
  assert.match(shell, /data-running=\{runningIds\.has\(id\)\}/);
});

test("the creator window frames the room's page, never the desk route", () => {
  const body = read("components/desktop/AppBody.js");
  assert.doesNotMatch(body, /src="\/os\/creator/, "no desk inside a desk");
  assert.match(body, /src="\/"/);
});
