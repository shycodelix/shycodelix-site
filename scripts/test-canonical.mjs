/* The canonical origin and the retired host. Every absolute URL reads
   lib/site/canonical.js; the old freemilk domain must not survive in source. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { SITE_HOST, SITE_URL } from "../lib/site/canonical.js";

const ROOT = resolve(import.meta.dirname, "..");
const OLD_HOST = ["shy-jble", "freemilk", "app"].join(".");

function files(dir, out = []) {
  for (const entry of readdirSync(resolve(ROOT, dir), { withFileTypes: true })) {
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) files(rel, out);
    else if (/\.(js|mjs|jsx|json|css)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

test("the canonical origin is the Freebuff production URL and Vercel is the mirror", () => {
  assert.equal(SITE_URL, "https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site");
  assert.equal(SITE_HOST, "shycodelix-site-reader-motion-review-4e4c6q.freebuff.site");
  assert.equal(new URL(SITE_URL).protocol, "https:");
});

test("no active source file still names the retired freemilk host", () => {
  const paths = [...files("app"), ...files("components"), ...files("lib"), ...files("scripts"), "index.html"];
  const offenders = paths.filter((file) => existsSync(resolve(ROOT, file)) && readFileSync(resolve(ROOT, file), "utf8").includes(OLD_HOST));
  assert.deepEqual(offenders, []);
});
