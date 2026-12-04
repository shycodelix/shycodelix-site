// Serve the Next.js static export (out/) from the Freebuff Sites ASSETS binding,
// plus the routes an export cannot carry: `POST /api/chat` (FREEMILK_AI.EXE and
// the terminal's `ask`), `GET /api/llm/health` (which free lane is ready) and
// `GET /api/health` (whether this deployment can serve itself).
//
// The rotation lives in ../lib/llm/router.js and the personas in
// ../lib/llm/bots.js, because the browser falls back to the same personas when a
// host has no worker at all. This file is the HTTP surface: it validates a body,
// spends one lane, and says which lane answered.

import { compressMessages, healthSnapshot, readChatBody, runChat } from "../lib/llm/router.js";
import { factsAnswer, localReply, pickSponsor, systemFor } from "../lib/llm/bots.js";

const HTML_CACHE = "public, max-age=0, must-revalidate";
const ASSET_CACHE = "public, max-age=86400, immutable";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 8;
// A conversation is more turns than a bare terminal question, so it gets its own
// bucket rather than spending the shell's eight.
const MAX_CHATS = 20;
const hits = new Map();
const chats = new Map();

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

// The facts answer the terminal falls back to when every lane is cooling. It
// lives with the personas now, so a reply and its fallback cannot disagree.
const offlineAnswer = factsAnswer;

// The address a bucket is keyed on. A Cloudflare request carries the first; the
// rest are what a local worker or a proxy sets.
function clientIp(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

function limit(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_CALLS) {
    hits.set(ip, list);
    return false;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 500) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return true;
}

// A conversation is more turns than a terminal question, so it spends its own
// bucket: twenty messages per address per window, in the same rolling shape.
function chatLimit(ip) {
  const now = Date.now();
  const list = (chats.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_CHATS) {
    chats.set(ip, list);
    return false;
  }
  list.push(now);
  chats.set(ip, list);
  if (chats.size > 500) {
    for (const [k, v] of chats) if (!v.some((t) => now - t < WINDOW_MS)) chats.delete(k);
  }
  return true;
}

// The keyed lane is first when a key exists; the keyless lane is always last.
// Only the keyless lane counts as "cooling down" — its 402/429 is a throttle,
// not a reason to stop asking.
async function readJson(request) {
  try {
    return { body: await request.json() };
  } catch {
    return { error: "Malformed request." };
  }
}

/* POST /api/shell — cmd.exe's brain.

   One bare question in, one line out. The rotation lives in runChat, so a
   rate-limited free lane is skipped instead of stalling the terminal, and the
   facts answer is the floor rather than an error card. */
async function shell(request, env) {
  if (!limit(clientIp(request))) {
    return json({ error: "Too many questions. Try again in a few minutes." }, 429);
  }

  const parsed = await readJson(request);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const question = String(parsed.body?.question || "").slice(0, 400).trim();
  if (!question) return json({ error: "Empty question." }, 400);

  const out = await runChat({
    env,
    messages: [
      { role: "system", content: systemFor("freemilk") },
      { role: "user", content: question },
    ],
    fallback: offlineAnswer,
  });

  const debug = request.headers.get("x-shell-debug") === "1";
  return json({
    reply: out.reply,
    ...(debug ? { trace: out.attempts.map((attempt) => `${attempt.lane} ${attempt.status}`) } : {}),
  });
}

/* POST /api/chat — FREEMILK_AI.EXE.

   `{ bot, prompt | messages, rtk, pinned }` in; the reply, the lane that gave
   it, how many hops it took, what compression saved and which dev tool the
   answer earns as a chip out. A pinned lane is asked on its own; "auto" asks
   the pool in rotation. */
async function chat(request, env) {
  if (!chatLimit(clientIp(request))) {
    return json({ error: "Too many messages. Try again in a few minutes." }, 429);
  }

  const parsed = await readJson(request);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const read = readChatBody(parsed.body);
  if (read.error) return json({ error: read.error }, 400);

  const raw = [{ role: "system", content: systemFor(read.bot) }, ...read.messages];
  const packed = read.rtk ? compressMessages(raw) : { messages: raw, tokensSaved: 0 };

  const out = await runChat({
    env,
    messages: packed.messages,
    pinned: read.pinned,
    fallback: (question) => localReply(read.bot, question),
  });

  const question = [...read.messages].reverse().find((message) => message.role === "user")?.content || "";
  return json({
    reply: out.reply,
    bot: read.bot,
    route: out.route,
    mode: out.mode,
    hops: out.hops,
    ms: out.ms,
    tokensSaved: packed.tokensSaved,
    attempts: out.attempts.map(({ lane, status, ms }) => ({ lane, status, ms })),
    sponsor: pickSponsor(question),
    checkedAt: new Date().toISOString(),
  });
}

/* GET /api/llm/health — the pool answering about itself: which lanes exist,
   which are cooling and how long they have left. `no-store` comes from json(),
   so a badge never reads a stale route. */
function llmHealth(env) {
  return json({ status: "ok", site: "shycodelix", ...healthSnapshot(env) });
}

// The share cards live at /og/<slug>.png. Nothing in this static export generates
// them at that path, so treat them like any other committed asset: serve from disk
// with a long cache and an explicit image/png content type.
function isPublicPngCard(pathname) {
  return /^\/og\/[a-z0-9-]+?\.png$/.test(pathname);
}

function withCache(res, pathname, contentType) {
  const headers = new Headers(res.headers);
  if (contentType) headers.set("content-type", contentType);
  const isHtml =
    (headers.get("content-type") || "").startsWith("text/html") ||
    pathname.endsWith(".html");
  headers.set("cache-control", isHtml ? HTML_CACHE : ASSET_CACHE);
  return new Response(res.body, { status: res.status, headers });
}

// The export writes a folder per route (`out/os/index.html`) and a file per
// asset (`out/_next/static/chunks/...js`), and `trailingSlash: true` means a
// route is only ever reachable with its slash. The ASSETS binding answers the
// path it is given, so a URL has to become the file that is actually on disk
// before it is asked — otherwise every page but `/` is a 404.
function assetPathFor(pathname) {
  if (pathname.endsWith("/")) return pathname + "index.html";
  const leaf = pathname.slice(pathname.lastIndexOf("/") + 1);
  return leaf.includes(".") ? pathname : pathname + "/index.html";
}

/* GET /api/health — the deployed surface answering for itself.
   A static export carries no route handlers, so the export's health check lives
   with the one piece of server code it does ship. It asks its own ASSETS binding
   for the two files every visit needs, so "ok" means this deployment can serve
   the site, not that a string was hard-coded. `no-store` comes from json(), so a
   monitor never reads a cached verdict. */
async function health(env, request) {
  const [home, sitemap, snapshot] = await Promise.all([
    fetchAsset(env, request, "/index.html"),
    fetchAsset(env, request, "/sitemap.xml"),
    fetchAsset(env, request, "/content.json"),
  ]);
  const ok = home.ok && sitemap.ok;
  return json(
    {
      status: ok ? "ok" : "degraded",
      site: "shycodelix",
      build: "static-export",
      checks: { home: home.status, sitemap: sitemap.status },
      // The generated archive snapshot (`scripts/content-feed.mjs`) is reported,
      // not required: an export built before the feed existed still serves every
      // page, and a health check that fails on an optional file is one a monitor
      // learns to ignore. A deployment is only current when both are present.
      snapshot: snapshot.ok ? "present" : "missing",
      checkedAt: new Date().toISOString(),
    },
    ok ? 200 : 503
  );
}

async function fetchAsset(env, request, pathname) {
  const url = new URL(request.url);
  return env.ASSETS.fetch(
    new Request(new URL(pathname, url.origin), {
      method: request.method,
      headers: request.headers,
    })
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === "/api/shell") {
      if (request.method === "POST") return shell(request, env);
      return json({ error: "Method not allowed." }, 405, { allow: "POST" });
    }

    if (pathname === "/api/chat") {
      if (request.method === "POST") return chat(request, env);
      return json({ error: "Method not allowed." }, 405, { allow: "POST" });
    }

    if (pathname === "/api/llm/health") {
      if (request.method === "GET" || request.method === "HEAD") return llmHealth(env);
      return json({ error: "Method not allowed." }, 405, { allow: "GET, HEAD" });
    }

    if (pathname === "/api/health") {
      if (request.method === "GET" || request.method === "HEAD") return health(env, request);
      return json({ error: "Method not allowed." }, 405, { allow: "GET, HEAD" });
    }

    // A static export carries no redirects, so the one route next.config.js
    // still declares for old résumé links is done here. On the host that runs
    // the app the config's own redirect answers first; this is the mirror.
    if (pathname === "/profile" || pathname === "/profile/") {
      return new Response(null, {
        status: 308,
        headers: { location: new URL("/", url.origin).href, "cache-control": HTML_CACHE },
      });
    }

    const res = await fetchAsset(env, request, assetPathFor(pathname));
    if (res.ok) {
      return withCache(
        res,
        pathname,
        isPublicPngCard(pathname) ? "image/png" : undefined
      );
    }

    // Directory-style trailing slash fallback (e.g. /os/).
    if (!pathname.endsWith("/")) {
      const dir = await fetchAsset(env, request, pathname + "/index.html");
      if (dir.ok) return withCache(dir, pathname);
    }

    const notFound = await fetchAsset(env, request, "/404.html");
    if (notFound.ok) {
      const headers = new Headers(notFound.headers);
      headers.set("cache-control", HTML_CACHE);
      return new Response(notFound.body, { status: 404, headers });
    }
    return new Response("Not found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};


// The three pure pieces: the URL the export wrote, the facts answer every lane
// falls back to, and the throttle that decides whether a lane is asked at all.
// All three are testable without a network, which is why they are exported
// here and nowhere else (`npm test`).
export { assetPathFor, offlineAnswer, limit };
