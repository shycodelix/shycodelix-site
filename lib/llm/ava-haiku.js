/**
 * Ava's one paid lane: Claude Haiku 5.5 on the Claude API, for Telegram only.
 *
 * `/api/chat` is public and takes `bot: "ava"` from anyone, so this lane is
 * never wired there. The webhook calls it after its secret and allowlist checks.
 *
 * It is off until `AVA_HAIKU_ENABLED=true` and `AVA_HAIKU_ANTHROPIC_API_KEY`
 * are both set. The key's workspace must have a monthly spend limit, set in the
 * Claude Console: a key cannot read that limit, so nothing here can check it.
 * The daily allowance per chat is held in memory, so it is only a brake on each
 * warm instance.
 *
 * `null` means "not answered here": the caller goes on to the free lanes.
 */
import Anthropic from "@anthropic-ai/sdk";
import { scrubReply } from "./policy.js";
import { systemFor } from "./prompts.js";
import { lastWholeSentence } from "./router.js";

export const HAIKU_MODEL = "claude-haiku-5-5";
const LANE = "Claude API";
// Thinking counts toward this too, which is why effort is low.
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

async function ask({ env, key, chatId, messages, fetchImpl, now, state, signal, timeoutMs }) {
  if (!takeTurn(state, chatId, dailyLimit(env), now)) return null;
  // Named in full so no other Anthropic variable on the host redirects it, and
  // never retried: the free lanes are the retry.
  const client = new Anthropic({
    apiKey: key, authToken: null, baseURL: "https://api.anthropic.com", fetch: fetchImpl, maxRetries: 0,
  });
  const cap = ({ role, content }) => ({ role, content: content.slice(0, MAX_MESSAGE_CHARS) });
  const system = [systemFor("ava"), ...messages.filter((entry) => entry.role === "system").map((entry) => cap(entry).content)];
  let message;
  try {
    message = await client.messages.create({
      model: HAIKU_MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: "low" },
      system: system.join("\n\n"),
      messages: messages.filter((entry) => entry.role !== "system").map(cap),
    }, { signal, timeout: timeoutMs });
  } catch (error) {
    // A spent limit is a 400, 402 or 429 and a bad key a 401 or 403. Asking
    // again at once fixes none of them.
    if (error instanceof Anthropic.APIError && error.status >= 400 && error.status < 500) {
      state.pausedUntil = now + PAUSE_MS;
    }
    return null;
  }
  // A refusal is an answer. Asking a free model next would route around it.
  if (message.stop_reason === "refusal") return { reply: REFUSAL, lane: LANE, model: HAIKU_MODEL };
  if (message.model !== HAIKU_MODEL || !Array.isArray(message.content)) return null;

  const text = message.content.filter((block) => block.type === "text").map((block) => block.text).join("");
  const cut = message.stop_reason === "max_tokens";
  if (!cut && message.stop_reason !== "end_turn") return null;
  const reply = scrubReply(cut ? lastWholeSentence(text) : text);
  if (!reply) return null;
  return {
    reply: cut ? `${reply}\n(Cut short: ask me to continue.)` : reply,
    lane: LANE, model: HAIKU_MODEL,
  };
}

export async function askHaiku({
  env = {}, chatId, messages = [], fetchImpl = globalThis.fetch, now = Date.now(),
  state = STATE, timeoutMs = 10_000, signal,
}) {
  const key = env.AVA_HAIKU_ANTHROPIC_API_KEY?.trim();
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
      ask({ env, key, chatId: String(chatId), messages, fetchImpl, now, state, signal: clock.signal, timeoutMs }),
      timeout,
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
