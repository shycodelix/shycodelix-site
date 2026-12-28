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

/**
 * Fan the consolidated plan into dependency waves: every task whose blockers are
 * all in earlier waves runs together. `concurrency` caps how many run at once in
 * a wave, so a wave of five at concurrency two is three batches. Independent
 * work fans out; a dependency still waits. Ported from the SDK's planWaves.
 * @param {Array} tasks
 * @param {{concurrency?: number}} [opts]
 */
export function planWaves(tasks = [], { concurrency = Infinity } = {}) {
  const base = consolidate(tasks);
  const ids = new Set(base.tasks.map((task) => task.id));
  const byId = new Map(base.tasks.map((task) => [task.id, task]));
  const remaining = new Map(base.tasks.map((task) => [task.id, task.blockedBy.filter((id) => ids.has(id))]));
  const done = new Set();
  const cap = concurrency === Infinity || concurrency < 1 ? Infinity : Math.floor(concurrency);
  const waves = [];
  while (remaining.size) {
    const ready = [...remaining.entries()].filter(([, blockers]) => blockers.every((id) => done.has(id))).map(([id]) => id).sort();
    if (!ready.length) break; // the rest is a cycle — base.cycles names it
    const width = cap === Infinity ? ready.length : cap;
    const batches = [];
    for (let at = 0; at < ready.length; at += width) batches.push(ready.slice(at, at + width));
    waves.push({ index: waves.length + 1, tasks: ready, batches });
    for (const id of ready) {
      done.add(id);
      remaining.delete(id);
    }
  }
  return { waves, duplicates: base.duplicates, cycles: base.cycles, order: base.order, tasks: base.tasks, byId };
}

/** Render the waves as text: one block per wave, batches when concurrency splits one. */
export function renderWaves(plan) {
  const rows = [];
  const title = (id) => (plan.byId.get(id) ? plan.byId.get(id).title : id);
  for (const wave of plan.waves) {
    const parallel = wave.tasks.length > 1 ? ` (${wave.tasks.length} in parallel)` : "";
    rows.push(`Wave ${wave.index}${parallel}:`);
    for (const batch of wave.batches) {
      rows.push(`  - ${batch.map((id) => `${title(id)} (${id})`).join(", ")}`);
    }
  }
  if (plan.cycles.length) rows.push(`cannot order (a cycle): ${plan.cycles.join(", ")}`);
  if (!plan.waves.length && !plan.cycles.length) rows.push("Nothing to run: no tasks.");
  return rows.join("\n");
}

/**
 * Collect the outcome of each job against the ids that were planned. Pure: it
 * reads, it does not run. `outcomes` is a map id → { ok }.
 * @returns {{completed: string[], failed: string[], missing: string[]}}
 */
export function collectResults(jobs = [], outcomes = {}) {
  const completed = [];
  const failed = [];
  const missing = [];
  for (const id of jobs) {
    if (!(id in outcomes)) missing.push(id);
    else if (outcomes[id] && outcomes[id].ok) completed.push(id);
    else failed.push(id);
  }
  return { completed, failed, missing };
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

/** The environment name that says a real ad network is wired. Never a constant. */
export const ADS_LIVE_ENV = "AVANTE_ADS_LIVE";

/** Is a real ad network wired? Default no: an unwired slot earns nothing. */
export function adsLive(env = {}) {
  return String(env[ADS_LIVE_ENV] || "").toLowerCase() === "true";
}

/** Surfaces that never carry an ad, whatever the flag says. */
export const NO_AD_SURFACES = ["tools", "hud", "gameplay"];

/** May this surface carry a sponsor line at all? */
export function sponsorAllowed(surface = "") {
  return !NO_AD_SURFACES.includes(String(surface).toLowerCase());
}

/**
 * Whether an ad slot is on. Two things must both hold: a real network is wired
 * (`AVANTE_ADS_LIVE=true`) and the visitor has not turned the slot off. A
 * sponsor line that pays nobody is a lie, so the default is off and the footer
 * stays hidden until the network exists.
 */
export function adsEnabled(settings = {}, env = {}) {
  if (!adsLive(env)) return false;
  return settings.ads !== false;
}

/**
 * The card a surface may draw, or `null`. `null` is the honest answer when no
 * network is wired, when the surface is a tool or a HUD, and when the slot is
 * switched off — the caller then renders nothing at all.
 */
export function sponsorCard({ turn = 0, settings = {}, env = {}, surface = "terminal" } = {}) {
  if (!sponsorAllowed(surface)) return null;
  if (!adsEnabled(settings, env)) return null;
  return sponsorFor(turn);
}

/* ---------- the honest model report ---------- */

/** The one line the money state gets. Never a third form. */
export const MONEY_FREE = "Free $0 tier";

/**
 * `$X.XX left` or `Free $0 tier`. A number, a `limitRemaining` object, or a
 * string is accepted; anything unknown is the free tier, because claiming money
 * that may not exist is the worse error.
 */
export function moneyLine(money) {
  let value = NaN;
  if (typeof money === "number") value = money;
  else if (money && typeof money === "object" && money.limitRemaining !== null) {
    value = Number(money.limitRemaining);
  }
  if (!Number.isFinite(value)) return MONEY_FREE;
  return `$${value.toFixed(2)} left`;
}

/**
 * What answered, in the words worth trusting: the resolved model id, the lane,
 * the last measured time, and the money state.
 *
 * `answered` is what a lane actually reported (`{ model, lane, ms, at }`). With
 * no answer, this says so: it never guesses a model name, never returns a bio,
 * and never claims a paid lane while Paid Mode is off.
 */
export function modelReport({ answered = null, money = null, paidMode = null } = {}) {
  const lines = [];
  if (answered && answered.model) {
    const where = answered.lane ? ` on ${answered.lane}` : "";
    const howLong = Number.isFinite(Number(answered.ms)) ? `, ${Number(answered.ms)} ms` : "";
    lines.push(`Answered by ${answered.model}${where}${howLong}.`);
  } else {
    lines.push("No lane has answered in this chat yet, so there is no model id to name.");
  }
  lines.push(`Money: ${moneyLine(money)}.`);
  if (paidMode && paidMode.on === true) {
    lines.push(`Paid lanes: on (${paidMode.reason || "funded"}).`);
  } else {
    const why = paidMode?.reason ? ` (${paidMode.reason})` : "";
    lines.push(`Paid lanes: off${why}. Free lanes only.`);
  }
  return lines;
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
  { id: "plugins", summary: "The seven runtime middleware plugins, with what each one decides." },
  { id: "awake", summary: "The keep-awake watchdog: /awake on, off or status." },
  { id: "image", summary: "Make or edit an image (/image <prompt>, /image edit <link> <prompt>); off until a free or local lane is set." },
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
    let at = 0;
    while (at < part.length) {
      let end = Math.min(part.length, at + ceiling);
      if (end < part.length && end > at + 1) {
        const before = part.charCodeAt(end - 1);
        const after = part.charCodeAt(end);
        if (before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff) end -= 1;
      }
      chunks.push(part.slice(at, end));
      at = end;
    }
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

/* ---------------------------------------------------------------------------
   The bot's context (vendored from the engine's `ai-cli.js`, section 12.4).

   The bridge answers about the run from `status.json` at the engine's master
   branch, which `scripts/bot-status.mjs` writes from the handover summary, the
   queue, the open orders and the sync ledger. These functions decide whether a
   prompt is a question about the work, and turn the facts into the answer.
   The upstream copy is the source of truth; this one is what the route imports.
   --------------------------------------------------------------------------- */

export const BOT_PERSONA =
  "Avante Engine's assistant, for Andy only. Plain English: say what you know, say what you do not know, offer the next step.";

const ACTION_PATTERNS = [
  /^\s*(?:please\s+)?(?:fix|update|add|change|edit|implement|write|create|remove|delete|refactor|debug|build|make|install|upgrade|improve|repair|test|show me how)\b/i,
  /^\s*how\s+(?:do|can|should)\s+i\b/i,
  /^\s*how\s+to\b/i,
];

const STATE_PATTERNS = [
  /\bare (you|we|they) (doing|working on|on|still)\b/i,
  /\bis (this|it|that) being (worked|done|handled|updated)\b/i,
  /\bbeing worked on\b/i,
  /\bwhat('s| is| was) (the )?(status|state)\b/i,
  /\b(any )?(updates?|progress)\b/i,
  /\bwhat (changed|happened|did you do)\b/i,
  /\bwhat('s| is) next\b/i,
  /\bnightly queue\b/i,
  /\broadmap\b/i,
  /\b(?:done|pending|claimed|open|closed) (?:roadmap )?(?:rows?|items?)\b/i,
  /\bwhat did (?:buffy|hosanna|hosh|freemilk|gemini|codex|avantev2bot|ava)\b[^\n]{0,60}\b(?:ship|close|complete|land|finish|do|merge)\b/i,
  /\b(?:which|what) (?:roadmap )?(?:rows?|items?|tasks?) did (?:buffy|hosanna|hosh|freemilk|gemini|codex|avantev2bot|ava)\b/i,
  /\b(?:engine|consumer|site|esports) pins?\b/i,
];

/** True when a prompt asks about the run, the queue, the roadmap or the work orders. */
export function isStateQuestion(text) {
  const { intent: question } = courtesyIntent(text);
  if (ACTION_PATTERNS.some((pattern) => pattern.test(question))) return false;
  // Explicit read-only roadmap checks remain facts, even when they mention
  // client deliverables. Draft, send or review requests can mention "update"
  // or "progress" without asking for engine state.
  const request = question.replace(REQUEST_PREFIX, "");
  const roadmapFacts = /\b(?:roadmap|R-\d+)\b/i.test(question) &&
    /^(?:check(?:ing)?\s+(?:(?:the|our|current)\s+)*(?:roadmap|status|progress|R-\d+)\b|provid(?:e|ing)\s+(?:(?:an?|the|me|us)\s+)*(?:status|progress|updates?)\b)/i.test(request);
  if (!roadmapFacts && PROFESSIONAL_ACTION.test(request) && professionalIntent(question).work) return false;
  return STATE_PATTERNS.some((pattern) => pattern.test(question));
}

/**
 * The engine's status file as the facts the answer is built from. Every field
 * is optional: a file from an older engine still answers, and says less.
 */
export function contextFromStatus(data) {
  const status = data && typeof data === "object" ? data : {};
  const engine = status.engine || {};
  const run = status.run || {};
  return {
    version: String(status.version || ""),
    engine: { head: String(engine.head || ""), subject: String(engine.subject || "") },
    run: { last: String(run.last || "") },
    queue: Array.isArray(status.queue) ? status.queue.map(String) : [],
    orders: Array.isArray(status.orders)
      ? status.orders.filter((order) => order && order.state !== "closed" && order.state !== "done")
      : [],
    sync: { line: String(status.sync?.line || "") },
    // The notes Ava keeps, as the engine publishes them in `memory`. The newest
    // 60 are kept and the oldest drop first, the same way her own prompt block
    // drops them, so a note saved in a later turn is never the one cut.
    memory: Array.isArray(status.memory) ? status.memory.map(String).slice(-60) : [],
    // The thread, as the engine publishes it in `thread`: the last turns of the
    // one endless journal, oldest first. A turn with no text is not a turn, and
    // an older engine that publishes no thread simply has none.
    thread: Array.isArray(status.thread)
      ? status.thread
          .filter((turn) => turn && typeof turn.text === "string" && turn.text)
          .slice(-12)
          .map((turn) => ({ who: String(turn.who || ""), day: String(turn.day || ""), text: String(turn.text).slice(0, 300) }))
      : [],
    tasks: Array.isArray(status.tasks)
      ? status.tasks
          .filter((task) => task && task.state !== "done" && task.state !== "closed")
          .map((task) => ({ id: String(task.id || ""), title: String(task.title || ""), state: String(task.state || "open"), next: String(task.next || "") }))
      : [],
    jobs: Array.isArray(status.jobs) ? status.jobs.map((job) => ({ id: String(job.id || ""), cron: String(job.cron || ""), prompt: String(job.prompt || ""), paused: Boolean(job.paused), lastRun: String(job.lastRun || "") })) : [],
    generated: String(status.generated || ""),
  };
}

/** The plain-English answer to a state question, from the facts alone. */
export function statusBrief(context = {}) {
  const engine = context.engine || {};
  const run = context.run || {};
  const orders = Array.isArray(context.orders) ? context.orders : [];
  const queue = Array.isArray(context.queue) ? context.queue : [];
  const lines = ["Avante Engine status, from the engine's own files."];
  lines.push(
    engine.head
      ? `Engine master: ${engine.head}${engine.subject ? ` — ${engine.subject}` : ""}.`
      : "Engine head: not recorded in the status file yet."
  );
  lines.push(run.last ? `Last recorded run: ${run.last}.` : "Last run: not recorded yet.");
  lines.push(
    orders.length
      ? `Open work orders: ${orders.length} — ${orders.map((order) => `${order.title} (${order.state})`).join("; ")}.`
      : "Open work orders: none right now."
  );
  lines.push(queue.length ? `Queue, as last written:\n${queue.join("\n")}` : "Queue: nothing written to plans/nightly-queue.md.");
  lines.push(context.sync?.line ? `Last sync: ${context.sync.line}` : "Last sync: no ledger line yet.");
  if (context.roadmap) {
    if (context.roadmap.ok === false) {
      lines.push(`Current roadmap state is unavailable (${context.roadmap.reason || "unavailable"}): I cannot read the current ROADMAP_LEDGER.md and its source revision just now. I cannot claim current roadmap status from an older snapshot.`);
    } else {
      const counts = context.roadmap.counts || {};
      lines.push(`Roadmap source: current public ROADMAP_LEDGER.md at ${context.roadmap.sourceSha || "unknown revision"} (observed ${context.roadmap.observedAt || "unknown time"}).`);
      lines.push(`Roadmap rows: ${counts.total ?? context.roadmap.total ?? 0} total — ${counts.done || 0} done, ${counts.claimed || 0} claimed, ${counts.pending || 0} pending.`);
      const owners = Object.entries(context.roadmap.owners || {}).sort(([a], [b]) => a.localeCompare(b)).map(([name, value]) => `${name}: ${value.done || 0} done, ${value.claimed || 0} claimed, ${value.pending || 0} pending`);
      if (owners.length) lines.push(`Roadmap owners: ${owners.join("; ")}.`);
      for (const group of context.roadmap.doneIdsByOwner || []) if (group?.ids?.length) lines.push(`Done ids for ${group.owner}: ${group.ids.join(", ")}.`);
      if (context.roadmap.claimedIds?.length) lines.push(`Claimed ids: ${context.roadmap.claimedIds.join(", ")}.`);
      if (context.roadmap.pendingIds?.length) lines.push(`Pending ids: ${context.roadmap.pendingIds.join(", ")}.`);
    }
  }
  lines.push(
    context.generated
      ? `Source: avante status, generated ${context.generated}. Facts only — no model was asked.`
      : "Source: avante status. Facts only — no model was asked."
  );
  lines.push("Anything newer than that file is not known to me yet: /status reads it again, /order <task> starts a work order.");
  return lines.join("\n");
}

/** The prompt a lane gets, so it answers about the work from the same facts. */
export function botSystemPrompt(context = {}) {
  const facts = statusBrief(context).replace(/^Avante Engine status, from the engine's own files\.\n?/, "");
  const memory = Array.isArray(context.memory) && context.memory.length
    ? ["What you already know (do not ask again):", ...context.memory.map((line) => `- ${line}`)].join("\n")
    : "";
  const thread = Array.isArray(context.thread) && context.thread.length
    ? [
        "What was said before (earlier turns of this thread, oldest first):",
        ...context.thread.map((turn) => `- ${turn.day ? `${turn.day} ` : ""}${turn.who || "someone"}: ${turn.text}`),
      ].join("\n")
    : "";
  return [
    BOT_PERSONA,
    "You are answering on Telegram, for the owner of this engine.",
    "If the roadmap facts say unavailable or stale, say plainly that you cannot read the current state; never guess from an older snapshot.",
    "Voice:",
    ...VOICE_RULES.map((rule) => `- ${rule}`),
    "Personality:",
    ...PERSONALITY.map((rule) => `- ${rule}`),
    "Answer from the facts below. If a fact is missing, say it is not recorded yet and name the file or command that would record it.",
    "Never tell the reader to email anyone to find out about the work, and never say the information is not on the system: these facts are the system.",
    "Ordinary chat carries no model-name or lane footer; keep truthful provenance internal and answer explicit /model or diagnostics questions accurately.",
    memory,
    thread,
    "",
    "Facts:",
    facts,
  ]
    .filter(Boolean)
    .join("\n");
}

/* -------------------------------------------------------------------------
   Section 14 — the voice, the jokes, the memory and the jobs.

   Andy's rule from 00:36 and 00:44: the bot talks like a friend, does the task
   and reports it, remembers across restarts, and can be given an automation
   from a Telegram message. The voice is a list of rules a prompt carries, the
   jokes are a small table with a deterministic pick (so a test can pin one),
   and the memory and the jobs are plain text files a turn reads first.
   ------------------------------------------------------------------------- */

/** 14.1, as the lines a lane's prompt carries. */
export const VOICE_RULES = [
  "Short, warm, natural English. One idea per sentence. Lowercase is fine in casual chat. Avoid unnecessary dashes or hyphens in original prose; preserve necessary compounds, literal quotes, names, URLs, code, commands, dates, identifiers and numbers.",
  "Lead with the outcome. A task report starts with the outcome, the commit SHA, the resolved model and the next checkbox when known, in that order, using only facts you were given; never invent a commit, model or action.",
  "No headings, no bullet lists and no bold in a normal reply. A list only when the content is a list.",
  "No 'Certainly', no 'I would be happy to', no apology chains and no lecture. Never tell the reader to email anyone, and never say the information is not on the system.",
  "Match Andy's length: a one-word question gets a one-line answer. Never repeat or concatenate the user's message back to them; answer it directly.",
];

/** 14.1a: one joke per reply, dry, and never about his money or his code. */
export const PERSONALITY = [
  "Original voice: quick-witted, irreverent, warm sarcasm, concise playful banter, an occasional small fourth-wall joke and occasional mild language when it fits. Never cringe, never a wall of emoji.",
  "No copied character, catchphrase, dialogue or voice; Ava stays Ava. Original traits only, not an impression of anyone else.",
  "Never insult anyone, never sexual or cruel jokes, and never Andy's money, his code quality, a failed order or an urgent or serious failure.",
  "Banter stays out of professional emails, client or partner work, code, patches, diffs, commit messages, financial work and quality-critical work. Keep drafts and serious work clean, factual and professional. The answer comes first; humor is optional and brief.",
  "One joke per reply at most. Land it in the last line, not in every line. A serious failure gets plain facts and no joke.",
];

/** The running bits, by kind. A test pins the pick, so it cannot drift. */
export const BITS = {
  green: ["we are so back"],
  red: ["we are so not back", "this is fine"],
  self: ["i broke the build. classic me. fixed now, checks green."],
  hello: ["no thoughts, head empty. what do you need?"],
  // "it's giving 'on it'." is banned (Andy, 07:22): it restates the ack.
  // "we ball." lived here as the nothing-to-say filler, and Andy asked for it
  // gone: a reply with nothing to say says nothing.
  none: [],
};

/** Deterministic pick from the bits of one kind; `seed` is the update id. */
export function quipFor(kind = "none", { seed = 0 } = {}) {
  const list = BITS[kind] || BITS.none;
  // An empty list is not an error: it is the reply that has nothing to add.
  if (!list.length) return "";
  const index = Math.abs(Math.trunc(Number(seed) || 0)) % list.length;
  return list[index];
}

/** Courtesy tokens may lead a task, but only a social-only turn gets a canned reply. */
const GREETING_RULES = [
  { pattern: /^(good\s+)?morning(?=$|[\s,.;:!?\u2026\u2013\u2014])/i, reply: "morning" },
  { pattern: /^(good\s+)?(evening|night|nights)(?=$|[\s,.;:!?\u2026\u2013\u2014])/i, reply: "evening" },
  { pattern: /^(hi|hey+|hello|yo|howdy|sup|greetings)(?=$|[\s,.;:!?\u2026\u2013\u2014])/i, reply: "hey" },
];
const THANKS = /^(thanks|thank you|ty|cheers|nice one)(?=$|[\s,.;:!?\u2026\u2013\u2014])/i;
const VOCATIVE = /^(hosanna|hosh|ava|buffy|mate|friend|there)(?=$|[\s,.;:!?\u2026\u2013\u2014])/i;
const THANKS_TAIL = /^(so much|very much|a lot|for (?:this|that|the help|your help|the update|checking))(?=$|[\s,.;:!?\u2026\u2013\u2014])/i;
const trimCourtesy = (text) => text.replace(/^[\s,.;:!?\u2026\u2013\u2014]+/, "");

/** Return the substantive intent and, only if none remains, the first courtesy. */
export function courtesyIntent(text) {
  let intent = String(text || "").trim();
  let first = "";
  while (intent) {
    const thank = THANKS.exec(intent);
    const greeting = thank ? null : GREETING_RULES.find((rule) => rule.pattern.test(intent));
    const match = thank || greeting?.pattern.exec(intent);
    if (!match) break;
    first ||= thank ? "any time" : greeting.reply;
    intent = trimCourtesy(intent.slice(match[0].length));
    if (thank) intent = trimCourtesy(intent.replace(THANKS_TAIL, ""));
    intent = trimCourtesy(intent.replace(VOCATIVE, ""));
    if (thank) intent = trimCourtesy(intent.replace(THANKS_TAIL, ""));
  }
  return { intent, reply: intent ? "" : first };
}

/** The greeting line for social-only hellos; never consume a substantive ask. */
export function greetingFor(text) {
  const { reply } = courtesyIntent(text);
  return reply === "any time" ? "" : reply;
}

/** The courtesy line for a social-only thank-you. */
export function thanksFor(text) {
  const { reply } = courtesyIntent(text);
  return reply === "any time" ? reply : "";
}

/** A social-only turn has no ack; courtesy-prefixed requests keep their intent. */
export function ackFor(text, { seed: _seed = 0 } = {}) {
  const { intent: question, reply } = courtesyIntent(text);
  if (reply) return "";
  if (/\?$/.test(question) || /^(is|are|was|were|do|does|did|can|could|what|why|how|where|when|who)\b/i.test(question)) {
    return "one sec, checking that";
  }
  return "on it";
}

const escapeText = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const bare = (line) => String(line || "").replace(/[.!\u2026]+$/, "").trim();

/**
 * The reply as Telegram gets it: an ack, the body, and at most one bit.
 *
 * Three rules came out of Andy's 07:22 screenshot, and each one is a function
 * of this:
 * - a greeting or a thank-you gets its one warm line and nothing else;
 * - the ack stands alone, and the prompt is never echoed under it ("on it.hi.");
 * - a body that already opens with the ack keeps one ack, not two;
 * - the bit goes last, at most one, and never restates the ack.
 */
const TASK_ACTION = /^\s*(?:please\s+)?(?:fix|add|change|edit|implement|write|create|remove|delete|refactor|debug|build|make|install|upgrade|improve|repair|test|review|update|ship|deploy|close|finish|correct|patch)\b/i;
const WORK_TOPIC = /\b(?:code|coding|patch|diff|commit|merge|sha|test|tests|ci|build|lint|typecheck|security|quality|quality-critical|payment|payments|money|budget|financial|billing|price|pricing|revenue|invoice)\b/i;

function isTaskPrompt(asked) {
  if (!asked) return false;
  if (/\?$/.test(asked) || /^(?:is|are|was|were|do|does|did|can|could|what|why|how|where|when|who)\b/i.test(asked)) return false;
  return TASK_ACTION.test(asked);
}

const REQUEST_PREFIX = /^(?:(?:can|could|would|will)\s+you\s+(?:mind\s+)?|i\s+need\s+you\s+to\s+)?(?:please\s+)?(?:help\s+(?:me\s+)?(?:to\s+)?)?/i;
const PROFESSIONAL_ACTION = /^(draft(?:ing)?|writ(?:e|ing)|compos(?:e|ing)|prepar(?:e|ing)|edit(?:ing)?|revis(?:e|ing)|proofread(?:ing)?|review(?:ing)?|check(?:ing)?|updat(?:e|ing)|send(?:ing)?|shar(?:e|ing)|provid(?:e|ing)|creat(?:e|ing)|mak(?:e|ing)|finaliz(?:e|ing)|summari[sz](?:e|ing))\b/i;
const PROFESSIONAL_ARTIFACT = /\b(?:e-?mails?|proposals?|contracts?|deliverables?)\b/i;
const PROFESSIONAL_CONTEXT = /\b(?:client|partner|sponsor|business|professional|formal|commercial)\b/i;
const WORK_ARTIFACT = /\b(?:follow[- ]ups?|reports?|decks?|presentations?|briefs?|communications?|updates?|campaigns?|responses?|apolog(?:y|ies)|letters?|messages?)\b/i;
const PROFESSIONAL_STATUS = /^(?:what(?:['’]s| is| are)|how(?:['’]s| is| are)|where(?:['’]s| is| are)|any|status|updates?)\b/i;

/** Tone is separate from a task receipt: a polite request need not become a completed-task report. */
function professionalIntent(asked) {
  const request = asked.replace(REQUEST_PREFIX, "");
  const action = PROFESSIONAL_ACTION.exec(request)?.[1]?.toLowerCase();
  if (action) {
    const target = request.slice(action.length).trim();
    const creative = /^(?:(?:a|an|the|some)\s+)?(?:joke|story|song|poem|meme|parody)\b/i.test(target);
    const work = !creative && (PROFESSIONAL_ARTIFACT.test(target) ||
      (PROFESSIONAL_CONTEXT.test(target) && WORK_ARTIFACT.test(target)));
    if (work) {
      return { work, draft: /^(?:draft|writ|compos|prepar|edit|revis|proofread|creat|mak|finaliz)/.test(action) };
    }
  }
  const status = PROFESSIONAL_STATUS.test(asked) &&
    /\b(?:our|my|the|this|these)\b/i.test(asked) &&
    (PROFESSIONAL_CONTEXT.test(asked) || PROFESSIONAL_ARTIFACT.test(asked)) &&
    /\b(?:status|progress|updates?|due|deadline|deliverables?)\b/i.test(asked);
  return { work: status, draft: false };
}

/**
 * The reply as Telegram gets it. Task reports lead with the outcome and skip
 * banter; ordinary chat keeps an ack and at most one brief, original bit.
 * The user's message is never echoed or concatenated, and banter stays out of
 * code, patches, financial and quality-critical work.
 */
export function composeReply({ ack = "", body = "", quip = "", prompt = "", model = "" } = {}) {
  const asked = String(prompt || "").trim();
  const { intent, reply } = courtesyIntent(asked);
  if (reply) return reply;
  const professional = professionalIntent(intent);
  // A draft is deliverable text, not a task receipt. Preserve its literal content,
  // including a Model: or Lane: field, and only remove an exact standalone echoed ask.
  if (professional.draft) {
    let draft = String(body ?? "").trim();
    for (const echo of new Set([asked, intent].filter(Boolean))) {
      draft = draft.replace(new RegExp(`^${escapeText(echo)}(?:[ \\t]*\\r?\\n|$)`, "i"), "").trimStart();
    }
    return draft;
  }

  let clean = stripMarkup(body);
  // Never echo the reader's own words back at them.
  if (asked) {
    clean = clean
      .replace(new RegExp(escapeText(asked), "gi"), "")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/^[\s.,!?\u2026]+/, "")
      .replace(/[\s,]+([.!?])/g, "$1")
      .trim();
  }
  // A body that simply repeats the same sentence is collapsed once.
  clean = clean.replace(/^(.{3,160}?)([.!?]?)(?:\s+\1\2)+$/i, "$1$2").trim();
  const head = bare(ack);
  if (head) clean = clean.replace(new RegExp(`^${escapeText(head)}[.!\u2026]*[\s,]*`, "i"), "").trim();

  // A model may echo the request without its courtesy prefix. Strip a leading
  // exact echo here, not quoted text or a substring elsewhere in the reply.
  if (intent && intent !== asked) {
    const echo = new RegExp(`^(?:${escapeText(intent)}(?=$|[\\s,.!?\\u2026])[\\s,.!?\\u2026]*)+`, "i");
    clean = clean.replace(echo, "").trim();
  }
  const task = isTaskPrompt(intent);
  const work = professional.work || WORK_TOPIC.test(`${asked}\n${clean}`);
  const lines = [];
  if (task) {
    const modelName = String(model || "").trim();
    const report = clean.replace(/^\s*(?:model|lane|resolved model)\s*:\s*\S.*$/gim, "").trim();
    if (report) lines.push(report);
    if (modelName) lines.push(`model: ${modelName}`);
  } else {
    if (ack) lines.push(ack);
    if (clean) lines.push(clean);
  }
  const already = Object.values(BITS).flat().some((bit) => clean.toLowerCase().includes(bit.toLowerCase()));
  const restates = quip && head && quip.toLowerCase().includes(head.toLowerCase());
  const serious = /\b(?:no model lane answered|no provider request was sent|no free lane|rate limit|credit limit|quota|outage|not configured|unavailable|failed|failure|serious failure)\b/i.test(clean);
  if (quip && !task && !work && !already && !restates && !serious) lines.push(quip);
  return lines.filter(Boolean).join("\n\n");
}

/** Markdown a chat reply does not need: headings, bold, code fences. */
export function stripMarkup(text) {
  return String(text || "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^```[a-z]*\n?/gim, "")
    .replace(/^```$/gm, "")
    .trim();
}

/** The durable facts in `.internal/AGENT_MEMORY.md` (14.3): list lines only. */
export function memoryFrom(text, { limit = 40 } = {}) {
  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, ""))
    .slice(0, limit);
}

/** One task record, from `.internal/TASKS/<id>.md`. */
export function taskFrom(text, id) {
  const fields = {};
  for (const line of String(text || "").split("\n").slice(0, 12)) {
    const match = /^([a-z]+):\s*(.+)$/i.exec(line.trim());
    if (match) fields[match[1].toLowerCase()] = match[2].trim();
  }
  const heading = /^#\s+(.+)$/m.exec(String(text || ""));
  return {
    id: fields.id || id,
    title: fields.title || (heading ? heading[1].trim() : id),
    state: (fields.state || "open").toLowerCase(),
    next: fields.next || "",
  };
}

/* ---- 14.4: a cron line, and the scheduled jobs it describes ---- */

const CRON_RANGES = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 6],
];

/** One field of a cron line against one value: star, step, single, range, list. */
export function cronFieldMatches(field, value, [min, max]) {
  const text = String(field || "*").trim();
  if (!text) return false;
  return text.split(",").some((part) => {
    const step = /^(.+)\/(\d+)$/.exec(part.trim());
    if (part.trim() === "*") return true;
    if (step) {
      const base = step[1] === "*" ? `${min}-${max}` : step[1];
      const [lo, hi] = base.split("-").map(Number);
      const every = Number(step[2]);
      if (!every) return false;
      return value >= lo && value <= (Number.isFinite(hi) ? hi : max) && (value - lo) % every === 0;
    }
    const range = /^(\d+)-(\d+)$/.exec(part.trim());
    if (range) return value >= Number(range[1]) && value <= Number(range[2]);
    if (/^\d+$/.test(part.trim())) return Number(part.trim()) === value;
    return false;
  });
}

/** True when every field of a cron line can name at least one real value. */
export function cronValid(expression) {
  const fields = String(expression || "").trim().split(/\s+/);
  if (fields.length !== 5) return false;
  return fields.every((field, index) => {
    const [min, max] = CRON_RANGES[index];
    for (let value = min; value <= max; value += 1) {
      if (cronFieldMatches(field, value, [min, max])) return true;
    }
    return false;
  });
}

/** True when a five-field cron line names this minute. */
export function cronMatches(expression, date = new Date()) {
  const fields = String(expression || "").trim().split(/\s+/);
  if (fields.length !== 5) return false;
  const values = [date.getUTCMinutes(), date.getUTCHours(), date.getUTCDate(), date.getUTCMonth() + 1, date.getUTCDay()];
  return fields.every((field, index) => cronFieldMatches(field, values[index], CRON_RANGES[index]));
}

/** The next UTC minute a cron line names, or null within a year. */
export function nextRun(expression, from = new Date()) {
  const start = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), from.getUTCHours(), from.getUTCMinutes()));
  for (let minute = 1; minute <= 366 * 24 * 60; minute += 1) {
    const at = new Date(start.getTime() + minute * 60_000);
    if (cronMatches(expression, at)) return at.toISOString();
  }
  return null;
}

/** A schedule file as a list of jobs, with only the fields a bot needs. */
export function jobsFrom(schedule) {
  const jobs = Array.isArray(schedule?.jobs) ? schedule.jobs : [];
  return jobs
    .filter((job) => job && job.id && job.cron)
    .map((job) => ({
      id: String(job.id),
      cron: String(job.cron),
      prompt: String(job.prompt || ""),
      paused: Boolean(job.paused),
      lastRun: job.lastRun ? String(job.lastRun) : "",
    }));
}

/** The jobs that should run at this minute and have not run this minute. */
export function dueJobs(schedule, now = new Date()) {
  const stamp = now.toISOString().slice(0, 16);
  return jobsFrom(schedule).filter((job) => !job.paused && cronMatches(job.cron, now) && job.lastRun.slice(0, 16) !== stamp);
}

/** `/jobs add "<cron>" <prompt>` or `/jobs pause <id>` or `/jobs rm <id>`. */
export function jobCommand(text) {
  const match = /^\/jobs(?:\s+(.*))?$/i.exec(String(text || "").trim());
  if (!match) return null;
  const rest = (match[1] || "").trim();
  if (!rest) return { action: "list", id: "" };
  const [verb, ...tail] = rest.split(/\s+/);
  if (verb === "pause" || verb === "resume" || verb === "rm") return { action: verb, id: tail[0] || "" };
  if (verb === "add") {
    const cron = tail.slice(0, 5).join(" ");
    const prompt = tail.slice(5).join(" ");
    return { action: "add", id: "", cron, prompt };
  }
  return { action: "unknown", id: "", detail: verb };
}

/** The schedule after a command, and the line to answer with. */
export function applyJobCommand(schedule, command) {
  const jobs = jobsFrom(schedule);
  if (!command) return { schedule: { jobs }, reply: "that was not a /jobs command." };
  if (command.action === "list") {
    return {
      schedule: { jobs },
      reply: jobs.length
        ? jobs.map((job) => `${job.id}${job.paused ? " (paused)" : ""} ${job.cron} — ${job.prompt}`).join("\n")
        : "no jobs yet. add one like /jobs add 0 8 * * * check the repos.",
    };
  }
  if (command.action === "add") {
    if (!command.cron || !cronValid(command.cron)) {
      return { schedule: { jobs }, reply: "that cron line does not name a real minute. five fields, utc." };
    }
    const id = String(jobs.length + 1);
    const prompt = command.prompt || "a scheduled check";
    return { schedule: { jobs: [...jobs, { id, cron: command.cron, prompt, paused: false, lastRun: "" }] }, reply: `job ${id} set: ${command.cron} — ${prompt}` };
  }
  const job = jobs.find((entry) => entry.id === command.id);
  if (!job) return { schedule: { jobs }, reply: `no job ${command.id}. /jobs lists them.` };
  if (command.action === "rm") {
    return { schedule: { jobs: jobs.filter((entry) => entry.id !== command.id) }, reply: `job ${command.id} removed.` };
  }
  const paused = command.action === "pause";
  return {
    schedule: { jobs: jobs.map((entry) => (entry.id === command.id ? { ...entry, paused } : entry)) },
    reply: `job ${command.id} ${paused ? "paused" : "running again"}.`,
  };
}

/** A finished job's text to Andy. Nothing to say is no message (14.4). */
export function jobNotice(job, { ok = true, line = "" } = {}) {
  if (!job) return "";
  const head = ok ? `done: ${job.prompt}` : `failed: ${job.prompt}`;
  return line ? `${head}\n${line}` : head;
}
