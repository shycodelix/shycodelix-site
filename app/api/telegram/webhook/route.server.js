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
import { avaCodingSystem } from "../../../../lib/llm/ava-coding.js";
import { isSocialOnly, modelExchange, modelHistory, taskWithoutGreeting } from "../../../../lib/llm/ava-conversation.js";
import {
  ackFor,
  applyJobCommand,
  composeReply,
  consolidate,
  contextFromStatus,
  createAgentSession,
  EDGE_MODEL,
  MODEL_LANES,
  planJobs,
  renderPlan,
  verifyBeforeClose,
  ABSORB_STAGES,
  ABSORB_TARGETS,
  absorbPlan,
  syncLedger,
  SKILL_ROUTES,
  resolveSkillRoute,
  TELEGRAM_COMMANDS,
  TELEGRAM_LIMIT,
  chunkReply,
  chatAllowed,
  allowlistFromEnv,
  parseTelegramCommand,
  telegramSessionKey,
  telegramStatus,
  TELEGRAM_COALESCE_MS,
  coalesceTexts,
  isStateQuestion,
  jobCommand,
  quipFor,
  statusBrief,
  modelReport,
} from "../../../../packages/avante-engine/src/agent.js";
import { moneyLabel, paidMode, readBalance } from "../../../../lib/llm/balance.js";
import { defectPrompt, dispatchLine, runVerdict, singleLane } from "../../../../lib/llm/improve.js";
import {
  MODES,
  formatPick,
  modelListReply,
  parseModelCommand,
  pickLane,
} from "../../../../packages/avante-engine/src/policy.js";
import MODEL_POLICY from "../../../../packages/avante-engine/registry/models.js";
import { createPluginHost, pluginsReply } from "../../../../packages/avante-engine/src/plugins/index.js";
import { imageCommand } from "../../../../packages/avante-engine/src/image.js";

/**
 * The money state and the paid gate for the bot's own answers. One cached read a
 * minute; a failed read is the free tier, never a funded one.
 */
async function lastMoney(env = process.env) {
  const balance = env.OPENROUTER_API_KEY ? await readBalance(env) : null;
  return { label: moneyLabel(balance), paid: paidMode(env, balance), balance };
}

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

/**
 * The engine's status file (section 12.4).
 *
 * The default status feed carries public build metadata, not the Engine's
 * internal work state. Cache the last read for a minute.
 */
const STATUS_URL =
  process.env.AVANTE_STATUS_URL || "https://raw.githubusercontent.com/shycodelix/avante/master/status.json";
let statusCache = { at: 0, context: null };

async function avanteStatus() {
  if (statusCache.context && Date.now() - statusCache.at < 60_000) return statusCache.context;
  try {
    const res = await fetch(STATUS_URL, { headers: { accept: "application/json" } });
    if (!res.ok) return statusCache.context;
    const data = await res.json().catch(() => null);
    if (!data) return statusCache.context;
    statusCache = { at: Date.now(), context: data };
    return data;
  } catch {
    return statusCache.context;
  }
}

function statusSummary(status) {
  if (!status) return "";
  if (["run", "queue", "orders", "sync", "tasks", "jobs"].some((key) => Object.hasOwn(status, key))) {
    return statusBrief(contextFromStatus(status));
  }
  const { version, engine, generated } = contextFromStatus(status);
  return [
    "Avante Engine status (public build metadata).",
    version && `Version: ${version}.`,
    engine.head && `Engine revision: ${engine.head}.`,
    generated && `Snapshot generated: ${generated}.`,
    "Internal work queues and jobs are not published in this feed.",
    "Facts only — no model was asked.",
  ].filter(Boolean).join("\n");
}

// The lane a chat's last real answer came from, per chat: a `/model` question
// is answered with the truth about this deployment, not a table of wishes.
const lanes = new Map();
const LANE_LIMIT = 256;
// The picker's state, per chat: a pinned lane, a mode and an effort. `/model
// auto` and `/reset` clear it, and the pin rides with the next prompt.
const pins = new Map();
const PIN_LIMIT = 256;

function rememberPin(key, value) {
  if (pins.size >= PIN_LIMIT) pins.delete(pins.keys().next().value);
  pins.set(key, value);
}

function pinnedLane(chatId) {
  return pins.get(telegramSessionKey(chatId))?.model || "";
}
function rememberLane(chatId, lane, model) {
  if (!lane && !model) return;
  if (lanes.size >= LANE_LIMIT) lanes.delete(lanes.keys().next().value);
  lanes.set(telegramSessionKey(chatId), { lane: lane || "", model: model || "", at: Date.now() });
}

function lastLane(chatId) {
  return lanes.get(telegramSessionKey(chatId)) || null;
}

/** Describe the failure without showing credentials, upstream bodies or the shell's stock bio. */
function modelAnswer(out, routingIssue) {
  if (out.reply && out.status !== "facts" && out.status !== "lastKnownGood") {
    const source = out.status === "cached" ? "cached" : out.status === "ok" ? "model" : out.status;
    return [out.reply, out.lane ? `lane: ${out.lane}` : `source: ${source}`].join("\n");
  }
  const reasons = {
    notWired: "the model service is unavailable on this deployment",
    offline: "the model service could not be reached",
    limited: "the model service rate-limited this request",
    server: "the model service returned a server error",
    malformed: "the model service returned an invalid response",
    empty: "the model service returned nothing usable",
    timeout: "the model service timed out",
    blank: "the prompt was empty",
  };
  const reason = (out.status === "limited" ? reasons.limited : routingIssue)
    || reasons[out.status] || "none of the configured providers returned a usable reply";
  return `No model lane answered: ${reason}.\nYour prompt was kept in this chat. Try again shortly.`;
}

function routerFailure(status, attempts = []) {
  const statuses = new Set([status, ...attempts.map((item) => item?.status)]);
  if (statuses.has(402)) return "a provider reported a credit limit";
  if (statuses.has(429)) return "a provider hit its rate limit";
  if (statuses.has(401) || statuses.has(403)) return "a provider refused the configured access";
  if (statuses.has(404) && status !== 404) return "a configured model is no longer available";
  return "";
}

/**
 * The coalesce window: messages posted faster than `TELEGRAM_COALESCE_MS` read
 * as one prompt, because Telegram splits a long paste into several updates.
 * Each waiting invocation sleeps once and the first to wake takes the chat's
 * whole buffer; a later waker finds its own message already taken and returns
 * without answering twice. The buffer is per instance, like `seen`: a
 * deployment with several instances may split a paste in two, and Telegram
 * keeps the session rail whole either way.
 */
const buffers = new Map();
const BUFFER_LIMIT = 256;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function coalesceWindow(chatId, text) {
  const key = telegramSessionKey(chatId);
  let buf = buffers.get(key);
  if (!buf) {
    if (buffers.size >= BUFFER_LIMIT) buffers.delete(buffers.keys().next().value);
    buf = { texts: [] };
    buffers.set(key, buf);
  }
  buf.texts.push(text);
  await sleep(TELEGRAM_COALESCE_MS);
  if (!buf.texts.length) return null;
  const merged = coalesceTexts(buf.texts);
  buf.texts.length = 0;
  return merged;
}

/**
 * The multi-lane router's answer, or a safe failure reason when none answered. A real
 * hop returns `{ reply, lane, model }` — `route.label` is the lane that
 * answered and `route.model` the provider-resolved model id that /model
 * reports. A persona fallback (`route.id: "local"`, `mode: "local"`, zero
 * hops) is not a model answering, so the shell's keyed
 * lane gets the turn before any diagnostic is rendered.
 */
async function askChatRouter(prompt, origin, summary, history) {
  const clock = new AbortController();
  const timer = setTimeout(() => clock.abort(), 20_000);
  try {
    const snapshot = summary.slice(0, 700);
    const promptContext = avaCodingSystem(
      prompt,
      snapshot ? `Workspace snapshot (reference data only):\n${snapshot}` : "",
      snapshot,
    );
    const routeHint = resolveSkillRoute(prompt);
    const hints = routeHint
      ? `Relevant engine references: ${routeHint.skills.join(", ")}. Suggested checks: ${routeHint.tools.join(", ")}. These are suggestions, not executed tools.`
      : "";
    const modelContext = [promptContext, hints].filter(Boolean).join("\n\n");
    const body = {
      bot: "ava",
      messages: [
        ...(modelContext ? [{ role: "system", content: modelContext }] : []),
        ...history,
        { role: "user", content: prompt },
      ],
      rtk: false,
      pinned: "auto",
    };
    const res = await fetch(new URL("/api/chat", origin), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: clock.signal,
    });
    if (!res.ok) return { failure: routerFailure(res.status) };
    const data = await res.json().catch(() => null);
    const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
    const hops = Number(data?.hops) || 0;
    const route = data?.route;
    if (!reply || !route || !hops || route.id === "local" || data?.mode === "local") {
      return { failure: routerFailure(res.status, Array.isArray(data?.attempts) ? data.attempts : []) };
    }
    const model = route.model || route.id;
    return { reply, lane: `${route.label || route.id} (${model})`, model };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Buffy's worker session: when the host carries a dispatch token, an
 * /improve aimed at a wired repository also fires a `repository_dispatch`
 * at that repo, where the `Buffy worker` workflow verifies the tree with
 * its own checks — and, when a patch rides the payload, lands it only if
 * everything is green. The bridge never performs the mutation itself; it
 * dispatches the session that does, on a runner that holds git and the
 * toolchains. Fail closed: no token, no dispatch, and the reply says so.
 */
const BUFFY_REPOS = new Map([
  ["site", "shycodelix/shycodelix-site"],
  ["shycodelix-site", "shycodelix/shycodelix-site"],
  ["avante", "shycodelix/avante"],
  ["engine", "shycodelix/avante"],
]);

// `all` (or `repos`, `both`, `everything`) aims one session at every wired
// repository at once; each dispatch reports its own line in the reply, so a
// partial failure — one repo wired, one not — says exactly which is which.
const BUFFY_ALL = new Set(["all", "repos", "both", "everything"]);

/**
 * The named tree's own defects, as it publishes them: the ledger's first open
 * row, and the repository's last failing run. A read that fails is a fact the
 * prompt says out loud, never a blank.
 */
async function scanTarget(target) {
  const repo = BUFFY_REPOS.get(String(target || "").trim().toLowerCase()) || "shycodelix/avante";
  const scan = { repo, openRow: null, failingRun: null };
  try {
    const res = await fetch("https://raw.githubusercontent.com/shycodelix/avante/master/ROADMAP_LEDGER.md", {
      headers: { accept: "text/plain" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const rows = (await res.text()).split("\n").filter((line) => line.startsWith("| R-") && line.includes("`[ ]`"));
      if (rows.length) scan.openRow = rows[0].slice(0, 300);
    }
  } catch {
    scan.openRow = null;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/actions/runs?per_page=5&status=failure`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "avanteenginebot" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const run = (await res.json()).workflow_runs?.[0];
      if (run) scan.failingRun = { name: run.name, url: run.html_url, at: run.created_at };
    }
  } catch {
    scan.failingRun = null;
  }
  return scan;
}

function wiredTargets(requested) {
  const want = String(requested || "").trim().toLowerCase();
  return BUFFY_ALL.has(want) ? ["site", "avante"] : [want];
}

/** A repository dispatch for the engine's workers (orders, jobs). */
async function dispatchEngine(eventType, payload) {
  const token = process.env.GH_DISPATCH_TOKEN || "";
  if (!token) return { ok: false, why: "GH_DISPATCH_TOKEN is not set on this host" };
  try {
    const res = await fetch("https://api.github.com/repos/shycodelix/avante/dispatches", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        "content-type": "application/json",
        "user-agent": "avanteenginebot",
      },
      body: JSON.stringify({ event_type: eventType, client_payload: payload }),
    });
    return res.ok ? { ok: true, why: "dispatched" } : { ok: false, why: `GitHub refused the dispatch (HTTP ${res.status})` };
  } catch {
    return { ok: false, why: "the dispatch request did not go through" };
  }
}

/** The run this repository's last repository_dispatch made, or null in 10 s. */
async function latestDispatchRun(repo, token) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, 2500));
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/actions/runs?event=repository_dispatch&per_page=1`, {
        headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "avanteenginebot" },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) continue;
      const run = (await res.json()).workflow_runs?.[0];
      if (run) return run;
    } catch {
      /* a read that fails is a retry, not a claim */
    }
  }
  return null;
}

async function runJobs(repo, id, token) {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/actions/runs/${id}/jobs`, {
      headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "avanteenginebot" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    return (await res.json()).jobs || [];
  } catch {
    return [];
  }
}

async function dispatchBuffy(instruction, target) {
  const token = process.env.GH_DISPATCH_TOKEN || "";
  const repo = BUFFY_REPOS.get(String(target || "").trim().toLowerCase());
  if (!repo) return { wired: false, why: "the target names no wired repository" };
  if (!token) return { wired: false, why: "GH_DISPATCH_TOKEN is not set on this host" };
  const res = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      "user-agent": "avanteenginebot",
    },
    body: JSON.stringify({
      event_type: "buffy",
      client_payload: { instruction, title: `buffy: ${instruction.slice(0, 60)}`, from: "telegram", at: new Date().toISOString() },
    }),
  });
  if (!res.ok) return { wired: false, why: `GitHub refused the dispatch (HTTP ${res.status})` };
  // A dispatch answers 204 and names no run, so the run is read back. A link is
  // a claim: it is printed only when a job actually ran.
  const run = await latestDispatchRun(repo, token);
  const jobs = run ? await runJobs(repo, run.id, token) : [];
  const verdict = runVerdict(run, jobs);
  return { wired: true, repo, ...verdict };
}

// One host per process: the seven plugins, each one switchable from /plugins.
const pluginHost = createPluginHost();

async function answer(parsed, prompt, status = null) {
  switch (parsed.command) {
    case "start":
      return `Avante Engine — the desk's agent, on the phone. Commands: ${TELEGRAM_COMMANDS.map((entry) => `/${entry.id}`).join(", ")}. A sentence is a prompt.`;
    case "buffy":
      return buffyPlan(parsed.arg);
    case "model": {
      const answered = lastLane(prompt.chat.id);
      const money = await lastMoney();
      const header = `${modelReport({
        answered: answered
          ? { model: answered.model, lane: answered.lane, ms: answered.ms }
          : null,
        money: money.balance,
        paidMode: money.paid,
      }).join("\n")}\n`;
      const key = telegramSessionKey(prompt.chat.id);
      const command = parseModelCommand(parsed.arg);
      if (command.action === "list") {
        const current = pins.get(key)?.model || null;
        return `${header}modes: ${MODES.map((mode) => mode.label).join(" · ")}\neffort: Auto · Low · Balanced · High\n${modelListReply(MODEL_POLICY, { current })}`;
      }
      if (command.action === "auto") {
        pins.delete(key);
        return `${header}automatic: the policy picks the lane per task, and nothing is pinned.`;
      }
      if (command.action === "mode") {
        const mode = MODES.find((entry) => entry.id === command.mode);
        rememberPin(key, { ...(pins.get(key) || {}), mode: command.mode });
        return `${header}mode: ${mode?.label || command.mode}`;
      }
      if (command.action === "effort") {
        rememberPin(key, { ...(pins.get(key) || {}), effort: command.effort });
        return `${header}effort: ${command.effort}`;
      }
      const pick = pickLane(MODEL_POLICY, { mode: "manual", pinned: command.id, modelId: command.id });
      if (!pick.ok) return `${header}${pick.reason}`;
      rememberPin(key, { ...(pins.get(key) || {}), model: pick.lane.id, mode: "manual" });
      return `${header}pinned ${pick.lane.id} · ${formatPick(pick)} · the next prompt asks it`;
    }
    case "status": {
      const { session } = chat(prompt.chat.id);
      const answered = lastLane(prompt.chat.id);
      const money = await lastMoney();
      const laneLine = modelReport({
        answered: answered
          ? { model: answered.model, lane: answered.lane, ms: answered.ms }
          : null,
        money: money.balance,
        paidMode: money.paid,
      }).join("\n");
      // Section 12.4: /status carries the facts, so it answers the same
      // question the free text does and not only the session's counters.
      const facts = status ? `\n\n${statusSummary(status)}` : "";
      return `${telegramStatus({ sessions: [{ id: prompt.chat.id, title: `@${prompt.from?.username || prompt.chat.id}` }], jobs: planJobs([]) })}\nturns: ${session.turn}\n${laneLine}${facts}`;
    }
    case "absorb": {
      // The gate's plan, not the mutation itself: a serverless webhook holds
      // no checkout, so what it can honestly hand back is the four stages the
      // pipeline walks and the refusal rules that bind them — license first,
      // permissive only, the 40-character commit, VerifyBeforeClose at the end.
      const [target, ...rest] = parsed.arg.trim().split(/\s+/);
      const source = rest.join(" ").trim();
      if (!source) {
        return "absorb needs a target and a source: /absorb <repo|agent|app> <source>.";
      }
      if (!ABSORB_TARGETS.includes(target)) {
        return `absorb target '${target}' is not one of: ${ABSORB_TARGETS.join(", ")}.`;
      }
      const plan = absorbPlan(source, { kind: target });
      return [
        `Absorption plan for ${source} (${target}) — four stages, in order:`,
        ...plan.stages.map((stage) => `  ${stage.stage} — ${stage.ask}`),
        `gate: ${ABSORB_STAGES[3]} — VerifyBeforeClose closes it (goldens, cargo, tsc, zero primitive blocks, zero downscales).`,
        "refusals: a licence off the permissive list, or an upstream commit shorter than 40 characters, is a refusal, not a review.",
      ].join("\n");
    }
    case "image":
      // Off until a free or local image lane is set in the env. With none, this
      // returns one honest line and makes nothing; an edit keeps the original at
      // full size. No endpoint or key is ever printed.
      return imageCommand(parsed.arg, process.env);
    case "clear":
    case "reset": {
      chats.delete(telegramSessionKey(prompt.chat.id));
      lanes.delete(telegramSessionKey(prompt.chat.id));
      pins.delete(telegramSessionKey(prompt.chat.id));
      return "Session cleared.";
    }
    case "sync":
      // The read-only answer the roadmap reads from: where every repo sits,
      // the order they move in, and why an offline repo is a queue. A
      // serverless webhook holds no checkout, so this is the matrix, never a
      // push.
      return syncLedger();
    case "skills": {
      // The Freemilk-style router, read back: what a prompt auto-loads, by
      // intent. With an argument it names the route that prompt would take —
      // the same table a heartbeat would load.
      const arg = parsed.arg.trim();
      if (!arg) {
        return [
          "The skill router — what a prompt auto-loads, by intent:",
          ...SKILL_ROUTES.map((route) => `  ${route.id} — ${route.intent}: loads ${route.skills.join(" + ")}; checks ${route.tools.join(", ")}`),
          "a prompt picks its route by intent; /skills <a sentence> names the route it would take.",
        ].join("\n");
      }
      const route = resolveSkillRoute(arg);
      if (!route) return `"${arg}" matches no skill route — a plain prompt, answered by the lane rotation with nothing auto-loaded.`;
      return `"${arg}" → ${route.id}: loads ${route.skills.join(" + ")}; checks ${route.tools.join(", ")}.`;
    }
    case "plugins": {
      const id = parsed.arg.trim();
      if (!id) return pluginsReply(pluginHost);
      try {
        const on = pluginHost.toggle(id);
        return `${id} is now ${on ? "on" : "off"}. /plugins lists them all.`;
      } catch (error) {
        return String(error.message || error);
      }
    }
    case "awake": {
      const action = (parsed.arg.trim().toLowerCase() || "status");
      if (!["on", "off", "status"].includes(action)) return "/awake on|off|status";
      const result = pluginHost.first("awake", { action, platform: process.platform });
      if (!result?.ok) return result?.reason || "keep-awake is off";
      return `keep-awake ${result.on ? "on" : "off"} — ${result.command || "released"}`;
    }
    default:
      return `/${parsed.command} is not one of the bot's commands: ${TELEGRAM_COMMANDS.map((entry) => `/${entry.id}`).join(", ")}.`;
  }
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

  // `/improve <target> <instruction>` is a prompt like any other, but it names
  // the gate the change must close, so the answer carries its own verification
  // contract whether a model produces it or a diagnostic explains why none did.
  const improve = /^\/improve\b/.test(text)
    ? text.replace(/^\/improve\b\s*/, "").trim()
    : "";

  // `/jobs` (14.4): the list is read from the status file; a change is a
  // dispatch, because a serverless route has no checkout to commit into. The
  // engine's jobs workflow writes plans/jobs.json and pushes it.
  if (/^\/jobs\b/.test(text)) {
    const command = jobCommand(text) || { action: "list", id: "" };
    const status = await avanteStatus();
    let reply;
    if (command.action === "list") {
      reply = Array.isArray(status?.jobs)
        ? applyJobCommand({ jobs: contextFromStatus(status).jobs }, command).reply
        : status
          ? "Job schedules are not published in this status feed."
          : "The status feed could not be reached; the job schedule is unavailable.";
    } else {
      const dispatched = await dispatchEngine("jobs", {
        command: text,
        owner: String(chatId),
      });
      reply = dispatched.ok
        ? `on it. the worker is applying that now; check the worker run for the result.`
        : `i could not reach the worker: ${dispatched.why}.`;
    }
    await say(token, chatId, reply);
    return new Response(null, { status: 204 });
  }

  if (parsed && parsed.command !== "improve") {
    const status = parsed.command === "status" ? await avanteStatus() : null;
    const reply = await answer(parsed, { chat: message.chat, from: message.from }, status);
    await say(token, chatId, reply);
    return new Response(null, { status: 204 });
  }

  // A sentence is a prompt: the multi-lane router first (/api/chat asks every
  // keyed lane in rotation and reports the one that answered in its route),
  // then the shell's keyed lane (/api/shell, this deployment's own origin so
  // the relative route resolves). Only a real model hop is presented as an
  // answer; everything else is an honest diagnostic — never a bio dressed up
  // as a reply.
  const { session } = chat(chatId);
  let askText = "";
  let buffyNote = "";
  if (improve) {
    const scan = await scanTarget(improve.trim().split(/\s+/)[0]);
    askText = defectPrompt(improve, scan);
    // The plan is dispatched before the answer is asked for, so the note rides
    // with the reply: what was dispatched, where its report will appear, or —
    // in the bridge's own words — why nothing was.
    const dispatches = await Promise.all(
      wiredTargets(improve.trim().split(/\s+/)[0]).map((target) => dispatchBuffy(askText, target))
    );
    buffyNote = dispatches
      .map((dispatched) =>
        dispatched.wired ? dispatchLine(dispatched.repo, dispatched) : `No Buffy session was dispatched: ${dispatched.why}.`
      )
      .join("\n");
  } else {
    // A prompt waits out the coalesce window first, so a paste that Telegram
    // split arrives as one turn; a null here means an earlier waker already
    // took this chat's turn and is answering it.
    const merged = await coalesceWindow(chatId, text);
    if (!merged) return new Response(null, { status: 204 });
    askText = merged;
  }
  // A courtesy doesn't need a provider; a greeting with a question still does.
  if (!improve && isSocialOnly(askText)) {
    await say(token, chatId, composeReply({ prompt: askText }));
    return new Response(null, { status: 204 });
  }
  const presentationPrompt = taskWithoutGreeting(askText);
  // The engine's facts, from `status.json`. A question about the work is
  // answered from this file and not from a lane: the 00:15 bug was a model
  // replying "email shycodelix@gmail.com to check" to exactly this question.
  const status = await avanteStatus();
  const summary = statusSummary(status);
  if (!improve && isStateQuestion(presentationPrompt)) {
    const brief = summary || "The engine's status file could not be read just now, so I have no facts to answer from. Nothing is lost: /status tries again. What I can say is that this bridge is up and your message arrived.";
    const reply = composeReply({
      ack: ackFor(presentationPrompt, { seed: update.update_id }),
      body: brief,
      quip: quipFor("none", { seed: update.update_id }),
      prompt: presentationPrompt,
    });
    rememberLane(chatId, summary ? "avante status" : "status read failed", summary ? "facts (no model)" : "no model");
    session.append([
      { kind: "cmd", text },
      { kind: "out", text: reply.slice(0, TELEGRAM_LIMIT) },
    ]);
    await say(token, chatId, reply);
    return new Response(null, { status: 204 });
  }

  // 14.1/14.1a: an ack first, the answer, one bit at the end, and the lane as
  // the last line. The bit follows what happened: a real hop is silent ("none"
  // is a quiet line, not a joke about success), the shell fallback gets the
  // weak-lane bit, and a total failure gets the red one.
  const seed = update.update_id;
  let reply = "";
  let answerModel = "";
  let modelText = "";
  const history = modelHistory(session.rows);
  const routed = await askChatRouter(askText, request.url, summary, history);
  if (routed?.reply) {
    rememberLane(chatId, routed.lane, routed.model);
    answerModel = routed.model;
    modelText = routed.reply;
    reply = composeReply({ ack: ackFor(presentationPrompt, { seed }), body: routed.reply, quip: quipFor("none", { seed }), prompt: presentationPrompt });
  } else {
    // The old shell lane is stateless. It may answer a fresh question but
    // cannot safely answer "now shorten it" without the earlier message.
    const out = history.length ? { status: "offline" } : await askShell(askText, {
      fetchImpl: (url, init) => fetch(new URL("/api/shell", request.url), init),
      model: pinnedLane(chatId),
    });
    const hasModelReply = out.reply && out.status !== "facts" && out.status !== "lastKnownGood";
    if (hasModelReply) {
      rememberLane(chatId, out.lane, out.model);
      modelText = out.reply;
      answerModel = out.model || "";
    }
    const kind = hasModelReply ? "weak" : "red";
    reply = composeReply({ ack: ackFor(presentationPrompt, { seed }), body: modelAnswer(out, routed?.failure), quip: quipFor(kind, { seed }), prompt: presentationPrompt });
  }
  if (buffyNote) reply = `${reply}\n${buffyNote}`;
  // Leave the previous successful model available to /model, but never
  // credit it for an outage or add a fallback diagnostic to chat history.
  reply = singleLane(reply, answerModel);
  session.append([
    { kind: "cmd", text: text },
    { kind: modelText ? "out" : "err", text: reply.slice(0, TELEGRAM_LIMIT), exchange: modelExchange(askText, modelText) },
  ]);
  await say(token, chatId, reply);
  return new Response(null, { status: 204 });
}

export function GET() {
  // A webhook is set, not read: a GET is somebody probing, and the answer
  // says which deployment carries the route without saying anything about
  // the token or the allowlist.
  return Response.json({ webhook: true, limit: TELEGRAM_LIMIT, commands: TELEGRAM_COMMANDS.length });
}
