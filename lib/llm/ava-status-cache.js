// A transient outage should not take Ava down or make an old status look fresh.
const FRESH_MS = 60_000;
const STALE_MS = 5 * 60_000;
// A snapshot fetched today can still describe last week. Its own timestamp is
// what says whether it is current; checkedAt only says when we fetched it.
export const SNAPSHOT_STALE_MS = 15 * 60_000;

function validStatus(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return typeof value.version === "string" || typeof value.engine?.head === "string" ||
    typeof value.run?.last === "string" ||
    ["queue", "orders", "tasks", "jobs"].some((key) => Array.isArray(value[key]));
}

function snapshotStale(body, now) {
  const generated = Date.parse(String(body?.generated || ""));
  if (!Number.isFinite(generated)) return false;
  return now - generated > SNAPSHOT_STALE_MS;
}

export function createStatusReader(load, now = Date.now) {
  let cached = null;
  let checkedAt = 0;
  let pending = null;
  return async function read() {
    if (cached && now() - checkedAt < FRESH_MS) return { body: cached, stale: snapshotStale(cached, now()) };
    if (!pending) {
      pending = Promise.resolve().then(load).then((body) => {
        if (!validStatus(body)) return false;
        cached = body;
        checkedAt = now();
        return true;
      }).catch(() => false).finally(() => { pending = null; });
    }
    const valid = await pending;
    if (!cached || now() - checkedAt >= STALE_MS) return { body: null, stale: false };
    return { body: cached, stale: !valid || snapshotStale(cached, now()) };
  };
}
