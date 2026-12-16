#!/usr/bin/env node
/* The two surfaces own every route once, and the redirect page is honest. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { ROUTE_MAP, redirectPage, targetFor } from "../scripts/lib/surface-map.mjs";

const routes = (dir = "app") => {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...routes(full));
    else if (name === "page.js") out.push(dir === "app" ? "" : dir.slice(4).replace(/\\/g, "/"));
  }
  return out;
};

test("the two surfaces are disjoint", () => {
  const shared = ROUTE_MAP.world.filter((route) => ROUTE_MAP.pages.includes(route));
  assert.deepEqual(shared, []);
});

test("every route in app/ is owned by exactly one surface", () => {
  for (const route of routes()) {
    const owners = ["world", "pages"].filter((surface) => ROUTE_MAP[surface].includes(route));
    assert.equal(owners.length, 1, `/${route} is owned by ${owners.length} surfaces`);
  }
});

test("the world owns /os and /room, and the pages own the desk", () => {
  assert.ok(ROUTE_MAP.world.includes("os"));
  assert.ok(ROUTE_MAP.world.includes("room"));
  assert.ok(ROUTE_MAP.pages.includes("os/desktop"));
  assert.ok(ROUTE_MAP.pages.includes(""));
});

test("a redirect page names the other deployment, three ways", () => {
  const url = targetFor("os", "https://pages.example");
  assert.equal(url, "https://pages.example/os/");
  const page = redirectPage(url);
  assert.match(page, /http-equiv="refresh" content="0; url=https:\/\/pages\.example\/os\/"/);
  assert.match(page, /rel="canonical" href="https:\/\/pages\.example\/os\/"/);
  assert.match(page, /location\.replace\("https:\/\/pages\.example\/os\/"\)/);
  assert.match(page, /name="robots" content="noindex"/);
});

test("the home route resolves to the origin root", () => {
  assert.equal(targetFor("", "https://world.example"), "https://world.example/");
});
