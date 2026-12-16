import { SITE_URL } from "../lib/site/canonical";

const host = SITE_URL;

// The export serves every route as a file, so this one has to be a file too:
// without the static marker the build refuses it as a route that never settles.
export const dynamic = "force-static";

// One host is the address, and the other one is a mirror of it: a robots file
// that pointed at both would tell a search engine there are two sites here.
export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${host}/sitemap.xml`,
    host,
  };
}
