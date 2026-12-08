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

import { existsSync, readFileSync, writeFileSync } from "node:fs";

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

if (unexpected) {
  console.error("patch-opennext: refusing to guess; the targets moved.");
  process.exit(1);
}

if (!patched) {
  console.log(`patch-opennext: nothing to patch yet (${skipped} target(s) already patched or absent).`);
} else {
  console.log(`patch-opennext: ${patched} target(s) patched; getMiddlewareConfig no longer requires that manifest.`);
}
