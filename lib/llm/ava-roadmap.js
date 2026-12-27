// Current public roadmap facts, pinned to the exact public master revision.
// No GitHub API, no private checkout, no raw ledger in a prompt: only a
// minimal sanitized summary of public ids, owners and statuses.
export const ROADMAP_MAX_BYTES = 2_000_000;
export const ROADMAP_HEAD_URL = "https://github.com/shycodelix/avante/commit/master.patch";
export const roadmapUrl = (sha) => `https://raw.githubusercontent.com/shycodelix/avante/${sha}/ROADMAP_LEDGER.md`;
const ACTORS = new Set(["buffy", "hosanna", "hosh", "freemilk", "gemini", "ava", "avantev2bot", "codex", "shycodelix"]);
const UNKNOWN_OWNER = "unknown";
const SHA_RE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;
const ROW_ID_RE = /^R-\d{3,}$/;
const DONE_RE = /^\[x\]\s+([0-9a-f]{7,64})\s+(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z)(?:\s+(\S+))?$/;

function clean(value, max = 120) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function parsePatchSha(text = "") {
  const match = /^From ([0-9a-f]{40,64}) /m.exec(String(text ?? ""));
  return match && SHA_RE.test(match[1]) ? match[1] : "";
}

function parseUtcStamp(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/.test(value || "")) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || `${date.toISOString().slice(0, 16)}Z` !== value) return null;
  return date;
}

function manilaDate(date) {
  return new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function normalizeOwner(token) {
  const value = String(token ?? "").trim().toLowerCase();
  return ACTORS.has(value) ? value : UNKNOWN_OWNER;
}

function stripStatus(cell = "") {
  const text = String(cell ?? "").trim().replace(/^`+/, "").trim().replace(/`+$/, "").trim();
  return text.includes("`") ? null : text;
}

function parseRowStatus(rawStatus, closureCell = "") {
  const status = stripStatus(rawStatus);
  if (!status) return null;
  if (/^\[\s\]$/.test(status)) return { state: "pending", owner: "", date: "" };
  if (status.startsWith("[!]")) {
    const rest = status.slice(3).trim();
    if (rest && !/^[a-z0-9][a-z0-9-]*$/i.test(rest)) return null;
    return { state: "blocked", owner: "", date: "" };
  }
  if (status.startsWith("[x]")) {
    const match = DONE_RE.exec(status);
    if (!match) return null;
    const date = parseUtcStamp(match[2]);
    if (!date) return null;
    return { state: "done", owner: match[3] ? normalizeOwner(match[3]) : UNKNOWN_OWNER, date: manilaDate(date) };
  }
  if (status.startsWith("[~]")) {
    const rest = status.slice(3).trim();
    const match = /^(.*?)\s*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z)$/.exec(rest);
    if (!match) return null;
    const date = parseUtcStamp(match[2]);
    if (!date) return null;
    const tokens = match[1].trim() ? match[1].trim().split(/\s+/) : [];
    if (tokens.some((token) => !/^[A-Za-z0-9._-]+$/.test(token))) return null;
    const closure = stripStatus(closureCell);
    // Only a dedicated, fully anchored closure in the next cell closes a
    // historical claim; ordinary proof text never counts as completion.
    if (closure !== null && closure.startsWith("[x]")) {
      const closed = DONE_RE.exec(closure);
      if (!closed) return null;
      const closedDate = parseUtcStamp(closed[2]);
      if (!closedDate || !closed[3]) return null;
      return { state: "done", owner: normalizeOwner(closed[3]), date: manilaDate(closedDate) };
    }
    const owner = tokens.map((token) => token.toLowerCase()).find((token) => ACTORS.has(token)) || UNKNOWN_OWNER;
    return { state: "claimed", owner, date: manilaDate(date) };
  }
  return null;
}

export function parseLedgerRows(text = "") {
  const rows = [];
  const seen = new Map();
  for (const line of String(text ?? "").split(/\r?\n/)) {
    if (!line.startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (!cells.length || !ROW_ID_RE.test(cells[0])) continue;
    if (cells.length < 5) throw new Error("malformed-ledger");
    const id = cells[0];
    const parsed = parseRowStatus(cells[4], cells.length > 5 ? cells[5] : "");
    if (!parsed) throw new Error("malformed-ledger");
    const lineKey = line.trim();
    if (seen.has(id)) {
      if (seen.get(id) !== lineKey) throw new Error("malformed-ledger");
      continue;
    }
    seen.set(id, lineKey);
    // Minimal safe fields only: no proof, files, needs or free-form private text.
    rows.push({ id, state: parsed.state, owner: parsed.owner, date: parsed.date, repo: clean(cells[2], 80) });
  }
  return rows;
}

export function summarizeRoadmap(ledgerText, { sha, observedAt = new Date().toISOString() } = {}) {
  if (!SHA_RE.test(String(sha || ""))) return { ok: false, reason: "bad-pin" };
  const bytes = new TextEncoder().encode(String(ledgerText ?? "")).length;
  if (bytes > ROADMAP_MAX_BYTES) return { ok: false, reason: "ledger-too-large" };
  let rows;
  try {
    rows = parseLedgerRows(ledgerText);
  } catch {
    return { ok: false, reason: "malformed-ledger" };
  }
  if (!rows.length) return { ok: false, reason: "malformed-ledger" };
  const counts = { total: rows.length, done: 0, claimed: 0, pending: 0, blocked: 0 };
  const owners = {};
  const doneIdsByOwner = new Map();
  const claimedIds = [];
  const pendingIds = [];
  const blockedIds = [];
  for (const row of rows) {
    counts[row.state] += 1;
    if (row.state === "claimed") claimedIds.push(`${row.id}${row.owner && row.owner !== UNKNOWN_OWNER ? ` ${row.owner}` : ""}`);
    if (row.state === "pending") pendingIds.push(row.id);
    if (row.state === "blocked") blockedIds.push(row.id);
    if (!row.owner) continue;
    owners[row.owner] ||= { done: 0, claimed: 0, pending: 0, total: 0 };
    if (row.state === "done" || row.state === "claimed" || row.state === "pending") owners[row.owner][row.state] += 1;
    owners[row.owner].total += 1;
    if (row.state === "done") {
      if (!doneIdsByOwner.has(row.owner)) doneIdsByOwner.set(row.owner, []);
      doneIdsByOwner.get(row.owner).push(row.id);
    }
  }
  const doneGroups = [...doneIdsByOwner.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([owner, ids]) => ({ owner, ids }));
  return { ok: true, sourceSha: sha, observedAt, counts, owners, rows, doneIdsByOwner: doneGroups, claimedIds, pendingIds, blockedIds };
}

export function roadmapSummaryText(roadmap, { question = "" } = {}) {
  if (!roadmap) return "";
  if (roadmap.ok === false) {
    return `Current roadmap state is unavailable (${roadmap.reason || "unavailable"}): I cannot read the current ROADMAP_LEDGER.md and its source revision just now. I cannot claim current roadmap status from an older snapshot.`;
  }
  const { counts, owners, sourceSha, observedAt } = roadmap;
  const lines = [
    `Roadmap status, from the current public ROADMAP_LEDGER.md at source revision ${sourceSha} (observed ${observedAt}).`,
    "These are canonical recorded ledger closures only, not independently verified shipped evidence or a live deployment.",
    `Roadmap rows: ${counts.total} total — ${counts.done} done, ${counts.claimed} claimed, ${counts.pending} pending, ${counts.blocked} blocked.`,
  ];
  const ownerBits = Object.entries(owners).sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${name}: ${value.done} done, ${value.claimed} claimed, ${value.pending} pending`);
  if (ownerBits.length) lines.push(`By owner: ${ownerBits.join("; ")}.`);
  const observed = new Date(observedAt);
  const askToday = /\btoday\b/i.test(question) && !Number.isNaN(observed.getTime()) ? manilaDate(observed) : "";
  const doneGroups = askToday
    ? (roadmap.doneIdsByOwner || []).map((group) => ({
        owner: group.owner,
        ids: (roadmap.rows || []).filter((row) => row.state === "done" && row.owner === group.owner && row.date === askToday).map((row) => row.id),
      })).filter((group) => group.ids.length)
    : (roadmap.doneIdsByOwner || []);
  for (const group of doneGroups) lines.push(`Done ids${askToday ? ` on ${askToday}` : ""} for ${group.owner}: ${group.ids.join(", ")}.`);
  if (roadmap.claimedIds?.length) lines.push(`Claimed ids: ${roadmap.claimedIds.join(", ")}.`);
  if (roadmap.pendingIds?.length) lines.push(`Pending ids: ${roadmap.pendingIds.join(", ")}.`);
  if (roadmap.blockedIds?.length) lines.push(`Blocked ids: ${roadmap.blockedIds.join(", ")}.`);
  return lines.join("\n");
}

async function readBoundedText(res, maxBytes) {
  if (!res || !res.ok) throw new Error("http");
  const header = Number(res.headers?.get?.("content-length"));
  if (Number.isFinite(header) && header > maxBytes) throw new Error("too-large");
  if (!res.body?.getReader) {
    const text = await res.text();
    if (new TextEncoder().encode(text).length > maxBytes) throw new Error("too-large");
    return text;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new Error("too-large");
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) { all.set(chunk, at); at += chunk.byteLength; }
  return new TextDecoder().decode(all);
}

async function withTimeout(run, ms) {
  let timer;
  try {
    return await Promise.race([
      run(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error("timeout"), { reason: "timeout" })), ms); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function loadRoadmapSummary({
  fetchImpl = globalThis.fetch,
  now = () => new Date(),
  timeoutMs = 3000,
  headUrl = ROADMAP_HEAD_URL,
  rawUrl = roadmapUrl,
} = {}) {
  try {
    const patch = await withTimeout(async () => {
      const res = await fetchImpl(headUrl, { headers: { accept: "text/plain" }, signal: AbortSignal.timeout(timeoutMs) });
      return readBoundedText(res, 200_000);
    }, timeoutMs);
    const sha = parsePatchSha(patch);
    if (!sha) return { ok: false, reason: "bad-pin" };
    const ledger = await withTimeout(async () => {
      const res = await fetchImpl(rawUrl(sha), { headers: { accept: "text/plain" }, signal: AbortSignal.timeout(timeoutMs) });
      return readBoundedText(res, ROADMAP_MAX_BYTES);
    }, timeoutMs);
    return summarizeRoadmap(ledger, { sha, observedAt: now().toISOString() });
  } catch (error) {
    if (error?.reason === "timeout" || error?.name === "TimeoutError" || error?.name === "AbortError") return { ok: false, reason: "timeout" };
    if (error?.message === "too-large") return { ok: false, reason: "ledger-too-large" };
    return { ok: false, reason: "unavailable" };
  }
}
