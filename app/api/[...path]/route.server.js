import worker from "../../../sites-static/serve.js";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const CONTEXT = { waitUntil() {}, passThroughOnException() {} };
const mockAssets = { fetch: async () => new Response("", { status: 404 }) };
function resolveEnv() {
  // In the OpenNext/Cloudflare runtime the worker entrypoint stashes the
  // real bindings on the global scope; use them so /api/health can see the
  // framework cache binding and report ok. Everywhere else (static export,
  // local next dev without wrangler) fall back to a 404 ASSETS mock.
  try {
    const ctx = globalThis[Symbol.for("__cloudflare-context__")];
    if (ctx && ctx.env) return ctx.env;
  } catch {}
  return { ASSETS: mockAssets };
}
const pass = (request) => worker.fetch(request, resolveEnv(), CONTEXT);
export const GET = pass;
export const HEAD = pass;
export const POST = pass;
export const PUT = pass;
export const DELETE = pass;
export const OPTIONS = pass;
