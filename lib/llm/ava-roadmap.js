// Current public roadmap facts, pinned to the exact public master revision.
// No GitHub API, no private checkout, no raw ledger in a prompt: only a
// minimal sanitized summary of public ids, owners and statuses.
export const ROADMAP_MAX_BYTES = 2_000_000;
export const ROADMAP_HEAD_URL = "https://github.com/shycodelix/avante/commit/master.patch";
export const roadmapUrl = (sha) => `https://raw.githubusercontent.com/shycodelix/avante/${sha}/ROADMAP_LEDGER.md`;
const ACTORS = new Set(["buffy", "hosanna", "hosh", "freemilk", "gemini", "ava", "avantev2bot", "codex", "shycodelix"]);
const SHA_RE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;

function clean(value, max = 120) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function parsePatchSha(text = "") {
  const match = /^From ([0-9a-f]{40,64}) /m.exec(String(text ?? ""));
  return match && SHA_RE.test(match[1]) ? match[1] : "";
}

function parseStatus(cell = "") {
  const status = String(cell ?? "").trim();
  if (/^`?\[\s\]`?$/.test(status)) return { state: "pending", owner: "", date: "" };
  const date = /(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z)/.exec(status)?.[1] || "";
  if (status.startsWith("[~]")) {
    const tokens = status.slice(3).trim().split(/\s+/).filter(Boolean);
    const owner = tokens.find((item) => ACTORS.has(item.toLowerCase()))?.toLowerCase() || tokens[0]?.toLowerCase() || "";
    return { state: "claimed", owner, date };
  }
  if (status.startsWith("[x]")) {
    const tokens = status.slice(3).trim().split(/\s+/).filter(Boolean);
    const owner = [...tokens].reverse().find((item) => ACTORS.has(item.toLowerCase()))?.toLowerCase() || "";
    return { state: "done", owner, date };
  }
  return { state: "pending", owner: "", date: "" };
}

export function parseLedgerRows(text = "") {
  const rows = [];
  for (const line of String(text ?? "").split(/\r?\n/)) {
    if (!line.startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 7 || !/^R-\d{3,}$/.test(cells[0])) continue;
    const [id, item, repo, , statusCell, , needs] = cells;
    const parsed = parseStatus(statusCell);
    // Minimal safe fields only: no proof, files, needs or free-form private text.
    rows.push({ id, state: parsed.state, owner: parsed.owner, date: parsed.date, repo: clean(repo, 80) });
  }
  return rows;
}

export function summarizeRoadmap(ledgerText, { sha, observedAt = new Date().toISOString() } = {}) {
  if (!SHA_RE.test(String(sha || ""))) return { ok: false, reason: "bad-pin" };
  const bytes = new TextEncoder().encode(String(ledgerText ?? "")).length;
  if (bytes > ROADMAP_MAX_BYTES) return { ok: false, reason: "ledger-too-large" };
  const rows = parseLedgerRows(ledgerText);
  if (!rows.length) return { ok: false, reason: "malformed-ledger" };
  const counts = { total: rows.length, done: 0, claimed: 0, pending: 0 };
  const owners = {};
  const doneIdsByOwner = new Map();
  const claimedIds = [];
  const pendingIds = [];
  for (const row of rows) {
    counts[row.state] += 1;
    if (row.state === "claimed") claimedIds.push(`${row.id}${row.owner ? ` ${row.owner}` : ""}`);
    if (row.state === "pending") pendingIds.push(row.id);
    if (!row.owner) continue;
    owners[row.owner] ||= { done: 0, claimed: 0, pending: 0, total: 0 };
    owners[row.owner][row.state] += 1;
    owners[row.owner].total += 1;
    if (row.state === "done") {
      if (!doneIdsByOwner.has(row.owner)) doneIdsByOwner.set(row.owner, []);
      doneIdsByOwner.get(row.owner).push(row.id);
    }
  }
  const doneGroups = [...doneIdsByOwner.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([owner, ids]) => ({ owner, ids }));
  return { ok: true, sourceSha: sha, observedAt, counts, owners, rows, doneIdsByOwner: doneGroups, claimedIds, pendingIds };
}

export function roadmapSummaryText(roadmap, { question = "" } = {}) {
  if (!roadmap) return "";
  if (roadmap.ok === false) {
    return `Current roadmap state is unavailable (${roadmap.reason || "unavailable"}): I cannot read the current ROADMAP_LEDGER.md and its source revision just now. I cannot claim current roadmap status from an older snapshot.`;
  }
  const { counts, owners, sourceSha, observedAt } = roadmap;
  const lines = [
    `Roadmap status, from the current public ROADMAP_LEDGER.md at source revision ${sourceSha} (observed ${observedAt}).`,
    `Roadmap rows: ${counts.total} total — ${counts.done} done, ${counts.claimed} claimed, ${counts.pending} pending.`,
  ];
  const ownerBits = Object.entries(owners).sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${name}: ${value.done} done, ${value.claimed} claimed, ${value.pending} pending`);
  if (ownerBits.length) lines.push(`By owner: ${ownerBits.join("; ")}.`);
  const askToday = /\btoday\b/i.test(question) ? String(observedAt).slice(0, 10) : "";
  const doneGroups = askToday
    ? (roadmap.doneIdsByOwner || []).map((group) => ({
        owner: group.owner,
        ids: (roadmap.rows || []).filter((row) => row.state === "done" && row.owner === group.owner && row.date === askToday).map((row) => row.id),
      })).filter((group) => group.ids.length)
    : (roadmap.doneIdsByOwner || []);
  for (const group of doneGroups) lines.push(`Done ids${askToday ? ` on ${askToday}` : ""} for ${group.owner}: ${group.ids.join(", ")}.`);
  if (roadmap.claimedIds?.length) lines.push(`Claimed ids: ${roadmap.claimedIds.join(", ")}.`);
  if (roadmap.pendingIds?.length) lines.push(`Pending ids: ${roadmap.pendingIds.join(", ")}.`);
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
