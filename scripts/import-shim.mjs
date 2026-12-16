/**
 * The import shim the build-time checks share.
 *
 * The content modules are written for the bundler, so they import each other
 * without extensions (`../videos`, `../work/case-studies`). Node's ESM resolver
 * is stricter, and rather than keep a second import style in the repository for
 * the sake of a check, this resolves the bundler's form the way the bundler
 * does. It is a module of its own so the checks that read the same content
 * (`check-content`, `content-feed`) cannot resolve it two different ways.
 *
 * Import it for its side effect, before the first content import:
 *   import "../scripts/import-shim.mjs";
 */
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (specifier.startsWith(".") && !/\.[cm]?[jt]s$/.test(specifier)) {
        return nextResolve(`${specifier}.js`, context);
      }
      throw error;
    }
  },
});
