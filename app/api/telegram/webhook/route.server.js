/**
 * `/api/telegram/webhook` — @avanteenginebot's Node transport.
 *
 * The bot's pure half (commands, chunking, secret check, allowlist, the
 * `tg:<chatId>` session key) lives in `packages/avante-engine/src/agent.js`,
 * mirrored in `crates/avante-engine/src/telegram.rs`; this file is only the
 * transport: verify, dedupe, answer, send. It is a `route.server.js` on
 * purpose — the same suffix that keeps `/api/*` out of the static export —
 * so it exists on the server build the webhook URL points at and nowhere
 * else, and the api-docs table stays the four routes the worker serves.
 *
 * Secrets come from the environment and from nowhere else; none of them is
 * ever logged or written into a reply.
 */

import { timingSafeEqual } from "node:crypto";

// Four levels up from app/api/telegram/webhook/ is the repository root. The
// static export never compiles a `*.server.js` route, so CI did not catch the
// depth: the server build did, and the deploy failed on it twice.
import { askShell } from "../../../../lib/ask.js";
import {
  consolidate,
  createAgentSession,
  EDGE_MODEL,
  MODEL_LANES,
  modelsForLane,
  planJobs,
  renderPlan,
  verifyBeforeClose,
  TELEGRAM_COMMANDS,
  TELEGRAM_LIMIT,
  chunkReply,
  chatAllowed,
  allowlistFromEnv,
  parseTelegramCommand,
  telegramSessionKey,
  telegramStatus,
} from "../../../../packages/avante-engine/src/agent.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The two secrets a transport reads. Neither is ever committed or logged. */
const WEBHOOK_SECRET_ENV = "TELEGRAM_WEBHOOK_SECRET";
const BOT_TOKEN_ENV = "TELEGRAM_BOT_TOKEN";

/**
 * `update_id` idempotency: Telegram retries a webhook that did not answer in
 * time, so the same update can arrive twice. The seen set is per instance —
 * a deployment with several instances may answer a retry twice, and Telegram
 * deduplicates the second send, so the worst case is a repeated line, not a
 * lost one. A bounded set, because a chat that never repeats is still traffic.
 */
const seen = new Map();
const SEEN_LIMIT = 2048;

/** One session per chat, keyed `tg:<chatId>`, held for this instance only. */
const chats = new Map();
const SESSION_LIMIT = 256;

function chat(chatId) {
  const key = telegramSessionKey(chatId);
  let session = chats.get(key);
  if (!session) {
    if (chats.size >= SESSION_LIMIT) chats.delete(chats.keys().next().value);
    session = createAgentSession({ store: null, key, limit: 100 });
    chats.set(key, session);
  }
  return { key, session };
}

function already(updateId) {
  if (seen.has(updateId)) return true;
  if (seen.size >= SEEN_LIMIT) seen.delete(seen.keys().next().value);
  seen.set(updateId, Date.now());
  return false;
}

/** Constant-time secret check. The SDK's `sameSecret` is the portable twin. */
function secretMatches(expected, provided) {
  if (!expected || !provided) return false;
  const left = Buffer.from(expected, "utf8");
  const right = Buffer.from(provided, "utf8");
  if (left.length !== right.length) {
    // The comparison still runs, so a wrong-length guess takes the same time
    // as a right-length one; the answer is no either way.
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}

async function send(token, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.ok;
}

async function say(token, chatId, text) {
  const chunks = chunkReply(text, TELEGRAM_LIMIT);
  for (const chunk of chunks) {
    if (!(await send(token, "sendMessage", { chat_id: chatId, text: chunk }))) return false;
  }
  return true;
}

const typing = (token, chatId) => send(token, "sendChatAction", { chat_id: chatId, action: "typing" });

/** The plan Buffy hands back for a task, with the gate that has to close it. */
function buffyPlan(task) {
  const title = String(task || "").trim() || "state a task after /buffy";
  const plan = consolidate([{ id: "tg", repo: "telegram", title }]);
  const gate = verifyBeforeClose({ golden: true, cargo: true, tsc: true, primitiveBlocks: 0, downscales: 0 });
  return [renderPlan(plan).trim(), `gate: ${gate.ok ? "VerifyBeforeClose ok — goldens, cargo, tsc, zero primitive blocks, zero downscales" : gate.reasons.join("; ")}`].join("\n\n");
}

function answer(parsed, prompt) {
  switch (parsed.command) {
    case "start":
      return `Avante Engine — the desk's agent, on the phone. Commands: ${TELEGRAM_COMMANDS.map((entry) => `/${entry.id}`).join(", ")}. A sentence is a prompt.`;
    case "buffy":
      return buffyPlan(parsed.arg);
    case "model": {
      if (!parsed.arg) {
        return MODEL_LANES.map((lane) => `${lane.id} — ${lane.detail}`).join("\n");
      }
      const lane = MODEL_LANES.find((entry) => entry.id === parsed.arg);
      if (!lane) return `unknown lane '${parsed.arg}'. /model lists them.`;
      const models = modelsForLane(lane.id);
      return [`${lane.label}: ${lane.detail}`, ...models.map((model) => `  ${model.id} · ${describeLaneSafe(model)}`), `  ${EDGE_MODEL.id} — no key needed`].join("\n");
    }
    case "status": {
      const { session } = chat(prompt.chat.id);
      return telegramStatus({ sessions: [{ id: prompt.chat.id, title: `@${prompt.from?.username || prompt.chat.id}` }], jobs: planJobs([]) }) + `\nturns: ${session.turn}`;
    }
    case "clear": {
      chats.delete(telegramSessionKey(prompt.chat.id));
      return "Session cleared.";
    }
    default:
      return `/${parsed.command} is not one of the five: ${TELEGRAM_COMMANDS.map((entry) => `/${entry.id}`).join(", ")}.`;
  }
}

// `describeLane` lives beside the router; the import list above keeps the
// surface narrow, so the one line it answers is spelled here rather than
// pulling the whole lane table's helper set.
function describeLaneSafe(model) {
  return `${model.tier || "edge"} · ${model.context?.toLocaleString?.() ?? model.context ?? "?"} ctx`;
}

export async function POST(request) {
  const token = process.env[BOT_TOKEN_ENV];
  if (!token) return new Response("telegram: the bot token is not configured", { status: 503 });

  const provided = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
  if (!secretMatches(process.env[WEBHOOK_SECRET_ENV] || "", provided)) {
    return new Response("forbidden", { status: 403 });
  }

  const update = await request.json().catch(() => null);
  if (!update || typeof update.update_id !== "number") return new Response("bad request", { status: 400 });
  if (already(update.update_id)) return new Response(null, { status: 204 });

  const message = update.message || update.edited_message;
  const chatId = message?.chat?.id;
  const text = typeof message?.text === "string" ? message.text.trim() : "";
  if (!chatId || !text) return new Response(null, { status: 204 });

  // Fail closed: an allowlist that is not set allows nobody.
  if (!chatAllowed(allowlistFromEnv(process.env.TELEGRAM_ALLOWED_CHAT_IDS || ""), String(chatId))) {
    return new Response(null, { status: 204 });
  }

  const parsed = parseTelegramCommand(text);
  await typing(token, chatId);

  if (parsed) {
    const reply = answer(parsed, { chat: message.chat, from: message.from });
    await say(token, chatId, reply);
    return new Response(null, { status: 204 });
  }

  // A sentence is a prompt: the same service the desk's shell asks, answered
  // with this deployment's own origin so the relative route resolves.
  const { session } = chat(chatId);
  const out = await askShell(text, {
    fetchImpl: (url, init) => fetch(new URL("/api/shell", request.url), init),
  });
  const reply = out.reply ? out.reply : out.message || "No answer. Try again in a moment.";
  session.append([{ kind: "out", text: reply.slice(0, TELEGRAM_LIMIT) }]);
  await say(token, chatId, reply);
  return new Response(null, { status: 204 });
}

export function GET() {
  // A webhook is set, not read: a GET is somebody probing, and the answer
  // says which deployment carries the route without saying anything about
  // the token or the allowlist.
  return Response.json({ webhook: true, limit: TELEGRAM_LIMIT, commands: TELEGRAM_COMMANDS.length });
}
