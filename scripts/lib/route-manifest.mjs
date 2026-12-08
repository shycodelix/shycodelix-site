/* ---------------------------------------------------------------------------
   The client-reference manifest Next traces but does not write for an
   extensioned route handler.

   `app/api/[...path]/route.server.js` is a Route Handler whose file name carries
   `.server` on purpose: `next.config.mjs` adds `"server.js"` to `pageExtensions`
   for the server build only, so the static export (`NEXT_BUILD_MODE=export`) has
   no `/api` route in it at all — a static host has no server to answer one.

   That trick makes the webpack entry `app/api/[...path]/route.server`, and Next
   16.5's `flight-manifest-plugin.js` only emits a client reference manifest for
   an entry matching `/\/route$/`. The trace still lists the file as a dependency
   (`route.js.nft.json` → `route_client-reference-manifest.js`), so any build
   step that copies traced files fails on it:

       ENOENT: no such file or directory, lstat
       '/vercel/path0/.next/server/app/api/[...path]/route_client-reference-manifest.js'

   A route handler with no client components has an empty client reference
   manifest, and the shape below is exactly the one Next writes for one
   (`moduleLoading.prefix` plus empty maps). Writing it is therefore not a
   workaround: it is the file the build says it expects, with the content Next
   would have given it.
   --------------------------------------------------------------------------- */

/** The empty client reference manifest, in the shape Next writes for a route. */
export const EMPTY_MANIFEST = Object.freeze({
  moduleLoading: Object.freeze({ prefix: "/_next/" }),
  ssrModuleMapping: Object.freeze({}),
  edgeSSRModuleMapping: Object.freeze({}),
  clientModules: Object.freeze({}),
  rscModuleMapping: Object.freeze({}),
  edgeRscModuleMapping: Object.freeze({}),
  entryCSSFiles: Object.freeze({}),
  entryJSFiles: Object.freeze({}),
});

/** The manifest source Next would have emitted for `page`. */
export function manifestSource(page) {
  return `globalThis.__RSC_MANIFEST=(globalThis.__RSC_MANIFEST||{});globalThis.__RSC_MANIFEST[${JSON.stringify(page)}]=${JSON.stringify(EMPTY_MANIFEST)};`;
}

/** A trace path → the page name its manifest is keyed by. */
export function pageFromTrace(trace) {
  return trace.replace(/\.js\.nft\.json$/, "");
}
