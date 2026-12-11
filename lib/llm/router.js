/**
 * The free-model rotation behind FREEMILK_AI.EXE, `/api/chat`, `/api/llm/health`
 * and the terminal's `ask`.
 *
 * The one rule this file exists to keep: no single rate-limited, exhausted or
 * offline provider may stall a reply. Every lane is a hop with its own short
 * clock; a lane that answers with 429, a 5xx or nothing at all goes on cooldown
 * and the next healthy lane is asked in the same request. When no lane is
 * configured or every one of them is cooling, the reply comes from the built-in
 * responder in `./bots.js` — the chat window still answers, it just says who
 * answered it.
 *
 * Nothing here touches the DOM, the clock or the environment indirectly:
 * `env`, `fetchImpl`, `circuit` and `now` are all arguments, which is what makes
 * rotation and cooldown testable without a network.
 */
import { botById, estimateTokens, pickSponsor } from "./bots.js";

// A hop that has not produced a first token in six seconds is not going to be
// the free model that saves this request, and the visitor is still waiting.
export const HOP_TIMEOUT_MS = 6000;
// First offence waits 90 seconds; each repeat doubles, capped at fifteen minutes.
export const COOLDOWN_MS = 90_000;
export const COOLDOWN_MAX_MS = 15 * 60_000;

export const MAX_MESSAGES = 12;
export const MAX_CONTENT = 2000;

// The daemon `decolua/9router` runs locally. In a Worker there is no localhost,
// so this lane is opt-in: it appears only when NINEROUTER_BASE_URL is set (or
// NINEROUTER_AUTO=1 in a local dev server). A lane that cannot exist is not a
// six-second timeout on every request.
const LOCAL_9ROUTER = "http://localhost:20128/v1";

const PROVIDERS = [
  {
    id: "openai",
    label: "OpenAI",
    tier: 1,
    endpoint: "https://api.openai.com/v1/chat/completions",
    keyEnv: "OPENAI_API_KEY",
    models: ["gpt-4o-mini"],
    headers: (key) => ({ authorization: `Bearer ${key}` }),
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    tier: 1,
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    // Live on OpenRouter's catalogue (verified against openrouter.ai/api/v1/models,
    // 474 lanes, in this pass): the $0 free open-weight tier first, then the
    // paid best-value open-weight tier. `~…-latest` slugs are OpenRouter's own
    // always-current aliases. Anything not on the live list is a dead lane
    // that answers a 404, so the table only carries what the catalogue named.
    // `paid: true` marks the tier the balance gate holds back: it is asked
    // only when AVANTE_PAID_LANES_ENABLED is on and the key's remaining
    // credit clears the reserve — see `creditGate` below.
    models: [
      { id: "recursive/flint-v1.1:free" },
      { id: "~recursive/flint-latest" },
      { id: "nvidia/nemotron-3-ultra-550b-a55b:free" },
      { id: "google/gemma-4-31b-it:free" },
      { id: "nvidia/nemotron-3.5-super-vl:free" },
      { id: "nvidia/nemotron-3.5-lightning:free" },
      { id: "openrouter/free" },
      { id: "meta-llama/llama-3.3-70b-instruct:free" },
      { id: "qwen/qwen-2.5-coder-32b-instruct:free" },
      { id: "deepseek/deepseek-r1-distill-llama-70b:free" },
      { id: "mistralai/mistral-small-3.1-24b-instruct:free" },
      { id: "z-ai/glm-5.3-flash", paid: true },
      { id: "minimax/minimax-m3.1-flash", paid: true },
      { id: "deepseek/deepseek-v4.1-flash-1017", paid: true },
      { id: "z-ai/glm-5.4", paid: true },
      { id: "amazon/ergo-1.0", paid: true },
      { id: "~moonshotai/kimi-pro-latest", paid: true },
    ],
    headers: (key) => ({
      authorization: `Bearer ${key}`,
      "http-referer": "https://shy-jble.freemilk.app",
      "x-title": "shycodelix OS",
    }),
  },
  {
    id: "groq",
    label: "Groq",
    tier: 1,
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    keyEnv: "GROQ_API_KEY",
    models: ["llama-3.3-70b-versatile", "qwen-qwq-32b"],
    headers: (key) => ({ authorization: `Bearer ${key}` }),
  },
  {
    id: "gemini",
    label: "Google AI Studio",
    tier: 1,
    endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    keyEnv: "GEMINI_API_KEY",
    models: ["gemini-2.5-flash"],
    headers: (key) => ({ authorization: `Bearer ${key}` }),
  },
  {
    id: "cerebras",
    label: "Cerebras",
    tier: 1,
    endpoint: "https://api.cerebras.ai/v1/chat/completions",
    keyEnv: "CEREBRAS_API_KEY",
    models: ["llama3.3-70b"],
    headers: (key) => ({ authorization: `Bearer ${key}` }),
  },
  {
    id: "huggingface",
    label: "Hugging Face",
    tier: 1,
    endpoint: "https://router.huggingface.co/v1/chat/completions",
    keyEnv: "HF_TOKEN",
    models: ["meta-llama/Llama-3.1-8B-Instruct"],
    headers: (key) => ({ authorization: `Bearer ${key}` }),
  },
];

// The keyless lane that already backs the terminal. It throttles to about one
// reply every 45 seconds per shared address, so it is the last thing asked and
// the first thing to go quiet.
const POLLINATIONS = {
  id: "pollinations",
  label: "Pollinations",
  tier: 1,
  endpoint: "https://text.pollinations.ai/openai",
  model: "openai-fast",
  keyless: true,
};

const trimSlash = (url) => String(url || "").replace(/\/+$/, "");

// The env does not change inside an isolate and a conversation asks for the pool
// on every message, so it is built once per set of values. The signature is a
// hash: the memo is a cache, not a second copy of the deployment's secrets.
const POOL_KEYS = [
  "NINEROUTER_BASE_URL", "NINEROUTER_AUTO", "NINEROUTER_MODEL", "NINEROUTER_API_KEY",
  "OPENAI_API_KEY", "SHELL_MODEL", "OPENROUTER_API_KEY", "GROQ_API_KEY",
  "GEMINI_API_KEY", "CEREBRAS_API_KEY", "HF_TOKEN",
];
let poolMemo = null;

function envSignature(env) {
  const s = POOL_KEYS.map((name) => `${name}:${env[name] ?? ""}`).join("|");
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `${h}:${s.length}`;
}

/**
 * Every lane that exists for this environment, in tier order: the local 9Router
 * daemon first, then whichever hosted free tiers have a key, then the keyless
 * lane. A provider without its key is simply not a lane — there is no lane that
 * exists only to fail.
 *
 * The returned array is shared and read-only: callers order and filter it, they
 * never mutate it. That is what makes the memo safe.
 */
export function buildPool(env = {}) {
  const key = envSignature(env);
  if (poolMemo && poolMemo.key === key) return poolMemo.pool;
  const pool = poolFrom(env);
  poolMemo = { key, pool };
  return pool;
}

function poolFrom(env) {
  const pool = [];
  const local = trimSlash(
    env.NINEROUTER_BASE_URL || (env.NINEROUTER_AUTO === "1" ? LOCAL_9ROUTER : "")
  );
  if (local) {
    pool.push({
      id: "ninrouter",
      label: "9Router local",
      tier: 0,
      model: env.NINEROUTER_MODEL || "kr/claude-sonnet-4.5",
      endpoint: `${local}/chat/completions`,
      headers: env.NINEROUTER_API_KEY
        ? { authorization: `Bearer ${env.NINEROUTER_API_KEY}` }
        : {},
      keyed: Boolean(env.NINEROUTER_API_KEY),
      maxTokens: 400,
    });
  }

  for (const provider of PROVIDERS) {
    const key = env[provider.keyEnv];
    if (!key) continue;
    // SHELL_MODEL is the name the existing terminal deployment already sets.
    const models = provider.id === "openai" && env.SHELL_MODEL ? [env.SHELL_MODEL] : provider.models;
    // OPENAI_BASE_URL is how the shell's keyed lane is pointed at any
    // OpenAI-compatible provider, so the chat pool honours it for the openai
    // lane too — otherwise a base URL pointed its key at the wrong host and
    // the lane 401'd its way to the fallback while the shell answered fine.
    const endpoint =
      provider.id === "openai" && trimSlash(env.OPENAI_BASE_URL)
        ? `${trimSlash(env.OPENAI_BASE_URL)}/chat/completions`
        : provider.endpoint;
    for (const entry of models) {
      // A lane is a string or `{ id, paid }`: the OpenRouter table carries
      // the paid tier the balance gate holds back, and a string lane is free.
      const model = typeof entry === "string" ? entry : entry.id;
      pool.push({
        id: `${provider.id}:${model}`,
        label: provider.label,
        tier: provider.tier,
        model,
        endpoint,
        headers: provider.headers(key),
        keyed: true,
        paid: typeof entry === "object" && entry !== null && entry.paid === true,
        maxTokens: 400,
      });
    }
  }

  pool.push({
    id: POLLINATIONS.id,
    label: POLLINATIONS.label,
    tier: POLLINATIONS.tier,
    model: POLLINATIONS.model,
    endpoint: POLLINATIONS.endpoint,
    headers: {},
    keyed: false,
    maxTokens: 180,
  });

  return pool;
}

/**
 * The pool in the order this request will try it: tier by tier, and within a
 * tier rotated by `cursor` so two requests in a row do not always spend the same
 * free model's quota first — unless a lane is sticky, in which case it is tried
 * first within its own tier.
 */
export function orderPool(pool, cursor = 0, sticky = null, paidOk = true) {
  const tiers = new Map();
  for (const lane of pool) {
    if (!tiers.has(lane.tier)) tiers.set(lane.tier, []);
    tiers.get(lane.tier).push(lane);
  }
  const out = [];
  for (const tier of [...tiers.keys()].sort((a, b) => a - b)) {
    let list = tiers.get(tier);
    // The balance gate. Locked — no key, the env switch off, or credit at or
    // below the reserve — the paid tier is not a lane this request may spend,
    // so it is filtered out rather than asked and refused: a 402 is a spent
    // hop. Unlocked, the paid best-value lanes are asked before the free ones
    // inside the tier; that is what the gate buys.
    if (paidOk) {
      const paid = list.filter((lane) => lane.paid);
      const free = list.filter((lane) => !lane.paid);
      list = [...paid, ...free];
    } else {
      list = list.filter((lane) => !lane.paid);
    }
    if (!list.length) continue;
    // The sticky guarantee: the lane that answered last is asked again first
    // ("the model you pick on request 1 is the model you get on request 50").
    // Its tier is untouched, and an absent sticky — cooled, pinned away, or
    // answered by a deployment this isolate never met — leaves the rotation.
    const at = sticky ? list.findIndex((lane) => lane.id === sticky) : -1;
    if (at > 0) {
      list.unshift(...list.splice(at, 1));
    } else {
      const offset = list.length ? cursor % list.length : 0;
      list.push(...list.splice(0, offset));
    }
    out.push(...list);
  }
  return out;
}

/* -------------------------------------------------------------------------
    The balance gate.

    The paid open-weight tier is the only part of the pool that can spend a
    card, so the one question before it is asked is what the key still has.
    `GET /key` on OpenRouter answers it, the answer is kept for a minute per
    key, and every failure — no key, the switch off, a null cap, an HTTP
    error, a thrown fetch — reads as locked. No spend is the default, never
    the opt-in.
   ------------------------------------------------------------------------- */

export const OPENROUTER_KEY_URL = "https://openrouter.ai/api/v1/key";
export const CREDIT_TTL_MS = 60_000;
export const PAID_LANES_ENV = "AVANTE_PAID_LANES_ENABLED";
export const MIN_RESERVE_ENV = "AVANTE_MIN_CREDIT_RESERVE_USD";
export const DEFAULT_MIN_RESERVE_USD = 0.25;

/** `AVANTE_PAID_LANES_ENABLED` as a boolean: "true" or "1", nothing else. */
export function paidLanesEnabled(env = {}) {
  const raw = String(env[PAID_LANES_ENV] || "").trim().toLowerCase();
  return raw === "true" || raw === "1";
}

/** The reserve a key must clear, in dollars. A bad value reads as the default. */
export function minReserveUsd(env = {}) {
  const value = Number(env[MIN_RESERVE_ENV]);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_MIN_RESERVE_USD;
}

let creditMemo = null;

/**
 * Whether the paid tier may be asked on this request.
 *
 * `{ unlocked, reason, limitRemaining? }` — `unlocked` is the only field a
 * caller should branch on; `reason` is the sentence `/model` or a log can
 * show. The answer is cached for `CREDIT_TTL_MS` per key and reserve, so a
 * chatty minute is one check, not sixty.
 */
export async function creditGate(env = {}, { fetchImpl = globalThis.fetch, now = Date.now() } = {}) {
  const key = String(env.OPENROUTER_API_KEY || "");
  if (!key) return { unlocked: false, reason: "no OpenRouter key on this host" };
  if (!paidLanesEnabled(env)) {
    return { unlocked: false, reason: `${PAID_LANES_ENV} is not on, so no paid lane may spend` };
  }
  const reserve = minReserveUsd(env);
  const signature = `${key}:${reserve}`;
  if (creditMemo && creditMemo.signature === signature && now - creditMemo.at < CREDIT_TTL_MS) {
    return creditMemo.value;
  }

  let value;
  try {
    const res = await fetchImpl(OPENROUTER_KEY_URL, {
      headers: { authorization: `Bearer ${key}` },
    });
    if (!res || !res.ok) {
      value = { unlocked: false, reason: `the credit check answered HTTP ${res?.status ?? "no response"}` };
    } else {
      const data = await res.json().catch(() => null);
      const remaining = Number(data?.data?.limit_remaining);
      if (!Number.isFinite(remaining)) {
        // A null cap means usage bills to the card with no ceiling: the spend
        // rule is a cap, so an uncapped key is a refusal, not a blank cheque.
        value = { unlocked: false, reason: "the key reports no monthly cap (limit_remaining is null), so no paid lane is safe" };
      } else if (remaining > reserve) {
        value = {
          unlocked: true,
          limitRemaining: remaining,
          reason: `$${remaining.toFixed(2)} of credit left, above the $${reserve.toFixed(2)} reserve`,
        };
      } else {
        value = {
          unlocked: false,
          limitRemaining: remaining,
          reason: `$${remaining.toFixed(2)} of credit left is not above the $${reserve.toFixed(2)} reserve`,
        };
      }
    }
  } catch (error) {
    value = { unlocked: false, reason: `the credit check failed: ${error?.message || "fetch error"}` };
  }
  creditMemo = { signature, at: now, value };
  return value;
}

/**
 * Per-isolate rotation state: who is cooling down, whose turn it is, and the
 * record each lane has earned. The record is the difference between a lane that
 * is up and a lane that is useful: one that answers 200 with an empty body is
 * "ready" by every other measure and worthless in practice.
 */
export function createCircuit() {
  return { cooldown: new Map(), cursor: 0, lastOk: null, lastAttempt: null, stats: new Map() };
}

/* A cooldown that lives only in memory is forgotten when the isolate is
   recycled, and the next request spends a hop discovering the same 429. The
   Worker's cache keeps the circuit for the deployment, so a lane that is out of
   quota stays out of quota across isolates. It is best effort by design: a cache
   miss, a cache that is not there, or a cache that refuses the write all leave a
   working circuit behind. */
const CIRCUIT_URL = "https://shycodelix.invalid/llm/circuit";

export async function restoreCircuit(cache, circuit = DEFAULT_CIRCUIT, now = Date.now()) {
  if (!cache || typeof cache.match !== "function") return circuit;
  try {
    const hit = await cache.match(CIRCUIT_URL);
    if (!hit) return circuit;
    const saved = await hit.json();
    for (const [lane, until] of saved?.until || []) {
      if (Number(until) > now) circuit.cooldown.set(String(lane), Number(until));
    }
    for (const [lane, count] of saved?.failures || []) {
      circuit.cooldown.set(String(lane) + "|count", Number(count) || 1);
    }
    if (saved?.lastOk) circuit.lastOk = String(saved.lastOk);
    for (const [lane, record] of saved?.stats || []) {
      if (!Array.isArray(record)) continue;
      circuit.stats?.set(String(lane), {
        ok: Number(record[0]) || 0,
        fail: Number(record[1]) || 0,
        at: Number(record[2]) || 0,
      });
    }
  } catch {}
  return circuit;
}

export async function persistCircuit(cache, circuit, now = Date.now()) {
  if (!cache || typeof cache.put !== "function") return false;
  try {
    const until = [];
    const failures = [];
    for (const [key, value] of circuit.cooldown) {
      if (key.endsWith("|count")) failures.push([key.slice(0, -"|count".length), value]);
      else if (Number(value) > now) until.push([key, value]);
    }
    // The payload has to stay inside a cache entry's worth of bytes even with a
    // full pool, so the record is two numbers per lane, not an event log.
    const stats = [...(circuit.stats || new Map())].map(([lane, record]) => [
      lane,
      [record.ok || 0, record.fail || 0, record.at || 0],
    ]);
    await cache.put(
      CIRCUIT_URL,
      new Response(JSON.stringify({ until, failures, lastOk: circuit.lastOk, stats }), {
        headers: { "content-type": "application/json" },
      })
    );
    return true;
  } catch {
    return false;
  }
}

const DEFAULT_CIRCUIT = createCircuit();

function stateOf(circuit) {
  return circuit || DEFAULT_CIRCUIT;
}

/** Milliseconds a lane still has to sit out, 0 when it may be asked. */
export function coolingFor(circuit, laneId, now = Date.now()) {
  const until = stateOf(circuit).cooldown.get(laneId);
  return until && until > now ? until - now : 0;
}

export function markFailure(circuit, laneId, now = Date.now()) {
  const state = stateOf(circuit);
  if (!state.stats) state.stats = new Map();
  const record = state.stats.get(laneId) || { ok: 0, fail: 0 };
  state.stats.set(laneId, { ok: record.ok, fail: record.fail + 1, at: now });
  const failures = (state.cooldown.get(laneId + "|count") || 0) + 1;
  state.cooldown.set(laneId + "|count", failures);
  const wait = Math.min(COOLDOWN_MS * 2 ** (failures - 1), COOLDOWN_MAX_MS);
  state.cooldown.set(laneId, now + wait);
  state.lastAttempt = {
    lane: laneId,
    at: new Date(now).toISOString(),
    ok: false,
    failures,
    until: new Date(now + wait).toISOString(),
  };
  return wait;
}

export function markSuccess(circuit, laneId, now = Date.now()) {
  const state = stateOf(circuit);
  if (!state.stats) state.stats = new Map();
  const record = state.stats.get(laneId) || { ok: 0, fail: 0 };
  // Success halves the failure count rather than clearing it: a lane that
  // answered once after nine refusals is not a reliable lane yet, and a record
  // that forgets is a record that cannot say "usually fine, sometimes not".
  state.stats.set(laneId, { ok: record.ok + 1, fail: Math.floor(record.fail / 2), at: now });
  state.cooldown.delete(laneId);
  state.cooldown.delete(laneId + "|count");
  state.lastOk = laneId;
  state.lastAttempt = { lane: laneId, at: new Date(now).toISOString(), ok: true };
}

/* -------------------------------------------------------------------------
   RTK-style compression

   The free tiers are rate-limited by tokens, so the cheapest optimisation is
   not sending boilerplate. This trims filler phrases, repeated lines and
   whitespace, and keeps only the last few turns of a conversation — enough
   context to answer, not enough to spend the quota before the answer starts.
   ------------------------------------------------------------------------- */

const FILLER = [
  [/as an ai (language )?model,?/gi, ""],
  [/please note that/gi, ""],
  [/it is important to (note|remember) that/gi, ""],
  [/i want you to /gi, ""],
  [/make sure that you /gi, ""],
  [/in order to/gi, "to"],
  [/at this point in time/gi, "now"],
  [/due to the fact that/gi, "because"],
  [/in the event that/gi, "if"],
];

function scrub(text) {
  let out = String(text || "");
  for (const [pattern, replacement] of FILLER) out = out.replace(pattern, replacement);
  out = out
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const lines = out.split("\n");
  return lines
    .filter((line, i) => i === 0 || !line.trim() || line !== lines[i - 1])
    .join("\n");
}

// A conversation is trimmed by what it costs, not by how many turns it has:
// eight short turns fit a free tier's request, and two long ones do not.
export const TURN_TOKEN_BUDGET = 1200;

/**
 * `{ messages, before, after, saved, tokensSaved }` — the messages to send, and
 * how much of the request was paid for in characters and estimated tokens.
 */
export function compressMessages(messages = [], { keep = 8, budget = TURN_TOKEN_BUDGET } = {}) {
  const before = messages.reduce((n, m) => n + String(m?.content || "").length, 0);
  const system = messages.filter((m) => m.role === "system");
  const turns = messages.filter((m) => m.role !== "system");
  // Newest first, while both the turn cap and the token budget allow it. The
  // first turn is always kept: the question that was actually asked is the one
  // thing this request cannot do without.
  const kept = [];
  let spend = 0;
  for (let i = turns.length - 1; i >= 0 && kept.length < keep; i -= 1) {
    const cost = estimateTokens(turns[i].content);
    if (kept.length && spend + cost > budget) break;
    spend += cost;
    kept.unshift(turns[i]);
  }
  const dropped = turns.length - kept.length;

  const out = [];
  if (system.length) {
    out.push({ role: "system", content: scrub(system.map((m) => m.content).join("\n")) });
  }
  if (dropped > 0) {
    out.push({ role: "assistant", content: `(earlier turns trimmed: ${dropped})` });
  }
  for (const message of kept) out.push({ role: message.role, content: scrub(message.content) });

  const after = out.reduce((n, m) => n + m.content.length, 0);
  const saved = Math.max(0, before - after);
  return { messages: out, before, after, saved, tokensSaved: estimateTokens("x".repeat(saved)) };
}

/* -------------------------------------------------------------------------
   Validation

   The worker has no bundler and this repository ships no runtime dependency, so
   the shape check is written out rather than imported: every field that reaches
   a provider is bounded here, before anything is sent or logged.
   ------------------------------------------------------------------------- */

const ROLES = new Set(["user", "assistant", "system"]);

/** `{ bot, messages, rtk, pinned }` or `{ error }`. */
export function readChatBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Malformed request." };
  }

  const bot = botById(body.bot).id;
  let messages = null;

  if (Array.isArray(body.messages)) {
    if (!body.messages.length) return { error: "Nothing to answer." };
    if (body.messages.length > MAX_MESSAGES) {
      return { error: `At most ${MAX_MESSAGES} messages.` };
    }
    messages = [];
    for (const message of body.messages) {
      if (!message || typeof message !== "object") return { error: "Malformed message." };
      const role = ROLES.has(message.role) ? message.role : null;
      if (!role) return { error: "Unknown message role." };
      const content = typeof message.content === "string" ? message.content.slice(0, MAX_CONTENT) : "";
      if (!content.trim()) return { error: "An empty message." };
      messages.push({ role, content });
    }
  } else if (typeof body.prompt === "string" && body.prompt.trim()) {
    messages = [{ role: "user", content: body.prompt.slice(0, MAX_CONTENT) }];
  } else if (typeof body.question === "string" && body.question.trim()) {
    messages = [{ role: "user", content: body.question.slice(0, MAX_CONTENT) }];
  } else {
    return { error: "Nothing to answer." };
  }

  const pinned =
    typeof body.pinned === "string" && body.pinned && body.pinned !== "auto"
      ? body.pinned.slice(0, 120)
      : null;

  return { bot, messages, rtk: body.rtk !== false, pinned };
}

/* -------------------------------------------------------------------------
   The hop, and the rotation
   ------------------------------------------------------------------------- */

/** The reply text out of an OpenAI-shaped body, or a bare Gemini one. */
export function replyFrom(data) {
  const choice = data?.choices?.[0]?.message?.content;
  const parts = data?.candidates?.[0]?.content?.parts;
  const raw = typeof choice === "string"
    ? choice
    : Array.isArray(choice)
      ? choice.map((part) => part?.text || "").join("")
      : Array.isArray(parts)
        ? parts.map((part) => part?.text || "").join("")
        : "";
  return String(raw).replace(/```[a-z]*\n?/gi, "").trim().slice(0, 1400);
}

async function hop(lane, messages, { fetchImpl, timeoutMs, signal }) {
  const clock = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    clock.abort();
  }, timeoutMs);

  const forward = () => clock.abort();
  if (signal) {
    if (signal.aborted) clock.abort();
    else signal.addEventListener("abort", forward, { once: true });
  }

  const started = Date.now();
  try {
    const res = await fetchImpl(lane.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", ...lane.headers },
      body: JSON.stringify({
        model: lane.model,
        temperature: 0.6,
        max_tokens: lane.maxTokens || 400,
        messages,
      }),
      signal: clock.signal,
    });

    const ms = Date.now() - started;
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.text()).slice(0, 160); } catch {}
      return { ok: false, status: res.status, detail, ms, retry: res.status === 429 || res.status >= 500 };
    }

    let data = null;
    try { data = await res.json(); } catch {}
    const reply = replyFrom(data || {});
    return reply
      ? { ok: true, status: res.status, reply, ms }
      : { ok: false, status: res.status, detail: "empty reply", ms, retry: false };
  } catch (error) {
    const ms = Date.now() - started;
    const detail = timedOut ? `timed out after ${timeoutMs}ms` : `${error?.name || "fetch"} ${error?.message || ""}`.trim();
    return { ok: false, status: timedOut ? 0 : -1, detail, ms, retry: timedOut };
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", forward);
  }
}

/**
 * Ask the pool in order and return the first answer.
 *
 * Resolves — never throws — to:
 * `{ reply, route, mode, hops, attempts, ms, fallback }`, where `route` names
 * the lane that answered (`tier: 2` for the built-in responder), `mode` is
 * `"auto-rotate"`, `"pinned"` or `"local"`, and `attempts` is the trace of every
 * hop in the order it happened.
 */
export async function runChat(options = {}) {
  const {
    messages = [],
    env = {},
    fetchImpl = globalThis.fetch,
    circuit = DEFAULT_CIRCUIT,
    now = Date.now(),
    timeoutMs = HOP_TIMEOUT_MS,
    pinned = null,
    fallback = () => "",
    signal = null,
    onAttempt = null,
  } = options;

  const started = Date.now();
  const attempts = [];
  const full = buildPool(env);
  const pool = pinned ? full.filter((lane) => lane.id === pinned || lane.model === pinned) : full;
  const cursor = stateOf(circuit).cursor++;

  // The balance gate, resolved once per request rather than per lane. `paid`
  // lets a caller that has already asked — the health route, a test — pass
  // the answer in; left out, the gate is asked, because a request that could
  // spend money is the one request that may not assume the answer.
  let paidOk = true;
  if (typeof options.paid === "boolean") {
    paidOk = options.paid;
  } else {
    paidOk = (await creditGate(env, { fetchImpl, now })).unlocked;
  }

  // A pinned lane is asked on its own even if it is cooling: the visitor chose
  // it, so the honest answer is its timeout rather than someone else's reply.
  // Unpinned, the sticky lane that answered last is asked first within its tier.
  const ordered = pinned ? pool : orderPool(pool, cursor, stateOf(circuit).lastOk, paidOk);
  // A hop is a request that actually happened: a cooling lane and a gated
  // lane cost nothing, so neither of them counts.
  const spent = () => attempts.filter((attempt) => attempt.status !== "cooling" && attempt.status !== "gated").length;

  for (const lane of ordered) {
    if (!pinned && lane.paid && !paidOk) {
      attempts.push({
        lane: lane.id,
        status: "gated",
        ms: 0,
        detail: "the paid tier is locked (no credit cleared the reserve, or AVANTE_PAID_LANES_ENABLED is off)",
      });
      continue;
    }
    if (!pinned && coolingFor(circuit, lane.id, now)) {
      attempts.push({ lane: lane.id, status: "cooling", ms: 0 });
      continue;
    }

    const out = await hop(lane, messages, { fetchImpl, timeoutMs, signal });
    attempts.push({ lane: lane.id, status: out.status, ms: out.ms, detail: out.detail || null });
    if (onAttempt) onAttempt(attempts[attempts.length - 1]);

    if (out.ok) {
      markSuccess(circuit, lane.id, now);
      return {
        reply: out.reply,
        route: { id: lane.id, label: lane.label, model: lane.model, tier: lane.tier },
        mode: pinned ? "pinned" : "auto-rotate",
        hops: spent(),
        attempts,
        ms: Date.now() - started,
        fallback: false,
      };
    }

    markFailure(circuit, lane.id, now);
    // A 402 or a 403 from a paid lane is the balance talking: the credit ran
    // out mid-request, so the rest of this request spends on the free tier.
    if (lane.paid && (out.status === 402 || out.status === 403)) paidOk = false;
    // A hard refusal (a malformed request, a 401) will refuse again next time;
    // only throttles and timeouts are worth asking the same lane twice, and the
    // next free lane is a better use of the visitor's second anyway.
  }

  const question = [...messages].reverse().find((message) => message.role === "user")?.content || "";
  return {
    reply: fallback(question),
    route: { id: "local", label: "Built-in responder", model: "none", tier: 2 },
    mode: "local",
    hops: spent(),
    attempts,
    ms: Date.now() - started,
    fallback: true,
  };
}

/**
 * `GET /api/llm/health`'s body: every lane that exists, whether it is ready or
 * cooling, and for how long — plus the sponsor the health check is wearing.
 */
export function healthSnapshot(env = {}, circuit = DEFAULT_CIRCUIT, now = Date.now()) {
  const pool = buildPool(env);
  const providers = pool.map((lane) => {
    const cooling = coolingFor(circuit, lane.id, now);
    const record = circuit?.stats?.get(lane.id);
    return {
      id: lane.id,
      label: lane.label,
      model: lane.model,
      tier: lane.tier,
      paid: Boolean(lane.paid),
      state: cooling ? "cooling" : "ready",
      retryInMs: cooling || 0,
      // What this lane has actually done since the circuit was last reset.
      ok: record?.ok || 0,
      fail: record?.fail || 0,
      // "twelve answers" is not a fact until it has a date next to it.
      lastOkAt: record?.at ? new Date(record.at).toISOString() : null,
    };
  });

  return {
    mode: pool.length > 1 ? "auto-rotate" : "single",
    memoised: Boolean(poolMemo && poolMemo.key === envSignature(env)),
    // With no key and no local daemon only the keyless lane is left, which is
    // the state the UI calls "free, no keys": one lane, one built-in responder.
    keyless: pool.filter((lane) => !lane.keyed).length,
    // The balance gate, reported from the env alone: a health check reads the
    // pool, it never spends a lane's quota asking about the credit.
    paidLanes: pool.filter((lane) => lane.paid).length,
    paidGate: {
      env: PAID_LANES_ENV,
      on: paidLanesEnabled(env),
      reserveUsd: minReserveUsd(env),
    },
    providers,
    cooling: providers.filter((provider) => provider.state === "cooling").map((provider) => provider.id),
    active: circuit?.lastOk || null,
    sponsor: pickSponsor(""),
    checkedAt: new Date(now).toISOString(),
  };
}
