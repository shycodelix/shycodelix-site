/* ---------------------------------------------------------------------------
   test-agent — the vendored agent layer, held to the same claims upstream makes.

   `packages/avante-engine/src/agent.js` is a copy of the pure half of
   `@avante/ai-cli` (see its header). This suite is the site's own tripwire: if
   the copy is re-vendored wrong, the terminal's router or Buffy's plan breaks
   here rather than on a visitor's screen. The upstream suite
   (`avante/scripts/test-ai-cli.mjs`) is the source of truth for the maths; this
   file asserts the contract the desk actually depends on.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import {
  MODEL_POOL,
  EDGE_MODEL,
  pickModel,
  describeModel,
  cyclePermission,
  permissionMode,
  formatElapsed,
  consolidate,
  renderPlan,
  SPONSORS,
  sponsorFor,
  adsEnabled,
  sponsorCard,
  createAgentSession,
  parseSlash,
  SLASH_COMMANDS,
  laneOf,
  handlingOf,
  describeLane,
  createAllowance,
  FREE_TIER,
  planJobs,
  jobNote,
  railGroups,
  relativeAge,
  PROMPT_PROFILES,
  SAFETY,
  profileById,
  parseStructured,
  planEnsemble,
  judgeCandidates,
  TELEGRAM_LIMIT,
  TELEGRAM_COALESCE_MS,
  TELEGRAM_COMMANDS,
  TELEGRAM_COMMAND_ALIASES,
  resolveTelegramCommand,
  parseTelegramCommand,
  telegramSessionKey,
  coalesceTexts,
  chunkReply,
  sameSecret,
  allowlistFromEnv,
  chatAllowed,
  SKILL_ROUTES,
  resolveSkillRoute,
  SYNC_REPOS,
  syncLedger,
  ABSORB_STAGES,
  ABSORB_TARGETS,
  PERMISSIVE_LICENSES,
  licenseAccepted,
  absorbRecord,
  noticeEntry,
  verifyBeforeClose,
  absorbPlan,
} from "../packages/avante-engine/src/agent.js";
import * as agentModule from "../packages/avante-engine/src/agent.js";

test("the vendored router answers offline first, and the tier a task asks for", () => {
  assert.equal(pickModel({ keyed: false }).model.id, EDGE_MODEL.id, "no key means the edge profile");
  assert.equal(pickModel({ task: "edit", keyed: true }).model.tier, "code");
  assert.equal(pickModel({ task: "chat", keyed: true }).model.tier, "fast");
  assert.ok(MODEL_POOL.length >= 6, "the pool the terminal lists is not empty");
  assert.match(describeModel(EDGE_MODEL), /offline/);
});

test("the permission pill starts safe and cycles three ways", () => {
  assert.equal(permissionMode(undefined).id, "ask");
  assert.equal(cyclePermission("ask"), "auto");
  assert.equal(cyclePermission("auto"), "bypass");
  assert.equal(cyclePermission("bypass"), "ask");
});

test("Buffy's plan orders by dependency and says what it folded", () => {
  const plan = consolidate([
    { id: "one", repo: "avante", title: "the bench baseline" },
    { id: "two", repo: "avante", title: "the bench  baseline", blockedBy: ["one"] },
    { id: "three", repo: "site", title: "a caption verdict", blockedBy: ["two"] },
  ]);
  assert.deepEqual(plan.duplicates, [{ id: "two", of: "one" }]);
  assert.deepEqual(plan.order, ["one", "three"], "a deduped dependency is no longer a dependency");
  const text = renderPlan(plan);
  assert.match(text, /### avante \(1\)/);
  assert.match(text, /duplicates folded: two→one/);
});

test("the sponsored card is deterministic, disclosed, and can be off", () => {
  assert.equal(sponsorFor(0).id, SPONSORS[0].id);
  assert.match(sponsorFor(1).disclosure, /subsidized/);
  // One card per turn, and the next turn is somebody else's: a slot that showed
  // the same sponsor forever would be a banner, not a rotation.
  if (SPONSORS.length > 1) assert.notEqual(sponsorFor(0).id, sponsorFor(1).id);
  assert.equal(createAgentSession().ads, true, "the setting starts on");
  // The setting is not enough any more: the network has to be real. No flag, no
  // card, whatever the visitor's setting says.
  assert.equal(adsEnabled({ ads: true }), false, "an unwired slot is off");
  assert.equal(adsEnabled({ ads: true }, { AVANTE_ADS_LIVE: "true" }), true);
  assert.equal(adsEnabled({ ads: false }, { AVANTE_ADS_LIVE: "true" }), false, "off means no card is rendered at all");
  assert.equal(adsEnabled(), false, "an unset setting with no network renders nothing");
  assert.equal(sponsorCard({ env: { AVANTE_ADS_LIVE: "true" }, surface: "hud" }), null, "never in a HUD");
});

test("the session persists a mode and survives a corrupt row", () => {
  const memory = new Map();
  const store = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  const session = createAgentSession({ store, limit: 2 });
  session.append([{ text: "a" }, { text: "b" }, { text: "c" }]);
  assert.equal(session.rows.length, 2);
  session.setPermission("auto").save();
  assert.equal(createAgentSession({ store }).permission, "auto");
  memory.set("avante.agent.v1", '{"rows":[');
  assert.equal(createAgentSession({ store }).permission, "ask", "a truncated session reads as the default");
});

test("the composer separates a slash command from a sentence", () => {
  assert.equal(parseSlash("write me a function"), null);
  assert.equal(parseSlash("/buffy").known, true);
  assert.equal(parseSlash("/nonsense").known, false);
  assert.equal(formatElapsed(65_000), "Worked for 1m 05s");
});



test("the vendored router names a lane and a disclosure for every model", () => {
  for (const model of MODEL_POOL) {
    assert.ok(laneOf(model).id, `${model.id} has no lane`);
    assert.match(describeLane(model), /· /, `${model.id} has no disclosure line`);
  }
  assert.equal(handlingOf(EDGE_MODEL), "local", "the edge profile is local");
  assert.equal(laneOf("qwen3-coder").id, "uncensored-code");
});

test("the free tier spends per lane and refuses what does not fit", () => {
  const memory = new Map();
  const store = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  const allowance = createAllowance({ store, today: "2026-12-10" });
  assert.equal(allowance.remaining(), FREE_TIER.turnsPerDay);
  assert.equal(allowance.spend("deep-synth").ok, true);
  assert.equal(allowance.remaining(), FREE_TIER.turnsPerDay - 3);
  let guard = 100;
  while (allowance.remaining() > 2 && guard-- > 0) allowance.spend("fast-scout");
  assert.equal(allowance.canAfford("deep-synth").ok, false);
  assert.equal(allowance.spend("deep-synth").ok, false);
  assert.equal(allowance.roll("2026-12-11").remaining(), FREE_TIER.turnsPerDay);
});

test("Buffy's jobs carry an honest strip and the rail never duplicates a row", () => {
  const jobs = planJobs([{ id: "a", repo: "avante", title: "one" }, { id: "b", repo: "site", title: "two" }]);
  assert.equal(jobNote(jobs), "0 of 2 verified · 2 queued");
  const now = 10 * 3_600_000;
  const groups = railGroups(
    [
      { id: "p", title: "Pinned", pinned: true, updatedAt: now - 3_600_000 },
      { id: "a", title: "Active", active: true, updatedAt: now - 5_000 },
      { id: "h", title: "Old", updatedAt: now - 2 * 86_400_000 },
    ],
    now,
  );
  assert.deepEqual(groups.pinned.map((row) => row.id), ["p"]);
  assert.equal(groups.pinned[0].age, "1h");
  assert.equal(groups.active[0].age, "now");
  assert.equal(groups.sessions[0].age, "2d");
  assert.equal(Object.values(groups).reduce((sum, list) => sum + list.length, 0), 3);
  assert.equal(relativeAge(now, now), "now");
});


/* ---------- the composer's profiles, the parser and the ensemble ---------- */

test("the profile picker is the upstream four, and the boundary is stated once", () => {
  assert.deepEqual(
    PROMPT_PROFILES.map((profile) => profile.id),
    ["diff-only", "architect", "direct", "verifier"],
    "a re-vendor that drops or renames a profile fails here, not in the picker",
  );
  for (const profile of PROMPT_PROFILES) {
    assert.ok(profile.label && profile.system, `${profile.id} needs a label and a system line`);
    assert.equal(profileById(profile.id).id, profile.id);
  }
  assert.equal(profileById("nope").id, "diff-only", "an unknown id falls back rather than throwing");
  assert.match(SAFETY, /^No malware/, "the boundary every profile inherits, in upstream's words");
});

test("a structured answer is three parts, and a fence is a patch", () => {
  const parts = parseStructured(
    "planning\n<thinking>read the file first</thinking>\nhere:\n```js\nconst x = 1;\n```\ndone",
  );
  assert.equal(parts.reasoning, "read the file first", "the reasoning block is lifted out");
  assert.equal(parts.language, "js");
  assert.equal(parts.patch, "const x = 1;", "the patch keeps no trailing newline");
  assert.ok(parts.prose.includes("planning") && parts.prose.includes("done"));
  assert.ok(!parts.prose.includes("const x"), "the patch is not printed twice");
  assert.ok(!parts.prose.includes("read the file"), "the reasoning is not printed twice");
  assert.deepEqual(
    parseStructured(),
    { reasoning: "", language: "", patch: "", prose: "" },
    "an empty answer formats as empty strings, never undefined",
  );
});

test("the ensemble plans two lanes and never crowns an unverifiable answer", () => {
  const plan = planEnsemble("port the bench", { width: 2 });
  assert.equal(plan.prompt, "port the bench");
  assert.equal(plan.candidates.length, 2, "the default fan-out is two lanes");
  for (const candidate of plan.candidates) assert.ok(candidate.model?.id, `${candidate.lane} has no model`);
  assert.equal(plan.safety, SAFETY, "every fan-out carries the same boundary");
  assert.ok(plan.judge?.id, "and names the judge that will pick");
  const judged = judgeCandidates([
    { id: "a", ok: true, complete: true, todos: 0 },
    { id: "b", ok: false, complete: true, todos: 2 },
  ]);
  assert.equal(judged.best.id, "a", "a verified, complete patch outranks a cleaner sentence");
  assert.equal(judged.reason, "verified");
  assert.equal(judgeCandidates([{ id: "c", ok: false, complete: false, todos: 3 }]).reason, "no verifiable candidate");
  assert.equal(judgeCandidates([]).reason, "empty");
});

/* ---------- the parity contract with upstream ---------- */

test("the copy carries upstream's agent exports and the site-specific transport adapter", () => {
  // The list is written out, not derived: a re-vendor that drops a table or a
  // section-14 helper fails here. `contextFromStatus` is the site's own reader
  // of `status.json`; the engine builds the same facts with `contextFromSources`.
  // `packages/avante-engine/src/agent.js` is upstream's `ai-cli.js` minus the
  // registry the CLI owns (COMMANDS, cliName, commandById, validateArgs,
  // renderHelp). The five live in the Rust CLI and `crates/avante-cli`, so the
  // site has no surface for them and never imports them. Everything else must be
  // present: a re-vendor that forgets a table fails here rather than at the
  // first turn that reads it. The site also exports the same pure courtesyIntent
  // parser for its transport; no duplicate greeting grammar lives there.
  //
  // Added with the greeting fix: upstream `ai-cli.js` exports both, and the
  // vendored copy carries them, so the parity list names them. The ads gate
  // (`ADS_LIVE_ENV`, `NO_AD_SURFACES`, `adsLive`, `sponsorAllowed`,
  // `sponsorCard`) and the money report (`MONEY_FREE`, `moneyLine`,
  // `modelReport`) came with section 17 and are held the same way.
  assert.deepEqual(
    Object.keys(agentModule).sort(),
    [
      "ABSORB_STAGES",
      "ABSORB_TARGETS",
      "ADS_LIVE_ENV",
      "BITS",
      "BOT_PERSONA",
      "DATA_HANDLING",
      "EDGE_MODEL",
      "FREE_TIER",
      "HANDLING_BY_MODEL",
      "JOB_STATUS",
      "LANE_BY_MODEL",
      "MODEL_LANES",
      "MODEL_POOL",
      "MODEL_TIERS",
      "MONEY_FREE",
      "NO_AD_SURFACES",
      "PERMISSION_MODES",
      "PERMISSIVE_LICENSES",
      "PERSONALITY",
      "PROMPT_PROFILES",
      "RAIL_GROUPS",
      "SAFETY",
      "SESSION_VIEWS",
      "SKILL_ROUTES",
      "SLASH_COMMANDS",
      "SPONSORS",
      "SPONSOR_DISCLOSURE",
      "SYNC_REPOS",
      "TASK_TIERS",
      "TELEGRAM_ALLOWLIST_ENV",
      "TELEGRAM_COALESCE_MS",
      "TELEGRAM_COMMANDS",
      "TELEGRAM_COMMAND_ALIASES",
      "TELEGRAM_LIMIT",
      "TRACE_VERBS",
      "VOICE_RULES",
      "absorbPlan",
      "absorbRecord",
      "ackFor",
      "adsEnabled",
      "adsLive",
      "allowlistFromEnv",
      "applyJobCommand",
      "botSystemPrompt",
      "chatAllowed",
      "chunkReply",
      "coalesceTexts",
      "collectResults",
      "composeReply",
      "consolidate",
      "contextFromStatus",
      "courtesyIntent",
      "createAgentSession",
      "createAllowance",
      "cronFieldMatches",
      "cronMatches",
      "cronValid",
      "cyclePermission",
      "describeLane",
      "describeModel",
      "dueJobs",
      "finishJob",
      "formatElapsed",
      "greetingFor",
      "handlingOf",
      "isStateQuestion",
      "jobCommand",
      "jobNote",
      "jobNotice",
      "jobsFrom",
      "judgeCandidates",
      "laneOf",
      "licenseAccepted",
      "memoryFrom",
      "modelReport",
      "modelsForLane",
      "moneyLine",
      "nextRun",
      "noticeEntry",
      "parseSlash",
      "parseStructured",
      "parseTelegramCommand",
      "permissionMode",
      "pickModel",
      "planEnsemble",
      "planJobs",
      "planWaves",
      "profileById",
      "quipFor",
      "railGroups",
      "relativeAge",
      "renderPlan",
      "renderWaves",
      "resolveSkillRoute",
      "resolveTelegramCommand",
      "sameSecret",
      "sponsorAllowed",
      "sponsorCard",
      "sponsorFor",
      "startJob",
      "statusBrief",
      "stripMarkup",
      "syncLedger",
      "taskFrom",
      "telegramSessionKey",
      "telegramStatus",
      "thanksFor",
      "traceStep",
      "verifyBeforeClose",
    ]
  );
  // The slash registry is the other half of the contract: the desk's terminal
  // answers `/prompt` because upstream lists it, so the two registries move
  // together or not at all.
  assert.deepEqual(
    SLASH_COMMANDS.map((entry) => entry.id),
    ["model", "buffy", "plan", "permissions", "prompt", "ads", "allowance", "sessions", "clear"],
  );
});

/* ---------- the Telegram bridge and the absorption gate (vendored) ---------- */

test("the bot's commands are the registry, and the webhook's guards fail closed", () => {
  assert.deepEqual(TELEGRAM_COMMANDS.map((entry) => entry.id), ["start", "buffy", "model", "status", "improve", "absorb", "sync", "skills", "plugins", "awake", "image", "clear", "reset"]);
  const buffy = parseTelegramCommand("/buffy re-record the bench");
  assert.equal(buffy.command, "buffy");
  assert.equal(buffy.arg, "re-record the bench");
  assert.equal(parseTelegramCommand("fix the bench"), null, "a sentence is a prompt");
  assert.equal(telegramSessionKey(42), "tg:42", "the key the rail mirrors");
  assert.equal(TELEGRAM_LIMIT, 4000);
  const long = "a".repeat(64);
  assert.equal(sameSecret(long, long), true);
  assert.equal(sameSecret(long, long.slice(0, 63)), false);
  assert.deepEqual(allowlistFromEnv(" 1, 2,,3 "), ["1", "2", "3"]);
  assert.equal(chatAllowed([], "1"), false, "an unset allowlist allows nobody");
  assert.equal(chatAllowed(["1"], ""), false);
  // `/ava` is the manager's own name and it resolves to the command the
  // transport answers, exactly as the one alias table says.
  assert.deepEqual(TELEGRAM_COMMAND_ALIASES, { ava: "buffy" });
  assert.equal(resolveTelegramCommand("AVA"), "buffy");
  const ava = parseTelegramCommand("/ava ship the fix");
  assert.equal(ava.command, "buffy");
  assert.equal(ava.known, true);
  assert.equal(ava.arg, "ship the fix");
});

test("the vendored skill router and sync matrix answer the two read-only commands", () => {
  assert.ok(SKILL_ROUTES.length >= 4);
  assert.equal(resolveSkillRoute("the garage glb is missing").id, "3d");
  assert.equal(resolveSkillRoute("absorb anomalyco/rune").id, "absorb");
  assert.equal(resolveSkillRoute("delete the temp file"), null, "a plain prompt is plain");
  assert.equal(resolveSkillRoute(""), null);
  assert.equal(SYNC_REPOS[0].repo, "shycodelix/avante", "upstream is first in the matrix");
  assert.match(syncLedger(), /push order: avante first/);
  assert.match(syncLedger(), /never a force/);
  for (const row of SYNC_REPOS) assert.ok(syncLedger().includes(row.repo));
});

test("a reply chunks on the boundaries a reader would break on, and loses nothing", () => {
  assert.deepEqual(chunkReply("short"), ["short"]);
  assert.deepEqual(chunkReply(""), []);
  assert.deepEqual(chunkReply("a\n\nb\nc", 4), ["a", "b\nc"]);
  const hard = "x".repeat(10_000);
  const chunks = chunkReply(hard, TELEGRAM_LIMIT);
  assert.equal(chunks.join(""), hard, "nothing is dropped, not even a hard split");
  for (const chunk of chunks) assert.ok(chunk.length <= TELEGRAM_LIMIT, "every chunk is sendable");
});

test("a hard split keeps whole Unicode code points and never drops or duplicates text", () => {
  const loneSurrogate = (chunk) => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(chunk);
  const lossless = (source, limit = TELEGRAM_LIMIT) => {
    const parts = chunkReply(source, limit);
    assert.ok(parts.length >= 1, "non-empty text always has at least one chunk");
    assert.equal(parts.join(""), source, "no dropped tail and no repeated text");
    for (const part of parts) {
      assert.ok(part.length > 0 && part.length <= limit, `chunk length ${part.length} must fit ${limit}`);
      assert.equal(loneSurrogate(part), false, "a chunk never contains a lone surrogate");
    }
    return parts;
  };
  assert.deepEqual(lossless("a".repeat(TELEGRAM_LIMIT)), ["a".repeat(TELEGRAM_LIMIT)], "exactly at the limit is one chunk");
  assert.deepEqual(lossless("a".repeat(TELEGRAM_LIMIT + 1)).map((part) => part.length), [TELEGRAM_LIMIT, 1], "one unit over splits conservatively");
  const emoji = "a" + "😀".repeat(2500);
  const emojiParts = lossless(emoji);
  assert.deepEqual(emojiParts.map((part) => part.length), [3999, 1002], "the full 4000-unit boundary steps back to keep the emoji whole");
  assert.ok(emojiParts[0].endsWith("😀"), "the first chunk ends with a complete emoji");
  for (const [source, limit] of [
    ["a" + "🇵🇭".repeat(1200), TELEGRAM_LIMIT],
    ["a" + "👩‍💻".repeat(900), TELEGRAM_LIMIT],
    ["Mixed: Hello, 世界! مرحبا नमस्ते — " + "😀🚀🇵🇭👩‍💻e\u0301".repeat(180), TELEGRAM_LIMIT],
    ["a".repeat(9000) + "TAIL-🙂", TELEGRAM_LIMIT],
    ["a" + "e\u0301".repeat(2500), TELEGRAM_LIMIT],
  ]) lossless(source, limit);
  let state = 427 >>> 0;
  const rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const units = ["a", "Z", "0", " ", "-", "é", "e\u0301", "中", "مرحبا", "नमस्ते", "😀", "🚀", "👩‍💻", "🇵🇭"];
  for (let i = 0; i < 200; i += 1) {
    const length = 1 + Math.floor(rng() * 500);
    let sample = "";
    for (let j = 0; j < length; j += 1) sample += units[Math.floor(rng() * units.length)];
    const limit = 2 + Math.floor(rng() * 30);
    const parts = chunkReply(sample, limit);
    assert.equal(parts.join(""), sample, "property: all text survives once");
    for (const part of parts) {
      assert.ok(part.length <= limit, `property: ${part.length} <= ${limit}`);
      assert.equal(loneSurrogate(part), false, "property: no lone surrogates");
    }
  }
});

test("a paste that Telegram split into updates reads as one prompt", () => {
  assert.equal(TELEGRAM_COALESCE_MS, 750, "the window both transports share");
  assert.deepEqual(coalesceTexts(["line one", "line two"]), "line one\nline two");
  assert.deepEqual(coalesceTexts(["  spaced  ", "", "  "]), "spaced", "blank updates are dropped, not joined");
  assert.equal(coalesceTexts([]), "", "an empty window is an empty prompt, never a crash");
  assert.equal(coalesceTexts(), "");
});

test("the absorption gate refuses an unlicensed source and closes only on evidence", () => {
  assert.deepEqual(ABSORB_STAGES, ["inspect", "license", "distill", "verify"]);
  assert.deepEqual(ABSORB_TARGETS, ["repo", "agent", "app"]);
  for (const id of PERMISSIVE_LICENSES) assert.equal(licenseAccepted(id), true, `${id} is on the list`);
  assert.equal(licenseAccepted("GPL-3.0"), false, "a copyleft source is refused, not reviewed");
  const sha = "a".repeat(40);
  const record = absorbRecord({ source: "anomalyco/rune", kind: "agent", license: "MIT", commit: sha });
  assert.equal(record.stages.length, 4);
  assert.equal(record.notice, "THIRD_PARTY_NOTICES.md");
  assert.match(noticeEntry(record), /— MIT — upstream anomalyco\/rune @ a{40}/);
  assert.throws(() => absorbRecord({ source: "x", license: "GPL-3.0", commit: sha }), /not on the permissive list/);
  assert.throws(() => absorbRecord({ source: "x", license: "MIT", commit: "short" }), /40-character/);
  const clean = verifyBeforeClose({ golden: true, cargo: true, tsc: true, primitiveBlocks: 0, downscales: 0 });
  assert.deepEqual(clean, { ok: true, reasons: [] });
  const dirty = verifyBeforeClose({ golden: false, cargo: true, tsc: false, primitiveBlocks: 2, downscales: 1 });
  assert.equal(dirty.ok, false);
  assert.match(dirty.reasons.join(" | "), /2 primitive-block fallback/);
  assert.match(dirty.reasons.join(" | "), /1 downscaled asset/);
  assert.equal(absorbPlan("a tool", { kind: "app" }).stages[3].stage, "verify");
});

// The corresponding pure fixtures from Engine commit 81adc6e8.
const { botSystemPrompt, greetingFor, thanksFor, ackFor, composeReply } = agentModule;
test("R-593 consumer: the existing shared voice recipe carries style and professional drafting once", () => {
  const prompt = botSystemPrompt({});
  assert.equal((prompt.match(/Avoid unnecessary dashes or hyphens/g) || []).length, 1);
  assert.match(prompt, /preserve necessary compounds, literal quotes, names, URLs, code, commands, dates, identifiers and numbers/);
  assert.match(prompt, /Banter stays out of professional emails, client or partner work/);
  assert.equal((prompt.match(/irreverent/gi) || []).length, 1);
  assert.match(prompt, /no model-name or lane footer/i);
});

test("R-593 consumer: explicit professional writing, review and status get the supplied answer without banter", () => {
  const body = "Draft: Hello Alex, the proposal is attached for review.";
  const quip = "we are so back";
  const model = "fixture/model:free";
  const prompts = [
    "Draft a professional email to the sponsor",
    "Can you draft an email to the sponsor?",
    "Could you help write a formal client follow-up?",
    "What is our client deliverables status?",
    "Can you review the partner proposal?",
    "Write a business report for the client",
    "Can you send a contract update?",
    "Create a professional email for the sponsor",
    "Create a client report",
    "Make an email draft for the sponsor",
    "Please help me draft an email",
    "Help me draft a professional email",
    "I need you to please draft a sponsor email",
    "Would you mind reviewing the partner proposal?",
    "What’s our client deliverables status?",
    "Draft a formal apology for a client",
    "Prepare a response to the sponsor",
  ];
  for (const prompt of prompts) {
    const reply = composeReply({ ack: "", prompt, body, quip, model });
    assert.equal(reply, body, prompt);
  }
});

test("R-593 consumer: mixed courtesy preserves the actual task or inquiry; social-only still gets one line", () => {
  const body = "Draft: Hello Alex, the proposal is attached for review.";
  const quip = "we are so back";
  const prompts = [
    "Hi. Can you draft an email to the sponsor?",
    "Hello, Hosh, could you help write a formal client follow-up?",
    "thanks hosh, please review the partner proposal",
    "Hi, thanks, can you draft an email for review?",
    "Thanks! Hey, can you review the partner proposal?",
    "Good morning. What is our client deliverables status?",
    "nice one, could you review the proposal?",
    "THANKS for the update. Could you draft a sponsor email?",
  ];
  for (const prompt of prompts) {
    assert.equal(greetingFor(prompt), "", prompt);
    assert.equal(thanksFor(prompt), "", prompt);
    assert.ok(ackFor(prompt), prompt);
    const reply = composeReply({ ack: "", prompt, body, quip });
    assert.equal(reply, body, prompt);
  }
  for (const [prompt, expected] of [
    ["Hi", "hey"], ["Thanks", "any time"], ["Good evening", "evening"],
    ["Hello, Hosh", "hey"], ["thanks hosh", "any time"], ["Hi there!", "hey"],
    ["Hi, thanks", "hey"], ["Thanks! Hey", "any time"],
    ["  THANK YOU SO MUCH, Ava!  ", "any time"],
  ]) {
    assert.equal(ackFor(prompt), "", prompt);
    assert.equal(composeReply({ ack: "on it", prompt, body, quip }), expected, prompt);
  }
});

test("R-593 consumer: casual language, substantive greeting and hyphenated words are not mistaken for social-only or business work", () => {
  const body = "Here is the answer.";
  const quip = "we are so back";
  for (const prompt of [
    "What is email?",
    "Can you tell me a joke about office life?",
    "Can you write a joke about emails?",
    "That client meeting was exhausting, anyway how are you?",
    "What's the weather?",
    "Thanks, what is the weather?",
    "Hello world",
    "Hi-fi headphones are my favourite.",
    "Hi, can you explain the word email?",
    "Yo-yo tricks are fun.",
  ]) {
    assert.equal(greetingFor(prompt), "", prompt);
    assert.equal(thanksFor(prompt), "", prompt);
    assert.equal(composeReply({ ack: "", prompt, body, quip, model: "fixture/model:free" }), body + "\n\n" + quip, prompt);
  }
  assert.equal(composeReply({ ack: "", prompt: "Hi, what's the weather?", body, quip: "" }), body);
});

test("R-593 consumer: professional and courtesy-prefixed drafting preserves literal names, commands, URLs, numbers, dates and quoted punctuation", () => {
  const body = 'Draft: Room-03, --dry-run, https://example.invalid/a-b?x=1-2, 2026-12-28, a1b2c3d, -5°C, 12–14, client-facing; "Keep the hyphen - and em dash — as written."';
  for (const prompt of ["Draft a professional email to the sponsor", "Hi, thanks, can you draft an email for review?"]) {
    assert.equal(composeReply({ ack: "", prompt, body, quip: "we are so back", model: "fixture/model:free" }), body, prompt);
  }
  const artifact = "Subject: Product specs\nModel: X-120\nLane: testing";
  for (const prompt of ["Write a professional email to the sponsor", "Create a business report for the client"]) {
    assert.equal(composeReply({ ack: "on it", prompt, body: artifact, quip: "we are so back", model: "fixture/model:free" }), artifact, prompt);
  }
  const report = composeReply({
    ack: "on it", prompt: "Hi, thanks, please fix the parser",
    body: "Fixed the parser. commit d401882c4\nnext: [ ] verify on CI",
    quip: "we are so back", model: "fixture/model:free",
  });
  assert.equal(report, "Fixed the parser. commit d401882c4\nnext: [ ] verify on CI\n\nmodel: fixture/model:free");
  const mixedEcho = composeReply({
    ack: "on it", prompt: "Hi, thanks, please fix the parser",
    body: "on it.\nplease fix the parser\nFixed the parser.",
    quip: "we are so back", model: "fixture/model:free",
  });
  assert.equal(mixedEcho, "Fixed the parser.\n\nmodel: fixture/model:free");
  const quotedDraft = 'Subject: Review\nThe customer wrote: "Draft a professional email to the sponsor".';
  const draftPrompt = "Draft a professional email to the sponsor";
  assert.equal(composeReply({ prompt: draftPrompt, body: quotedDraft, quip: "we are so back" }), quotedDraft);
  assert.equal(composeReply({ prompt: draftPrompt, body: draftPrompt + "\n" + quotedDraft, quip: "we are so back" }), quotedDraft);
});

test("R-593 consumer: professional action containing update or progress is not a project status query", () => {
  for (const prompt of [
    "Could you draft a sponsor email about our campaign update?",
    "Can you review the client progress report?",
    "Can you send a contract update?",
    "Can you draft a sponsor email about R-593 progress on the roadmap?",
    "Can you provide a client email about roadmap progress?",
    "Can you review the partner proposal on the roadmap?",
  ]) assert.equal(agentModule.isStateQuestion(prompt), false, prompt);
  for (const prompt of [
    "What did Buffy ship today?", "Show the roadmap", "Any progress?", "What is the status?",
    "Can you check the roadmap for our client deliverables?",
    "Can you check the progress of R-593 deliverables on the roadmap?",
    "Can you provide a progress update on client deliverables from the roadmap?",
  ]) {
    assert.equal(agentModule.isStateQuestion(prompt), true, prompt);
  }
});
