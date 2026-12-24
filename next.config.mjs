/** @type {import('next').NextConfig} */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";

// The last content change, read from the files the content lives in when the
// site is built, rather than from the moment of the build: a page that says it
// changed today when nothing did is a page a crawler stops trusting. It is an
// environment value, so the static export carries it as a string.
function contentStamp() {
  const files = [
    "app/data.js", "app/videos.js", "app/reader.js", "app/work/case-studies.js",
    "app/work/page.js", "app/links/page.js", "app/os/page.js", "app/os/desktop/page.js",
  ];
  let newest = 0;
  for (const file of files) {
    try {
      newest = Math.max(newest, statSync(file).mtimeMs);
    } catch {}
  }
  return new Date(newest || Date.now()).toISOString();
}

// Two builds of one app.
// `NEXT_BUILD_MODE=export` writes the static export every gate reads (out/).
// A plain `next build` is the server build OpenNext bundles: standalone output,
// and it keeps route.server.js (the /api delegation). The card routes no longer
// import next/og, so they build cleanly in both modes.
const exporting = process.env.NEXT_BUILD_MODE === "export";

// The desk names itself from the build, never from a string in a component: the
// version is the package's, and the build id is the commit the page was built
// from. Both are environment values, so the static export carries them.
const pkg = JSON.parse(readFileSync("package.json", "utf8"));


// Public deployment marker: commit SHA and build time only, never env secrets.
function writeBuildMarker() {
  const envCommit = String(process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || "").trim().toLowerCase();
  let commit = /^[0-9a-f]{40}$/.test(envCommit) ? envCommit : "";
  if (!commit) {
    try { commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim().toLowerCase(); } catch {}
  }
  if (!/^[0-9a-f]{40}$/.test(commit)) return;
  let engine = "";
  try {
    const revision = String(JSON.parse(readFileSync("engine.lock.json", "utf8")).revision || "").trim().toLowerCase();
    if (/^[0-9a-f]{40}$/.test(revision)) engine = revision;
  } catch {}
  mkdirSync("public", { recursive: true });
  writeFileSync("public/build.json", JSON.stringify({ commit, builtAt: new Date().toISOString(), ...(engine ? { engine } : {}) }, null, 2) + "\n");
}
writeBuildMarker();

const nextConfig = {
  env: {
    CONTENT_STAMP: contentStamp(),
    SITE_VERSION: pkg.version,
    SITE_BUILD: (process.env.GITHUB_SHA || "").slice(0, 7) || "local",
  },
  // The reader became the front door; keep old résumé links working.
  async redirects() {
    return [{ source: "/profile", destination: "/", permanent: true }];
  },
  output: exporting ? "export" : "standalone",
  pageExtensions: exporting
    ? ["js", "jsx", "ts", "tsx"]
    : ["js", "jsx", "ts", "tsx", "server.js"],
  // Folder-per-route in the export (/os/index.html) instead of flat files
  // (/os.html). Static hosts other than Vercel do not rewrite clean URLs to the
  // flat form, so every link on the reader — /os, /work/<slug>, /links — 404s
  // there. Vercel redirects the extensionless forms to the slashed ones.
  trailingSlash: true,
  // The server build answers `/api/health` at the request it was asked for, not
  // with a 308 to the slashed form: a health endpoint a monitor curls is
  // expected to answer 200 itself. The static export keeps the redirect because
  // it has no server to answer the extensionless path.
  skipTrailingSlashRedirect: !exporting,
  images: { unoptimized: true },
  // Static export will fail on dynamic routes unless they opt into static behavior.
  // The OG image route is dynamic by default; mark it static so the export includes it.
  experimental: { optimizePackageImports: [] },
};
export default nextConfig;


