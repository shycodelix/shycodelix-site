/* The library: every game launches a real window, with a cover, version,
   installed count and a Play/Playing state. Run: node --test scripts/test-library.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { existsSync, readFileSync } from "node:fs";
import {
  LIBRARY, GENRES, searchLibrary, selectedOf, playTarget, playable, bestOf,
  installedCount, tileState,
} from "../lib/desktop/library.js";
import { APPS, DOCK_APPS, appById, desktopLink } from "../lib/desktop/apps.js";
import { createState, windowsReducer } from "../lib/desktop/windows.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const appBody = read("components/desktop/AppBody.js");
const bodyBlock = appBody.slice(appBody.indexOf("const BODIES = {"), appBody.indexOf("};", appBody.indexOf("const BODIES = {")));
const bodyIds = new Set([...bodyBlock.matchAll(/^\s+([a-zA-Z0-9_-]+):/gm)].map((m) => m[1]));

test("the library is a complete, playable catalogue", () => {
  assert.equal(LIBRARY[0].world, true, "Kanda Afterlight leads");
  assert.equal(LIBRARY.filter((row) => row.world).length, 1, "one world, one tile");
  assert.equal(playable(), true, "every row names an app, a cover, a version and a line");
  assert.equal(installedCount(), LIBRARY.length, "every listed game is installed");
  assert.equal(LIBRARY[0].title, "Kanda Afterlight");
  assert.ok(LIBRARY.some((row) => row.id === "clipfarm"), "clipfarm is listed");
  assert.equal(LIBRARY.filter((row) => row.app === "sbox").length, 1);
  fc.assert(
    fc.property(fc.array(fc.anything(), { maxLength: 20 }), (junk) => {
      const count = installedCount(junk);
      assert.ok(Number.isInteger(count) && count >= 0 && count <= junk.filter((row) => row && row.app).length);
    }),
    { numRuns: 100 },
  );
});

test("versions are real: source versions where a game declares one, patch for changed cartridges", () => {
  const row = (id) => LIBRARY.find((entry) => entry.id === id);
  const tauri = JSON.parse(read("src-tauri/tauri.conf.json"));
  assert.equal(row("sbox").version, tauri.version, "the game retains its engine version");
  assert.equal(tauri.productName, "AVANTE_OPEN_WORLD");
  assert.equal(row("clipfarm").version, "0.2.1", "clipfarm is the v0.2.1 release");
  assert.match(read("components/desktop/Clipfarm.js"), /clipfarm · v0\.2\.1/, "the clipfarm window shows the same release");
  assert.equal(row("wangan").version, "1.0.0", "Wangan is its shipped cabinet build; card schema 2 is not a product version");
  for (const id of ["night-run", "block-stack", "last-light"]) {
    assert.equal(row(id).version, "1.0.1", `${id} keeps the patch for the direct-launch Arcade change`);
  }
  assert.equal(read("lib/wangan/card.js").includes("CARD_VERSION = 2"), true, "the card save version is 2, separate from the game version");
});

/* One test per entry: its Launch button resolves to an app with a body, and
   opening it creates a real window — no dead link, no preview. */
for (const row of LIBRARY) {
  test(`library entry ${row.id} launches a real window (${row.app})`, () => {
    assert.ok(row.title.length > 2, `${row.id}: title`);
    assert.ok(row.line.length > 8, `${row.id}: one-line description`);
    assert.match(row.version, /^\d+\.\d+\.\d+$/, `${row.id}: version`);
    assert.ok(row.cover.startsWith("/"), `${row.id}: cover is a local file`);
    assert.ok(existsSync(new URL(`../public${row.cover}`, import.meta.url)), `${row.id}: cover exists on disk (${row.cover})`);
    assert.ok(APPS.some((app) => app.id === row.app), `${row.id}: app registered`);
    assert.ok(bodyIds.has(row.app), `${row.id}: app has a body in AppBody.js`);
    const target = playTarget(row);
    assert.ok(target, `${row.id}: play target`);
    assert.equal(target.kind, row.world ? "world" : "app");
    assert.equal(target.id, row.app);
    const app = appById(target.id);
    let state = createState();
    state = windowsReducer(state, { type: "open", app, options: target.path ? { path: target.path } : {} });
    const win = state.windows.find((w) => w.appId === row.app);
    assert.ok(win, `${row.id}: opens a window`);
    if (target.path) assert.equal(win.path, target.path, `${row.id}: opens the named cartridge`);
    assert.equal(tileState(row, state.windows), "Playing", `${row.id}: tile shows its Playing state`);
    assert.equal(tileState(row, []), "Play", `${row.id}: idle tile shows Play`);
  });
}

test("Clipfarm directs new users to Avante and preserves the archived installer", () => {
  const clipfarm = read("components/desktop/Clipfarm.js");
  assert.match(clipfarm, /avante\/blob\/master\/docs\/video-editing\.md/);
  assert.match(clipfarm, /clipfarm\/releases\/tag\/v0\.2\.1/);
  assert.match(clipfarm, /Archived v0\.2\.1 installers/);
  assert.doesNotMatch(read("scripts/check-avante-drift.mjs"), /shycodelix\/clipfarm/);
});

test("all game links open one Kanda Afterlight window, with Room 03 inside", () => {
  assert.ok(LIBRARY[0].tags.includes("Room 03"));
  assert.match(LIBRARY[0].line, /Room 03 studio/);
  assert.deepEqual(APPS.filter(({ id }) => ["sbox", "aow", "openworld", "room07"].includes(id)).map(a => a.title), ["Kanda Afterlight"]);
  assert.ok(!LIBRARY.some(row => ["avante-open-world", "streamer-room"].includes(row.id)));
  assert.doesNotMatch(appBody, /AvanteOpenWorld|district-archive/);
  let state = createState();
  for (const alias of ["sbox", "aow", "openworld", "room07", "s&box", "kanda-afterlight"]) {
    const { id, path } = desktopLink(alias);
    assert.equal(id, "sbox");
    assert.equal(path === "studio", ["openworld", "room07"].includes(alias));
    state = windowsReducer(state, { type: "open", app: appById(id), options: { path } });
    assert.equal(state.windows.length, 1);
    assert.equal(tileState(LIBRARY[0], state.windows), "Playing");
  }
  assert.match(appBody, /sbox: Penthouse/, "the penthouse is the open-world app on the desk");
  const library = read("components/desktop/Library.js");
  assert.match(library, /ctx\?\.openApp\?\.\(target\.id/, "the library is the one launcher");
  for (const file of ["components/desktop/Apps.js", "components/desktop/Apps2.js", "components/desktop/DesktopShell.js"]) {
    assert.ok(!/openApp\("aow"|open:\s*"aow"/.test(read(file)), `${file} does not open the world`);
  }
  const os = read("app/os/page.js");
  assert.match(os, /WorldRedirect/);
  assert.match(read("app/os/WorldRedirect.js"), /\/os\/desktop/, "the old /os route carries no app query");
  assert.ok(!/app=aow/.test(read("app/os/WorldRedirect.js")));
  const row = LIBRARY.find((entry) => entry.world);
  assert.equal(row.app, "sbox");
});

test("Play resolves to a real target for every row, including a cartridge path", () => {
  fc.assert(
    fc.property(fc.constantFrom(...LIBRARY.map((r) => r.id)), (id) => {
      const row = LIBRARY.find((r) => r.id === id);
      const target = playTarget(row);
      assert.ok(target, `${id} plays something`);
      assert.ok(appById(target.id), `${id} maps to a real app`);
      assert.ok(bodyIds.has(target.id), `${id} has a body`);
    }),
    { numRuns: LIBRARY.length * 10 },
  );
  assert.equal(playTarget(null), null);
  assert.equal(playTarget({ app: "" }), null);
});

test("tile state is Play or Playing, and only the launched tile is Playing", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: LIBRARY.length - 1 }), fc.array(fc.anything(), { maxLength: 6 }), (index, junk) => {
      const row = LIBRARY[index];
      assert.equal(tileState(row, junk), "Play");
      assert.ok(["Play", "Playing"].includes(tileState(row, [{ appId: row.app, path: row.path || null }])));
    }),
    { numRuns: 100 },
  );
  const row = LIBRARY.find((entry) => entry.app === "arcade");
  assert.equal(tileState(row, [{ appId: "arcade", path: "stack" }]), "Play", "another cartridge does not mark this tile Playing");
  assert.equal(tileState(row, [{ appId: "arcade", path: row.path }]), "Playing");
});

test("search is a filter, an empty field is everything, and nothing else", () => {
  for (const genre of GENRES.filter((g) => g !== "all")) {
    const tagged = LIBRARY.filter((row) => row.tags.includes(genre));
    assert.ok(tagged.length >= 1, `${genre} names at least one installed game`);
    const hits = searchLibrary(genre, tagged);
    assert.equal(hits.length, tagged.length, `${genre} finds every game tagged with it`);
    assert.ok(hits.every((row) => row.tags.includes(genre)), `${genre} only returns its own`);
  }
  assert.equal(searchLibrary("").length, LIBRARY.length, "an empty field is the whole library");
  assert.equal(searchLibrary("   ").length, LIBRARY.length, "and so is whitespace");
  assert.equal(searchLibrary("zzzz-nothing").length, 0);
  assert.equal(searchLibrary("WANGAN").length, 1, "search is case-insensitive");
  assert.ok(searchLibrary("clipfarm").some((row) => row.id === "clipfarm"));
  fc.assert(
    fc.property(fc.string(), (q) => {
      const hits = searchLibrary(q);
      assert.ok(hits.length <= LIBRARY.length, "a filter never invents rows");
      if (!q.trim()) assert.equal(hits.length, LIBRARY.length);
    }),
    { numRuns: 200 },
  );
});

test("the panel always has a selection, and a stale one falls back", () => {
  assert.equal(selectedOf(LIBRARY, "wangan").id, "wangan");
  assert.equal(selectedOf(LIBRARY, "gone").id, LIBRARY[0].id, "a missing pick is the first row");
  assert.equal(selectedOf([], "wangan"), null, "and an empty list has nothing to show");
});

test("a best score is a positive whole number or nothing", () => {
  fc.assert(
    fc.property(fc.anything(), (junk) => {
      const value = bestOf({ racer: junk }, "racer");
      assert.ok(Number.isInteger(value) && value >= 0, `a stored best reads as ${value}`);
    }),
    { numRuns: 200 },
  );
  assert.equal(bestOf({ racer: 42.6 }, "racer"), 43);
  assert.equal(bestOf({ racer: -5 }, "racer"), 0);
});

test("the library is an app on the desk and in the dock, first in the dock", () => {
  assert.ok(appById("library"), "the library is registered");
  assert.equal(DOCK_APPS[0], "library", "and it leads the dock");
  assert.ok(APPS.some((app) => app.id === "library" && app.keywords.includes("games")));
});

test("every control in the library is a 44 px target with motion on every tile", () => {
  const css = read("app/desktop.css");
  assert.match(css, /\.lib-tile\s*\{[^}]*min-height:\s*44px/s, "a tile is a tap target");
  assert.match(css, /\.lib-search input\s*\{[^}]*min-height:\s*44px/s, "so is the search field");
  assert.match(css, /\.lib-launch\s*\{[^}]*min-height:\s*44px/s, "so is Launch");
  assert.match(css, /\.lib-launch\s*\{[^}]*min-width:\s*44px/s, "and its width on the phone");
  assert.match(css, /\.lib-tile\s*\{[^}]*animation:\s*libIn/s, "every tile animates in");
  assert.match(css, /\.lib-tile:hover[^{]*\{[^}]*transform:\s*translateY/s, "every tile lifts on hover");
  assert.match(css, /\.lib-tile:hover \.lib-cover img[^{]*\{[^}]*transform:\s*scale/s, "and its cover moves");
  const library = read("components/desktop/Library.js");
  assert.match(library, /onKeyDown/, "Enter is handled");
  assert.match(library, /aria-pressed/, "the picked tile is announced");
  assert.match(library, /installed/, "the installed count is printed");
  assert.match(library, /lib-state/, "and each tile carries its Play state");
  assert.ok(!/prefers-reduced-motion/.test(library + css), "motion is never reduced");
});
