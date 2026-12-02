/**
 * Check the static export is whole before it becomes a mirror.
 *
 * A static deploy fails in exactly one ugly way: the HTML that arrives is from
 * one build and the chunk it asks for is from another, so the page loads a script
 * that is not there and shows Next's "Application error" screen. Nothing in
 * `next build` notices, because each build was fine on its own.
 *
 * So: every HTML file in `out` is read, every `/_next/static/…` it references
 * is looked up on disk, and the ones that are missing fail the run. Exits
 * non-zero, so it can gate a push.
 *
 * Usage:  node scripts/check-export.mjs [out]   (default: ./out)
 */
import { readFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(process.argv[2] || "out");
const REF = /["(](\/_next\/static\/[^"')]+\.(?:js|css|woff2?|ttf))["')\s]/g;

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

const info = await stat(ROOT).catch(() => null);
if (!info?.isDirectory()) {
  console.error(`No export at ${ROOT}. Run "npm run build" first.`);
  process.exit(1);
}

const pages = await htmlFiles(ROOT);
const missing = new Map();

for (const page of pages) {
  const html = await readFile(page, "utf8");
  for (const [, ref] of html.matchAll(REF)) {
    if (existsSync(join(ROOT, ref))) continue;
    const at = page.slice(ROOT.length + 1);
    if (!missing.has(at)) missing.set(at, []);
    missing.get(at).push(ref);
  }
}

if (!pages.length) {
  console.error(`No HTML in ${ROOT}. Did the export run?`);
  process.exit(1);
}

if (!missing.size) {
  console.log(`${pages.length} pages, every chunk and stylesheet resolves.`);
  process.exit(0);
}

console.error("The export is not self-consistent — these pages ask for files that are not in it:");
for (const [page, refs] of missing) {
  console.error(`  ${page}`);
  refs.forEach((ref) => console.error(`    missing ${ref}`));
}
process.exit(1);
