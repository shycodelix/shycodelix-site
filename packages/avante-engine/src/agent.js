/* ---------------------------------------------------------------------------
   Avante Engine — the agent layer (vendored from `@avante/ai-cli`).

   A copy of the pure half of `packages/avante-engine-sdk/src/ai-cli.js` in
   `shycodelix/avante`, kept here the way `device.js` and `sensitivity.js` are:
   the upstream file is the source of truth, and this copy is what the Desktop
   OS Terminal can import without a build step. Nothing here reads a clock, the
   network or `localStorage` at module scope, so the same functions answer in
   the browser and in `scripts/test-agent.mjs`.

   If the two ever disagree, the upstream copy wins and this one is re-vendored.
   --------------------------------------------------------------------------- */

export const MODEL_POOL = [
  { id: "solar-pro-4", name: "Solar Pro 4", provider: "upstage", tier: "fast", context: 131072, latencyMs: 380, price: "free" },
  { id: "nemotron-3.5-lightning", name: "Nemotron 3.5 Lightning", provider: "nvidia", tier: "fast", context: 131072, latencyMs: 420, price: "free" },
  { id: "llama-3.3-70b", name: "Llama 3.3 70B", provider: "groq", tier: "balanced", context: 131072, latencyMs: 640, price: "free" },
  { id: "qwen3-coder", name: "Qwen3 Coder", provider: "together", tier: "code", context: 262144, latencyMs: 900, price: "free" },
  { id: "qwen2.5-coder-32b", name: "Qwen 2.5 Coder 32B", provider: "fireworks", tier: "code", context: 131072, latencyMs: 1050, price: "free" },
  { id: "deepseek-v3", name: "DeepSeek V3", provider: "fireworks", tier: "reason", context: 163840, latencyMs: 1180, price: "free" },
  { id: "deepseek-r1-distill", name: "DeepSeek R1 Distill", provider: "together", tier: "reason", context: 163840, latencyMs: 1420, price: "free" },
  { id: "glm-4", name: "GLM-4", provider: "openrouter", tier: "balanced", context: 131072, latencyMs: 860, price: "free" },
];

export const EDGE_MODEL = { id: "avante-edge", name: "Avante Edge (local)", provider: "local", tier: "edge", context: 8192, latencyMs: 0, price: "local" };
export const MODEL_TIERS = ["fast", "balanced", "code", "reason"];
export const TASK_TIERS = { chat: "fast", edit: "code", patch: "code", plan: "reason", reason: "reason", buffy: "reason" };

export function pickModel({ task = "chat", keyed = false, health = {}, prefer = null } = {}) {
  if (!keyed) return { model: EDGE_MODEL, reason: "offline", tried: 0 };
  const wanted = TASK_TIERS[task] || "balanced";
  const rank = (model) => {
    const tier = MODEL_TIERS.indexOf(model.tier);
    const distance = tier < 0 ? MODEL_TIERS.length : Math.abs(MODEL_TIERS.indexOf(wanted) - tier);
    return distance * 10 + (health[model.id] === "ok" ? 0 : 1);
  };
  const usable = MODEL_POOL.filter((model) => health[model.id] !== "down");
  if (prefer) {
    const pinned = usable.find((model) => model.id === prefer);
    if (pinned) return { model: pinned, reason: "pinned", tried: 1 };
  }
  if (!usable.length) return { model: EDGE_MODEL, reason: "all-down", tried: MODEL_POOL.length };
  const sorted = [...usable].sort((a, b) => rank(a) - rank(b) || a.latencyMs - b.latencyMs || a.id.localeCompare(b.id));
  const model = sorted[0];
  return { model, reason: model.tier === wanted ? "router" : "fallback", tried: MODEL_POOL.length - usable.length + 1 };
}

export function describeModel(model) {
  if (!model) return "no model";
  const lane = model.price === "free" ? "free" : model.price === "local" ? "offline" : model.price;
  return `${model.name} · ${model.provider} · ${lane}`;
}

export const PERMISSION_MODES = [
  { id: "ask", label: "Ask Before Edits", detail: "Every write is shown before it is applied." },
  { id: "auto", label: "Auto-Accept Edits", detail: "Writes inside the workspace apply without a prompt." },
  { id: "bypass", label: "Bypass Permissions", detail: "No prompts at all. Nothing is re-read after a write." },
];

export function cyclePermission(mode) {
  const index = PERMISSION_MODES.findIndex((entry) => entry.id === mode);
  return PERMISSION_MODES[(index + 1) % PERMISSION_MODES.length].id;
}

export function permissionMode(id) {
  return PERMISSION_MODES.find((entry) => entry.id === id) || PERMISSION_MODES[0];
}

export const TRACE_VERBS = ["Read", "Search", "Edit", "Check", "Sync"];

export function traceStep(verb, target = "") {
  const known = TRACE_VERBS.includes(verb) ? verb : "Read";
  return { verb: known, target: String(target), text: target ? `${known} ${target}` : known };
}

export function formatElapsed(ms) {
  const total = Math.max(0, Math.round((Number.isFinite(ms) ? ms : 0) / 1000));
  if (total < 60) return `Worked for ${total}s`;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `Worked for ${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export function consolidate(tasks = []) {
  const seen = new Map();
  const duplicates = [];
  const kept = [];
  for (const task of tasks) {
    const key = `${task.repo}::${String(task.title).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}`;
    if (seen.has(key)) {
      duplicates.push({ id: task.id, of: seen.get(key) });
      continue;
    }
    seen.set(key, task.id);
    kept.push({ ...task, blockedBy: [...(task.blockedBy || [])] });
  }
  const ids = new Set(kept.map((task) => task.id));
  const pending = new Map(kept.map((task) => [task.id, task.blockedBy.filter((id) => ids.has(id))]));
  const order = [];
  for (;;) {
    const ready = [...pending.entries()].filter(([, blockers]) => blockers.length === 0).map(([id]) => id);
    if (!ready.length) break;
    ready.sort();
    for (const id of ready) {
      order.push(id);
      pending.delete(id);
    }
    for (const blockers of pending.values()) {
      for (const id of ready) {
        const at = blockers.indexOf(id);
        if (at >= 0) blockers.splice(at, 1);
      }
    }
  }
  const cycles = [...pending.keys()].sort();
  const byId = new Map(kept.map((task) => [task.id, task]));
  const groups = [];
  for (const repo of [...new Set(kept.map((task) => task.repo))].sort()) {
    groups.push({ repo, tasks: order.filter((id) => byId.get(id).repo === repo).map((id) => byId.get(id)) });
  }
  return { groups, order, duplicates, cycles, tasks: kept };
}

export function renderPlan(plan) {
  const rows = [];
  const index = new Map(plan.order.map((id, at) => [id, at + 1]));
  for (const group of plan.groups) {
    rows.push(`### ${group.repo} (${group.tasks.length})`);
    for (const task of group.tasks) {
      const kind = task.kind ? `[${task.kind}] ` : "";
      rows.push(`${index.get(task.id)}. ${kind}${task.title}  (${task.id})`);
    }
  }
  if (plan.duplicates.length) rows.push(`duplicates folded: ${plan.duplicates.map((entry) => `${entry.id}→${entry.of}`).join(", ")}`);
  if (plan.cycles.length) rows.push(`cannot order (a cycle): ${plan.cycles.join(", ")}`);
  if (!plan.tasks.length) rows.push("Nothing to consolidate: the workspace is clean.");
  return rows.join("\n");
}

export const SPONSOR_DISCLOSURE = "Free open-weight inference subsidized by subtle dev-tool sponsorships.";

export const SPONSORS = [
  { id: "railway", label: "Railway", line: "Ship the thing you just wrote: a Postgres and a deploy in one click.", url: "https://railway.app" },
  { id: "sentry", label: "Sentry", line: "See the stack trace a user hit, not the one you imagined.", url: "https://sentry.io" },
  { id: "neon", label: "Neon", line: "Postgres that branches like a git repo, so a migration can be tried twice.", url: "https://neon.tech" },
  { id: "resend", label: "Resend", line: "Transactional email that a developer can debug without a dashboard tour.", url: "https://resend.com" },
];

export function sponsorFor(turn = 0) {
  const index = Math.abs(Math.trunc(Number.isFinite(turn) ? turn : 0)) % SPONSORS.length;
  return { ...SPONSORS[index], disclosure: SPONSOR_DISCLOSURE, sponsored: true };
}

export function adsEnabled(settings = {}) {
  return settings.ads !== false;
}

export function createAgentSession({ store = null, key = "avante.agent.v1", limit = 200 } = {}) {
  let rows = [];
  let model = null;
  let permission = "ask";
  let ads = true;
  let turn = 0;

  const session = {
    get rows() {
      return rows;
    },
    get model() {
      return model;
    },
    get permission() {
      return permission;
    },
    get ads() {
      return ads;
    },
    get turn() {
      return turn;
    },
    append(next) {
      const list = Array.isArray(next) ? next : [next];
      rows = [...rows, ...list].slice(-limit);
      return session;
    },
    setModel(id) {
      model = id || null;
      return session;
    },
    setPermission(mode) {
      permission = permissionMode(mode).id;
      return session;
    },
    setAds(on) {
      ads = Boolean(on);
      return session;
    },
    endTurn() {
      turn += 1;
      session.save();
      return turn;
    },
    clear() {
      rows = [];
      turn = 0;
      session.save();
      return session;
    },
    save() {
      if (!store) return session;
      try {
        store.setItem(key, JSON.stringify({ rows: rows.slice(-limit), model, permission, ads, turn }));
      } catch {
        /* a full store is not a reason to lose the turn */
      }
      return session;
    },
    load() {
      if (!store) return session;
      try {
        const raw = store.getItem(key);
        if (!raw) return session;
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.rows)) rows = saved.rows.slice(-limit);
        if (typeof saved.model === "string") model = saved.model;
        if (typeof saved.permission === "string") permission = permissionMode(saved.permission).id;
        if (typeof saved.ads === "boolean") ads = saved.ads;
        if (Number.isFinite(saved.turn)) turn = Math.max(0, Math.trunc(saved.turn));
      } catch {
        /* a truncated row is the same as no row */
      }
      return session;
    },
  };
  return session.load();
}

export const SLASH_COMMANDS = [
  { id: "model", summary: "List the open-weight pool, or pin one with /model <id>." },
  { id: "buffy", summary: "Consolidate every roadmap, drift and skew row into one ordered plan." },
  { id: "plan", summary: "Show the plan without running it." },
  { id: "permissions", summary: "Cycle Ask Before Edits → Auto-Accept → Bypass." },
  { id: "prompt", summary: "The developer prompt profile: list it, or set one with /prompt <id>." },
  { id: "ads", summary: "Toggle the sponsored card slot (on by default; it never blocks a turn)." },
  { id: "allowance", summary: "Today's free turns, what each lane costs, and whether the next turn fits." },
  { id: "sessions", summary: "The rail: pinned, project, active and history, as the desktop agent draws them." },
  { id: "clear", summary: "Wipe the scrollback, keeping the session's settings." },
];

export function parseSlash(input) {
  const text = String(input || "").trim();
  if (!text.startsWith("/")) return null;
  const [head, ...rest] = text.slice(1).split(/\s+/);
  return { command: head.toLowerCase(), arg: rest.join(" "), known: SLASH_COMMANDS.some((entry) => entry.id === head.toLowerCase()) };
}


/* ---------- lanes, handling and the free tier (mirrors @avante/ai-cli) ---------- */

export const MODEL_LANES = [
  { id: "uncensored-code", label: "Uncensored code", detail: "Permissive open-weight coding models: code without a policy filter." },
  { id: "fast-scout", label: "Fast scout", detail: "Low-latency turns: reading, searching, small edits." },
  { id: "deep-synth", label: "Deep synthesis", detail: "Plans, refactors and multi-file diffs." },
  { id: "local/byok", label: "Local / BYOK", detail: "Your key or the on-device profile; nothing leaves the machine." },
];

export const DATA_HANDLING = {
  "no-retention": "Provider states zero retention: prompts are not logged or used for training.",
  "may-train": "Provider may log prompts for training. Keep secrets and private code out of the prompt.",
  local: "Runs on the on-device profile. No request leaves this machine.",
};

export const LANE_BY_MODEL = {
  "solar-pro-4": "fast-scout",
  "nemotron-3.5-lightning": "fast-scout",
  "llama-3.3-70b": "deep-synth",
  "qwen3-coder": "uncensored-code",
  "qwen2.5-coder-32b": "uncensored-code",
  "deepseek-v3": "deep-synth",
  "deepseek-r1-distill": "deep-synth",
  "glm-4": "uncensored-code",
  "avante-edge": "local/byok",
};

export const HANDLING_BY_MODEL = { "glm-4": "may-train", "deepseek-r1-distill": "may-train", "avante-edge": "local" };

export function laneOf(model) {
  const id = typeof model === "string" ? model : model?.id;
  return MODEL_LANES.find((lane) => lane.id === LANE_BY_MODEL[id]) || MODEL_LANES[1];
}

export function handlingOf(model) {
  const id = typeof model === "string" ? model : model?.id;
  return HANDLING_BY_MODEL[id] || "no-retention";
}

export function describeLane(model) {
  return `${laneOf(model).label} · ${handlingOf(model)}`;
}

export function modelsForLane(lane = null, { refuseTraining = false, keyed = true } = {}) {
  const pool = keyed ? [...MODEL_POOL, EDGE_MODEL] : [EDGE_MODEL];
  return pool.filter((model) => {
    if (lane && LANE_BY_MODEL[model.id] !== lane) return false;
    if (refuseTraining && handlingOf(model) === "may-train") return false;
    return true;
  });
}

export const FREE_TIER = { turnsPerDay: 40, cost: { "fast-scout": 1, "uncensored-code": 2, "deep-synth": 3, "local/byok": 0 } };

export function createAllowance({ store = null, key = "avante.allowance.v1", today = "", plan = FREE_TIER } = {}) {
  let day = today;
  let spent = 0;

  const allowance = {
    get day() {
      return day;
    },
    get spent() {
      return spent;
    },
    get plan() {
      return plan;
    },
    costFor(lane = "fast-scout") {
      return plan.cost[lane] ?? plan.cost["fast-scout"];
    },
    remaining() {
      return Math.max(0, plan.turnsPerDay - spent);
    },
    canAfford(lane = "fast-scout") {
      const cost = allowance.costFor(lane);
      return { ok: cost <= allowance.remaining(), cost, remaining: allowance.remaining() };
    },
    roll(today2) {
      if (today2 && today2 !== day) {
        day = today2;
        spent = 0;
        allowance.save();
      }
      return allowance;
    },
    spend(lane = "fast-scout", today2 = day) {
      allowance.roll(today2);
      const check = allowance.canAfford(lane);
      if (!check.ok) return { ...check, ok: false };
      spent += check.cost;
      allowance.save();
      return { ...check, ok: true, remaining: allowance.remaining() };
    },
    save() {
      if (!store) return allowance;
      try {
        store.setItem(key, JSON.stringify({ day, spent }));
      } catch {
        /* a refused store is not a reason to lose the count */
      }
      return allowance;
    },
    load() {
      if (!store) return allowance;
      try {
        const saved = JSON.parse(store.getItem(key) || "null");
        if (saved && typeof saved.day === "string" && Number.isFinite(saved.spent)) {
          day = saved.day;
          spent = Math.max(0, Math.trunc(saved.spent));
        }
      } catch {
        /* a truncated row reads as a fresh day */
      }
      return allowance;
    },
  };
  return allowance.load();
}

export const JOB_STATUS = ["queued", "running", "done", "gap"];

export function planJobs(tasks = []) {
  return tasks.map((task) => ({ id: task.id, repo: task.repo, title: task.title, status: "queued", elapsedMs: 0, note: "" }));
}

export function startJob(jobs, id) {
  return jobs.map((job) => (job.id === id && job.status === "queued" ? { ...job, status: "running" } : job));
}

export function finishJob(jobs, id, { ok = true, note = "", elapsedMs = 0 } = {}) {
  return jobs.map((job) =>
    job.id === id
      ? { ...job, status: ok ? "done" : "gap", note: note || (ok ? "verified" : "stopped"), elapsedMs: Math.max(0, elapsedMs) }
      : job,
  );
}

export function jobNote(jobs = []) {
  const count = (status) => jobs.filter((job) => job.status === status).length;
  const parts = [`${count("done")} of ${jobs.length} verified`];
  if (count("gap")) parts.push(`${count("gap")} gap`);
  if (count("running")) parts.push(`${count("running")} running`);
  if (count("queued")) parts.push(`${count("queued")} queued`);
  return parts.join(" · ");
}

export const SESSION_VIEWS = [
  { id: "capabilities", label: "Capabilities" },
  { id: "messaging", label: "Messaging" },
  { id: "inbox", label: "Inbox" },
  { id: "artifacts", label: "Artifacts" },
  { id: "jobs", label: "Scheduled jobs" },
];

export const RAIL_GROUPS = ["pinned", "projects", "active", "sessions", "telegram"];

export function relativeAge(now, then) {
  const seconds = Math.max(0, Math.round(((Number.isFinite(now) ? now : 0) - (Number.isFinite(then) ? then : 0)) / 1000));
  if (seconds < 60) return "now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

export function railGroups(sessions = [], now = 0) {
  const groups = { pinned: [], projects: [], active: [], sessions: [], telegram: [] };
  for (const session of sessions) {
    const row = { ...session, age: relativeAge(now, session.updatedAt) };
    if (session.kind === "telegram") groups.telegram.push(row);
    else if (session.pinned) groups.pinned.push(row);
    else if (session.project) groups.projects.push(row);
    else if (session.active) groups.active.push(row);
    else groups.sessions.push(row);
  }
  return groups;
}


/**
 * The developer system-prompt presets a user can pick, in the order the picker
 * lists them. They exist to cut filler prose and false-positive refusals on
 * ordinary engineering work — not to move the safety boundary, which is stated
 * once in [`SAFETY`] and applies to every profile.
 */
export const PROMPT_PROFILES = [
  { id: "diff-only", label: "Concise Diff-Only", system: "Answer with a unified diff and nothing else. No preamble, no summary, no restating the question." },
  { id: "architect", label: "Deep Systems Architect", system: "State the invariant first, then the smallest change that respects it. Name what the change makes impossible." },
  { id: "direct", label: "Direct Technical", system: "Short declarative sentences. No filler, no apologies, no praise, no closing offer of further help." },
  { id: "verifier", label: "Multi-Pass Verifier", system: "Before answering, list what would make this change wrong; answer only if it survives that list, and say which check it passed." },
];

/** The safety boundary every profile inherits. A refusal on these is correct. */
export const SAFETY = "No malware, cyberattack exploits, CBRNE, weapons or abusive content. A refusal on those is correct behaviour, not a false positive.";

/** A profile by id, never null. */
export function profileById(id) {
  return PROMPT_PROFILES.find((profile) => profile.id === id) || PROMPT_PROFILES[0];
}

/**
 * Split a model's answer into the parts a surface renders separately: a
 * collapsible reasoning block, the first fenced patch, and the prose that is
 * left. Anything missing is an empty string, so a caller never formats
 * `undefined`.
 */
export function parseStructured(text = "") {
  const source = String(text);
  const think = /<think(?:ing)?>([\s\S]*?)<\/think(?:ing)?>/i.exec(source);
  const code = /```([A-Za-z0-9+#.-]*)\r?\n([\s\S]*?)```/.exec(source);
  const prose = source
    .replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, "")
    .replace(/```[\s\S]*?```/g, "")
    .trim();
  return {
    reasoning: think ? think[1].trim() : "",
    language: code ? code[1].toLowerCase() : "",
    patch: code ? code[2].replace(/\r?\n$/, "") : "",
    prose,
  };
}

/**
 * The fan-out plan for a critical turn: one candidate per lane, and the judge
 * model that will pick between them. It is a plan, not a request — a host
 * dispatches it with `Promise.allSettled` (browser) or `tokio::join!` (native)
 * and hands the results to [`judgeCandidates`].
 */
export function planEnsemble(prompt, { lanes = ["uncensored-code", "deep-synth"], width = 2 } = {}) {
  const chosen = lanes.slice(0, Math.max(1, Math.min(Number.isFinite(width) ? width : 2, lanes.length)));
  return {
    prompt: String(prompt),
    candidates: chosen.map((lane) => ({ lane, model: modelsForLane(lane)[0] || EDGE_MODEL })),
    judge: pickModel({ task: "plan", keyed: true }).model,
    safety: SAFETY,
  };
}

/**
 * Judge the fan-out's answers. A candidate is only better than another when it
 * is verifiably better: valid syntax and a complete patch outrank a cleaner
 * sentence, and a candidate that reports its own TODOs loses a point for each.
 * No verifiable candidate is an honest "none", never the least-bad one.
 */
export function judgeCandidates(candidates = []) {
  const score = (candidate) => (candidate?.ok ? 2 : 0) + (candidate?.complete ? 1 : 0) - Math.max(0, candidate?.todos || 0);
  const ranked = [...candidates].sort((a, b) => score(b) - score(a) || String(a?.id).localeCompare(String(b?.id)));
  const best = ranked[0] || null;
  return { best, ranked, reason: !best ? "empty" : score(best) > 0 ? "verified" : "no verifiable candidate" };
}


/* ---------- the Telegram surface (@avanteenginebot) ---------- */

/**
 * The bot's chat surface, as the pure half of two transports. The long-polling
 * CLI and the serverless webhook are different runtimes, but what they share —
 * the command set, the reply chunking, the secret check, the allowlist and the
 * `tg:<chatId>` session key — is fixed here so the two can never drift.
 * `crates/avante-engine/src/telegram.rs` mirrors this layer in std Rust and
 * this repository's webhook route is the Node transport.
 */

/** Telegram's hard message ceiling. Nothing sends a longer single message. */
export const TELEGRAM_LIMIT = 4000;

/**
 * The window a transport waits before answering: messages posted faster than
 * this read as one prompt, because Telegram splits a long paste into several
 * updates. Both transports share the constant so a paste never merges on one
 * transport and splits on the other. `crates/avante-engine/src/telegram.rs`
 * mirrors it as `COALESCE_MS`.
 */
export const TELEGRAM_COALESCE_MS = 750;

/** The commands the bot answers, with what each one does. `improve` is the
 * self-improvement surface: a target, an instruction, and Buffy's gate named
 * in the answer, so a prompt that changes the engine carries its own
 * verification contract. `reset` is `clear` by its plain-English name; `sync`
 * and `skills` are the two read-only answers the roadmap reads from — where
 * every repo sits, and what a prompt would auto-load before any code. */
export const TELEGRAM_COMMANDS = [
  { id: "start", summary: "Name the engine and the commands it answers." },
  { id: "buffy", summary: "Consolidate a task into an ordered, verified plan (/buffy <task>)." },
  { id: "model", summary: "List the lanes, or pin one with /model <lane>." },
  { id: "status", summary: "Active worker sessions, cron jobs and the repo sync SHAs." },
  { id: "improve", summary: "Propose a verified change (/improve <target> <instruction>)." },
  { id: "absorb", summary: "Plan an absorption (/absorb <repo|agent|app> <source>)." },
  { id: "sync", summary: "The sync matrix: every wired repo, its role and the push order." },
  { id: "skills", summary: "The skill router: what a prompt auto-loads, by intent." },
  { id: "clear", summary: "Reset this chat's session context." },
  { id: "reset", summary: "The same reset, by its plain-English name." },
];

/** Command aliases, resolved before a command is looked up: `/ava` is the
 * name the manager answers to in the chat, and it is `/buffy` — the same
 * surface, not a second one. An alias never hides the command it points at.
 * `crates/avante-engine/src/telegram.rs` mirrors this map as
 * `COMMAND_ALIASES`. */
export const TELEGRAM_COMMAND_ALIASES = { ava: "buffy" };

/** The command a name resolves to, alias applied. A bare resolver, so a
 * transport never keeps a private alias table of its own. */
export function resolveTelegramCommand(command) {
  const name = String(command || "").trim().toLowerCase();
  return TELEGRAM_COMMAND_ALIASES[name] || name;
}

/** The environment name the chat allowlist is read from. Never a committed list. */
export const TELEGRAM_ALLOWLIST_ENV = "TELEGRAM_ALLOWED_CHAT_IDS";

/**
 * A chat message is a command only when it starts with `/`; a sentence is a
 * prompt, which is a different thing from an unknown command, exactly as the
 * composer's own `parseSlash` decides.
 */
export function parseTelegramCommand(input) {
  const text = String(input || "").trim();
  if (!text.startsWith("/")) return null;
  const [head, ...rest] = text.slice(1).split(/\s+/);
  const command = resolveTelegramCommand(head);
  return { command, arg: rest.join(" "), known: TELEGRAM_COMMANDS.some((entry) => entry.id === command) };
}

/** The session a chat's turns live under, mirrored in the desktop rail. */
export function telegramSessionKey(chatId) {
  return `tg:${chatId}`;
}

/**
 * Messages that arrived inside the coalesce window, as one prompt: trimmed,
 * blanks dropped, joined with a newline — the text one message with hard
 * breaks would have carried. The transport owns the window's clock; this is
 * the join both transports agree on.
 */
export function coalesceTexts(texts = []) {
  return (Array.isArray(texts) ? texts : [])
    .map((text) => String(text ?? "").trim())
    .filter(Boolean)
    .join("\n");
}

/**
 * Split a reply into sendable chunks on the boundaries a reader would break on:
 * a blank line, then a line, then hard, in that order. A single token longer
 * than the limit is hard-split rather than dropped — a code answer that lost
 * its tail is worse than a mid-identifier break.
 */
export function chunkReply(text = "", limit = TELEGRAM_LIMIT) {
  const ceiling = Math.max(1, Math.trunc(Number(limit) || TELEGRAM_LIMIT));
  const source = String(text);
  if (source.length <= ceiling) return source ? [source] : [];
  const paragraphs = source.split(/\n{2,}/);
  const chunks = [];
  let current = "";
  const push = (part) => {
    for (let at = 0; at < part.length; at += ceiling) chunks.push(part.slice(at, at + ceiling));
  };
  for (const paragraph of paragraphs) {
    const block = current ? `${current}\n\n${paragraph}` : paragraph;
    if (block.length <= ceiling) {
      current = block;
      continue;
    }
    if (current) {
      chunks.push(current);
      current = "";
    }
    if (paragraph.length <= ceiling) {
      current = paragraph;
      continue;
    }
    const lines = paragraph.split("\n");
    for (const line of lines) {
      const joined = current ? `${current}\n${line}` : line;
      if (joined.length <= ceiling) {
        current = joined;
        continue;
      }
      if (current) {
        chunks.push(current);
        current = "";
      }
      push(line);
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * The pure reference for the webhook's secret check. Node's `timingSafeEqual`
 * is the authoritative one on a Node host (and the webhook route uses it);
 * this is the comparison both transports agree on, written so a caller can
 * test that a wrong secret is refused and a right one is not.
 */
export function sameSecret(expected = "", provided = "") {
  const left = String(expected);
  const right = String(provided);
  const span = Math.max(left.length, right.length);
  let diff = left.length ^ right.length;
  for (let at = 0; at < span; at += 1) {
    diff |= (left.charCodeAt(at) || 0) ^ (right.charCodeAt(at) || 0);
  }
  return diff === 0 && span > 0;
}

/** `TELEGRAM_ALLOWED_CHAT_IDS` as a list: trimmed, no empties, in the order given. */
export function allowlistFromEnv(value) {
  return String(value || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/**
 * Fail closed. An empty allowlist is a bot that answers nobody, not a bot that
 * answers everybody — an unset env must never read as "allow all".
 */
export function chatAllowed(list = [], chatId = "") {
  const id = String(chatId ?? "");
  if (!list.length || !id) return false;
  return list.some((entry) => String(entry) === id);
}

/** The `/status` answer: what is running, what is queued, and where each repo sits. */
export function telegramStatus({ sessions = [], jobs = [], pins = [] } = {}) {
  const lines = [];
  lines.push(`sessions: ${sessions.length ? sessions.map((s) => s.id || s.title || "?").join(", ") : "none"}`);
  if (jobs.length) lines.push(`jobs: ${jobNote(jobs)}`);
  if (pins.length) {
    for (const pin of pins) lines.push(`${pin.consumer || pin.repo || "?"}: ${pin.revision ? String(pin.revision).slice(0, 12) : "unpinned"}`);
  }
  return lines.join("\n");
}

/* ---------- the skill router (Freemilk-style intent → skill dispatch) ---------- */

/**
 * What a prompt auto-loads before a line is written. The router is a table,
 * not a runtime: it matches the keywords a prompt already uses and names the
 * skills and gates that intent implies, so `/skills <prompt>` and a scheduled
 * heartbeat answer with the same map the engine would load. A prompt that
 * matches nothing is a plain prompt, answered by the lane rotation with
 * nothing auto-loaded — that is a correct answer, not a gap.
 */
export const SKILL_ROUTES = [
  {
    id: "3d",
    intent: "3D, shaders, open world, garage",
    match: ["3d", "shader", "glb", "gltf", "penthouse", "garage", "open world"],
    skills: ["MengTo/Skills", "three.js / wgpu"],
    tools: ["scripts/verify-3d-assets.mjs (0x46546C67; zero primitive-block fallbacks)"],
  },
  {
    id: "rust",
    intent: "Rust, WASM, SoA, engine core",
    match: ["rust", "wasm", "wasm-bindgen", "soa", "cargo", "wgpu"],
    skills: ["rust / tokio / wasm-bindgen"],
    tools: ["cargo check", "wasm-pack"],
  },
  {
    id: "ui",
    intent: "Desktop OS, liquid glass, web, esports",
    match: ["desktop", "liquid glass", "tailwind", "next", "esports", "css"],
    skills: ["Apple HIG / liquid glass", "tailwind / motion / zod"],
    tools: ["tsc --noEmit", "next build"],
  },
  {
    id: "video",
    intent: "Video, audio, clipfarm",
    match: ["video", "audio", "ffmpeg", "clip", "caption", "edl"],
    skills: ["faster-whisper", "pyscenedetect", "auto-editor"],
    tools: ["off-thread tokio/worker ffmpeg"],
  },
  {
    id: "absorb",
    intent: "Repo, agent or app assimilation",
    match: ["absorb", "assimilat"],
    skills: ["@avante/absorb"],
    tools: ["THIRD_PARTY_NOTICES.md ledger", "VerifyBeforeClose"],
  },
];

/** The route a prompt would take, or null: the first skill route whose
 * keywords the prompt uses. `null` is a plain prompt, not an error. */
export function resolveSkillRoute(prompt) {
  const text = String(prompt || "").toLowerCase();
  if (!text.trim()) return null;
  return SKILL_ROUTES.find((route) => route.match.some((word) => text.includes(word))) || null;
}

/* ---------- the multi-repo sync matrix ---------- */

/** Every wired repository and its role. Each runs a standalone snapshot of
 * `@avante/core` + `@avante/ai-cli`, so no repository depends on another
 * being reachable; this table is the order they move in, not a dependency. */
export const SYNC_REPOS = [
  { repo: "shycodelix/avante", role: "engine: core, ai-cli, absorb, the Rust and wasm builds, the bridge's pure half" },
  { repo: "shycodelix/shycodelix-site", role: "consumer: desktop OS terminal, @avanteenginebot webhook, the embedded runtime" },
  { repo: "shycodelix/clipfarm", role: "consumer: the clip studio, its own embedded copy" },
  { repo: "shycodelix/avanteesports", role: "consumer: the esports storefront, its own embedded copy" },
];

/** The `/sync` answer: the matrix, the push order, and the guardrail that
 * makes an offline consumer a queue rather than an outage. */
export function syncLedger() {
  return [
    "Sync matrix — every repo runs a standalone snapshot of @avante/core + @avante/ai-cli:",
    ...SYNC_REPOS.map((row) => `  ${row.repo} — ${row.role}`),
    "push order: avante first, then the consumers it dispatched; fetch + merge before every push, never a force.",
    "a consumer that is offline queues its deltas in its own avante.manifest.json until it recovers — no single point of failure.",
  ].join("\n");
}

/* ---------- the absorption gate (@avante/absorb) ---------- */

/**
 * What it takes to bring outside work in. Four stages, in order, and the gate
 * that closes the last one is adversarial on purpose: an absorbed module that
 * cannot be verified is not merged, it is refused. The policy lives with the
 * agent layer because Buffy is the one who runs it; the heavy ports land in
 * `crates/avante-engine/` with typed bindings, never as vendored blobs.
 */

export const ABSORB_STAGES = ["inspect", "license", "distill", "verify"];

/** `avante absorb <target> <source>` — the three things can be absorbed. */
export const ABSORB_TARGETS = ["repo", "agent", "app"];

/** Licences that may be absorbed. Anything else is a refusal, not a review. */
export const PERMISSIVE_LICENSES = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "CC0-1.0"];

export function licenseAccepted(id) {
  return PERMISSIVE_LICENSES.includes(String(id || "").trim());
}

/**
 * The provenance record every absorbed module carries: where it came from, at
 * which commit, under which licence, and where its notice line went. A missing
 * licence or commit is an error, not a default — an unattributed module is the
 * one thing this pipeline must never produce.
 */
export function absorbRecord({ source, kind = "repo", license, commit = "", url = "" } = {}) {
  const name = String(source || "").trim();
  if (!name) throw new Error("absorb: a source is required");
  const id = String(license || "").trim();
  if (!licenseAccepted(id)) {
    throw new Error(`absorb: ${name} is ${id || "unlicensed"} — not on the permissive list, refused`);
  }
  const sha = String(commit || "").trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`absorb: ${name} needs a full 40-character upstream commit`);
  const record = { source: name, kind, license: id, commit: sha, url: url || "", notice: "THIRD_PARTY_NOTICES.md" };
  record.stages = ABSORB_STAGES.map((stage) => ({ stage, done: false }));
  return record;
}

/** The line `THIRD_PARTY_NOTICES.md` gains for an absorbed module. */
export function noticeEntry(record) {
  return `- ${record.source} — ${record.license} — upstream ${record.url || record.source} @ ${record.commit}`;
}

/**
 * Buffy's VerifyBeforeClose gate. Four checks and two counts, and every one of
 * them has to be true before a session closes: the golden fixtures ran, the
 * Rust and the declarations both compile, and the two rules the briefs keep
 * repeating are zero — no primitive-block fallback where a real asset belongs,
 * and no graphical asset scaled down from its native resolution.
 */
export function verifyBeforeClose({ golden = false, cargo = false, tsc = false, primitiveBlocks = 0, downscales = 0 } = {}) {
  const reasons = [];
  if (!golden) reasons.push("the golden fixtures did not run");
  if (!cargo) reasons.push("the Rust target did not compile");
  if (!tsc) reasons.push("the declarations did not typecheck");
  if (Number(primitiveBlocks) > 0) reasons.push(`${primitiveBlocks} primitive-block fallback(s)`);
  if (Number(downscales) > 0) reasons.push(`${downscales} downscaled asset(s)`);
  return { ok: reasons.length === 0, reasons };
}

/** The four stages as the checklist a Buffy session walks, with the stage that closes it. */
export function absorbPlan(source, { kind = "repo" } = {}) {
  const name = String(source || "");
  return {
    source: name,
    kind,
    stages: [
      { stage: "inspect", ask: `read ${name}'s architecture and name the parts worth porting` },
      { stage: "license", ask: "find the licence and the upstream commit; refuse anything not permissive" },
      { stage: "distill", ask: kind === "app" ? "port the patterns, discard the framework" : "port the compute-heavy paths into the Rust core with typed bindings" },
      { stage: "verify", ask: "run VerifyBeforeClose: goldens, cargo, tsc, zero primitive blocks, zero downscales" },
    ],
  };
}
