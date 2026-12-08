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
   the lookup has nothing to find. Its guard becomes `false` and the method
   returns `undefined`, which is exactly what Node returns for a site without
   middleware. Nothing else in the bundle is touched: the Worker runtime still
   needs its `require` shim for everything else.

   Run after `sites_prepare_next` and before the deploy. The shape is asserted:
   a silent no-op here is a 502 in production, so zero or several matches is an
   error rather than a pass.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync, writeFileSync } from "node:fs";

const BUNDLE = "freebuff-sites-build/worker/deploy-entry.js";
const MARK = "/* no middleware manifest in the Worker */";
const TRIGGER = "if (!process.env.NEXT_MINIMAL) try {";

if (!existsSync(BUNDLE)) {
  console.error(`patch-opennext: ${BUNDLE} is missing; run sites_prepare_next first.`);
  process.exit(1);
}

const source = readFileSync(BUNDLE, "utf8");
if (source.includes(MARK)) {
  console.log("patch-opennext: already patched.");
  process.exit(0);
}

const hits = source.split(TRIGGER).length - 1;
if (hits !== 1) {
  console.error(`patch-opennext: expected one middleware-manifest guard, found ${hits}; refusing to guess.`);
  process.exit(1);
}

writeFileSync(BUNDLE, source.replace(TRIGGER, `${MARK} if (false) try {`));
console.log("patch-opennext: getMiddlewareConfig no longer requires a manifest the Worker cannot read.");
