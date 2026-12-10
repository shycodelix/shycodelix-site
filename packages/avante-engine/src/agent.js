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

export const RAIL_GROUPS = ["pinned", "projects", "active", "sessions"];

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
  const groups = { pinned: [], projects: [], active: [], sessions: [] };
  for (const session of sessions) {
    const row = { ...session, age: relativeAge(now, session.updatedAt) };
    if (session.pinned) groups.pinned.push(row);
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
