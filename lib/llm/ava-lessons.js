/**
 * Bounded, verified project lessons for hosted Ava. Only curated facts with
 * proof and licence enter a prompt; partial evidence is labelled a caveat and
 * is never reported as completion. Unrelated prompts get no lesson text.
 */
export const HOSTED_LESSONS = Object.freeze([
  Object.freeze({
    id: "k-0021", verification: "verified", license: "MIT",
    module: "lib/llm/router.js; app/api/telegram/webhook/route.server.js",
    proof: "site 02319cf3706c69f87e3c1f1c803a8865708b8022 CI 51338709071 green; Vercel dpl_5HTTEkkwpn5cPjUe2BSQkL5sTUEt READY",
    text: "Hosted Ava preflight failures are classified before any provider POST; a generic 429 stays rate-limited and is never reported as the confirmed daily free quota.",
  }),
  Object.freeze({
    id: "k-0024", verification: "verified", license: "MIT",
    module: "lib/llm/ava-roadmap.js; app/api/telegram/webhook/route.server.js",
    proof: "site R-386 commit; R-386 site tests green 149/149",
    text: "Hosted roadmap answers read the current public ROADMAP_LEDGER.md at the exact commit pin with a 2 MB cap, classify task commands before state questions, label the older build snapshot separately, and fail closed on bad pins or malformed ledgers.",
  }),
  Object.freeze({
    id: "k-0025", verification: "verified", license: "MIT",
    module: "packages/avante-engine-sdk/src/ava-index.js; knowledge.js; lessons.js",
    proof: "engine R-389 commit; R-389 red-before then green",
    text: "Project lessons carry verification status: live/verified facts include source proof and licence, partial lessons stay partial evidence not complete, stale or unverified lessons are excluded, and journal lessons deduplicate by source plus meaning.",
  }),
  Object.freeze({
    id: "k-0022", verification: "verified", license: "MIT",
    module: "packages/avante-engine-sdk/src/reminders.js",
    proof: "avante 97b7798395f107d14efdccd6f7d2257185076104",
    text: "Validate written calendar dates, clock ranges and explicit offsets before Date.UTC so impossible reminder dates never normalize silently.",
  }),
  Object.freeze({
    id: "k-0029", verification: "partial", license: "MIT",
    module: "apps/ava-desktop/crates/ava-core/src/chat.rs; process.rs",
    proof: "avante c331a0c08ea40a62d3daaea621fd791c758b196f; Rust 158819244936; Linux 158823109111; Windows 158824663983; Mac smoke cancelled 158823643856",
    text: "Native local chat uses authenticated /props slot context and /v1/chat/completions/input_tokens template-aware exact counts, capped at 4096 with 1200 reserved for output. Preserve required rules and current ask; bound optional notes/history to four candidates. Generate only the counted body once; missing metadata or oversize refuses without remote fallback or history deletion. Real GGUF inference and public release are unverified.",
  }),
  Object.freeze({
    id: "k-0041", verification: "verified", license: "MIT",
    module: "knowledge/LESSONS.md#k-0041; Kanda playtesting",
    proof: "MarkBai 15-repo source https://x.com/MarkBaii/status/2135318061641281725; Shy Workbench job 159981085364; live kanda-archive-browser 2026-12-29",
    text: "For Kanda development, greybox one playable street or room before expanding the map or adding art, drive input to state, and check the return position and focus. Label playable, scripted and render-only proof separately. 390 touch emulation is not a physical phone.",
  }),
]);

const PLAYTEST = /\b(?:play[ -]?tests?|play[ -]?testing|gr[ae]ybox(?:ing)?)\b/i;
const GAME_CONTEXT = /\b(?:kanda afterlight|room\s*03|archive|penthouse|player|collision)\b/i;
function isKandaDevelopment(task) {
  const text = String(task || "");
  const playtest = PLAYTEST.test(text);
  const roomCheck = GAME_CONTEXT.test(text) && /\b(?:room|penthouse|archive|street)\b/i.test(text) && /\b(?:verify|prove|test|testing|validate)\b/i.test(text);
  return /\bkanda\b/i.test(text) && (playtest || roomCheck);
}

const STOP = new Set(["the", "and", "for", "with", "that", "this", "from", "into", "does", "why", "how", "what", "when", "where", "which", "are", "is", "was", "not", "its", "your", "you", "our", "use", "make", "a", "an", "to", "of", "in", "on", "or", "by", "be", "as", "it"]);

function tokens(text) {
  return String(text || "").toLowerCase().match(/[a-z0-9]{2,}/g)?.filter((word) => !STOP.has(word)) || [];
}

function scoreLesson(lesson, queryTokens) {
  const words = new Set(tokens(`${lesson.id} ${lesson.module} ${lesson.text}`));
  let score = 0;
  for (const token of new Set(queryTokens)) if (words.has(token)) score += 1;
  return score;
}

/** Return a bounded lesson block for relevant prompts, or "" when none apply. */
export function lessonContext(task, { limit = 3, minScore = 2, maxChars = 900 } = {}) {
  const queryTokens = tokens(task);
  if (!queryTokens.length) return "";
  const kandaDevelopment = isKandaDevelopment(task);
  const ranked = HOSTED_LESSONS
    .filter((lesson) => (lesson.verification === "verified" || lesson.verification === "partial") && (lesson.id !== "k-0041" || kandaDevelopment))
    .map((lesson) => ({ lesson, score: lesson.id === "k-0041" ? Math.max(scoreLesson(lesson, queryTokens), minScore) : scoreLesson(lesson, queryTokens) }))
    .filter((entry) => entry.score >= minScore)
    .sort((a, b) => b.score - a.score || a.lesson.id.localeCompare(b.lesson.id))
    .slice(0, Math.max(1, Math.trunc(Number(limit) || 3)));
  if (!ranked.length) return "";
  const header = "Project lessons (relevant only; partial is not completion):";
  const lines = [];
  let used = header.length;
  for (const { lesson } of ranked) {
    const label = lesson.verification === "partial" ? "partial evidence (not complete)" : "verified";
    const line = `- [${lesson.id}] ${label}; ${lesson.text} [proof: ${lesson.proof}; license: ${lesson.license}]`;
    if (used + 1 + line.length > maxChars) continue;
    lines.push(line);
    used += 1 + line.length;
  }
  return lines.length ? `${header}\n${lines.join("\n")}` : "";
}
