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
import { scrubReply } from "./policy.js";
import { SITE_URL } from "../site/canonical.js";

// A hop that has not produced a first token in six seconds is not going to be
// the free model that saves this request, and the visitor is still waiting.
export const HOP_TIMEOUT_MS = 8000;
// The hard deadline for one lane, and the numbers that take a lane out of the
// race. Andy's words: a model that does not answer must not cost a cycle.
export const LANE_DEADLINE_MS = 8000;
export const TIMEOUT_COOL_MS = 10 * 60_000;
export const TIMEOUT_COOL_REPEAT_MS = 60 * 60_000;
export const ERROR_COOL_MS = 60_000;
export const ERROR_COOL_REPEAT_MS = 60 * 60_000;
export const RATE_LIMIT_MS = 60_000;
export const REMOVED_MS = 24 * 60 * 60_000;
// A lane slower than this many times the median of the lanes that answered in
// the last hour is dropped from the race, not just ranked lower.
export const SLOW_FACTOR = 2;
export const SLOW_WINDOW_MS = 60 * 60_000;
// First offence waits 90 seconds; each repeat doubles, capped at fifteen minutes.
export const COOLDOWN_MS = 90_000;
export const COOLDOWN_MAX_MS = 15 * 60_000;

// A lane that refused its key will refuse it again: six hours, then it is tried
// again in case the deployment's key was fixed. A 404 is a dead model name, not
// a busy host, so it waits a day.
export const BAD_KEY_MS = 6 * 60 * 60_000;
export const DEAD_MS = 24 * 60 * 60_000;
// The second lane starts this long after the first, without waiting for it.
// Measured on the live site: the free lane answered in 3.0 s and glm-5.4 in
// 2.1 s, and the request paid for both. Racing them costs one abandoned request
// and wins the faster answer.
export const HEDGE_MS = 1200;
export const HEDGE_MAX = 2;
// A lane nobody has timed yet is treated as this slow, so a measured lane beats
// it. It is the live median of the pool, not a guess made on a fast laptop.
export const BASELINE_MS = 2500;

import { moneyLabel, noteBudgetRefusal, paidBlocked, paidMode } from "./balance.js";
import { adsLive } from "../../packages/avante-engine/src/agent.js";
import { freeLaneNudge } from "./limit-nudge.js";
import { DAILY_FREE_QUOTA_STATUS, nextFreeQuotaReset, freeAllowanceMessage, classifyTask } from "../../packages/avante-engine/src/policy.js";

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
    // This deployment's `OPENAI_API_KEY` is not an OpenAI key: the lane answers
    // 401 on the live site every time (2026-12-11, 2166 ms and 48 ms), and a
    // fresh isolate has no memory of that, so it was tried again and again.
    // A lane is in the pool only when its key is present AND has passed a real
    // check. There is no such pass here, so the lane is not in the pool at all:
    // it cannot be attempted, and it cannot be listed as `ok` on a cold start.
    // After `node scripts/check-lanes.mjs --strict` proves the key, an operator
    // sets `OPENAI_LANE_VERIFIED=1` and the lane returns, still last.
    // The flag reads `OPENAI_LANE_VERIFIED=1`. Even proven, the lane goes last.
    verifyEnv: "OPENAI_LANE_VERIFIED",
    demoted: true,
    headers: (key) => ({ authorization: `Bearer ${key}` }),
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    tier: 1,
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    // Zero input and output price in the OpenRouter catalogue. Keep billable
    // IDs out of this pool even when a provider once gave them a promotion.
    models: [
      "recursive/flint-v1.1:free",
      "google/gemma-4-26b-a4b-it:free",
      "liquid/lfm-3-1.7b:free",
      "z-ai/glm-5.3:free",
    ],
    tokens: { "z-ai/glm-5.3:free": 2000 },
    // Paid lanes, in Andy's value order. All three are in the provider's own
    // catalogue (checked 2026-12-11), and none exists unless `paidMode` says the
    // key reports a real balance above the reserve. Free lanes stay in front of
    // them: a paid lane is overflow, not the first answer.
    paidModels: [
      "z-ai/glm-5.3-flash",
      "deepseek/deepseek-v4.1-flash-1017",
      "minimax/minimax-m3.1-flash",
    ],
    headers: (key) => ({
      authorization: `Bearer ${key}`,
      "http-referer": SITE_URL,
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

const trimSlash = (url) => String(url || "").replace(/\/+$/, "");

// The env does not change inside an isolate and a conversation asks for the pool
// on every message, so it is built once per set of values. The signature is a
// hash: the memo is a cache, not a second copy of the deployment's secrets.
const POOL_KEYS = [
  "NINEROUTER_BASE_URL", "NINEROUTER_AUTO", "NINEROUTER_MODEL", "NINEROUTER_API_KEY",
  "OPENAI_API_KEY", "OPENAI_BASE_URL", "SHELL_MODEL", "OPENROUTER_API_KEY", "GROQ_API_KEY",
  "GEMINI_API_KEY", "CEREBRAS_API_KEY", "HF_TOKEN",
  // A verification flag changes the pool, so it is part of the pool's identity.
  "OPENAI_LANE_VERIFIED",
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
 * daemon first, then whichever hosted free tiers have a key. A provider without
 * its key is simply not a lane — there is no lane that exists only to fail.
 *
 * There is no keyless lane. One used to sit here, and it was slow, weak and
 * throttled to one reply every 45 seconds, so it answered with filler while a
 * stronger lane waited behind it (Andy, "remove pollinations from model list").
 * With no key the pool is empty and the persona's own answer is the answer.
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
      maxTokens: 2000,
    });
  }

  for (const provider of PROVIDERS) {
    const key = env[provider.keyEnv];
    if (!key) continue;
    // A lane whose key has not been proven against the provider is not in the
    // pool: an unproven key is the same cost as a missing one, and a cold
    // isolate cannot remember that the key was refused last time.
    if (provider.verifyEnv && env[provider.verifyEnv] !== "1") continue;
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
    for (const model of models) {
      pool.push({
        id: `${provider.id}:${model}`,
        label: provider.label,
        tier: provider.tier,
        model,
        endpoint,
        headers: provider.headers(key),
        keyed: true,
        demoted: Boolean(provider.demoted),
        maxTokens: provider.tokens?.[model] || 2000,
      });
    }
  }

  for (const provider of PROVIDERS) {
    if (!provider.paidModels || !env[provider.keyEnv]) continue;
    for (const model of provider.paidModels) {
      pool.push({
        id: `${provider.id}:${model}`,
        label: provider.label,
        tier: provider.tier,
        model,
        endpoint: provider.endpoint,
        headers: provider.headers(env[provider.keyEnv]),
        keyed: true,
        paid: true,
        maxTokens: 2000,
      });
    }
  }

  return pool;
}

/**
 * The pool in the order this request will try it: tier by tier, and within a
 * tier rotated by `cursor` so two requests in a row do not always spend the same
 * free model's quota first — unless a lane is sticky, in which case it is tried
 * first within its own tier.
 */
export function orderPool(pool, cursor = 0, sticky = null, stats = null) {
  const record = (lane) => stats?.get?.(lane.id) || null;
  // The score is measured time plus a penalty per failure: the fastest lane
  // that also kept its promises goes first, and a lane that has refused is not
  // promoted by one lucky fast reply.
  const score = (lane) => {
    const entry = record(lane);
    const ms = Number(entry?.ms) > 0 ? Number(entry.ms) : BASELINE_MS;
    return ms + (Number(entry?.fail) || 0) * 400;
  };
  const tiers = new Map();
  for (const lane of pool) {
    if (!tiers.has(lane.tier)) tiers.set(lane.tier, []);
    tiers.get(lane.tier).push(lane);
  }
  const out = [];
  for (const tier of [...tiers.keys()].sort((a, b) => a - b)) {
    const list = tiers.get(tier);
    let ranked = list
      .map((lane, index) => ({ lane, index, score: score(lane) }))
      .sort((a, b) => a.score - b.score || a.index - b.index)
      .map((entry) => entry.lane);
    // The demoted lanes are split off *before* the rotation, so a cursor can
    // never rotate one of them back to the front: a lane that answers 401 on
    // the live site is not the first attempt, at any cursor.
    const demoted = ranked.filter((lane) => lane.demoted);
    const normal = ranked.filter((lane) => !lane.demoted);
    if (!list.some((lane) => Number(record(lane)?.ms) > 0)) {
      // Cold start: nothing has been timed, so the rotation spreads the free
      // quota evenly. Once one lane has a number, the numbers decide.
      const offset = normal.length ? cursor % normal.length : 0;
      normal.push(...normal.splice(0, offset));
    } else if (normal.length > 1 && score(normal[0]) === score(normal[1])) {
      const offset = cursor % normal.length;
      normal.push(...normal.splice(0, offset));
    }
    ranked = normal.concat(demoted);
    // The sticky lane stays first while it is still competitive: 1.5x the best
    // measured time. A model that answers every time is worth a second of
    // wait; one that is three times slower is not the model the visitor picked.
    const at = sticky ? ranked.findIndex((lane) => lane.id === sticky) : -1;
    if (at > 0 && score(ranked[at]) <= score(ranked[0]) * 1.5) {
      ranked.unshift(...ranked.splice(at, 1));
    }
    out.push(...ranked);
  }
  return out;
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
        ms: Number(record[3]) || 0,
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
      [record.ok || 0, record.fail || 0, record.at || 0, record.ms || 0],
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

/**
 * Why a lane is out, from the status it gave, in one word. The health page
 * prints this, so a lane that is out says which of the reasons it is.
 */
export function reasonFor({ status = 0, timedOut = false } = {}) {
  if (timedOut) return "timeout";
  if (status === 401 || status === 403) return "bad-key";
  if (status === 404 || status === 410) return "missing-model";
  if (status === 429) return "rate-limit";
  if (status >= 500 || status <= 0) return "error";
  return "error";
}

/** Why a lane is out, from the status it gave. Kept for the callers that ask. */
export function waitForStatus(status) {
  if (status === 401 || status === 403) return BAD_KEY_MS;
  if (status === 404 || status === 410) return DEAD_MS;
  if (status === 429 || status === 0 || status >= 500) return RATE_LIMIT_MS;
  return 0;
}

/**
 * Take a lane out, for the length of time its failure earns.
 *
 *   timeout       10 min, then an hour if the next try times out too
 *   bad key       6 h
 *   dead model    24 h
 *   429           60 s
 *   5xx / network 60 s, then an hour when three in a row do it
 *   3 in a day    24 h ("removed"); it comes back for one probe after that
 *
 * `record.streak` is the failures in a row and `record.day` is how many of them
 * landed on the same date, which is what the 24 h removal counts.
 */
export function markFailure(circuit, laneId, now = Date.now(), { ms = null, status = 0, timedOut = false, waitMs = 0, countTowardRemoval = true } = {}) {
  const state = stateOf(circuit);
  if (!state.stats) state.stats = new Map();
  const record = state.stats.get(laneId) || { ok: 0, fail: 0, streak: 0, day: "", dayFails: 0, touts: 0 };
  const streak = (record.streak || 0) + Number(countTowardRemoval);
  const today = new Date(now).toISOString().slice(0, 10);
  const dayFails = (record.day === today ? record.dayFails || 0 : 0) + Number(countTowardRemoval);
  const touts = timedOut ? (record.touts || 0) + 1 : 0;
  const reason = reasonFor({ status, timedOut, streak });

  let wait = waitMs || 0;
  if (timedOut) wait = Math.max(wait, touts >= 2 ? TIMEOUT_COOL_REPEAT_MS : TIMEOUT_COOL_MS);
  else if (status === 401 || status === 403) wait = Math.max(wait, BAD_KEY_MS);
  else if (status === 404 || status === 410) wait = Math.max(wait, DEAD_MS);
  else if (status === 429) wait = Math.max(wait, RATE_LIMIT_MS);
  // Two errors in a row is already a bad run; the third failure in a day is the
  // removal below, which is stronger than the hour.
  else wait = Math.max(wait, streak >= 2 ? ERROR_COOL_REPEAT_MS : ERROR_COOL_MS);

  // Three failures in one day is not a bad minute, it is a bad lane. It comes
  // back after 24 h for one probe; a failed probe puts it out for another day.
  // A lane that was removed comes back for one probe; a failed probe puts it
  // out for another day, which is the rule Andy wrote.
  const removed = countTowardRemoval && (dayFails >= 3 || record.reason === "removed");
  if (removed) wait = Math.max(wait, REMOVED_MS);

  state.stats.set(laneId, {
    ok: record.ok,
    fail: record.fail + 1,
    at: now,
    ms: record.ms || ms || 0,
    streak,
    day: today,
    dayFails,
    touts,
    reason: removed ? "removed" : reason,
  });
  const failures = (state.cooldown.get(laneId + "|count") || 0) + 1;
  state.cooldown.set(laneId + "|count", failures);
  state.cooldown.set(laneId, now + wait);
  state.lastAttempt = {
    lane: laneId,
    at: new Date(now).toISOString(),
    ok: false,
    failures,
    reason: removed ? "removed" : reason,
    until: new Date(now + wait).toISOString(),
  };
  return wait;
}

/** The median measured time of the lanes that answered inside the window. */
export function medianMs(circuit, now = Date.now()) {
  const state = stateOf(circuit);
  const times = [...(state.stats || new Map())]
    .filter(([, record]) => record.ok > 0 && Number(record.ms) > 0 && now - (record.at || 0) <= SLOW_WINDOW_MS)
    .map(([, record]) => Number(record.ms))
    .sort((a, b) => a - b);
  if (times.length < 2) return 0;
  const mid = Math.floor(times.length / 2);
  return times.length % 2 ? times[mid] : Math.round((times[mid - 1] + times[mid]) / 2);
}

/** A lane that answered, but too slowly to wait on again. */
export function isSlow(circuit, laneId, now = Date.now()) {
  const median = medianMs(circuit, now);
  if (!median) return false;
  const record = stateOf(circuit).stats?.get(laneId);
  return Boolean(record && Number(record.ms) > median * SLOW_FACTOR);
}

export function markSuccess(circuit, laneId, now = Date.now(), ms = null) {
  const state = stateOf(circuit);
  if (!state.stats) state.stats = new Map();
  const record = state.stats.get(laneId) || { ok: 0, fail: 0 };
  // An exponential moving average, weighted to the new answer: a lane that was
  // slow an hour ago and is fast now should not carry the old number for long.
  const measured = Number(ms) > 0 ? Number(ms) : null;
  const ema = measured === null ? record.ms || 0 : record.ms ? Math.round(record.ms * 0.6 + measured * 0.4) : measured;
  // Success halves the failure count rather than clearing it: a lane that
  // answered once after nine refusals is not a reliable lane yet, and a record
  // that forgets is a record that cannot say "usually fine, sometimes not".
  state.stats.set(laneId, {
    ok: record.ok + 1,
    fail: Math.floor(record.fail / 2),
    at: now,
    ms: ema,
    streak: 0,
    day: record.day || "",
    dayFails: 0,
    touts: 0,
    reason: "ok",
  });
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

  const bot = body.bot === "ava" ? "ava" : botById(body.bot).id;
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

/**
 * The reply text out of every shape a provider sends, then the house cleanup.
 *
 * The shapes are the engine's `replyText` (`packages/avante-engine-sdk/src/
 * ai-cli.js`) read in the same order: the message's content, the Responses
 * API's `output_text` and `output[].content[].text`, Gemini's parts, then the
 * reasoning fields. A lane that answers in a shape this misses is marked
 * "empty reply" and dropped, so each shape here is a model that can answer.
 */
export function replyFrom(data) {
  const message = data?.choices?.[0]?.message;
  const content = message?.content;
  const parts = data?.candidates?.[0]?.content?.parts;
  const output = data?.output;
  const candidates = [
    typeof content === "string" ? content : Array.isArray(content) ? content.map((part) => part?.text || "").join("") : "",
    typeof data?.output_text === "string" ? data.output_text : "",
    Array.isArray(output)
      ? output
          .map((item) =>
            Array.isArray(item?.content)
              ? item.content.map((part) => part?.text || "").join("")
              : typeof item?.text === "string"
                ? item.text
                : ""
          )
          .join("")
      : "",
    Array.isArray(parts) ? parts.map((part) => part?.text || "").join("") : "",
    typeof data?.text === "string" ? data.text : "",
  ];
  // A provider's reasoning field is not an answer. It used to be read here as a
  // fallback, so a model that thought out loud had its private planning printed
  // as the reply ("I should consider the hierarchy…", "The honest answer: …").
  // Now a lane that sends only reasoning is an empty reply, and gets dropped.
  const raw = candidates.find((text) => typeof text === "string" && text.trim()) || "";
  const cleaned = stripThinking(String(raw).replace(/```[a-z]*\n?/gi, "").trim());
  // The cap is a slice, and a slice cuts mid-word. 1400 characters is the
  // budget; what comes back is whole sentences inside it.
  const capped = cleaned.length > 1400 ? lastWholeSentence(cleaned.slice(0, 1400)) : cleaned;
  return capped;
}

/** A line that is planning, not reply. */
const THINKING_LINE =
  /^(i|we)\s+(should|need|will|can|could|must|have to|might|think|am going to|are going to|will need)\b|^let me\b|^let's\b|^first,? i\b|^okay,?\s+(so|let)\b|^hmm\b|^the honest answer:?$/i;

/**
 * The reply, with the model's own planning taken out.
 *
 * Some models put their reasoning in the answer field on purpose: "I should
 * consider the hierarchy… then I'll write the table." A reader does not want
 * that. Planning lines are dropped, and when nothing is left the answer is
 * empty, which the caller treats as a lane that did not answer.
 */
export function stripThinking(text) {
  const value = String(text || "").trim();
  if (!value) return "";
  const lines = value.split("\n");
  const kept = lines.filter((line) => !THINKING_LINE.test(line.trim()));
  return kept.join("\n").trim();
}

/**
 * The text up to its last end of sentence. The live site once answered
 * `"pong. FREEMILK_AI.EXE, running on Ergo by"` — a token cap, returned as if it
 * were a finished thought. A reply leaves this function whole, or it leaves
 * empty and the next lane gets the request.
 */
export function lastWholeSentence(text) {
  const value = String(text || "").trim();
  if (!value) return "";
  const match = value.match(/^[\s\S]*[.!?](?=\s|$)/);
  return match ? match[0].trim() : "";
}

/** The finish reason the provider sent, if it sent one. */
export function finishReasonOf(data) {
  return String(
    data?.choices?.[0]?.finish_reason ||
      data?.candidates?.[0]?.finishReason ||
      data?.stop_reason ||
      ""
  ).toLowerCase();
}

async function hop(lane, messages, { fetchImpl, timeoutMs, signal }) {
  const clock = new AbortController();
  let timedOut = false;
  // The deadline is ours, not the transport's. A fetch that ignores its abort
  // signal — a hung socket, a provider that never sends the last byte — must
  // still end this lane, so the fetch is raced against a timer that rejects.
  let trip;
  const deadline = new Promise((_, reject) => {
    trip = reject;
  });
  const timer = setTimeout(() => {
    timedOut = true;
    clock.abort();
    trip(new Error("deadline"));
  }, timeoutMs);

  const forward = () => clock.abort();
  if (signal) {
    if (signal.aborted) clock.abort();
    else signal.addEventListener("abort", forward, { once: true });
  }

  const started = Date.now();
  try {
    const res = await Promise.race([
      fetchImpl(lane.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", ...lane.headers },
        body: JSON.stringify({
          model: lane.model,
          temperature: 0.6,
          max_tokens: lane.maxTokens || 2000,
          messages,
        }),
        signal: clock.signal,
      }),
      deadline,
    ]);

    const ms = Date.now() - started;
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.text()).slice(0, 160); } catch {}
      return { ok: false, status: res.status, detail, ms, retry: res.status === 429 || res.status >= 500 };
    }

    let data = null;
    try { data = await res.json(); } catch {}
    const reply = replyFrom(data || {});
    if (!reply) return { ok: false, status: res.status, detail: "empty reply", ms, retry: false };
    // A reply that stopped at its token cap is cut, not finished. Keep the whole
    // sentences; if there are none, this is not an answer and the lane fails.
    const reason = finishReasonOf(data || {});
    if (reason === "length" || reason === "max_tokens") {
      const whole = lastWholeSentence(reply);
      return whole
        ? { ok: true, status: res.status, reply: whole, ms, cut: true }
        : { ok: false, status: res.status, detail: "cut before a sentence ended", ms, retry: false };
    }
    return { ok: true, status: res.status, reply, ms, cut: false };
  } catch (error) {
    const ms = Date.now() - started;
    const detail = timedOut ? `timed out after ${timeoutMs}ms` : `${error?.name || "fetch"} ${error?.message || ""}`.trim();
    return { ok: false, status: timedOut ? 0 : -1, detail, ms, retry: timedOut };
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", forward);
  }
}

// Ava never enters the shared pool. A provider label, a zero balance or a
// model name on an OpenAI-compatible host says nothing about its billing.
// https://openrouter.ai/docs/guides/routing/model-variants/free
// https://openrouter.ai/docs/guides/routing/routers/free-models-router
const AVA_CIRCUIT = createCircuit();
const FREE_ROUTER = "openrouter/free";
const AVA_DISCOVERED_LIMIT = 2;
const zeroPrice = value => value === 0 || (typeof value === "string" && /^0(?:\.0+)?$/.test(value));

function freeEntry(entry) {
  const { id, pricing } = entry ?? {};
  return typeof id === "string" && (id.endsWith(":free") || id === FREE_ROUTER)
    && zeroPrice(pricing?.prompt) && zeroPrice(pricing?.completion)
    && Object.values(pricing).every(zeroPrice);
}

function hasTextArchitecture(entry) {
  const arch = entry?.architecture;
  if (!arch || typeof arch !== "object") return true;
  if (Array.isArray(arch.input_modalities) && !arch.input_modalities.includes("text")) return false;
  if (Array.isArray(arch.output_modalities) && !arch.output_modalities.includes("text")) return false;
  return true;
}

function hasAllTextModalities(entry) {
  const arch = entry?.architecture;
  return Array.isArray(arch?.input_modalities) && arch.input_modalities.includes("text")
    && Array.isArray(arch?.output_modalities) && arch.output_modalities.includes("text");
}

function supportsParameter(entry, names) {
  return Array.isArray(entry?.supported_parameters)
    && entry.supported_parameters.some((name) => names.includes(name));
}

function avaTaskFor(messages = []) {
  const list = Array.isArray(messages) ? messages : [];
  const ask = [...list].reverse().find((message) => message?.role === "user");
  return classifyTask(typeof ask?.content === "string" ? ask.content : "");
}

/** Observable catalogue capabilities only; no model-superiority claim. */
function avaTaskScore(task, entry) {
  const context = Number(entry?.context_length);
  const contextSize = Number.isFinite(context) && context > 0 ? context : 0;
  if (task === "code") {
    return (supportsParameter(entry, ["tools", "structured_outputs", "response_format"]) ? 2 : 0)
      + (contextSize >= 16000 ? 1 : 0);
  }
  if (task === "deep") {
    return (supportsParameter(entry, ["reasoning", "include_reasoning"]) ? 2 : 0)
      + (contextSize >= 64000 ? 2 : contextSize >= 16000 ? 1 : 0);
  }
  return 0;
}

/** Deterministic total order: task fit, finite observed score (fresh = 0), then preference index. */
export function avaRankCandidates(candidates = []) {
  const finite = (value) => Number.isFinite(value) ? value : 0;
  return [...candidates].sort((a, b) =>
    finite(b?.taskScore) - finite(a?.taskScore)
    || finite(b?.observed) - finite(a?.observed)
    || finite(a?.index) - finite(b?.index));
}

/** Bounded observed reliability and latency; fresh lanes score zero. */
function avaObservedScore(circuit, laneId) {
  const record = circuit?.stats?.get?.(laneId);
  if (!record) return 0;
  const ok = Math.min(Math.max(Number(record.ok) || 0, 0), 8);
  const fail = Math.min(Math.max(Number(record.fail) || 0, 0), 8);
  const reliability = ((ok - fail) / (ok + fail + 2)) * 2;
  const latency = record.ms > 0 ? Math.min(record.ms / BASELINE_MS, 4) : 1;
  return reliability - latency * 0.5;
}

// Bound both receipt of headers and consumption of the body. An adapter
// which ignores abort still cannot hold the turn past the timer.
async function avaRequest(fetchImpl, url, init, ms, signal) {
  const controller = new AbortController();
  let cancel;
  const cancelled = new Promise(resolve => {
    cancel = () => {
      resolve({ aborted: true });
      controller.abort();
    };
  });
  if (signal?.aborted) return { aborted: true };
  signal?.addEventListener("abort", cancel, { once: true });
  let timer;
  const timeout = new Promise(resolve => {
    timer = setTimeout(() => {
      resolve({ status: 0, timedOut: true });
      controller.abort();
    }, ms);
  });
  async function read() {
    const res = await fetchImpl(url, { ...init, signal: controller.signal, redirect: "error" });
    if (!res.ok) {
      controller.abort();
      return { status: res.status };
    }
    try {
      return { status: res.status, data: await res.json() };
    } catch {
      controller.abort();
      return { status: -1, malformed: true };
    }
  }
  try {
    return await Promise.race([read(), timeout, cancelled]);
  } catch {
    return { status: -1 };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

async function runAva({
  env = {}, fetchImpl = globalThis.fetch, messages = [], circuit = AVA_CIRCUIT,
  timeoutMs = 4000, deadlineMs = 16000, signal, onAttempt, now = Date.now,
}) {
  const clock = typeof now === "function" ? now : () => now;
  const start = clock();
  const remaining = () => deadlineMs - (clock() - start);
  const attempts = [];
  let hops = 0;
  let checkedQuota = false;
  const unavailable = (failure = null) => ({
    reply: signal?.aborted ? "Ava request cancelled." : freeAllowanceMessage(attempts),
    route: { id: null, label: "No free lane", model: null }, mode: "local",
    hops, attempts, ms: clock() - start, fallback: true, cut: false,
    failure: signal?.aborted ? "cancelled" : failure
      || (attempts.some((attempt) => attempt?.status === 429) ? "rate-limited"
        : attempts.length ? "provider-error" : null),
  });
  const key = env.OPENROUTER_API_KEY?.trim();
  if (!key) return unavailable("missing-config");
  if (signal?.aborted) return unavailable("cancelled");
  if (remaining() <= 0) return unavailable("deadline-exceeded");
  // Only a provider-confirmed zero count may be reused on later turns, and
  // only until the 00:00 UTC reset. A transient 429 or probe failure never
  // writes this state, and no paid lane exists on this path to fall back to.
  const confirmedUntil = Number(circuit?.freeQuotaExhaustedUntil) || 0;
  if (confirmedUntil > clock()) {
    const diagnostic = { lane: "openrouter:free-quota", status: DAILY_FREE_QUOTA_STATUS, ms: 0 };
    attempts.push(diagnostic);
    onAttempt?.(diagnostic);
    return unavailable(DAILY_FREE_QUOTA_STATUS);
  }
  if (confirmedUntil) delete circuit.freeQuotaExhaustedUntil;

  // Public catalogue only. Never send credentials or conversation data here.
  const catalog = await avaRequest(fetchImpl, "https://openrouter.ai/api/v1/models",
    { cache: "no-store" }, Math.min(2500, remaining()), signal);
  if (catalog.aborted || signal?.aborted) return unavailable("cancelled");
  if (catalog.timedOut) return unavailable("catalog-timeout");
  if (catalog.malformed) return unavailable("catalog-malformed");
  if (catalog.status < 200 || catalog.status >= 300) return unavailable("catalog-unavailable");
  if (!Array.isArray(catalog.data?.data)) return unavailable("catalog-malformed");
  const rawEntries = catalog.data.data;
  const entries = rawEntries.filter(freeEntry);
  if (rawEntries.length && !entries.length
    && rawEntries.some((entry) => !entry || typeof entry !== "object" || typeof entry.id !== "string")) {
    return unavailable("catalog-malformed");
  }
  const verified = new Set(entries.map(entry => entry.id));
  const provider = PROVIDERS.find(p => p.id === "openrouter");
  const preferredIds = [...provider.models, FREE_ROUTER];
  const entryById = new Map(entries.map(entry => [entry.id, entry]));
  const task = avaTaskFor(messages);
  const preferred = preferredIds.filter((id) => entryById.has(id) && hasTextArchitecture(entryById.get(id)));
  // The public catalogue can rotate faster than our preferred list. Bound
  // replacement requests, not catalogue entries: a cooling model doesn't
  // spend that budget, even if it started cooling during the previous hop.
  const replacements = new Set(entries.filter((entry) => !preferredIds.includes(entry.id)
    && hasAllTextModalities(entry)
  ).map(({id}) => id));
  const candidates = avaRankCandidates([...preferred, ...replacements]
    .map((id, index) => {
      const entry = entryById.get(id);
      return {
        id, index, replacement: replacements.has(id),
        taskScore: avaTaskScore(task, entry),
        observed: avaObservedScore(circuit, "openrouter:" + id),
      };
    }));
  if (!candidates.length) return unavailable("catalog-empty");
  let replacementHops = 0;
  let coolingLanes = 0;
  for (const candidate of candidates) {
    const { id: model, replacement } = candidate;
    if (signal?.aborted || remaining() <= 0 || hops >= preferredIds.length) break;
    if (replacement && replacementHops >= AVA_DISCOVERED_LIMIT) continue;
    const lane = "openrouter:" + model;
    if (coolingFor(circuit, lane, clock())) {
      coolingLanes++;
      // Keep preferred-lane diagnostics without growing the trace with the catalogue.
      if (!replacement) attempts.push({ lane, status: "cooling", ms: 0 });
      continue;
    }
    const budget = remaining();
    if (budget <= 0) break;
    const hopTimeout = Math.min(timeoutMs, budget);
    const started = clock();
    if (replacement) replacementHops++;
    hops++;
    const { data, status: httpStatus, timedOut, aborted } = await avaRequest(fetchImpl, provider.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", ...provider.headers(key) },
      body: JSON.stringify({
        model, messages, temperature: 0.6, max_tokens: 2000,
        provider: { max_price: { prompt: 0, completion: 0, request: 0, image: 0 } },
      }),
    }, hopTimeout, signal);
    if (aborted || signal?.aborted) break;
    const ms = clock() - started;
    const choice = data?.choices?.[0];
    const error = data?.error || choice?.error;
    const status = Number.isInteger(error?.code) ? error.code : httpStatus;
    const complete = !error && choice?.finish_reason === "stop"
      && typeof choice.message?.content === "string" && verified.has(data.model)
      && data.model !== FREE_ROUTER && (model === FREE_ROUTER || data.model === model);
    const reply = complete && scrubReply(replyFrom(data));
    const attempt = { lane, status, ms };
    attempts.push(attempt);
    onAttempt?.(attempt);
    if (reply && remaining() > 0 && !signal?.aborted) {
      if (circuit) delete circuit.freeQuotaExhaustedUntil;
      markSuccess(circuit, lane, clock(), ms);
      return {
        reply, route: { id: lane, label: provider.label, model: data.model, tier: provider.tier },
        mode: "auto-rotate", hops, attempts, ms: clock() - start, fallback: false, cut: false,
        failure: null,
      };
    }
    if (status === 429 && !checkedQuota && !signal?.aborted && remaining() > 150) {
      checkedQuota = true;
      // The spending balance is unrelated to the UTC day's free request limit.
      // Only classify a confirmed zero count; a transient 429 still rotates.
      // https://openrouter.ai/docs/api_reference/limits
      const quotaStart = clock();
      const quota = await avaRequest(fetchImpl, "https://openrouter.ai/api/v1/key", {
        method: "GET",
        headers: { authorization: `Bearer ${key}` },
        cache: "no-store",
      }, Math.min(750, remaining()), signal);
      if (quota.aborted || signal?.aborted) break;
      const left = quota.data?.data?.free_model_daily_requests?.remaining;
      const reset = nextFreeQuotaReset(started);
      // A zero from a request spanning midnight cannot settle the new day.
      if (left === 0 && !quota.data?.error && clock() < reset) {
        if (circuit) circuit.freeQuotaExhaustedUntil = reset;
        const diagnostic = { lane: "openrouter:free-quota", status: DAILY_FREE_QUOTA_STATUS, ms: clock() - quotaStart };
        attempts.push(diagnostic);
        onAttempt?.(diagnostic);
        return unavailable(DAILY_FREE_QUOTA_STATUS);
      }
    }
    // A temporary refusal earns a short cooldown, not a day-removal strike.
    markFailure(circuit, lane, clock(), { status, timedOut, ms, countTowardRemoval: status !== 429 });
    // A timed-out hop that owned the entire deadline ends this turn.
    if (timedOut && hopTimeout === budget) break;
  }
  if (signal?.aborted) return unavailable("cancelled");
  if (remaining() <= 0) return unavailable("deadline-exceeded");
  if (hops === 0 && coolingLanes > 0) return unavailable("all-cooling");
  return unavailable(hops > 0 ? (attempts.some((attempt) => attempt.status === 429) ? "rate-limited" : "provider-error") : null);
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
  if (options.bot === "ava") return runAva(options);
  const {
    messages = [],
    env = {},
    fetchImpl = globalThis.fetch,
    circuit = DEFAULT_CIRCUIT,
    now = Date.now(),
    timeoutMs = LANE_DEADLINE_MS,
    pinned = null,
    fallback = () => "",
    signal = null,
    onAttempt = null,
    // Paid Mode comes from `lib/llm/balance.js`, never from the pool itself: a
    // lane that costs money exists only when the caller has read a funded key.
    paidOn = false,
  } = options;

  const started = Date.now();
  const attempts = [];
  const full = buildPool(env);
  const base = paidOn ? full : full.filter((lane) => !lane.paid);
  const pool = pinned ? base.filter((lane) => lane.id === pinned || lane.model === pinned) : base;
  const cursor = stateOf(circuit).cursor++;

  // The rule, written down once: **the first lane that answers wins.** Lanes
  // are asked in measured-latency order, and a second lane starts HEDGE_MS
  // later without waiting for the first, so a slow-but-up free lane cannot
  // hold the reply behind a faster one. Tier is a preference, not a promise:
  // the fastest lane that answers is the answer.
  const ordered = pinned ? pool : orderPool(pool, cursor, stateOf(circuit).lastOk, stateOf(circuit).stats);

  const queue = [];
  for (const lane of ordered) {
    if (!pinned && coolingFor(circuit, lane.id, now)) {
      attempts.push({ lane: lane.id, status: "cooling", ms: 0 });
      continue;
    }
    // A lane that answered, but at more than twice the median, is not a
    // candidate: waiting on it is the cost Andy saw. It is dropped from the
    // race rather than ranked last, and the health page says `slow`.
    if (!pinned && isSlow(circuit, lane.id, now)) {
      attempts.push({ lane: lane.id, status: "slow", ms: stateOf(circuit).stats?.get(lane.id)?.ms || 0 });
      continue;
    }
    queue.push(lane);
  }

  const inflight = new Map();
  let head = 0;
  let hedgeTimer = null;

  const launch = (lane) => {
    const clock = new AbortController();
    const forward = () => clock.abort();
    if (signal) {
      if (signal.aborted) clock.abort();
      else signal.addEventListener("abort", forward, { once: true });
    }
    const entry = { lane, clock, forward };
    entry.promise = hop(lane, messages, { fetchImpl, timeoutMs, signal: clock.signal }).then((out) => ({ lane, out }));
    inflight.set(lane.id, entry);
    return entry;
  };

  const launchOne = () => {
    if (inflight.size >= HEDGE_MAX || head >= queue.length) return;
    launch(queue[head++]);
  };

  const stopHedge = () => {
    if (hedgeTimer) clearTimeout(hedgeTimer);
    hedgeTimer = null;
  };

  const armHedge = () => {
    stopHedge();
    if (pinned || !inflight.size || head >= queue.length) return;
    hedgeTimer = setTimeout(() => {
      hedgeTimer = null;
      launchOne();
    }, HEDGE_MS);
  };

  launchOne();
  armHedge();

  let winner = null;
  while (inflight.size) {
    const settled = await Promise.race([...inflight.values()].map((entry) => entry.promise));
    const entry = inflight.get(settled.lane.id);
    inflight.delete(settled.lane.id);
    if (entry) entry.clock = entry.clock;
    if (entry && signal) signal.removeEventListener("abort", entry.forward);
    const out = settled.out;
    attempts.push({ lane: settled.lane.id, status: out.status, ms: out.ms, detail: out.detail || null });
    if (onAttempt) onAttempt(attempts[attempts.length - 1]);

    if (out.ok) {
      const reply = scrubReply(out.reply);
      if (!reply) {
        // A model that only said a banned thing did not answer in the sense
        // that matters, so the next lane gets the request.
        attempts[attempts.length - 1].detail = "banned reply";
        markFailure(circuit, settled.lane.id, now, { ms: out.ms });
      } else {
        markSuccess(circuit, settled.lane.id, now, out.ms);
        winner = { lane: settled.lane, reply, cut: Boolean(out.cut) };
        break;
      }
    } else {
      markFailure(circuit, settled.lane.id, now, {
        ms: out.ms,
        status: out.status,
        timedOut: /timed out/i.test(out.detail || ""),
      });
      // "No money" is not a lane problem, it is the account's: it drops every
      // paid lane at once, with no retry.
      if (settled.lane.paid) noteBudgetRefusal(circuit, settled.lane, out.status, now);
    }
    launchOne();
    armHedge();
  }
  stopHedge();

  // Whatever lost the race is abandoned, not awaited: its lane was not wrong,
  // it was slower, and a hedged lane is not marked down for being second.
  for (const entry of inflight.values()) {
    entry.clock.abort();
    if (signal) signal.removeEventListener("abort", entry.forward);
  }
  inflight.clear();

  if (winner) {
    return {
      reply: winner.reply,
      route: { id: winner.lane.id, label: winner.lane.label, model: winner.lane.model, tier: winner.lane.tier },
      mode: pinned ? "pinned" : "auto-rotate",
      hops: attempts.filter((attempt) => attempt.status !== "cooling").length,
      attempts,
      ms: Date.now() - started,
      cut: Boolean(winner.cut),
      fallback: false,
    };
  }

  const question = [...messages].reverse().find((message) => message.role === "user")?.content || "";
  const local = scrubReply(fallback(question)) || "Ask me about the work: production, editing, ops.";
  return {
    reply: local,
    route: { id: "local", label: "Built-in responder", model: "none", tier: 2 },
    mode: "local",
    hops: attempts.filter((attempt) => attempt.status !== "cooling").length,
    attempts,
    ms: Date.now() - started,
    cut: false,
    fallback: true,
  };
}

/**
 * The lanes that may be trusted right now: each one answered on this circuit and
 * is not cooling.
 *
 * This is derived from the hops, never from a flag. The health payload used to
 * count `state === "ready"`, and no lane's state is ever the word "ready" — it is
 * ok, slow, unknown, or the word for why it is out — so the count read 0 while
 * five lanes answered 200, and every reply fell through to the slowest one.
 */
export function readyLanes(providers = []) {
  return providers.filter((lane) => lane.retryInMs === 0 && lane.ok > 0).map((lane) => lane.id);
}

/**
 * `GET /api/llm/health`'s body: every lane that exists, whether it is ready or
 * cooling, and for how long — plus the sponsor the health check is wearing.
 */
export function healthSnapshot(env = {}, circuit = DEFAULT_CIRCUIT, now = Date.now(), money = null) {
  const pool = buildPool(env);
  // A paid lane exists in the pool but is not in play unless the money allows
  // it, and health says which of the two it is.
  const gate = money ? paidMode(env, money) : paidMode(env, null);
  const visible = gate.on ? pool : pool.filter((lane) => !lane.paid);
  const providers = visible.map((lane) => {
    const cooling = coolingFor(circuit, lane.id, now);
    const record = circuit?.stats?.get(lane.id);
    const tried = Boolean(record && (record.ok > 0 || record.fail > 0));
    return {
      id: lane.id,
      label: lane.label,
      model: lane.model,
      tier: lane.tier,
      // One word for why: unknown, ok, slow, timeout, bad-key, missing-model,
      // rate-limit, error, removed. A lane that is out says so, and never says
      // a key.
      //
      // `unknown` is not a courtesy: a cold isolate has not asked this lane, so
      // it does not know. Saying `ok` there is a lie that reads exactly like a
      // healthy lane, which is how a fresh instance ended up trying the 401
      // lane first. Only a lane that answered on this circuit says `ok`.
      state: cooling
        ? record?.reason || "error"
        : !tried
          ? "unknown"
          : isSlow(circuit, lane.id, now)
            ? "slow"
            : "ok",
      retryInMs: cooling || 0,
      // No measurement is not 0 ms: 0 reads as instant, which is the fastest
      // lane in the table.
      ms: tried ? record.ms : null,
      tried,
      // A paid lane is a different promise from a free one, so it is named.
      paid: Boolean(lane.paid),
      streak: record?.streak || 0,
      lastAt: record?.at ? new Date(record.at).toISOString() : null,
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
    // With no key and no local daemon there is no lane at all any more, which is
    // the state the UI calls "free, no keys": zero lanes, one built-in responder.
    keyless: pool.filter((lane) => !lane.keyed).length,
    providers,
    // The count a monitor reads. One source: `readyLanes`, so health and the
    // summary cannot disagree.
    ready: readyLanes(providers),
    // "cooling" is the set of lanes that are out right now, whatever the reason
    // word is: a dead model and a rate-limited lane are both not to be asked.
    cooling: providers.filter((provider) => provider.retryInMs > 0).map((provider) => provider.id),
    active: circuit?.lastOk || null,
    // The money line, in the words a person reads: a real balance, or the
    // honest free tier. Never a claim of a paid lane while Free Mode is on.
    money: money ? moneyLabel(money) : "Free $0 tier",
    // No network, no chip. `AVANTE_ADS_LIVE` is the only switch.
    adsLive: adsLive(env),
    paidMode: { on: gate.on, reason: gate.reason, reserve: gate.reserve },
    paidBlocked: paidBlocked(circuit),
    // R-199: absorbed Freebuff nudge over the free lanes on cooldown.
    nudge: freeLaneNudge(providers),
    // No network, no chip.
    sponsor: adsLive(env) ? pickSponsor("") : null,
    checkedAt: new Date(now).toISOString(),
  };
}
