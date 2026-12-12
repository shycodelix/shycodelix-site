import worker from "../../../sites-static/serve.js";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const CONTEXT = { waitUntil() {}, passThroughOnException() {} };
// On a host that is not Cloudflare there is no ASSETS binding, but the site is
// still served by this deployment, so the honest stand-in is a fetch to our own
// origin: `/api/health` asks for `/index.html` and `/sitemap.xml` and gets the
// real answers instead of two 404s and a `degraded` verdict. It is a proxy, not
// a mock — the endpoint still checks something true about this deployment.
const originAssets = { fetch: (request) => fetch(request) };
function resolveEnv() {
  // In the OpenNext/Cloudflare runtime the worker entrypoint stashes the
  // real bindings on the global scope; use them so /api/health can see the
  // framework cache binding and report ok. Everywhere else (static export,
  // local next dev without wrangler) fall back to a 404 ASSETS mock.
  try {
    const ctx = globalThis[Symbol.for("__cloudflare-context__")];
    if (ctx && ctx.env) return ctx.env;
  } catch {}
  // No Cloudflare context means this is a Node server host (Vercel, `next
  // start`). The deployment's own process.env is then the environment the
  // worker's lanes read their keys from — without it, /api/chat and
  // /api/shell ran keyless on this host no matter what was configured, and
  // every answer fell back to the facts page. A Proxy so a lane's `keyEnv`
  // resolves at read time; the worker reads named variables only, and the
  // Telegram route reads its own secrets directly from process.env.
  return new Proxy({ ASSETS: originAssets }, {
    get: (target, name) => (name in target ? target[name] : process.env[String(name)]),
    has: (target, name) => name in target || typeof process.env[String(name)] === "string",
  });
}
const pass = (request) => worker.fetch(request, resolveEnv(), CONTEXT);
export const GET = pass;
export const HEAD = pass;
export const POST = pass;
export const PUT = pass;
export const DELETE = pass;
export const OPTIONS = pass;
