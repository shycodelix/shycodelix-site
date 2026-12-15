/* The library: one door to the world, and every tile a real game.
   Run: node --test scripts/test-library.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { readFileSync } from "node:fs";
import { LIBRARY, GENRES, searchLibrary, selectedOf, playTarget, playable, bestOf } from "../lib/desktop/library.js";
import { APPS, DOCK_APPS, appById } from "../lib/desktop/apps.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the world is the top tile, and every tile can be played", () => {
  assert.equal(LIBRARY[0].world, true, "Avante Open World leads");
  assert.equal(LIBRARY.filter((row) => row.world).length, 1, "one world, one tile");
  assert.equal(playable(), true, "every row names an app, a title and a line");
  for (const row of LIBRARY) {
    assert.ok(appById(row.app), `${row.id} opens a real desk app (${row.app})`);
    assert.ok(row.cover.startsWith("/stills/"), `${row.id} uses this site's own still`);
  }
});

test("the world is reachable only through the library", () => {
  // One app launches the world, and it is the library's own tile — no separate
  // launcher, nav entry or deep route anywhere in the desk.
  const appBody = read("components/desktop/AppBody.js");
  assert.match(appBody, /openworld: Room07/, "the world is an app on the desk");
  const library = read("components/desktop/Library.js");
  assert.match(library, /ctx\?\.openApp\?\.\(target\.id/, "the library opens it");
  // No other component opens the world by id.
  for (const file of ["components/desktop/Apps.js", "components/desktop/Apps2.js", "components/desktop/DesktopShell.js"]) {
    assert.ok(!/openApp\("openworld"|open:\s*"openworld"/.test(read(file)), `${file} does not open the world`);
  }
  // A direct world URL lands on the desk with the world closed: /os forwards to
  // /os/desktop and boots nothing.
  const os = read("app/os/page.js");
  assert.match(os, /WorldRedirect/);
  assert.match(read("app/os/WorldRedirect.js"), /\/os\/desktop/, "and the redirect carries no app query");
  assert.ok(!/app=openworld/.test(read("app/os/WorldRedirect.js")), "the desk opens with no window");
});

test("Play resolves to an app and never to a preview", () => {
  fc.assert(
    fc.property(fc.constantFrom(...LIBRARY.map((r) => r.id)), (id) => {
      const row = LIBRARY.find((r) => r.id === id);
      const target = playTarget(row);
      assert.ok(target, `${id} plays something`);
      assert.equal(target.kind, row.world ? "world" : "app");
      assert.ok(appById(target.id) || row.world, `${id} maps to a real app`);
    }),
    { numRuns: LIBRARY.length * 10 },
  );
  assert.equal(playTarget(null), null);
});

test("search is a filter, an empty field is everything, and nothing else", () => {
  for (const genre of GENRES.filter((g) => g !== "all")) {
    const hits = searchLibrary(genre);
    assert.ok(hits.length >= 1, `${genre} finds a game`);
    assert.ok(hits.every((row) => row.tags.includes(genre)), `${genre} only returns its own`);
  }
  assert.equal(searchLibrary("").length, LIBRARY.length, "an empty field is the whole library");
  assert.equal(searchLibrary("   ").length, LIBRARY.length, "and so is whitespace");
  assert.equal(searchLibrary("zzzz-nothing").length, 0);
  assert.equal(searchLibrary("WANGAN").length, 1, "search is case-insensitive");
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
      assert.ok(Number.isInteger(value) && value >= 0, `${String(junk)} reads as ${value}`);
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

test("every control in the library is a 44 px target with a key", () => {
  const css = read("app/desktop.css");
  assert.match(css, /\.lib-tile\s*\{[^}]*min-height:\s*44px/s, "a tile is a tap target");
  assert.match(css, /\.lib-search input\s*\{[^}]*min-height:\s*44px/s, "so is the search field");
  const library = read("components/desktop/Library.js");
  assert.match(library, /onKeyDown/, "Enter is handled");
  assert.match(library, /aria-pressed/, "the picked tile is announced");
  assert.ok(!/prefers-reduced-motion/.test(library + css), "motion is never reduced");
});
