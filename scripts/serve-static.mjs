/**
 * Serve the static export, the way the static hosts do.
 *
 * `next build` with `output: "export"` writes a folder per route and
 * `trailingSlash: true`, so `/work/red-bull-wings-cup` is a directory with an
 * `index.html` and `/work/` is a directory too. This maps exactly that, so the
 * contrast sweeps and a local look at the mirror see the same URLs Vercel serves.
 *
 * Usage:  node scripts/serve-static.mjs [out]        (default: ./out)
 *         PORT=3001 node scripts/serve-static.mjs
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const ROOT = resolve(process.argv[2] || "out");
const PORT = Number(process.env.PORT || 3001);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  // A crawler reads these two before any page, and Cloudflare and Vercel serve
  // them with these types. A mirror that served them as a download would answer
  // a crawler differently from the host it mirrors, which is the whole point of
  // this server.
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  // WebAssembly.instantiateStreaming refuses anything that is not this type,
  // which is how the workbench's engine loads in a browser but not here.
  ".wasm": "application/wasm",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

/** Where a URL path may live in the export, most exact first. */
function candidates(urlPath) {
  // Decoded, then clamped inside ROOT: an encoded `..` must not escape it.
  const path = decodeURIComponent(urlPath.split("?")[0]);
  const clean = normalize("/" + path).replace(/^(\.\.[/\\])+/, "");
  const base = join(ROOT, clean);
  if (!base.startsWith(ROOT)) return [];
  if (urlPath.endsWith("/")) {
    return [join(base, "index.html"), join(base + ".html")];
  }
  return [base, `${base}.html`, join(base, "index.html")];
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/profile" || url.pathname === "/profile/") {
    res.writeHead(308, { Location: `/${url.search}` });
    res.end();
    return;
  }
  for (const file of candidates(url.pathname)) {
    try {
      const info = await stat(file);
      if (!info.isFile()) continue;
      const body = await readFile(file);
      res.writeHead(200, {
        "Content-Type": TYPES[extname(file)] || "application/octet-stream",
        "Content-Length": body.length,
      });
      res.end(req.method === "HEAD" ? undefined : body);
      return;
    } catch {}
  }
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(`Not found: ${req.url}`);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`serving ${ROOT} on port ${PORT}`);
});
