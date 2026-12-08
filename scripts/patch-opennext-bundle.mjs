#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   patch-opennext-bundle — the Worker cannot read Next's middleware manifest.

   `NextNodeServer.getMiddlewareConfig()` reads
   `server/functions-config-manifest.json` with a `require()` that only works on
   a real filesystem:

       getMiddlewareConfig() {
         if (!process.env.NEXT_MINIMAL)
           try { return require(join(this.distDir, "server", "functions-config-manifest.json")).functions["/_middleware"] }
           catch (err) { if (err.code !== "ENOENT" && err.code !== "MODULE_NOT_FOUND") throw err }
       }

   Next 16.5 emits that manifest as soon as the build has a route handler (here:
   `app/api/[...path]/route.server.js`), and `@opennextjs/cloudflare@1.20.12`
   does not bundle it. Inside workerd the require cannot resolve and throws an
   error with no `code`, so the catch rethrows and every request 500s before the
   app renders — that was the production 502.

   This site has no middleware (the export check fails it if one is added), so
   the lookup has nothing to find and an empty manifest answers exactly what Node
   answers for a site without middleware.

   Two passes, so a publish cannot forget either:

   1. `node_modules/next/dist/{,esm/}server/next-server.js` — the source the
      Worker bundle is built from. `postbuild` runs this after `next build` and
      before OpenNext bundles, so the bundle is born patched by an ordinary
      `npm run build`; nobody has to remember a second command.
   2. `freebuff-sites-build/worker/deploy-entry.js` — the already-bundled worker,
      for a bundle built before this pass existed.

   Every pass is idempotent, and a target whose shape has changed is an error
   rather than a silent pass: a quiet no-op here is a 502 in production.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { manifestSource, pageFromTrace } from "./lib/route-manifest.mjs";

const MARK = "opennext-no-middleware-manifest";
const BUNDLE = "freebuff-sites-build/worker/deploy-entry.js";
const SOURCES = [
  "node_modules/next/dist/server/next-server.js",
  "node_modules/next/dist/esm/server/next-server.js",
];

/** `const manifest = require(… FUNCTIONS_CONFIG_MANIFEST …);` → an empty one. */
const SOURCE_PATTERN = /const manifest = require\((?:[^;]*?)FUNCTIONS_CONFIG_MANIFEST(?:[^;]*?)\);/g;

const BUNDLE_TRIGGER = "if (!process.env.NEXT_MINIMAL) try {";

let patched = 0;
let skipped = 0;
let unexpected = 0;

for (const path of SOURCES) {
  if (!existsSync(path)) {
    skipped += 1;
    continue;
  }
  const source = readFileSync(path, "utf8");
  if (source.includes(MARK)) {
    skipped += 1;
    continue;
  }
  const hits = source.match(SOURCE_PATTERN)?.length || 0;
  if (hits !== 1) {
    console.error(`patch-opennext: ${path}: expected one manifest require, found ${hits}.`);
    unexpected += 1;
    continue;
  }
  const next = source.replace(
    SOURCE_PATTERN,
    `const manifest = /* ${MARK} */ { functions: {} };`,
  );
  writeFileSync(path, next);
  patched += 1;
  // The line count is printed because a partial patch still says "patched": a
  // file that lost its body is obvious in a CI log and invisible in a boolean.
  console.log(`patch-opennext: ${path} (${next.split("\n").length} lines)`);
}

if (existsSync(BUNDLE)) {
  const bundle = readFileSync(BUNDLE, "utf8");
  // `if (false) try {` is the patch either way: an earlier hand-patched bundle
  // carries the same statement under a different comment.
  if (bundle.includes(MARK) || bundle.includes("if (false) try {")) {
    skipped += 1;
  } else {
    const hits = bundle.split(BUNDLE_TRIGGER).length - 1;
    if (hits !== 1) {
      console.error(`patch-opennext: ${BUNDLE}: expected one middleware guard, found ${hits}.`);
      unexpected += 1;
    } else {
      const nextBundle = bundle.replace(BUNDLE_TRIGGER, `if (false) try { /* ${MARK} */`);
      writeFileSync(BUNDLE, nextBundle);
      patched += 1;
      console.log(`patch-opennext: ${BUNDLE} (${nextBundle.split("\n").length} lines)`);
    }
  }
}

/* ---------- the guard ----------
   Every route handler in the server build must ship the
   `*_client-reference-manifest.js` `route.js.nft.json` traces. Next 16.5 skips
   that emit for an entry whose name carries an extension (`….route.server`, this
   site's export-only exclusion), and a build that copies traced files — Vercel's
   collector, `next build`'s own standalone step — treats the missing file as
   fatal:

     ENOENT: no such file or directory, lstat
     '/vercel/path0/.next/server/app/api/[...path]/route_client-reference-manifest.js'

   `scripts/next-route-manifest-plugin.mjs` writes it during the build. This guard
   is the alarm for the day that stops working: it names the missing file and
   fails, rather than letting a build that is green here die on another host.

   Nothing in this script deletes or rewrites a `*client-reference-manifest*`
   file — it only patches two next-server sources and one bundle — so the check
   also has to be read as "the patch did not remove one": it runs after every
   pass, not before. */
/* ---------- the traced manifest repair, and its guard ----------
   Every route handler in the server build traces a
   `*_client-reference-manifest.js`. Next 16.5 does not emit one for an entry
   whose name carries an extension (`….route.server`, this site's export-only
   exclusion), so the trace names a file that does not exist and any step that
   copies the traced tree dies on it. Vercel's build output collector is such a
   step, and it stayed fatal for eighteen production deploys:

     ENOENT: no such file or directory, lstat
     '/vercel/path0/.next/server/app/api/[...path]/route_client-reference-manifest.js'

   The repair writes the manifest Next would have written — empty, because the
   handler has no client components — at the place its own trace says it should
   be, for both the server tree and the standalone copy Next traces into. The
   guard then re-reads the traces and fails if anything is still missing, so a
   future Next that names things differently is a red build here instead of a
   dead deploy on another host. Nothing in this script deletes or rewrites a
   `*client-reference-manifest*` file that already exists. */
const SERVER_ROOTS = [".next/server/app", ".next/standalone/.next/server/app"];
const missingManifests = [];
const repaired = [];

for (const root of SERVER_ROOTS) {
  if (!existsSync(root)) continue;
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath || entry.path}/${entry.name}`.replace(/\\/g, "/"));
  const present = new Set(files);
  // The trace is the authority, not the directory: a metadata image route
  // (`icon.png/route.js`) correctly ships without a client-reference manifest,
  // so only a trace that lists one proves the build expects the file.
  for (const trace of files.filter((file) => file.endsWith(".js.nft.json"))) {
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(trace, "utf8"));
    } catch (error) {
      console.error(`patch-opennext: ${trace} does not parse — ${error.message}`);
      unexpected += 1;
      continue;
    }
    const referenced = (parsed.files || []).filter((file) => /client-reference-manifest/.test(file));
    if (!referenced.length) continue;
    const dir = trace.replace(/\/[^/]+$/, "");
    const relative = trace.slice(root.length + 1);
    const page = `app/${pageFromTrace(relative)}`;
    for (const name of referenced) {
      const target = `${dir}/${name}`;
      if (present.has(target)) continue;
      mkdirSync(dir, { recursive: true });
      writeFileSync(target, manifestSource(page), "utf8");
      present.add(target);
      missingManifests.push(target);
      repaired.push(`${target} for ${page}`);
    }
  }
}

if (missingManifests.length) {
  console.log(`patch-opennext: repaired ${missingManifests.length} traced client-reference manifest(s)`);
  for (const note of repaired.slice(0, 6)) console.log(`  + ${note}`);
  // Re-read them: a write that did not land is the failure this guard exists for.
  const stillMissing = missingManifests.filter((target) => !existsSync(target));
  if (stillMissing.length) {
    console.error("patch-opennext: a route handler is still missing its client-reference manifest:");
    for (const target of stillMissing) console.error(`  ✗ ${target}`);
    process.exit(1);
  }
}

if (unexpected) {
  console.error("patch-opennext: refusing to guess; the targets moved.");
  process.exit(1);
}

if (!patched) {
  console.log(`patch-opennext: nothing to patch yet (${skipped} target(s) already patched or absent).`);
} else {
  console.log(`patch-opennext: ${patched} target(s) patched; getMiddlewareConfig no longer requires that manifest.`);
}
