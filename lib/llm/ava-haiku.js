/**
 * Ava's one paid lane: Claude Haiku 5.5 through OpenRouter, for Telegram only.
 *
 * `/api/chat` is public and takes `bot: "ava"` from anyone, so this lane is
 * never wired there. The webhook calls it after its secret and allowlist checks.
 *
 * It is off until `AVA_HAIKU_ENABLED=true` and `AVA_HAIKU_OPENROUTER_API_KEY`
 * are both set. The key must carry a monthly credit limit: OpenRouter enforces
 * that limit, so it holds across instances and restarts. The daily allowance
 * per chat is held in memory, so it is only a brake on each warm instance.
 *
 * `null` means "not answered here": the caller goes on to the free lanes.
 */
import { readBalance } from "./balance.js";
import { scrubReply } from "./policy.js";
import { systemFor } from "./prompts.js";
import { lastWholeSentence } from "./router.js";
import { SITE_URL } from "../site/canonical.js";

export const HAIKU_MODEL = "anthropic/claude-haiku-5.5";
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
// Dollars per million tokens. A price rise stops the lane instead of the budget.
const MAX_PRICE = { prompt: 0.1, completion: 0.5 };
const MAX_TOKENS = 2000;
const MAX_MESSAGE_CHARS = 8000;
const DAILY_LIMIT = 40;
const PAUSE_MS = 10 * 60_000;
const CHAT_LIMIT = 256;
const REFUSAL = "I can't help with that one.";

export function createHaikuState() {
  return { used: new Map(), pausedUntil: 0 };
}
const STATE = createHaikuState();

function dailyLimit(env) {
  const value = Number(env.AVA_HAIKU_DAILY_LIMIT || DAILY_LIMIT);
  return Number.isInteger(value) && value >= 0 ? value : DAILY_LIMIT;
}

/** Count this message, or say no. Synchronous, so a burst cannot race past it. */
function takeTurn(state, chatId, limit, now) {
  const day = Math.floor(now / 86_400_000);
  const row = state.used.get(chatId);
  const count = row?.day === day ? row.count : 0;
  if (count >= limit) return false;
  if (!row && state.used.size >= CHAT_LIMIT) state.used.delete(state.used.keys().next().value);
  state.used.set(chatId, { day, count: count + 1 });
  return true;
}

/** OpenRouter uses 403 for a spent budget and for a safety refusal. */
function isRefusal(error, choice) {
  const meta = error?.metadata;
  return choice?.finish_reason === "content_filter" || Array.isArray(meta?.reasons)
    || meta?.error_type === "refusal" || meta?.error_type === "content_policy_violation";
}

async function ask({ env, key, chatId, messages, fetchImpl, now, state, signal }) {
  const balance = await readBalance({ OPENROUTER_API_KEY: key },
    (url, init) => fetchImpl(url, { ...init, signal, redirect: "error" }), now);
  if (signal.aborted || !balance.ok || balance.limit === null || balance.resetAt !== "monthly"
    || !(balance.limitRemaining > 0)) return null;
  if (!takeTurn(state, chatId, dailyLimit(env), now)) return null;

  const res = await fetchImpl(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
      "http-referer": SITE_URL,
      "x-title": "shycodelix OS",
    },
    body: JSON.stringify({
      model: HAIKU_MODEL,
      messages: [{ role: "system", content: systemFor("ava") }, ...messages]
        .map(({ role, content }) => ({ role, content: content.slice(0, MAX_MESSAGE_CHARS) })),
      max_tokens: MAX_TOKENS,
      reasoning: { effort: "low" },
      provider: { max_price: MAX_PRICE },
    }),
    redirect: "error",
    signal,
  });
  const data = await res.json().catch(() => null);
  const choice = data?.choices?.[0];
  const error = data?.error || choice?.error;
  // A refusal is an answer. Asking a free model next would route around it.
  if (isRefusal(error, choice)) return { reply: REFUSAL, lane: "OpenRouter", model: HAIKU_MODEL };
  const status = Number.isInteger(error?.code) ? error.code : res.status;
  if (status === 402 || status === 403) state.pausedUntil = now + PAUSE_MS;
  if (!res.ok || error || !String(data?.model).startsWith(HAIKU_MODEL)) return null;

  const text = typeof choice?.message?.content === "string" ? choice.message.content : "";
  const cut = choice?.finish_reason === "length";
  if (!cut && choice?.finish_reason !== "stop") return null;
  const reply = scrubReply(cut ? lastWholeSentence(text) : text);
  if (!reply) return null;
  return {
    reply: cut ? `${reply}\n(Cut short: ask me to continue.)` : reply,
    lane: "OpenRouter", model: HAIKU_MODEL,
  };
}

export async function askHaiku({
  env = {}, chatId, messages = [], fetchImpl = globalThis.fetch, now = Date.now(),
  state = STATE, timeoutMs = 10_000, signal,
}) {
  const key = env.AVA_HAIKU_OPENROUTER_API_KEY?.trim();
  if (env.AVA_HAIKU_ENABLED !== "true" || !key || now < state.pausedUntil) return null;
  const clock = new AbortController();
  const stop = () => clock.abort();
  signal?.addEventListener("abort", stop, { once: true });
  let timer;
  // The race holds even when a fetch ignores its abort signal.
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => { stop(); resolve(null); }, timeoutMs);
  });
  try {
    return await Promise.race([
      ask({ env, key, chatId: String(chatId), messages, fetchImpl, now, state, signal: clock.signal }),
      timeout,
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
