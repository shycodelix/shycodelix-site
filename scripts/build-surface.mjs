#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   build-surface — build one surface of the site.

     node scripts/build-surface.mjs world   # /os and /room, the 3D world
     node scripts/build-surface.mjs pages   # everything else

   Both build the same export, then the routes the other surface owns are
   replaced with a redirect page that names the other project. A static host
   serves that page, so a route can never be answered by the wrong deploy.
   --------------------------------------------------------------------------- */

import { existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { ROUTE_MAP, SURFACES, redirectPage, targetFor } from "./lib/surface-map.mjs";

const surface = process.argv[2];
if (!SURFACES.includes(surface)) {
  console.error("build-surface: use world or pages");
  process.exit(2);
}
const other = surface === "world" ? "pages" : "world";
const otherUrl = (surface === "world" ? process.env.AVANTE_MAIN_SITE_URL : process.env.AVANTE_WORLD_SITE_URL) || "";
if (!otherUrl) {
  console.error(`build-surface: ${surface === "world" ? "AVANTE_MAIN_SITE_URL" : "AVANTE_WORLD_SITE_URL"} is not set`);
  process.exit(2);
}

execFileSync("npm", ["run", "build:export"], { stdio: "inherit", env: { ...process.env, NEXT_BUILD_MODE: "export" } });

const moved = [];
for (const route of ROUTE_MAP[other]) {
  const file = join("out", route, "index.html");
  if (!existsSync(file)) continue;
  writeFileSync(file, redirectPage(targetFor(route, otherUrl)));
  moved.push(route || "/");
}

const manifest = { surface, owns: ROUTE_MAP[surface], redirects: moved, otherUrl };
writeFileSync(join("out", "surface.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`build-surface: ${surface} built; redirects for ${moved.join(", ")}`);
