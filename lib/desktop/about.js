/* ---------------------------------------------------------------------------
   The About plate: what this desk is, from the build rather than from memory.

   A version typed into a component is wrong the moment somebody tags a release
   and nobody remembers this file. The two values here therefore come from the
   build: `next.config.mjs` writes SITE_VERSION from package.json and SITE_BUILD
   from the commit the page was built from, and the dialog only formats them.

   One more rule: the licence line is one line and it names the file that holds
   the rest, because a dialog that lists eight licences is a dialog nobody reads.
   --------------------------------------------------------------------------- */

/** The one link out. The repository, not a marketing page. */
export const REPO = "https://github.com/shycodelix/shycodelix-site";

/** Where the rest of the licences live, in this repository. */
export const LICENCES = "licenses.txt";

/** The product name, in one place, so the plate and the menu agree. */
export const PRODUCT = "shycodelix desk";

function known(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

/**
 * What the dialog says.
 *
 * `dev` and `local` are the fallbacks, not `1.0.0`: a build that could not name
 * itself must say so, because a made-up version is worse than an honest one.
 */
export function about(build = {}) {
  const version = known(build.version, "dev");
  const id = known(build.build, "local");
  return {
    product: PRODUCT,
    version,
    build: id,
    rows: [
      { label: "Version", value: version },
      { label: "Build", value: id },
      { label: "Licence", value: `Free and open source · ${LICENCES}` },
    ],
    link: { label: "shycodelix/shycodelix-site", href: REPO },
    // The same words in one line, for the notice centre and for a test.
    line: `${PRODUCT} ${version} · build ${id} · free and open source`,
  };
}

/** The two values `next.config.mjs` puts into the build, read in one place. */
export function desktopBuild(env = {}) {
  return { version: env.SITE_VERSION, build: env.SITE_BUILD };
}
