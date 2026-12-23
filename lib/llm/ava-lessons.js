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
    id: "k-0026", verification: "partial", license: "MIT",
    module: "apps/ava-desktop/crates/ava-core/src/chat.rs; process.rs",
    proof: "engine R-389 commit; Rust budget tests written but unrun (no cargo in cloud VM)",
    text: "Native local chat uses a 4096-token context with 1200 tokens reserved for the reply; the aggregate system prompt plus user input budget uses a conservative UTF-8 byte upper bound and refuses oversize input honestly without sending or remote fallback.",
  }),
]);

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
  const ranked = HOSTED_LESSONS
    .filter((lesson) => lesson.verification === "verified" || lesson.verification === "partial")
    .map((lesson) => ({ lesson, score: scoreLesson(lesson, queryTokens) }))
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
