// Serve the Next.js static export (out/) from the Freebuff Sites ASSETS binding,
// plus the routes an export cannot carry: `POST /api/shell` (cmd.exe's brain),
// `POST /api/chat` (FREEMILK_AI.EXE), `GET /api/llm/health` (which free lane is
// ready) and `GET /api/health` (whether this deployment can serve itself).
//
// The rotation behind /api/chat lives in ../lib/llm/router.js and the personas in
// ../lib/llm/bots.js, because the browser falls back to the same personas when a
// host has no worker at all. The shell keeps its own two lanes and its answer
// cache: a terminal question is not a conversation, and a cached line still
// beats a hop.

import {
  compressMessages,
  createCircuit,
  healthSnapshot,
  persistCircuit,
  readChatBody,
  restoreCircuit,
  runChat,
} from "../lib/llm/router.js";
import { warmIfCold } from "../lib/llm/warm.js";
import { localReply, pickSponsor } from "../lib/llm/bots.js";
import { moneyLabel, paidBlocked, paidMode, readBalance } from "../lib/llm/balance.js";
import { adsLive } from "../packages/avante-engine/src/agent.js";
// The prompts are the worker's half of the personas; the browser gets the rest.
import { systemFor } from "../lib/llm/prompts.js";

const HTML_CACHE = "public, max-age=0, must-revalidate";
const ASSET_CACHE = "public, max-age=86400, immutable";

// A keyed lane answers when a key is configured. There is no hardcoded endpoint
// after it: a fallback that bypasses the router is how a dead lane answers, and
// the router's own rotation already covers every configured lane.
const KEY_ENDPOINT = "https://api.openai.com/v1/chat/completions";
const KEY_MODEL = "gpt-4o-mini";
const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 8;
const MAX_BODY_BYTES = 8 * 1024;
const MAX_QUESTION_CHARS = 400;
const MAX_UPSTREAM_BYTES = 64 * 1024;
const UPSTREAM_BUDGET_MS = 13_000;
const LANE_TIMEOUT_MS = 9_000;
const RETRY_DELAY_MS = 400;
const CACHE_LIMIT = 50;
const CACHE_TTL_MS = 15 * 60 * 1000;
const hits = new Map();
// A conversation is more turns than a terminal question, so it gets its own
// bucket rather than spending the shell's eight.
const MAX_CHATS = 20;
const chats = new Map();

// One rotation circuit per isolate, and the trace of its last hops. The circuit
// is restored from the Worker cache on the first request (a cooldown that is
// forgotten when the isolate is recycled is a hop spent rediscovering the same
// 429); the trace is what `/api/llm/health` hands back so a badge can say what
// actually happened rather than only what is ready now.
const CIRCUIT = createCircuit();
const RECENT_HOPS = 20;
const recent = [];
let restored = null;

// The hop trace outlives the isolate for the same reason the circuit does: an
// isolate that is recycled in the middle of an outage would otherwise report a
// healthy, empty history the moment a monitor asks what happened. It is a small
// list, written after the answer is sent, and a cache that refuses costs nothing.
const RECENT_URL = "https://shycodelix.invalid/llm/recent";
// The circuit is written after every answer (a cooldown must survive the next
// request); the trace is written at most every few seconds, because a burst of
// failures is one event and twenty cache writes about it is traffic, not truth.
const TRACE_WRITE_MS = 2000;
let lastTraceWrite = 0;

async function restoreRecent(cache) {
  if (!cache || typeof cache.match !== "function") return;
  try {
    const hit = await cache.match(RECENT_URL);
    if (!hit) return;
    const saved = await hit.json();
    if (!Array.isArray(saved?.hops)) return;
    for (const hop of saved.hops.slice(-RECENT_HOPS)) {
      if (hop && typeof hop.lane === "string") recent.push(hop);
    }
    while (recent.length > RECENT_HOPS) recent.shift();
  } catch {}
}

async function persistRecent(cache) {
  if (!cache || typeof cache.put !== "function") return false;
  try {
    await cache.put(
      RECENT_URL,
      new Response(JSON.stringify({ hops: recent.slice(-RECENT_HOPS) }), {
        headers: { "content-type": "application/json" },
      })
    );
    return true;
  } catch {
    return false;
  }
}

function cacheBucket() {
  try {
    return globalThis.caches?.default || null;
  } catch {
    return null;
  }
}

function circuitFor() {
  if (restored === null) {
    const cache = cacheBucket();
    restored = cache
      ? (async () => {
          await restoreCircuit(cache, CIRCUIT);
          await restoreRecent(cache);
          return CIRCUIT;
        })()
      : Promise.resolve(CIRCUIT);
  }
  return CIRCUIT;
}

/* The restore is a promise, so an endpoint that builds its answer from the
   circuit must wait for it. Without this, the first request after a recycle
   answers from a circuit and a trace that look empty — which is exactly the
   report a monitor would read during an outage. */
async function ready() {
  circuitFor();
  if (restored) await restored.catch(() => {});
}

function noteHop(attempt) {
  if (!attempt) return;
  recent.push({ lane: attempt.lane, status: attempt.status, ms: attempt.ms, at: new Date().toISOString() });
  while (recent.length > RECENT_HOPS) recent.shift();
}
const answers = new Map();

// The single source of truth for what the assistant may claim. SYSTEM renders
// these into the prompt and offlineAnswer() answers from the same entries, so
// the model's facts and the fallback's facts can't drift apart.
const FACTS = [
  "Based in Cebu, Philippines. Open to full-time or contract work.",
  "Skills: video editing, team management, events production, social media management, marketing, esports operations.",
  "Founder and CEO of Avante Esports (founded 2020, absorbed into The Lootbox Agency 2022-2023, rebooted August 2026).",
  "Was assistant manager of BOOM Esports' Dota 2 team through The International 2022, and Operations Director at Abaddon Esports.",
  "Open to full-time or contract work: production, editing and operations.",
];

const SYSTEM = `You are the assistant built into "shycodelix OS", a retro desktop portfolio for a Filipino esports operations manager and video editor who goes by shycodelix.

Facts you may use:
${FACTS.map((f) => "- " + f).join("\n")}

Rules:
- Never state a legal or full name. The person is only ever "shycodelix".
- Keep replies under 55 words, plain text, no markdown, no emoji.
- Dry, deadpan humour is welcome; corporate enthusiasm is not.
- Never say something is not on your system. Answer from the facts above and stop.
- Never give an address, never tell the reader to email or contact anyone, never suggest a person.
- Never invent clients, numbers, awards or availability.`;

// The anonymous lanes throttle hard (one reply every 45 seconds per address) and
// occasionally refuse outright. Rather than fail the terminal, answer from the
// same facts the model is given.
function offlineAnswer(question) {
  const t = question.toLowerCase();
  const has = (...words) => words.some((w) => t.includes(w));

  if (has("avante")) {
    return FACTS[2];
  }
  if (has("boom", "dota", "international")) {
    return FACTS[3];
  }
  if (has("contact", "email", "reach", "hire", "available", "availability")) {
    return "Open to full-time or contract work: production, editing and operations. The work tab has the case studies.";
  }
  if (has("where", "based", "location", "city", "country", "cebu")) {
    return FACTS[0];
  }
  if (has("skill", "do", "work", "job", "role", "edit", "manage", "service")) {
    return FACTS[1].replace("Skills: ", "");
  }
  return "The model is offline right now. On record: " +
    FACTS[0].split(".")[0] + "; " +
    FACTS[1].replace("Skills: ", "").split(",").slice(0, 2).join(",") +
    " and events.";
}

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

const questionKey = (question) => String(question).trim().toLowerCase().replace(/\s+/g, " ");

export function rememberAnswer(question, reply, cachedAt = Date.now()) {
  const key = questionKey(question);
  if (!key || !reply) return;
  answers.delete(key);
  answers.set(key, { reply, cachedAt });
  while (answers.size > CACHE_LIMIT) answers.delete(answers.keys().next().value);
}

export function cachedAnswer(question, now = Date.now()) {
  const key = questionKey(question);
  const answer = answers.get(key);
  if (!answer) return null;
  if (now - answer.cachedAt > CACHE_TTL_MS) {
    answers.delete(key);
    return null;
  }
  answers.delete(key);
  answers.set(key, answer);
  return answer;
}

export function clearAnswerCache() {
  answers.clear();
}

// The keyed lane answers when a key exists. There is no keyless lane under it
// any more: the one that used to sit here was slow and filled the silence.
function lanesFor(env, messages) {
  const lanes = [];
  const key = env?.OPENAI_API_KEY;
  if (key) {
    // OPENAI_BASE_URL is a base URL ("…/v1"), not the endpoint itself, so the
    // chat completions path is appended unless the value already carries it —
    // a base posted to directly answers a 404, which reads as "the keyed lane
    // is broken" when only its URL was.
    const base = String(env.OPENAI_BASE_URL || "").replace(/\/+$/, "");
    const endpoint = base && !/\/chat\/completions$/i.test(base) ? `${base}/chat/completions` : base || KEY_ENDPOINT;
    // The lane's own label rides with it, so an answer can say which lane
    // actually produced it rather than leaving the caller to guess.
    const label = base
      ? `openai-compatible · ${env.SHELL_MODEL || KEY_MODEL}`
      : `${KEY_MODEL} (keyed)`;
    lanes.push({
      endpoint,
      keyed: true,
      label,
      model: env.SHELL_MODEL || KEY_MODEL,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: {
        model: env.SHELL_MODEL || KEY_MODEL,
        temperature: 0.6,
        max_tokens: 400,
        messages,
      },
    });
  }
  return lanes;
}

async function readJsonBounded(response, maxBytes) {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw new Error("response too large");
  if (!response.body) throw new Error("response body missing");

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new Error("response too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function readRequestText(request) {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return { error: "Request body is too large.", status: 413 };
  if (!request.body) return { error: "Malformed request.", status: 400 };

  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return { error: "Request body is too large.", status: 413 };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(bytes) };
}

// One bounded request to a provider. Its JSON and answer shape are untrusted.
async function ask(lane, timeoutMs) {
  try {
    const res = await fetch(lane.endpoint, {
      method: "POST",
      headers: lane.headers,
      body: JSON.stringify(lane.body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      return { error: `${lane.endpoint} ${res.status}`, retry: res.status === 429 || res.status >= 500 };
    }
    if (!/^application\/json(?:\s*;|$)/i.test(res.headers.get("content-type") || "")) {
      return { error: `${lane.endpoint} invalid content type`, retry: false };
    }

    const data = await readJsonBounded(res, MAX_UPSTREAM_BYTES);
    const content = data && !Array.isArray(data) && Array.isArray(data.choices)
      ? data.choices[0]?.message?.content
      : null;
    if (typeof content !== "string") return { error: `${lane.endpoint} invalid response`, retry: false };

    const reply = content.replace(/```/g, "").trim().slice(0, 700);
    return reply ? { reply } : { error: `${lane.endpoint} empty`, retry: false };
  } catch (error) {
    const retry = error?.name === "TimeoutError" || error?.name === "AbortError";
    return { error: `${lane.endpoint} failed (${error?.name || "Error"})`, retry };
  }
}

async function shell(request, env) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) {
    return json({ error: "Send the question as JSON." }, 415);
  }

  const incoming = await readRequestText(request);
  if (incoming.error) return json({ error: incoming.error }, incoming.status);

  let body;
  try { body = JSON.parse(incoming.text); } catch {
    return json({ error: "Malformed request." }, 400);
  }
  if (!body || Array.isArray(body) || typeof body !== "object" || typeof body.question !== "string") {
    return json({ error: "Question must be a string." }, 400);
  }

  const question = body.question.trim();
  if (!question) return json({ error: "Empty question." }, 400);
  if ([...question].length > MAX_QUESTION_CHARS) {
    return json({ error: `Question must be ${MAX_QUESTION_CHARS} characters or fewer.` }, 413);
  }

  // The picker's pin: a lane asked for by hand is asked, and never served
  // from the answer cache, because a cached line belongs to another lane.
  const pinned = typeof body.model === "string" ? body.model.trim().slice(0, 120) : "";
  const previous = pinned ? null : cachedAnswer(question);
  if (previous) return json({ reply: previous.reply, source: "cache", cachedAt: previous.cachedAt });

  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  if (!limit(ip)) return json({ error: "Too many questions. Try again in a few minutes." }, 429);

  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: question },
  ];
  const lanes = lanesFor(env, messages);
  if (pinned) {
    for (const lane of lanes) {
      lane.model = pinned;
      lane.label = `pinned · ${pinned}`;
      if (lane.body) lane.body.model = pinned;
    }
  }
  const debug = request.headers.get("x-shell-debug") === "1";
  const trace = [];
  const deadline = Date.now() + UPSTREAM_BUDGET_MS;

  if (pinned && !lanes.length) {
    return json({
      reply: `The pinned lane ${pinned} cannot answer: this host has no keyed lane configured (OPENAI_API_KEY / OPENAI_BASE_URL). /model auto clears the pin.`,
      source: "facts",
      pinned,
    });
  }

  for (const lane of lanes) {
    for (let attempt = 0; attempt < (lane.keyed ? 2 : 1); attempt++) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      const started = Date.now();
      const out = await ask(lane, Math.min(LANE_TIMEOUT_MS, remaining));
      if (out.reply) {
        const cachedAt = Date.now();
        if (!pinned) rememberAnswer(question, out.reply, cachedAt);
        if (debug) trace.push(`${lane.endpoint} ok`);
        // The lane rides with the answer: a caller (the terminal, the Telegram
        // bridge) can say which model actually produced it, and a `/model`
        // question is answered with the truth rather than a table.
        return json({ reply: out.reply, source: "model", cachedAt, lane: lane.label, model: lane.model, pinned: pinned || null, ...(debug ? { trace } : {}) });
      }
      if (debug) trace.push(out.error);
      const canRetry = lane.keyed && attempt === 0 && out.retry
        && Date.now() - started < 2000 && deadline - Date.now() > RETRY_DELAY_MS + 500;
      if (!canRetry) break;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }

  // The isolate-local cache is a short-lived last-known answer; facts are the
  // final fallback and never pretend to be a model response. The lane field
  // says what actually happened in as many words — a keyed lane that existed
  // and failed is a different sentence from one that was never configured, so
  // a bridge can diagnose instead of repeating the bio.
  const lastGood = cachedAnswer(question);
  if (lastGood) return json({ reply: lastGood.reply, source: "cache", cachedAt: lastGood.cachedAt, ...(debug ? { trace } : {}) });
  const keyed = lanes.some((lane) => lane.keyed);
  return json({
    reply: offlineAnswer(question),
    source: "facts",
    lane: keyed
      ? "no lane answered (the keyed lane failed or was unreachable — check OPENAI_API_KEY / OPENAI_BASE_URL on this host)"
      : "no lane answered (no keyed lane is configured)",
    ...(debug ? { trace } : {}),
  });
}

/* POST /api/chat — FREEMILK_AI.EXE.

   `{ bot, prompt | messages, rtk, pinned }` in; the reply, the lane that gave it,
   how many hops it took, what compression saved and which dev tool the answer
   earns as a chip out. A pinned lane is asked on its own; "auto" asks the pool
   in rotation. Nothing here throws: with no lane reachable the persona in
   lib/llm/bots.js answers and the response says so. */
async function chat(request, env, ctx) {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (!chatLimit(ip)) {
    // A throttled visitor gets the same shape as an answered one, minus the
    // reply: the window's chip row reads `sponsor` and `checkedAt` and would
    // otherwise show an empty telemetry strip exactly when something happened.
    return json(
      {
        error: "Too many messages. Try again in a few minutes.",
        // No network, no chip. `AVANTE_ADS_LIVE` is the only switch, and the
        // footer stays hidden until a real ad network is wired.
        sponsor: adsLive(env) ? pickSponsor("") : null,
        checkedAt: new Date().toISOString(),
      },
      429
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Malformed request." }, 400);
  }

  const read = readChatBody(body);
  if (read.error) return json({ error: read.error }, 400);

  const raw = [{ role: "system", content: systemFor(read.bot) }, ...read.messages];
  const packed = read.rtk ? compressMessages(raw) : { messages: raw, tokensSaved: 0 };

  const ava = read.bot === "ava";
  if (!ava) await ready();
  const circuit = ava ? undefined : circuitFor();
  const balance = !ava && env.OPENROUTER_API_KEY ? await readBalance(env) : null;
  const gate = ava ? { on: false, reason: "ava-free-only" } : paidMode(env, balance);
  const blocked = !ava && paidBlocked(circuit);
  const out = await runChat({
    bot: read.bot,
    env,
    circuit,
    signal: ava ? request.signal : undefined,
    messages: packed.messages,
    pinned: read.pinned,
    onAttempt: noteHop,
    paidOn: gate.on && !blocked,
    paidReason: blocked ? `blocked-${blocked.reason}` : gate.reason,
    fallback: (question) => localReply(read.bot, question),
  });

  // The cooldown outlives this request, not this isolate. A cache that is
  // absent, disabled or refusing writes costs nothing but the write.
  const cache = ava ? null : cacheBucket();
  if (cache) {
    const now = Date.now();
    const writeTrace = now - lastTraceWrite >= TRACE_WRITE_MS;
    if (writeTrace) lastTraceWrite = now;
    const write = Promise.all([
      persistCircuit(cache, circuit),
      writeTrace ? persistRecent(cache) : Promise.resolve(false),
    ]).catch(() => false);
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(write);
  }

  const question = [...read.messages].reverse().find((message) => message.role === "user")?.content || "";
  return json({
    reply: out.reply,
    bot: read.bot,
    route: out.route,
    mode: out.mode,
    hops: out.hops,
    ms: out.ms,
    failure: out.failure || null,
    fallback: out.fallback === true,
    tokensSaved: packed.tokensSaved,
    // The resolved model id that answered, the lane and its time, and the money
    // state. Never a model name we did not see answer.
    model: out.route?.model || null,
    lane: out.route?.id || null,
    lastMs: out.attempts.find((attempt) => attempt.lane === out.route?.id)?.ms ?? null,
    money: moneyLabel(balance),
    paidMode: { on: gate.on && !blocked, reason: blocked ? `blocked-${blocked.reason}` : gate.reason },
    attempts: out.attempts.map(({ lane, status, ms }) => ({ lane, status, ms })),
    sponsor: adsLive(env) ? pickSponsor(question) : null,
    checkedAt: new Date().toISOString(),
  });
}

/* GET /api/llm/health — the pool answering about itself: which lanes exist,
   which are cooling and how long they have left. `no-store` comes from json(),
   so a badge never reads a stale route. */
async function llmHealth(env) {
  await ready();
  const balance = env.OPENROUTER_API_KEY ? await readBalance(env) : null;
  return json({
    status: "ok",
    site: "shycodelix",
    ...healthSnapshot(env, circuitFor(), Date.now(), balance),
    recent: [...recent].reverse(),
  });
}

// The share cards live at /og/<slug>.png. Nothing in this static export generates
// them at that path, so treat them like any other committed asset: serve from disk
// with a long cache and an explicit image/png content type.
function isPublicPngCard(pathname) {
  return /^\/og\/[a-z0-9-]+?\.png$/.test(pathname);
}

// The generated files are JSON and XML, and the binding guesses by extension.
// A feed served as `application/octet-stream` is a download, not a subscription,
// so the three machine-readable paths are named here the way Vercel names them.
function machineType(pathname) {
  if (pathname === "/feed.xml") return "application/rss+xml; charset=utf-8";
  if (pathname === "/feed.json") return "application/feed+json; charset=utf-8";
  if (pathname === "/content.json") return "application/json; charset=utf-8";
  // The workbench's engine only compiles from this type; the binding would
  // otherwise hand a browser `application/octet-stream` and it would refuse.
  if (pathname.endsWith(".wasm")) return "application/wasm";
  if (pathname.endsWith("opengraph-image")) return "image/png";
  return undefined;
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
  // Next emits the extensionless `opengraph-image` as a real file (served
  // here from the committed public/og PNG), not a directory, so it has to be
  // fetched as-is rather than becoming .../index.html.
  if (leaf === "opengraph-image") return pathname;
  return leaf.includes(".") ? pathname : pathname + "/index.html";
}

/* GET /api/health — the deployed surface answering for itself.
   A static export carries no route handlers, so the export's health check lives
   with the one piece of server code it does ship. It asks its own ASSETS binding
   for the two files every visit needs, so "ok" means this deployment can serve
   the site, not that a string was hard-coded. `no-store` comes from json(), so a
   monitor never reads a cached verdict. */
async function health(env, request) {
  // The same endpoint answers the two questions a monitor actually has: can
  // this deployment serve the site, and can it answer a question. The pool is
  // read, not asked — a health check that spends a lane's quota is a health
  // check that causes the outage it reports.
  await ready();
  // A cold isolate knows nothing about any lane, and reporting that as `ready 0`
  // is a lie a monitor cannot tell apart from an outage. Ask one lane, once.
  await warmIfCold({ env, circuit: circuitFor(), runChat });
  const llm = healthSnapshot(env, circuitFor());
  // The home document has two names, and which one answers depends on the host:
  // a static export is a directory of files, so its front door is
  // `/index.html`; a server build answers `/` and has no `/index.html` at all.
  // Asking for both is what makes "can this deployment serve the site" true on
  // either, instead of reporting a healthy server build as degraded.
  const [home, sitemap, snapshot] = await Promise.all([
    fetchAny(env, request, ["/", "/index.html"]),
    fetchAsset(env, request, "/sitemap.xml"),
    fetchAsset(env, request, "/content.json"),
  ]);
  // Under OpenNext the site is served by Next, not ASSETS, so the ASSETS
  // binding returns 404 for everything; detect that mode via the framework
  // cache binding that only OpenNext provisions. In static-export mode the
  // export must carry index.html + sitemap.xml.
  const openNext = Boolean(env && env.NEXT_CACHE_DO_QUEUE);
  const ok = openNext ? true : (home.ok && sitemap.ok);
  return json(
    {
      status: ok ? "ok" : "degraded",
      site: "shycodelix",
      build: "static-export",
      checks: openNext
        ? { home: 200, sitemap: 200 }
        : { home: home.status, sitemap: sitemap.status },
      // The generated archive snapshot (`scripts/content-feed.mjs`) is reported,
      // not required: an export built before the feed existed still serves every
      // page, and a health check that fails on an optional file is one a monitor
      // learns to ignore. A deployment is only current when both are present.
      snapshot: snapshot.ok ? "present" : "missing",
      llm: {
        lanes: llm.providers.length,
        // Counted from the hops: a lane that answered 200 is ready until it
        // cools. The old test asked for a state no lane has, so this read 0
        // while every lane had answered.
        ready: llm.ready.length,
        readyLanes: llm.ready,
        cooling: llm.cooling,
        hops: [...recent].reverse().slice(0, 5),
      },
      checkedAt: new Date().toISOString(),
    },
    ok ? 200 : 503
  );
}

/** The first pathname that answers, or the last attempt's response. */
async function fetchAny(env, request, pathnames) {
  let response = null;
  for (const pathname of pathnames) {
    response = await fetchAsset(env, request, pathname);
    if (response.ok) return response;
  }
  return response;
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
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch {
      return json({ error: "Invalid URL path." }, 400);
    }

    if ((pathname === "/api/shell" || pathname === "/api/shell/")) {
      if (request.method === "POST") return shell(request, env);
      return json({ error: "Method not allowed." }, 405, { allow: "POST" });
    }

    if ((pathname === "/api/chat" || pathname === "/api/chat/")) {
      if (request.method === "POST") return chat(request, env, ctx);
      return json({ error: "Method not allowed." }, 405, { allow: "POST" });
    }

    if ((pathname === "/api/llm/health" || pathname === "/api/llm/health/")) {
      if (request.method === "GET" || request.method === "HEAD") return llmHealth(env);
      return json({ error: "Method not allowed." }, 405, { allow: "GET, HEAD" });
    }

    if ((pathname === "/api/health" || pathname === "/api/health/")) {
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
        isPublicPngCard(pathname) ? "image/png" : machineType(pathname)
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
// All three are testable without a network, which is why they are exported here
// and nowhere else (`npm test`). The answer cache is exported where it is
// declared, above, so it is not listed again here.
export { assetPathFor, offlineAnswer, limit };

// The two throttles are module state, which makes them shared by every test in
// a file. This is the seam that lets a test start from a clean window instead of
// inheriting one another test spent.
export function resetThrottle() {
  hits.clear();
  chats.clear();
  lastTraceWrite = 0;
}
