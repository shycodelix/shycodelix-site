import { courtesyIntent } from "../../packages/avante-engine/src/agent.js";

// Recent, per-chat context for a warm webhook instance. No durable storage.
const MAX_EXCHANGES = 3;
const MAX_CONTEXT_CHARS = 1800;
const MAX_MESSAGE_CHARS = 600;
const HISTORY_TTL_MS = 30 * 60_000;
const LOOKS_LIKE_SECRET = /\b(?:api[_ -]?key|password|webhook[_ -]?secret|access[_ -]?token)\s*[:=]|\bbearer\s+\S{12,}|\b(?:sk-(?:proj-|or-v1-)?|ghp_|github_pat_|xox[baprs]-)\S{12,}/i;

// Share the pure Engine courtesy parser with the presenter and state router.
export const isSocialOnly = (text) => Boolean(courtesyIntent(text).reply);
export const taskWithoutGreeting = (text) => {
  const { intent, reply } = courtesyIntent(text);
  return reply ? text : intent;
};

export const containsLikelySecret = (text)=>LOOKS_LIKE_SECRET.test(text);

export function modelExchange(prompt, reply, now = Date.now()) {
  if (!prompt || !reply || containsLikelySecret(prompt) || containsLikelySecret(reply)) return null;
  return { prompt: prompt.slice(0, MAX_MESSAGE_CHARS), reply: reply.slice(0, MAX_MESSAGE_CHARS), at: now };
}

export function modelHistory(rows, now = Date.now()) {
  let budget = MAX_CONTEXT_CHARS;
  const history = [];
  for (const row of rows.slice().reverse()) {
    const pair = row.exchange;
    if (!pair || now - pair.at > HISTORY_TTL_MS) continue;
    const length = pair.prompt.length + pair.reply.length;
    if (history.length >= MAX_EXCHANGES * 2 || length > budget) break;
    budget -= length;
    history.unshift({ role: "user", content: pair.prompt }, { role: "assistant", content: pair.reply });
  }
  return history;
}
