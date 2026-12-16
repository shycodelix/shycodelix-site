/* The one canonical origin for every absolute URL the site emits.
   Canonical links, Open Graph URLs, structured data, the sitemap, robots.txt,
   feeds and the share card all read this constant. Production is the Freebuff
   Sites project; Vercel mirrors the same build (https://shycodelix.vercel.app).
   The retired freemilk host is no longer referenced. */
export const SITE_URL = "https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site";

export const SITE_HOST = new URL(SITE_URL).host;
